// Sample resume presets aligned with DraftPaper uploaded designs + exact data model

export const BLANK_RESUME = {
  template: 'classic',
  personal: {
    name: '',
    email: '',
    phone: '',
    city: '',
    links: [],
  },
  summary: '',
  education: [
    { school: '', degree: '', start: '', end: '', score: '' },
  ],
  experience: [],
  projects: [
    { title: '', tech: '', link: '', points: [''] },
  ],
  skills: [],
  hobbies: [],
  extras: [],
};

export const SAMPLE_EXPERIENCED = {
  template: 'classic',
  personal: {
    name: 'Priya Nair',
    email: 'priya.nair@gmail.com',
    phone: '(206) 555-0194',
    city: 'Seattle, WA',
    links: [
      { label: 'LinkedIn', url: 'https://linkedin.com/in/priyanair-dev' },
      { label: 'GitHub', url: 'https://github.com/priyanair' },
    ],
  },
  summary:
    'Product-minded software engineer with 4 years of experience building accessible web applications and reliable backend services.',
  education: [
    {
      school: 'University of Washington',
      degree: 'B.S. in Computer Science',
      start: '2018',
      end: '2022',
      score: 'GPA: 3.8 / 4.0',
    },
  ],
  experience: [
    {
      company: 'Northwind Health',
      role: 'Software Engineer',
      start: '2022',
      end: 'Present',
      points: [
        'Built accessible patient intake forms in TypeScript and React, cutting completion time by 28%.',
        'Led WCAG AA audit across 14 clinical workflows and resolved 60+ issues with zero regressions.',
        'Optimized PostgreSQL intake queries and reduced p95 API latency from 420ms to 135ms.',
      ],
    },
    {
      company: 'Civic Labs',
      role: 'Frontend Developer Intern',
      start: '2021',
      end: '2022',
      points: [
        'Maintained real-time public transit schedule UI serving 45k weekly commuters.',
        'Reduced JavaScript bundle size by 35% through route splitting and asset cleanup.',
      ],
    },
  ],
  projects: [
    {
      title: 'PlainForm Validator',
      tech: 'TypeScript, ARIA, Vitest',
      link: 'https://github.com/priyanair/plainform',
      points: [
        'Zero-dependency accessible form error-linking utility with 1.4k weekly npm downloads.',
        'Published clear documentation, keyboard-only examples, and automated contrast checks.',
      ],
    },
  ],
  skills: [
    'TypeScript',
    'JavaScript',
    'React',
    'HTML/CSS',
    'Accessibility (WCAG AA)',
    'Node.js',
    'PostgreSQL',
    'Git',
    'REST APIs',
  ],
  hobbies: [
    'Open-source contributing',
    'Urban photography',
    'Trail hiking',
    'Technical blogging',
  ],
  extras: [
    'Certification: IAAP Certified Professional in Accessibility Core Competencies (CPACC), 2024',
    'Speaker: Seattle JS Meetup — "Building keyboard-first forms", 2023',
    'Languages: English (Fluent), Malayalam (Native)',
  ],
};

export const SAMPLE_FRESHER = {
  template: 'fresher',
  personal: {
    name: 'Arjun Mehta',
    email: 'arjun.mehta@utexas.edu',
    phone: '+1 (512) 555-0182',
    city: 'Austin, TX',
    links: [
      { label: 'GitHub', url: 'https://github.com/arjunmehta' },
      { label: 'LinkedIn', url: 'https://linkedin.com/in/arjunmehta-ds' },
    ],
  },
  summary:
    'Final-year Data Science graduate with hands-on experience in Python, SQL, and building interactive web dashboards. Eager to contribute to data-driven product teams.',
  education: [
    {
      school: 'University of Texas at Austin',
      degree: 'B.S. in Data Science',
      start: '2022',
      end: '2026',
      score: 'CGPA: 3.75 / 4.0',
    },
    {
      school: 'St. Xavier Senior Secondary School',
      degree: 'Higher Secondary (PCM & Computer Science)',
      start: '2020',
      end: '2022',
      score: '94.2%',
    },
  ],
  experience: [],
  projects: [
    {
      title: 'Transit Delay Predictor',
      tech: 'Python, Scikit-learn, SQL, Streamlit',
      link: 'https://github.com/arjunmehta/transit-delay',
      points: [
        'Analyzed 1.2M bus arrival records to predict peak-hour delays with 84% accuracy.',
        'Built an interactive Streamlit map highlighting the top 10 delay-prone routes.',
      ],
    },
    {
      title: 'Campus Event Hub',
      tech: 'HTML, CSS, JavaScript, Firebase',
      link: 'https://github.com/arjunmehta/campus-events',
      points: [
        'Created a mobile-friendly web portal for 30+ student clubs to publish events and RSVPs.',
        'Improved mobile Lighthouse performance score from 62 to 96.',
      ],
    },
  ],
  skills: [
    'Python',
    'SQL',
    'JavaScript',
    'HTML/CSS',
    'Pandas',
    'Scikit-learn',
    'Tableau',
    'Git',
    'Statistics',
  ],
  hobbies: [
    'Competitive chess',
    'Hackathons',
    'Cycling',
    'Podcasts on tech & design',
  ],
  extras: [
    'Winner: UT Data Hackathon 2025 (1st out of 48 teams)',
    'Certification: Google Data Analytics Professional Certificate',
    'Volunteer: Taught Python basics to 40+ high school students (2024)',
  ],
};

export const ACTION_VERBS = [
  'Built',
  'Developed',
  'Designed',
  'Led',
  'Improved',
  'Reduced',
  'Automated',
  'Analyzed',
  'Launched',
  'Optimized',
  'Collaborated',
  'Delivered',
];

export const SUMMARY_STARTERS = [
  {
    label: 'Graduate / Fresher',
    text: 'Detail-oriented Computer Science graduate with hands-on experience in web development and problem solving. Built full-stack academic projects using modern JavaScript, SQL, and clean UI practices. Looking for an entry-level software engineering role.',
  },
  {
    label: 'Software Engineer',
    text: 'Product-minded software engineer with 3+ years of experience building fast, accessible web applications and reliable APIs. Known for writing maintainable code and improving measurable user outcomes.',
  },
  {
    label: 'Data Analyst',
    text: 'Analytical data specialist skilled in SQL, Python, and dashboard design. Experienced in turning raw datasets into clear business insights that guide decisions.',
  },
];

export const SKILL_SUGGESTIONS = {
  'Web / Frontend': ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Tailwind CSS', 'Accessibility'],
  'Backend & Data': ['Node.js', 'Python', 'SQL', 'PostgreSQL', 'MongoDB', 'REST APIs', 'Java'],
  'Tools & Soft Skills': ['Git', 'GitHub', 'Figma', 'Linux', 'Problem Solving', 'Team Leadership'],
};

export const HOBBY_SUGGESTIONS = [
  'Reading',
  'Open-source contributing',
  'Photography',
  'Chess',
  'Technical blogging',
  'UI/UX sketching',
  'Cycling',
  'Hiking',
  'Public speaking',
  'Music / Guitar',
  'Volunteering',
  'Badminton',
  'Cooking',
  'Travel',
  'Mentoring',
  'Podcasts',
];

export const ACCENT_PRESETS = [
  { id: 'pen', label: 'Draft Blue', color: '#2447B3' },
  { id: 'slate', label: 'Charcoal', color: '#1B2430' },
  { id: 'forest', label: 'Forest', color: '#1E6B45' },
  { id: 'burgundy', label: 'Burgundy', color: '#7A2E3A' },
];

