export const profileLinks = {
  email: 'hrishikesh.bharti.dev@gmail.com',
  phone: '+91-7209739906',
  github: 'https://github.com/hkbharti',
  linkedin: 'https://www.linkedin.com/in/rishikesh-bharti',
  website: 'https://thelifelibrary-web.onrender.com',
} as const;

export const resumeHeadline = {
  name: 'Hrishikesh Bharti',
  title: 'Software Engineer',
  subtitle: 'Java Backend Software Engineer · Spring Boot, PostgreSQL & Production ML/RAG',
  summary:
    'Java Backend Software Engineer with 2+ years at Tata Consultancy Services maintaining 99% production reliability across banking services, cutting manual deployment effort by 40%, and accelerating releases by 30% via Bash, Jenkins, and Docker CI/CD. Builds Java 21, Spring Boot, PostgreSQL, and production ML/RAG systems.',
} as const;

export const cpuVisualizer = {
  href: '/projects/cpu-scheduling-visualizer',
  name: 'CPU Scheduling Algorithms Visualizer v2',
  dates: 'Java 21 · Spring Boot · REST API',
  summary:
    'Java 21 engine and Spring Boot REST API benchmarking 6 OS scheduling policies up to 1,000 processes with preemption, Round Robin quanta, context-switch cost, and Gantt trace replay.',
  stack: ['Java 21', 'Spring Boot', 'REST API', 'Maven', 'Docker', 'Jenkins', 'Spring Boot Actuator'],
  algorithms: [
    { name: 'First Come, First Served (FCFS)', description: 'Runs processes in arrival order.' },
    { name: 'Shortest Job First (SJF)', description: 'Selects the waiting process with the shortest burst time.' },
    { name: 'Shortest Remaining Time (SRT)', description: 'Preempts the running process when a shorter remaining burst arrives.' },
    { name: 'Round Robin', description: 'Gives each ready process a configurable time quantum before rotating.' },
  ],
};

export type ResumeProject = {
  slug: string;
  href: string;
  name: string;
  stack: string[];
  repoUrl: string;
  demoUrl?: string;
  bullets: string[];
};

export const featuredProjectsResume: ResumeProject[] = [
  {
    slug: 'sentinel-ledger',
    href: '/projects/sentinel-ledger',
    name: 'SentinelLedger — Real-Time Banking Fraud & Compliance AI',
    stack: [
      'Java 21',
      'Spring Boot',
      'ONNX Runtime',
      'Python',
      'LightGBM',
      'TreeSHAP',
      'FastAPI',
      'PostgreSQL (pgvector)',
      'Flyway',
      'Next.js',
    ],
    repoUrl: 'https://github.com/hkbharti/sentinel-ledger',
    demoUrl: 'https://sentinel-ledger-web.onrender.com',
    bullets: [
      'Built Java 21 ONNX API (Virtual Threads): 0.9428 PR-AUC, 94.12% recall at 0.755% FPR, and 18.96 ms P99.',
      'Built pgvector + tsvector Hybrid RAG SAR copilot with TreeSHAP & PSI drift (1.00 MRR vs. 0.9583 vector).',
      'Verified 7.34e-8 Python-to-Java ONNX parity via pytest and JUnit 5 CI gates deployed on Render, Neon, and Docker.',
    ],
  },
  {
    slug: 'personal-knowledge-hub',
    href: '/projects/personal-knowledge-hub',
    name: 'TheLifeLibrary',
    stack: ['Java 21', 'Spring Boot', 'Spring Security (OIDC)', 'JDBC', 'PostgreSQL', 'Flyway', 'Docker', 'Next.js'],
    repoUrl: 'https://github.com/hkbharti/TheLifeLibrary',
    demoUrl: 'https://thelifelibrary-web.onrender.com',
    bullets: [
      'Built a live portfolio and knowledge vault with 59 Spring Boot REST endpoints, 23+ Flyway migrations, and 7 GIN indexes.',
      'Enforced Auth0 OIDC and SQL-level RBAC to prevent draft leaks; automated 3-container Docker smoke tests in CI/CD.',
    ],
  },
  {
    slug: 'cpu-scheduling-visualizer',
    href: '/projects/cpu-scheduling-visualizer',
    name: 'CPU Scheduling Algorithms Visualizer v2',
    stack: ['Java 21', 'Spring Boot', 'REST API', 'Maven', 'Docker', 'Jenkins', 'Spring Boot Actuator'],
    repoUrl: 'https://github.com/hkbharti/cpu_scheduling_algo_visualizer/tree/v2',
    demoUrl: 'https://cpu-scheduling-visualizer-v2.onrender.com',
    bullets: [
      'Built a Java 21 Spring Boot API benchmarking 6 OS policies up to 1,000 processes with Gantt trace replay.',
    ],
  },
];

export const experience = [
  {
    company: 'Tata Consultancy Services',
    role: 'Associate Software Engineer',
    dates: 'Aug 2024 – Present',
    location: 'Gurugram, India',
    highlights: [
      'Maintained 99% production reliability in Java banking services by optimizing backend performance and scale.',
      'Reduced manual deployment effort by 40% by automating Linux release and deployment workflows with Bash.',
      'Accelerated release cycles by 30% by streamlining Jenkins CI/CD build, test, and delivery pipelines.',
      'Sustained zero-downtime releases across QA and DevOps by maintaining Jenkins and Docker CI/CD pipelines.',
      'Enabled compliant long-term bank record retention by building Java and SQL data archival features.',
      'Automated Jenkins test runs and log triage; earned Team of the Year – QA and Delivery Team of the Year.',
    ],
    awards: ['Team of the Year – QA', 'Delivery Team of the Year'],
  },
  {
    company: 'MetaBrix Labs',
    role: 'Software Development Intern',
    dates: 'Nov 2023 – Mar 2024',
    location: 'Hyderabad, India',
    highlights: [
      'Cut test environment setup time by 40% and expanded test coverage by building full-stack web testing tools.',
    ],
  },
];

export const skillGroups = [
  { name: 'Languages', items: ['Java 21', 'SQL', 'Python', 'Bash', 'TypeScript', 'JavaScript'] },
  {
    name: 'Backend & AI/ML',
    items: ['Spring Boot', 'ONNX Runtime', 'LightGBM', 'TreeSHAP', 'Hybrid RAG', 'Spring Security', 'JDBC', 'JUnit 5'],
  },
  { name: 'Databases', items: ['PostgreSQL (pgvector)', 'MySQL', 'Oracle Database', 'Flyway'] },
  { name: 'DevOps & Tools', items: ['Docker', 'Jenkins', 'GitHub Actions', 'Maven', 'Git', 'Linux', 'CI/CD'] },
  { name: 'Web', items: ['Next.js', 'React', 'FastAPI', 'HTML/CSS'] },
];

export const certifications = [
  'Data Structures and Algorithms (Self-Paced)',
  'Natural Language Processing (NLP)',
  'Database Management Systems (DBMS)',
];

export const education = {
  institution: 'Lovely Professional University',
  degree: 'Bachelor of Technology in Computer Science',
  details: '2020 – 2024 · Jalandhar, India · GPA: 7.89/10',
  coursework: 'Relevant coursework: Database Management Systems (DBMS), Machine Learning, and Artificial Intelligence.',
};

export const spokenLanguages = ['English', 'Hindi'];
