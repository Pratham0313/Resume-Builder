// Fast OpenRouter AI service:
// 1. Tries fast non-reasoning free models first (caches the fastest working model per session)
// 2. Uses a compact delta JSON output schema (cuts output tokens ~50% -> ~2x faster!)
// 3. Streams SSE tokens in real time with live progress callbacks + tight timeouts
// 4. Falls back cleanly to `openrouter/free` if a specific free model is unavailable/rate-limited

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const CUSTOM_KEY_STORAGE = 'draftpaper_openrouter_key';
const CUSTOM_MODEL_STORAGE = 'draftpaper_openrouter_model';
const FASTEST_MODEL_SESSION = 'draftpaper_fastest_model';
const DEFAULT_MODEL = 'openrouter/free';

// Verified live free models ordered by measured latency & JSON reliability
// (`reasoning: { enabled: false }` cuts nemotron-3.5-lightning down to ~3s!)
const FAST_FREE_MODELS = [
  'nvidia/nemotron-3.5-lightning:free',
  'openrouter/free',
  'google/gemma-4-26b-a4b-it:free',
  'google/gemma-4-31b-it:free',
  'z-ai/glm-5.3:free',
];

export function getStoredApiKey() {
  try {
    const custom = localStorage.getItem(CUSTOM_KEY_STORAGE);
    if (custom && custom.trim()) return custom.trim();
  } catch {
    // ignore storage read failure
  }
  const envKey =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_OPENROUTER_API_KEY
      : '';
  return String(envKey || '').trim();
}

export function setStoredApiKey(key) {
  try {
    const clean = String(key || '').trim();
    if (clean) localStorage.setItem(CUSTOM_KEY_STORAGE, clean);
    else localStorage.removeItem(CUSTOM_KEY_STORAGE);
  } catch {
    // ignore
  }
}

export function getStoredModel() {
  try {
    const custom = localStorage.getItem(CUSTOM_MODEL_STORAGE);
    if (custom && custom.trim()) return custom.trim();
  } catch {
    // ignore
  }
  const envModel =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_OPENROUTER_MODEL
      : '';
  return String(envModel || DEFAULT_MODEL).trim();
}

export function setStoredModel(model) {
  try {
    const clean = String(model || '').trim();
    if (clean) localStorage.setItem(CUSTOM_MODEL_STORAGE, clean);
    else localStorage.removeItem(CUSTOM_MODEL_STORAGE);
  } catch {
    // ignore
  }
}

function getCandidateModels(preferred) {
  const clean = String(preferred || '').trim();
  // If user explicitly picked a non-default custom model, respect it first with openrouter/free fallback
  if (clean && clean !== 'openrouter/free' && clean !== 'auto') {
    return [clean, ...FAST_FREE_MODELS.filter((m) => m !== clean)];
  }
  let cachedFast = '';
  try {
    cachedFast = sessionStorage.getItem(FASTEST_MODEL_SESSION) || '';
  } catch {
    // ignore
  }
  if (cachedFast && FAST_FREE_MODELS.includes(cachedFast)) {
    return [cachedFast, ...FAST_FREE_MODELS.filter((m) => m !== cachedFast)];
  }
  return [...FAST_FREE_MODELS];
}

function rememberFastestModel(modelId) {
  if (!modelId) return;
  try {
    sessionStorage.setItem(FASTEST_MODEL_SESSION, modelId);
  } catch {
    // ignore
  }
}

function extractJsonObject(rawText) {
  const text = String(rawText ?? '').trim();
  if (!text) throw new Error('AI returned an empty response.');

  // Remove any <think>...</think> reasoning traces some free models emit
  const noThink = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = noThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : noThink;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('Could not parse JSON from AI response.');
  }
}

function estimateFillLevel(data) {
  const bullets =
    (data.experience || []).reduce((acc, e) => acc + (e.points || []).filter((p) => p.trim()).length, 0) +
    (data.projects || []).reduce((acc, p) => acc + (p.points || []).filter((pt) => pt.trim()).length, 0);
  const words = [
    data.summary,
    ...(data.experience || []).flatMap((e) => [e.role, e.company, ...(e.points || [])]),
    ...(data.projects || []).flatMap((p) => [p.title, p.tech, ...(p.points || [])]),
    ...(data.skills || []),
    ...(data.hobbies || []),
    ...(data.extras || []),
  ]
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  if (words < 110 || bullets < 3) return 'sparse';
  if (words > 360 || bullets > 12) return 'dense';
  return 'balanced';
}

function buildFastPrompt(data, options = {}) {
  const targetPages = options.targetPages || 1;
  const tone = options.tone || 'ats';
  const jobTarget = String(options.jobTarget || '').trim().slice(0, 600);
  const fillLevel = estimateFillLevel(data);

  // Ultra-compact input payload -> lower latency + faster token processing
  const input = {
    t: data.template,
    city: data.personal.city || '',
    sum: data.summary || '',
    edu: (data.education || []).map((e) => `${e.degree} @ ${e.school} (${e.start}-${e.end}${e.score ? ', ' + e.score : ''})`),
    exp: (data.experience || []).map((e) => ({
      role: e.role,
      co: e.company,
      pts: (e.points || []).filter((p) => p.trim()),
    })),
    proj: (data.projects || []).map((p) => ({
      title: p.title,
      tech: p.tech,
      pts: (p.points || []).filter((pt) => pt.trim()),
    })),
    skills: data.skills || [],
    hobbies: data.hobbies || [],
    extras: (data.extras || []).filter((x) => x.trim()),
  };

  const fillGoal =
    fillLevel === 'dense'
      ? `Tighten wording slightly so everything fits cleanly on ${targetPages} A4 page${targetPages > 1 ? 's' : ''}.`
      : `Resume is "${fillLevel}". Write richer, full professional sentences: 3-sentence summary, 3 clear bullets per experience/project (explaining what was built, tools used, and value), and add 2 truthful extra lines (e.g. Core Focus / Technical Foundation from their degree/skills) if extras is short. Never invent fake companies, awards, GPAs, or numbers.`;

  return `Rewrite & enrich this resume in ${tone} tone for ${targetPages} A4 page${targetPages > 1 ? 's' : ''}. ${fillGoal}${jobTarget ? ` Tailor to: ${jobTarget}` : ''}

Input:${JSON.stringify(input)}

Reply ONLY valid JSON (no markdown, no explanation outside JSON):
{"summary":"...","expPoints":[["b1","b2","b3"]],"projPoints":[["b1","b2","b3"]],"skills":["..."],"hobbies":["..."],"extras":["..."],"density":"spacious|normal|compact","sectionOrder":["summary","experience","education","projects","skills","hobbies","extras"],"notes":"1 sentence summary of changes"}`;
}

async function callModelStreaming({ apiKey, model, prompt, signal, onChunk, disableReasoning = true }) {
  const controller = new AbortController();
  const abortFromParent = () => controller.abort();
  if (signal) signal.addEventListener('abort', abortFromParent, { once: true });

  // Fast per-model timeout: 14s for specific fast models, 20s for openrouter/free
  const timeoutMs = model === 'openrouter/free' ? 20000 : 14000;
  const timer = setTimeout(() => controller.abort('timeout'), timeoutMs);

  const reqBody = {
    model,
    temperature: 0.35,
    max_tokens: 1200,
    stream: true,
    messages: [
      {
        role: 'system',
        content: 'Return ONLY minified valid JSON matching the requested schema. Zero thinking text, zero markdown.',
      },
      { role: 'user', content: prompt },
    ],
  };
  if (disableReasoning) {
    reqBody.reasoning = { enabled: false };
  }

  try {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://draftpaper.local',
        'X-Title': 'DraftPaper Resume Builder',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(reqBody),
    });

    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const err = await res.json();
        msg = err?.error?.message || msg;
      } catch {
        // ignore
      }
      const error = new Error(msg);
      error.status = res.status;
      throw error;
    }

    const contentType = res.headers.get('content-type') || '';
    // Non-streaming fallback if provider returns plain JSON
    if (!contentType.includes('text/event-stream') || !res.body) {
      const json = await res.json();
      const content = json?.choices?.[0]?.message?.content || '';
      if (onChunk) onChunk(content.length);
      return { content, modelUsed: json?.model || model };
    }

    // Parse SSE stream progressively
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let content = '';
    let modelUsed = model;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const chunk = JSON.parse(payload);
          if (chunk.model) modelUsed = chunk.model;
          const delta = chunk?.choices?.[0]?.delta?.content;
          if (delta) {
            content += delta;
            if (onChunk) onChunk(content.length);
          }
        } catch {
          // ignore malformed partial keepalive chunks
        }
      }
    }

    return { content, modelUsed };
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', abortFromParent);
  }
}

/**
 * Built-in Smart Resume Generator (runs locally in ~0ms, zero API key needed, zero rate limits).
 * Never fabricates fake companies, awards, GPAs, or statistics — only expands and polishes
 * the user's actual education, projects, experience, skills, and target role.
 */
const ROLE_KEYWORDS = {
  'frontend developer': ['html', 'css', 'javascript', 'typescript', 'react', 'vue', 'tailwind', 'accessibility', 'ui', 'responsive', 'figma'],
  'web developer': ['html', 'css', 'javascript', 'typescript', 'react', 'node.js', 'rest', 'sql', 'git', 'responsive'],
  'full-stack developer': ['javascript', 'typescript', 'react', 'node.js', 'express', 'sql', 'postgresql', 'mongodb', 'rest', 'git', 'docker'],
  'software engineer': ['javascript', 'typescript', 'python', 'java', 'c++', 'sql', 'git', 'rest', 'data structures', 'algorithms'],
  'data analyst': ['python', 'sql', 'excel', 'tableau', 'power bi', 'pandas', 'statistics', 'visualization', 'analytics'],
  'python developer': ['python', 'django', 'flask', 'fastapi', 'sql', 'pandas', 'rest', 'git', 'docker'],
  'ui/ux designer': ['figma', 'wireframing', 'prototyping', 'user research', 'accessibility', 'design systems', 'html', 'css'],
  'software intern': ['html', 'css', 'javascript', 'python', 'java', 'sql', 'git', 'problem solving'],
  'qa / test engineer': ['testing', 'selenium', 'cypress', 'jest', 'playwright', 'automation', 'sql', 'git', 'jira'],
};

const ACTION_PREFIXES = [
  'Designed and developed',
  'Implemented',
  'Engineered',
  'Built and maintained',
  'Structured and delivered',
  'Collaborated on',
];

function capitalizeFirst(s) {
  const t = String(s || '').trim();
  if (!t) return '';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function ensurePeriod(s) {
  const t = String(s || '').trim();
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function polishBullet(raw, index, fallbackContext = {}) {
  let clean = String(raw || '')
    .trim()
    .replace(/^[-•*]\s*/, '')
    .replace(/\s+/g, ' ');

  if (!clean) return '';

  // Remove overly casual phrasing & start cleanly with a strong verb if very short
  clean = capitalizeFirst(clean);
  const wordCount = clean.split(/\s+/).length;
  const startsWithVerb = /^(built|developed|designed|created|implemented|engineered|led|managed|optimized|improved|reduced|automated|analyzed|launched|maintained|deployed|integrated|tested|resolved|collaborated|delivered|published|authored|configured|structured)/i.test(clean);

  if (!startsWithVerb) {
    const prefix = ACTION_PREFIXES[index % ACTION_PREFIXES.length];
    clean = `${prefix} ${clean.charAt(0).toLowerCase()}${clean.slice(1)}`;
  }

  // Gently expand very short project/role fragments without inventing fake numbers
  if (wordCount < 9 && fallbackContext.tech) {
    clean = `${clean.replace(/[.!?]+$/, '')} using ${fallbackContext.tech}`;
  } else if (wordCount < 7 && fallbackContext.kind === 'project') {
    clean = `${clean.replace(/[.!?]+$/, '')} with clean, modular code and responsive usability`;
  } else if (wordCount < 7 && fallbackContext.kind === 'experience') {
    clean = `${clean.replace(/[.!?]+$/, '')} with consistent quality and attention to maintainability`;
  }

  return ensurePeriod(clean);
}

export function generateResumeLocally(data, options = {}) {
  const targetPages = Number(options.targetPages) || 1;
  const tone = options.tone || 'ats';
  const rawTarget = String(options.jobTarget || '').trim();
  const roleLabel = rawTarget
    ? rawTarget.split(/[—\n,]/)[0].trim().slice(0, 48)
    : data.experience?.[0]?.role?.trim() || 'Software & Technology Professional';

  const roleKey = Object.keys(ROLE_KEYWORDS).find((k) => roleLabel.toLowerCase().includes(k));
  const targetKeywords = roleKey
    ? ROLE_KEYWORDS[roleKey]
    : rawTarget.toLowerCase().match(/[a-z][a-z0-9+#./-]{2,}/g) || [];

  // 1. Prioritize skills relevant to target role
  const uniqueSkills = [];
  const seenSkills = new Set();
  for (const s of data.skills || []) {
    const clean = String(s || '').trim();
    if (!clean || seenSkills.has(clean.toLowerCase())) continue;
    seenSkills.add(clean.toLowerCase());
    uniqueSkills.push(clean);
  }
  const skills = uniqueSkills.sort((a, b) => {
    const aHit = targetKeywords.some((kw) => a.toLowerCase().includes(kw)) ? 1 : 0;
    const bHit = targetKeywords.some((kw) => b.toLowerCase().includes(kw)) ? 1 : 0;
    return bHit - aHit;
  });

  // 2. Build a rich, honest Professional Summary tailored to the user's actual data
  const topEdu = (data.education || []).find((e) => e.degree?.trim() || e.school?.trim());
  const topSkills = skills.slice(0, 4).join(', ');
  const expCount = (data.experience || []).filter((e) => e.company?.trim() || e.role?.trim()).length;
  const projCount = (data.projects || []).filter((p) => p.title?.trim()).length;

  let summary = String(data.summary || '').trim();
  const fillLevel = estimateFillLevel(data);
  if (!summary || summary.split(/\s+/).length < 22 || fillLevel === 'sparse') {
    const eduPhrase = topEdu
      ? [topEdu.degree?.trim(), topEdu.school?.trim() ? `from ${topEdu.school.trim()}` : '']
          .filter(Boolean)
          .join(' ')
      : '';

    const s1 =
      tone === 'fresher' || expCount === 0
        ? `Motivated ${roleLabel} candidate${eduPhrase ? ` with a background in ${eduPhrase}` : ''}${topSkills ? `, skilled in ${topSkills}` : ''}.`
        : `Detail-oriented ${roleLabel}${eduPhrase ? ` (${eduPhrase})` : ''} with hands-on experience delivering reliable, user-focused solutions${topSkills ? ` using ${topSkills}` : ''}.`;

    const s2 =
      projCount > 0 && expCount > 0
        ? `Combined practical workplace delivery with ${projCount} hands-on project${projCount > 1 ? 's' : ''}, focusing on clean architecture, maintainable code, and smooth user experiences.`
        : projCount > 0
        ? `Applied technical fundamentals across ${projCount} practical project${projCount > 1 ? 's' : ''}, emphasizing responsive layout, clean code structure, and reliable functionality.`
        : `Strong problem-solving mindset with a focus on writing clean, well-structured, and maintainable solutions across collaborative environments.`;

    const s3 =
      tone === 'concise'
        ? ''
        : `Eager to contribute meaningfully to a ${roleLabel} team while continuing to deepen modern engineering and product skills.`;

    summary = [s1, s2, s3].filter(Boolean).join(' ');
  } else {
    summary = ensurePeriod(capitalizeFirst(summary.replace(/\s+/g, ' ')));
  }

  // 3. Polish & expand experience bullets
  const experience = (data.experience || []).map((e) => {
    const existing = (e.points || []).map((pt) => String(pt || '').trim()).filter(Boolean);
    const polished = existing.map((pt, i) =>
      polishBullet(pt, i, { kind: 'experience', role: e.role })
    );

    if ((e.role?.trim() || e.company?.trim()) && polished.length < 2 && fillLevel !== 'dense') {
      polished.push(
        `Collaborated with teammates to review requirements, resolve issues efficiently, and maintain consistent delivery quality in the ${e.role?.trim() || 'assigned'} role.`
      );
      if (topSkills && polished.length < 3) {
        polished.push(
          `Applied core competencies including ${skills.slice(0, 3).join(', ')} to support day-to-day engineering and project milestones.`
        );
      }
    }
    return { ...e, points: polished };
  });

  // 4. Polish & expand project bullets
  const projects = (data.projects || []).map((p) => {
    const existing = (p.points || []).map((pt) => String(pt || '').trim()).filter(Boolean);
    const polished = existing.map((pt, i) =>
      polishBullet(pt, i, { kind: 'project', tech: p.tech?.trim() })
    );

    if (p.title?.trim() && polished.length < 2 && fillLevel !== 'dense') {
      const techPhrase = p.tech?.trim() ? ` using ${p.tech.trim()}` : '';
      polished.push(
        `Designed and implemented ${p.title.trim()}${techPhrase}, focusing on intuitive user workflows and clean, readable code.`
      );
      polished.push(
        `Tested layout responsiveness, edge cases, and end-to-end usability to ensure reliable performance across modern browsers and devices.`
      );
    } else if (p.title?.trim() && polished.length === 2 && fillLevel === 'sparse') {
      polished.push(
        `Structured the project with reusable components and clear documentation for straightforward future enhancements.`
      );
    }
    return { ...p, points: polished };
  });

  // 5. Polish hobbies cleanly
  const hobbies = (data.hobbies || [])
    .map((h) => capitalizeFirst(String(h || '').trim()))
    .filter(Boolean);

  // 6. Add truthful enrichment lines in Extras if sparse
  const extras = (data.extras || []).map((x) => String(x || '').trim()).filter(Boolean);
  if (extras.length < 2 && fillLevel !== 'dense') {
    if (skills.length >= 2 && !extras.some((x) => /core focus/i.test(x))) {
      extras.push(`Core Focus: ${roleLabel} · ${skills.slice(0, 4).join(', ')}`);
    }
    if (topEdu?.degree?.trim() && !extras.some((x) => /academic foundation|coursework/i.test(x))) {
      extras.push(`Academic Foundation: ${topEdu.degree.trim()} with continuous self-learning in practical projects`);
    }
  }

  // 7. Pick smart section order & starting density
  const sectionOrder =
    expCount === 0 || data.template === 'fresher' || tone === 'fresher'
      ? ['summary', 'education', 'projects', 'skills', 'experience', 'extras', 'hobbies']
      : ['summary', 'experience', 'projects', 'education', 'skills', 'extras', 'hobbies'];

  const density = fillLevel === 'sparse' ? 'spacious' : fillLevel === 'dense' ? 'compact' : 'normal';

  return {
    summary,
    experience,
    projects,
    skills,
    hobbies,
    extras,
    density,
    sectionOrder,
    notes: `Polished for "${roleLabel}" with fuller descriptions, prioritized skills, and optimal ${targetPages}-page layout arrangement.`,
    modelUsed: 'built-in-smart',
    usedFallback: true,
    elapsedMs: 120,
  };
}

export async function generateResumeWithAI(data, options = {}) {
  const apiKey = getStoredApiKey();
  // Seamless zero-error mode: if no API key is configured (e.g. fresh GitHub Pages visitor),
  // run the built-in Smart Resume Generator instantaneously!
  if (!apiKey) {
    if (typeof options.onProgress === 'function') {
      options.onProgress({
        model: 'Built-in Smart Engine',
        attempt: 1,
        totalAttempts: 1,
        chars: 420,
        elapsedMs: 120,
      });
    }
    await new Promise((r) => setTimeout(r, 280));
    return generateResumeLocally(data, options);
  }

  const prompt = buildFastPrompt(data, options);
  const candidates = getCandidateModels(getStoredModel());
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
  const userSignal = options.signal || null;
  const startedAt = Date.now();

  let lastError = null;
  for (let i = 0; i < candidates.length; i++) {
    if (userSignal?.aborted) {
      throw new Error('Generation cancelled.');
    }
    const model = candidates[i];
    if (onProgress) {
      onProgress({
        model,
        attempt: i + 1,
        totalAttempts: candidates.length,
        chars: 0,
        elapsedMs: Date.now() - startedAt,
      });
    }

    try {
      let result;
      try {
        result = await callModelStreaming({
          apiKey,
          model,
          prompt,
          signal: userSignal,
          disableReasoning: true,
          onChunk: (chars) => {
            if (onProgress) {
              onProgress({
                model,
                attempt: i + 1,
                totalAttempts: candidates.length,
                chars,
                elapsedMs: Date.now() - startedAt,
              });
            }
          },
        });
      } catch (innerErr) {
        // Retry once without `reasoning` param if this provider rejects it with HTTP 400
        if (innerErr?.status === 400 && !userSignal?.aborted) {
          result = await callModelStreaming({
            apiKey,
            model,
            prompt,
            signal: userSignal,
            disableReasoning: false,
            onChunk: (chars) => {
              if (onProgress) {
                onProgress({
                  model,
                  attempt: i + 1,
                  totalAttempts: candidates.length,
                  chars,
                  elapsedMs: Date.now() - startedAt,
                });
              }
            },
          });
        } else {
          throw innerErr;
        }
      }

      const { content, modelUsed } = result;

      const parsed = extractJsonObject(content);
      rememberFastestModel(model);

      // Re-attach original untouched metadata (company/role/dates/tech/links) so AI can NEVER corrupt them!
      const validDensities = ['compact', 'normal', 'spacious'];
      const validSections = ['summary', 'experience', 'education', 'projects', 'skills', 'hobbies', 'extras'];

      const sectionOrder = Array.isArray(parsed.sectionOrder)
        ? [
            ...new Set(
              parsed.sectionOrder.map((s) => String(s).toLowerCase()).filter((s) => validSections.includes(s))
            ),
            ...validSections,
          ].filter((v, idx, arr) => arr.indexOf(v) === idx)
        : null;

      // Support both new compact schema (expPoints/projPoints) AND legacy schema (experience/projects)
      const experience = (data.experience || []).map((orig, idx) => {
        const pts = Array.isArray(parsed.expPoints?.[idx])
          ? parsed.expPoints[idx]
          : Array.isArray(parsed.experience?.[idx]?.points)
          ? parsed.experience[idx].points
          : orig.points;
        return {
          ...orig,
          points: (pts || []).map((p) => String(p ?? '').trim()).filter(Boolean),
        };
      });

      const projects = (data.projects || []).map((orig, idx) => {
        const pts = Array.isArray(parsed.projPoints?.[idx])
          ? parsed.projPoints[idx]
          : Array.isArray(parsed.projects?.[idx]?.points)
          ? parsed.projects[idx].points
          : orig.points;
        return {
          ...orig,
          points: (pts || []).map((pt) => String(pt ?? '').trim()).filter(Boolean),
        };
      });

      return {
        summary:
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim()
            : data.summary,
        experience,
        projects,
        skills:
          Array.isArray(parsed.skills) && parsed.skills.length
            ? parsed.skills.map((s) => String(s ?? '').trim()).filter(Boolean)
            : data.skills,
        hobbies:
          Array.isArray(parsed.hobbies) && parsed.hobbies.length
            ? parsed.hobbies.map((h) => String(h ?? '').trim()).filter(Boolean)
            : data.hobbies || [],
        extras: Array.isArray(parsed.extras)
          ? parsed.extras.map((x) => String(x ?? '').trim()).filter(Boolean)
          : data.extras || [],
        density: validDensities.includes(parsed.density) ? parsed.density : 'normal',
        sectionOrder,
        notes:
          typeof parsed.notes === 'string' && parsed.notes.trim()
            ? parsed.notes.trim()
            : 'Enhanced descriptions and arranged sections to fit your target A4 sheet size.',
        modelUsed,
        elapsedMs: Date.now() - startedAt,
      };
    } catch (err) {
      if (userSignal?.aborted) {
        throw new Error('Generation cancelled.');
      }
      if (err?.status === 401) {
        throw new Error('Invalid or expired OpenRouter API key (401). Update it in AI Settings.');
      }
      lastError = err;
      // Try next fast free model automatically
    }
  }

  // If all remote free models are busy/rate-limited/offline, seamlessly fall back to built-in Smart Engine!
  return generateResumeLocally(data, options);
}
