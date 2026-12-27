export const profileLinks = {
  email: 'hrishikesh.bharti.dev@gmail.com',
  phone: '+91-7209739906',
  github: 'https://github.com/hkbharti',
  linkedin: 'https://www.linkedin.com/in/rishikesh-bharti',
  website: 'https://thelifelibrary-web.onrender.com',
} as const;

export const cpuVisualizer = {
  href: '/projects/cpu-scheduling-visualizer',
  name: 'CPU Scheduling Algorithms Visualizer',
  dates: 'Mar 2023 – Jun 2023',
  summary: 'An interactive Java visualizer that simulates four CPU scheduling algorithms in real time.',
  stack: ['Java', 'Object-oriented programming', 'Algorithm design'],
  algorithms: [
    { name: 'First Come, First Served (FCFS)', description: 'Runs processes in arrival order.' },
    { name: 'Shortest Job First (SJF)', description: 'Selects the waiting process with the shortest burst time.' },
    { name: 'Shortest Remaining Time (SRT)', description: 'Can preempt the running process when another has less remaining time.' },
    { name: 'Round Robin', description: 'Gives each ready process a time slice before rotating to the next.' },
  ],
};

export const featuredProjectsResume = [
  {
    href: '/projects/personal-knowledge-hub',
    name: 'TheLifeLibrary — Full-Stack Portfolio & Knowledge Hub',
    dates: 'Live Production',
    stack: ['Java 21', 'Spring Boot 4', 'PostgreSQL 16', 'Flyway V1–V23', 'Auth0 OIDC', 'Next.js 16', 'Docker', 'GitHub Actions'],
    summary:
      'Dual-tier public portfolio and private engineering workspace featuring first-party OIDC/CSRF session proxying, transactional row-level locking, optimistic Vault versioning, 7 GIN full-text search indexes, and 3-container smoke-tested GHCR CI/CD.',
  },
  {
    href: cpuVisualizer.href,
    name: cpuVisualizer.name,
    dates: cpuVisualizer.dates,
    stack: cpuVisualizer.stack,
    summary: `${cpuVisualizer.summary} Covers FCFS, SJF, SRT, and Round Robin with live Gantt timelines and turnaround/waiting-time analytics.`,
  },
];

export const experience = [
  {
    company: 'Tata Consultancy Services',
    role: 'Associate Software Engineer',
    dates: 'Aug 2024 – Present',
    location: 'Gurugram, India',
    highlights: [
      'Optimized Java services for performance and scalability, reaching 99% production reliability.',
      'Developed archival features for a client application to improve long-term data retention.',
      'Integrated Jenkins jobs to run tests and verify bug fixes automatically.',
      'Automated deployments with Bash, reducing manual effort by 40%.',
      'Streamlined CI/CD practices, accelerating release cycles by 30%.',
      'Maintained zero-downtime CI/CD pipelines with Jenkins and Docker.',
      'Partnered with QA and DevOps to keep production deployments stable and predictable.',
      'Monitored automation logs and reports to identify and resolve issues early.',
    ],
    awards: ['Team of the Year - QA', 'Delivery Team of the Year'],
  },
  {
    company: 'MetaBrix Labs',
    role: 'Software Development Intern',
    dates: 'Nov 2023 – Mar 2024',
    location: 'Hyderabad, India',
    highlights: [
      'Built full-stack web testing solutions from scratch, reducing environment setup time by 40%.',
      'Expanded automated test coverage to catch more issues before release.',
    ],
  },
];

export const skillGroups = [
  { name: 'Languages', items: ['Java 21 (primary)', 'SQL', 'Python', 'TypeScript', 'Bash'] },
  {
    name: 'Frameworks & Backend',
    items: ['Spring Boot 4', 'Spring Security (OAuth2 / OIDC / JWT)', 'REST APIs', 'JUnit 5', 'Next.js 16 / React 19'],
  },
  {
    name: 'Databases & Search',
    items: ['PostgreSQL 16', 'Flyway Migrations', 'GIN Full-Text Search', 'MySQL', 'Oracle Database', 'DBMS Concepts'],
  },
  { name: 'DevOps & CI/CD', items: ['Docker', 'Jenkins', 'GitHub Actions', 'GHCR', 'Git', 'Linux', 'CI/CD Pipelines'] },
  { name: 'AI & ML Concepts', items: ['Generative AI', 'Large Language Models (LLMs)', 'NLP', 'ML Models'] },
];

export const certifications = [
  'Data Structures and Algorithms (Self-Paced)',
  'Natural Language Processing (NLP)',
  'Database Management Systems (DBMS)',
];

export const education = {
  institution: 'Lovely Professional University',
  degree: 'B.Tech. in Computer Science',
  details: '2020–2024 · Jalandhar, India · GPA 7.89/10',
  coursework: 'Coursework in machine learning, artificial intelligence, and database management systems.',
};

export const spokenLanguages = ['English', 'Hindi'];
