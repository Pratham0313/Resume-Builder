import { BLANK_RESUME, SAMPLE_EXPERIENCED, SAMPLE_FRESHER } from '../data/samples.js';
import { deepClone, isValidEmail, makeId } from '../utils/escape.js';

const STORAGE_KEY = 'draftpaper_state_v2';
const LEGACY_KEY = 'draftpaper_resume';

export const STEPS = [
  { id: 'personal', label: 'Personal', icon: 'person', required: true },
  { id: 'summary', label: 'Summary', icon: 'notes' },
  { id: 'education', label: 'Education', icon: 'school' },
  { id: 'experience', label: 'Experience', icon: 'work', optional: true },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'skills', label: 'Skills', icon: 'build' },
  { id: 'hobbies', label: 'Hobbies', icon: 'heart', optional: true },
  { id: 'extras', label: 'Extras', icon: 'star', optional: true },
];

export const TEMPLATE_LIST = [
  {
    id: 'classic',
    name: 'Classic',
    subtitle: 'Executive Serif · Centered Traditional',
    description:
      'Centered serif header with double-rule divider and full-width formal sections. Ideal for finance, legal, and academic roles.',
  },
  {
    id: 'fresher',
    name: 'Fresher',
    subtitle: 'Bold Banner · Timeline & Project Grid',
    description:
      'Deep accent top banner, education-first vertical timeline, 2-column project cards, and compact skills & hobbies footer for graduates.',
  },
  {
    id: 'modern',
    name: 'Modern',
    subtitle: 'Two-Column Sidebar · Coming Soon',
    description:
      'A refreshed two-column layout is currently being refined for tighter A4 spacing and will be available soon.',
    comingSoon: true,
  },
];

const DEFAULT_PREFS = {
  density: 'normal', // compact | normal | spacious
  accent: '#2447B3',
  showPageBreaks: true,
  fontScale: 1, // 0.82..1.24 auto-tuned to fill & fit target A4 page cleanly
  gapScale: 1, // 0.78..1.6 section/entry breathing room auto-tuned by Fit Engine
  sectionOrder: null, // optional custom section order suggested by AI
  targetPages: 1,
};

function normalizePoints(raw) {
  if (Array.isArray(raw)) {
    return raw.map((p) => String(p ?? ''));
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split('\n').map((l) => l.trim()).filter(Boolean);
  }
  return [];
}

function normalizeSkills(raw) {
  if (Array.isArray(raw)) {
    return raw.map((s) => String(s ?? '').trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeExtras(raw) {
  if (Array.isArray(raw)) {
    return raw.map((e) => {
      if (typeof e === 'string') return e;
      if (e && typeof e === 'object') {
        return [e.title, e.detail].filter(Boolean).join(' — ');
      }
      return '';
    });
  }
  return [];
}

/**
 * Normalize any imported or legacy resume JSON into the exact canonical data model.
 */
export function normalizeResumeData(input) {
  const src = input && typeof input === 'object' ? input : {};
  const validTemplates = ['classic', 'fresher'];
  const template = validTemplates.includes(src.template) ? src.template : 'classic';

  // Support both nested spec `personal` and flat legacy mockup keys
  const p = src.personal && typeof src.personal === 'object' ? src.personal : {};
  const linksRaw = Array.isArray(p.links) ? p.links : [];
  const links = linksRaw
    .map((l) => {
      if (typeof l === 'string') return { label: '', url: l };
      if (l && typeof l === 'object') return { label: String(l.label ?? ''), url: String(l.url ?? '') };
      return null;
    })
    .filter(Boolean);

  const education = Array.isArray(src.education)
    ? src.education.map((e) => ({
        school: String(e?.school ?? ''),
        degree: String(e?.degree ?? ''),
        start: String(e?.start ?? ''),
        end: String(e?.end ?? ''),
        score: String(e?.score ?? ''),
      }))
    : [];

  const experience = Array.isArray(src.experience)
    ? src.experience.map((e) => ({
        company: String(e?.company ?? ''),
        role: String(e?.role ?? ''),
        start: String(e?.start ?? ''),
        end: String(e?.end ?? ''),
        points: normalizePoints(e?.points),
      }))
    : [];

  const projects = Array.isArray(src.projects)
    ? src.projects.map((pr) => ({
        title: String(pr?.title ?? ''),
        tech: String(pr?.tech ?? ''),
        link: String(pr?.link ?? ''),
        points: normalizePoints(pr?.points),
      }))
    : [];

  return {
    template,
    personal: {
      name: String(p.name ?? src.name ?? ''),
      email: String(p.email ?? src.email ?? ''),
      phone: String(p.phone ?? src.phone ?? ''),
      city: String(p.city ?? src.location ?? ''),
      links,
    },
    summary: String(src.summary ?? ''),
    education,
    experience,
    projects,
    skills: normalizeSkills(src.skills),
    hobbies: normalizeSkills(src.hobbies),
    extras: normalizeExtras(src.extras),
  };
}

function createProfile(title, data, prefs = {}) {
  return {
    id: makeId('res'),
    title: title || 'Untitled Resume',
    updatedAt: Date.now(),
    data: normalizeResumeData(data),
    prefs: { ...DEFAULT_PREFS, ...prefs },
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        const profiles = parsed.profiles.map((pr) => {
          const cleanPrefs = { ...DEFAULT_PREFS, ...(pr.prefs || {}) };
          delete cleanPrefs.photoEnabled;
          delete cleanPrefs.photoDataUrl;
          return {
            id: pr.id || makeId('res'),
            title: String(pr.title || 'My Resume'),
            updatedAt: pr.updatedAt || Date.now(),
            data: normalizeResumeData(pr.data),
            prefs: cleanPrefs,
          };
        });
        const activeId = profiles.some((p) => p.id === parsed.activeId)
          ? parsed.activeId
          : profiles[0].id;
        return { profiles, activeId, storageFailed: false, lastSavedAt: Date.now(), hasCustomSave: true };
      }
    }

    // Migrate from legacy mockup key if present
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      const data = normalizeResumeData(legacy);
      const profile = createProfile(data.personal.name || 'Imported Draft', data);
      return { profiles: [profile], activeId: profile.id, storageFailed: false, lastSavedAt: Date.now(), hasCustomSave: true };
    }
  } catch {
    // localStorage unreadable or blocked
  }

  // First-time visitor: start completely blank (no pre-filled name, email, phone, or photo)
  const blank = createProfile('Untitled Resume', deepClone(BLANK_RESUME));
  return {
    profiles: [blank],
    activeId: blank.id,
    storageFailed: false,
    lastSavedAt: Date.now(),
    hasCustomSave: false,
  };
}

let state = loadInitialState();
let undoEntry = null; // { description, section, index, item, profileId }
let aiBackup = null; // { profileId, data, prefs }
let listeners = new Set();
let saveStatusListeners = new Set();
let saveState = 'saved'; // 'saving' | 'saved' | 'error'
let saveErrorMsg = '';
let saveTimer = null;

function getActiveProfile() {
  return state.profiles.find((p) => p.id === state.activeId) || state.profiles[0];
}

function persistNow() {
  try {
    const payload = JSON.stringify({
      version: 2,
      activeId: state.activeId,
      profiles: state.profiles,
    });
    localStorage.setItem(STORAGE_KEY, payload);
    state.storageFailed = false;
    state.lastSavedAt = Date.now();
    saveState = 'saved';
    saveErrorMsg = '';
  } catch (err) {
    state.storageFailed = true;
    saveState = 'error';
    saveErrorMsg =
      err?.name === 'QuotaExceededError'
        ? 'Browser storage is full. Export a JSON backup so you do not lose changes.'
        : 'Browser autosave is unavailable (storage blocked or private mode). Export JSON to back up your resume.';
  }
  emitSaveStatus();
}

function scheduleSave() {
  saveState = 'saving';
  emitSaveStatus();
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistNow();
  }, 180);
}

function emit(reason = 'update') {
  for (const fn of listeners) {
    fn(store.getSnapshot(), reason);
  }
}

function emitSaveStatus() {
  for (const fn of saveStatusListeners) {
    fn({ state: saveState, error: saveErrorMsg, lastSavedAt: state.lastSavedAt });
  }
}

function touchActive(skipFullEmit = false, reason = 'data') {
  const profile = getActiveProfile();
  profile.updatedAt = Date.now();
  const autoTitle = profile.data.personal.name.trim();
  if (autoTitle && (profile.title.includes('Sample') || profile.title === 'Untitled Resume' || profile.title === 'Blank Resume')) {
    profile.title = autoTitle;
  }
  state.hasCustomSave = true;
  scheduleSave();
  if (!skipFullEmit) emit(reason);
}

export const store = {
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  subscribeSaveStatus(fn) {
    saveStatusListeners.add(fn);
    return () => saveStatusListeners.delete(fn);
  },

  getSnapshot() {
    const profile = getActiveProfile();
    return {
      profile,
      data: profile.data,
      prefs: profile.prefs,
      profiles: state.profiles,
      activeId: state.activeId,
      saveState,
      saveErrorMsg,
      lastSavedAt: state.lastSavedAt,
      undoEntry,
      hasAiBackup: Boolean(aiBackup && aiBackup.profileId === state.activeId),
      hasCustomSave: state.hasCustomSave,
    };
  },

  getSaveStatus() {
    return { state: saveState, error: saveErrorMsg, lastSavedAt: state.lastSavedAt };
  },

  // --- Template & Preferences ---
  setTemplate(template) {
    if (!['classic', 'fresher'].includes(template)) return;
    getActiveProfile().data.template = template;
    touchActive(false, 'template');
  },

  setPref(key, value) {
    const profile = getActiveProfile();
    profile.prefs = { ...profile.prefs, [key]: value };
    touchActive(false, 'prefs');
  },

  // --- Direct field updates (skipFullEmit keeps focus inside inputs while live preview updates) ---
  setPersonalField(field, value) {
    getActiveProfile().data.personal[field] = value;
    touchActive(true, 'preview');
    emit('preview');
  },

  setSummary(value) {
    getActiveProfile().data.summary = value;
    touchActive(true, 'preview');
    emit('preview');
  },

  // --- Personal Links ---
  addLink(label = '', url = '') {
    getActiveProfile().data.personal.links.push({ label, url });
    touchActive(false, 'structure');
  },

  updateLink(index, field, value) {
    const links = getActiveProfile().data.personal.links;
    if (!links[index]) return;
    links[index][field] = value;
    touchActive(true, 'preview');
    emit('preview');
  },

  removeLink(index) {
    const links = getActiveProfile().data.personal.links;
    if (!links[index]) return;
    const [removed] = links.splice(index, 1);
    undoEntry = {
      description: `Removed link "${removed.label || removed.url || 'Untitled'}"`,
      section: 'links',
      index,
      item: removed,
      profileId: state.activeId,
    };
    touchActive(false, 'structure');
  },

  // --- Generic Array Section CRUD (education, experience, projects, extras) ---
  addEntry(section, initialValue) {
    const data = getActiveProfile().data;
    if (section === 'education') {
      data.education.push({ school: '', degree: '', start: '', end: '', score: '' });
    } else if (section === 'experience') {
      data.experience.push({ company: '', role: '', start: '', end: '', points: [''] });
    } else if (section === 'projects') {
      data.projects.push({ title: '', tech: '', link: '', points: [''] });
    } else if (section === 'extras') {
      data.extras.push(typeof initialValue === 'string' ? initialValue : '');
    }
    undoEntry = null;
    touchActive(false, 'structure');
  },

  updateEntryField(section, index, field, value) {
    const list = getActiveProfile().data[section];
    if (!Array.isArray(list) || list[index] === undefined) return;
    if (section === 'extras') {
      list[index] = value;
    } else {
      list[index][field] = value;
    }
    touchActive(true, 'preview');
    emit('preview');
  },

  moveEntry(section, index, delta) {
    const list = getActiveProfile().data[section];
    if (!Array.isArray(list)) return;
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(index, 1);
    list.splice(target, 0, item);
    touchActive(false, 'structure');
  },

  removeEntry(section, index) {
    const list = getActiveProfile().data[section];
    if (!Array.isArray(list) || list[index] === undefined) return;
    const [removed] = list.splice(index, 1);
    let label = section;
    if (section === 'education') label = removed.school || removed.degree || 'Education entry';
    if (section === 'experience') label = removed.role || removed.company || 'Experience entry';
    if (section === 'projects') label = removed.title || 'Project entry';
    if (section === 'extras') label = String(removed).slice(0, 32) || 'Extra item';
    undoEntry = {
      description: `Removed "${label}"`,
      section,
      index,
      item: removed,
      profileId: state.activeId,
    };
    touchActive(false, 'structure');
  },

  undoLastDelete() {
    if (!undoEntry) return false;
    const profile = state.profiles.find((p) => p.id === undoEntry.profileId);
    if (!profile) {
      undoEntry = null;
      return false;
    }
    if (undoEntry.section === 'links') {
      profile.data.personal.links.splice(undoEntry.index, 0, undoEntry.item);
    } else {
      const list = profile.data[undoEntry.section];
      if (Array.isArray(list)) {
        list.splice(undoEntry.index, 0, undoEntry.item);
      }
    }
    undoEntry = null;
    touchActive(false, 'structure');
    return true;
  },

  clearUndo() {
    undoEntry = null;
    emit('undo');
  },

  // --- Bullet points inside experience / projects ---
  addBullet(section, entryIndex, initialText = '') {
    const entry = getActiveProfile().data[section]?.[entryIndex];
    if (!entry) return;
    if (!Array.isArray(entry.points)) entry.points = [];
    entry.points.push(initialText);
    touchActive(false, 'structure');
  },

  updateBullet(section, entryIndex, bulletIndex, value) {
    const entry = getActiveProfile().data[section]?.[entryIndex];
    if (!entry || !Array.isArray(entry.points) || entry.points[bulletIndex] === undefined) return;
    entry.points[bulletIndex] = value;
    touchActive(true, 'preview');
    emit('preview');
  },

  moveBullet(section, entryIndex, bulletIndex, delta) {
    const points = getActiveProfile().data[section]?.[entryIndex]?.points;
    if (!Array.isArray(points)) return;
    const target = bulletIndex + delta;
    if (target < 0 || target >= points.length) return;
    const [item] = points.splice(bulletIndex, 1);
    points.splice(target, 0, item);
    touchActive(false, 'structure');
  },

  removeBullet(section, entryIndex, bulletIndex) {
    const points = getActiveProfile().data[section]?.[entryIndex]?.points;
    if (!Array.isArray(points)) return;
    points.splice(bulletIndex, 1);
    touchActive(false, 'structure');
  },

  // --- Skills ---
  setSkillsFromText(raw) {
    getActiveProfile().data.skills = normalizeSkills(raw);
    touchActive(true, 'preview');
    emit('preview');
  },

  addSkill(skill) {
    const clean = String(skill ?? '').trim();
    if (!clean) return false;
    const skills = getActiveProfile().data.skills;
    if (skills.some((s) => s.toLowerCase() === clean.toLowerCase())) return false;
    skills.push(clean);
    touchActive(false, 'structure');
    return true;
  },

  removeSkill(index) {
    const skills = getActiveProfile().data.skills;
    if (skills[index] === undefined) return;
    skills.splice(index, 1);
    touchActive(false, 'structure');
  },

  // --- Hobbies ---
  setHobbiesFromText(raw) {
    getActiveProfile().data.hobbies = normalizeSkills(raw);
    touchActive(true, 'preview');
    emit('preview');
  },

  addHobby(hobby) {
    const clean = String(hobby ?? '').trim();
    if (!clean) return false;
    const hobbies = getActiveProfile().data.hobbies;
    if (!Array.isArray(hobbies)) getActiveProfile().data.hobbies = [];
    if (getActiveProfile().data.hobbies.some((h) => h.toLowerCase() === clean.toLowerCase())) return false;
    getActiveProfile().data.hobbies.push(clean);
    touchActive(false, 'structure');
    return true;
  },

  removeHobby(index) {
    const hobbies = getActiveProfile().data.hobbies;
    if (!Array.isArray(hobbies) || hobbies[index] === undefined) return;
    hobbies.splice(index, 1);
    touchActive(false, 'structure');
  },

  // --- Apply AI-generated enhancements & sheet layout ---
  applyAiResult(aiResult, targetPages = 1) {
    const profile = getActiveProfile();
    aiBackup = {
      profileId: profile.id,
      data: deepClone(profile.data),
      prefs: deepClone(profile.prefs),
    };
    profile.data = normalizeResumeData({
      ...profile.data,
      summary: aiResult.summary ?? profile.data.summary,
      experience: aiResult.experience ?? profile.data.experience,
      projects: aiResult.projects ?? profile.data.projects,
      skills: aiResult.skills ?? profile.data.skills,
      hobbies: aiResult.hobbies ?? profile.data.hobbies,
      extras: aiResult.extras ?? profile.data.extras,
    });
    profile.prefs = {
      ...profile.prefs,
      density: aiResult.density || profile.prefs.density,
      sectionOrder: aiResult.sectionOrder || profile.prefs.sectionOrder,
      targetPages: targetPages || profile.prefs.targetPages,
      fontScale: 1, // will be auto-tuned by smart Fill & Fit engine after render
      gapScale: 1,
    };
    profile.updatedAt = Date.now();
    state.hasCustomSave = true;
    persistNow();
    emit('prefs');
  },

  revertLastAi() {
    if (!aiBackup || aiBackup.profileId !== state.activeId) return false;
    const profile = getActiveProfile();
    profile.data = aiBackup.data;
    profile.prefs = aiBackup.prefs;
    aiBackup = null;
    profile.updatedAt = Date.now();
    persistNow();
    emit('prefs');
    return true;
  },

  // --- Multiple Resumes / Profiles ---
  createNewResume(preset = 'blank', title) {
    let data = BLANK_RESUME;
    let defaultTitle = 'Blank Resume';
    if (preset === 'experienced') {
      data = SAMPLE_EXPERIENCED;
      defaultTitle = 'Priya Nair — Copy';
    } else if (preset === 'fresher') {
      data = SAMPLE_FRESHER;
      defaultTitle = 'Arjun Mehta — Fresher';
    }
    const profile = createProfile(title || defaultTitle, deepClone(data));
    state.profiles.unshift(profile);
    state.activeId = profile.id;
    undoEntry = null;
    persistNow();
    emit('profile');
    return profile;
  },

  duplicateActiveResume() {
    const active = getActiveProfile();
    const copy = createProfile(
      `${active.title} (Copy)`,
      deepClone(active.data),
      deepClone(active.prefs)
    );
    state.profiles.unshift(copy);
    state.activeId = copy.id;
    undoEntry = null;
    persistNow();
    emit('profile');
    return copy;
  },

  switchProfile(id) {
    if (!state.profiles.some((p) => p.id === id)) return;
    state.activeId = id;
    undoEntry = null;
    persistNow();
    emit('profile');
  },

  renameProfile(id, title) {
    const p = state.profiles.find((x) => x.id === id);
    if (!p) return;
    const trimmed = String(title ?? '').trim();
    if (!trimmed) return;
    p.title = trimmed;
    p.updatedAt = Date.now();
    persistNow();
    emit('profile');
  },

  deleteProfile(id) {
    if (state.profiles.length <= 1) {
      // Reset the single remaining profile to blank
      state.profiles[0] = createProfile('Blank Resume', deepClone(BLANK_RESUME));
      state.activeId = state.profiles[0].id;
    } else {
      state.profiles = state.profiles.filter((p) => p.id !== id);
      if (state.activeId === id) state.activeId = state.profiles[0].id;
    }
    undoEntry = null;
    persistNow();
    emit('profile');
  },

  loadSampleIntoActive(which = 'experienced') {
    const profile = getActiveProfile();
    if (which === 'fresher') {
      profile.data = deepClone(SAMPLE_FRESHER);
      profile.title = 'Arjun Mehta — Fresher';
    } else if (which === 'blank') {
      profile.data = deepClone(BLANK_RESUME);
      profile.title = 'Untitled Resume';
    } else {
      profile.data = deepClone(SAMPLE_EXPERIENCED);
      profile.title = 'Priya Nair — Sample';
    }
    profile.updatedAt = Date.now();
    undoEntry = null;
    persistNow();
    emit('profile');
  },

  // --- JSON Export / Import (strictly compatible with the spec data model) ---
  getExportObject() {
    const d = getActiveProfile().data;
    return {
      template: d.template,
      personal: {
        name: d.personal.name,
        email: d.personal.email,
        phone: d.personal.phone,
        city: d.personal.city,
        links: d.personal.links.filter((l) => l.url.trim() || l.label.trim()),
      },
      summary: d.summary,
      education: d.education,
      experience: d.experience,
      projects: d.projects,
      skills: d.skills,
      hobbies: d.hobbies || [],
      extras: d.extras.filter((x) => String(x).trim()),
    };
  },

  importJsonString(jsonStr, asNew = false) {
    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'JSON must contain a resume object.' };
    }
    const normalized = normalizeResumeData(parsed);
    const label = normalized.personal.name.trim() || 'Imported Resume';
    if (asNew) {
      const profile = createProfile(label, normalized);
      state.profiles.unshift(profile);
      state.activeId = profile.id;
    } else {
      const profile = getActiveProfile();
      profile.data = normalized;
      profile.title = label;
      profile.updatedAt = Date.now();
    }
    undoEntry = null;
    persistNow();
    emit('profile');
    return { ok: true, name: label };
  },

  // --- Plain Text Export (ATS / job portal copy-paste friendly) ---
  getPlainText() {
    const d = getActiveProfile().data;
    const lines = [];
    if (d.personal.name) lines.push(d.personal.name.toUpperCase());
    const contact = [d.personal.city, d.personal.email, d.personal.phone].filter(Boolean).join(' | ');
    if (contact) lines.push(contact);
    if (d.personal.links.length) {
      const links = d.personal.links
        .filter((l) => l.url.trim())
        .map((l) => (l.label ? `${l.label}: ${l.url}` : l.url))
        .join(' | ');
      if (links) lines.push(links);
    }
    if (d.summary.trim()) {
      lines.push('', 'SUMMARY', d.summary.trim());
    }
    const addExp = () => {
      const items = d.experience.filter((e) => e.company || e.role);
      if (!items.length) return;
      lines.push('', 'EXPERIENCE');
      items.forEach((e) => {
        const dates = [e.start, e.end].filter(Boolean).join(' - ');
        lines.push(`${e.role || 'Role'} | ${e.company || 'Company'}${dates ? ` (${dates})` : ''}`);
        (e.points || []).filter((p) => p.trim()).forEach((p) => lines.push(`- ${p.trim()}`));
      });
    };
    const addEdu = () => {
      const items = d.education.filter((e) => e.school || e.degree);
      if (!items.length) return;
      lines.push('', 'EDUCATION');
      items.forEach((e) => {
        const dates = [e.start, e.end].filter(Boolean).join(' - ');
        lines.push(
          `${e.degree || 'Degree'} | ${e.school || 'School'}${dates ? ` (${dates})` : ''}${e.score ? ` | ${e.score}` : ''}`
        );
      });
    };
    const addProj = () => {
      const items = d.projects.filter((p) => p.title);
      if (!items.length) return;
      lines.push('', 'PROJECTS');
      items.forEach((p) => {
        lines.push(`${p.title}${p.tech ? ` [${p.tech}]` : ''}${p.link ? ` - ${p.link}` : ''}`);
        (p.points || []).filter((pt) => pt.trim()).forEach((pt) => lines.push(`- ${pt.trim()}`));
      });
    };
    if (d.template === 'fresher') {
      addEdu();
      addProj();
      addExp();
    } else {
      addExp();
      addEdu();
      addProj();
    }
    if (d.skills.length) {
      lines.push('', 'SKILLS', d.skills.join(', '));
    }
    if ((d.hobbies || []).length) {
      lines.push('', 'HOBBIES & INTERESTS', d.hobbies.join(', '));
    }
    const extras = d.extras.filter((x) => x.trim());
    if (extras.length) {
      lines.push('', 'EXTRAS & ACHIEVEMENTS');
      extras.forEach((x) => lines.push(`- ${x.trim()}`));
    }
    return lines.join('\n');
  },

  // --- Validation & ATS Readiness Score ---
  validate(data = getActiveProfile().data) {
    const p = data.personal;
    const hasName = p.name.trim().length > 0;
    const hasEmail = p.email.trim().length > 0;
    const hasPhone = p.phone.trim().length > 0;
    const emailFormatOk = isValidEmail(p.email);
    const hasContact = hasEmail || hasPhone;
    const hasSummary = data.summary.trim().length >= 25;
    const eduFilled = data.education.filter((e) => e.school.trim() || e.degree.trim());
    const expFilled = data.experience.filter((e) => e.company.trim() || e.role.trim());
    const projFilled = data.projects.filter((pr) => pr.title.trim());
    const hasBullets =
      expFilled.some((e) => (e.points || []).some((pt) => pt.trim().length > 5)) ||
      projFilled.some((pr) => (pr.points || []).some((pt) => pt.trim().length > 5));
    const hasMetrics = /\d+%|\$\d+|\d+x|\d+\+|\d+\s*(ms|users|customers|downloads|requests|teams|students)/i.test(
      JSON.stringify({ s: data.summary, ex: data.experience, pr: data.projects })
    );

    const errors = [];
    const warnings = [];
    if (!hasName) errors.push('Add your full name.');
    if (!hasContact) errors.push('Add an email address or phone number.');
    if (hasEmail && !emailFormatOk) warnings.push('Your email address looks incomplete.');
    if (!p.city.trim()) warnings.push('Consider adding your city/location.');
    if (!hasSummary) warnings.push('A short 2–3 sentence summary helps recruiters scan quickly.');
    if (!eduFilled.length) warnings.push('No education entries added yet.');
    if (!expFilled.length && !projFilled.length)
      warnings.push('Add at least one experience or project entry.');
    if (!data.skills.length) warnings.push('Add key skills so ATS parsers pick them up.');
    if ((expFilled.length || projFilled.length) && !hasBullets)
      warnings.push('Add bullet points describing what you built and achieved.');
    if (!hasMetrics)
      warnings.push('Tip: Add numbers/metrics (e.g. "28%", "45k users") to strengthen impact.');

    // Weighted score out of 100
    let score = 0;
    if (hasName) score += 15;
    if (hasContact && emailFormatOk) score += 15;
    if (p.city.trim()) score += 5;
    if (hasSummary) score += 12;
    if (eduFilled.length) score += 13;
    if (expFilled.length || projFilled.length) score += 15;
    if (hasBullets) score += 10;
    if (data.skills.length >= 4) score += 10;
    else if (data.skills.length > 0) score += 5;
    if (hasMetrics) score += 5;

    return {
      isReady: errors.length === 0,
      hasName,
      hasEmail,
      hasPhone,
      hasContact,
      emailFormatOk,
      hasSummary,
      eduCount: eduFilled.length,
      expCount: expFilled.length,
      projCount: projFilled.length,
      skillsCount: data.skills.length,
      hobbiesCount: (data.hobbies || []).length,
      extrasCount: data.extras.filter((x) => x.trim()).length,
      hasBullets,
      hasMetrics,
      errors,
      warnings,
      score: Math.min(100, score),
    };
  },

  getStepStatus(stepId, data = getActiveProfile().data) {
    switch (stepId) {
      case 'personal': {
        const hasName = data.personal.name.trim().length > 0;
        const hasContact = data.personal.email.trim().length > 0 || data.personal.phone.trim().length > 0;
        if (!hasName || !hasContact || !isValidEmail(data.personal.email)) return 'warn';
        return 'done';
      }
      case 'summary':
        return data.summary.trim().length > 10 ? 'done' : 'empty';
      case 'education':
        return data.education.some((e) => e.school.trim() || e.degree.trim()) ? 'done' : 'empty';
      case 'experience':
        return data.experience.some((e) => e.company.trim() || e.role.trim()) ? 'done' : 'empty';
      case 'projects':
        return data.projects.some((p) => p.title.trim()) ? 'done' : 'empty';
      case 'skills':
        return data.skills.length > 0 ? 'done' : 'empty';
      case 'hobbies':
        return (data.hobbies || []).length > 0 ? 'done' : 'empty';
      case 'extras':
        return data.extras.some((x) => x.trim()) ? 'done' : 'empty';
      default:
        return 'empty';
    }
  },
};

// Client-side Job Description Keyword Matcher (Version 2 bonus feature!)
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'about', 'into',
  'more', 'other', 'such', 'their', 'they', 'them', 'then', 'than', 'also', 'been', 'being',
  'work', 'working', 'team', 'teams', 'role', 'job', 'experience', 'years', 'year', 'using',
  'used', 'use', 'strong', 'good', 'great', 'able', 'ability', 'skills', 'skill', 'required',
  'preferred', 'plus', 'bonus', 'looking', 'build', 'building', 'help', 'across', 'including',
  'ensure', 'both', 'well', 'high', 'new', 'our', 'you', 'are', 'was', 'were', 'not', 'but',
  'all', 'can', 'has', 'had', 'who', 'what', 'when', 'where', 'why', 'how', 'must', 'should',
  'may', 'might', 'would', 'could', 'within', 'between', 'through', 'during', 'before', 'after',
  'about', 'above', 'below', 'over', 'under', 'part', 'time', 'full', 'remote', 'hybrid',
  'apply', 'company', 'opportunity', 'candidate', 'qualifications', 'responsibilities',
  'requirements', 'degree', 'bachelor', 'master', 'knowledge', 'understanding', 'familiarity',
  'develop', 'developing', 'create', 'maintain', 'write', 'writing', 'clean', 'code', 'based',
  'tools', 'software', 'engineer', 'engineering', 'developer', 'driven', 'passionate', 'fast',
  'paced', 'environment', 'excellent', 'communication', 'verbal', 'written', 'proven', 'track',
  'record', 'etc', 'like', 'make', 'take', 'best', 'practices', 'level', 'senior', 'junior',
  'entry', 'intern', 'internship', 'equal', 'employment', 'benefits', 'salary', 'location',
]);

export function matchJobDescription(jdText, data) {
  const cleanJd = String(jdText ?? '').trim();
  if (!cleanJd) {
    return { matched: [], missing: [], percent: 0, total: 0 };
  }

  // Build resume searchable corpus
  const resumeText = [
    data.personal.name,
    data.summary,
    ...data.education.flatMap((e) => [e.school, e.degree, e.score]),
    ...data.experience.flatMap((e) => [e.company, e.role, ...(e.points || [])]),
    ...data.projects.flatMap((p) => [p.title, p.tech, ...(p.points || [])]),
    ...data.skills,
    ...(data.hobbies || []),
    ...data.extras,
  ]
    .join(' ')
    .toLowerCase();

  // Extract technical multi-char tokens & known compound terms
  const tokenCounts = new Map();
  const compounds = [
    'node.js', 'next.js', 'vue.js', 'react.js', 'c++', 'c#', '.net', 'rest api', 'rest apis',
    'graphql', 'ci/cd', 'machine learning', 'data analysis', 'data science', 'html/css',
    'tailwind css', 'unit testing', 'system design', 'problem solving', 'wcag', 'aws', 'gcp',
    'azure', 'sql', 'nosql', 'git', 'ui/ux', 'agile', 'scrum', 'docker', 'kubernetes', 'figma',
  ];
  const lowerJd = cleanJd.toLowerCase();
  compounds.forEach((term) => {
    if (lowerJd.includes(term)) {
      tokenCounts.set(term, (tokenCounts.get(term) || 0) + 5);
    }
  });

  const words = lowerJd.match(/[a-z][a-z0-9+#./-]{1,22}/g) || [];
  for (const w of words) {
    const clean = w.replace(/^[./-]+|[./-]+$/g, '');
    if (clean.length < 3 && !['go', 'js', 'ts', 'ai', 'ml', 'ui', 'ux', 'c#', 'r'].includes(clean)) continue;
    if (STOP_WORDS.has(clean)) continue;
    if (/^\d+$/.test(clean)) continue;
    tokenCounts.set(clean, (tokenCounts.get(clean) || 0) + 1);
  }

  // Pick top 18 most relevant keywords
  const sorted = [...tokenCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([word]) => word);

  const matched = [];
  const missing = [];
  for (const kw of sorted) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (re.test(resumeText) || resumeText.includes(kw)) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const total = matched.length + missing.length;
  const percent = total ? Math.round((matched.length / total) * 100) : 0;
  return { matched, missing, percent, total };
}
