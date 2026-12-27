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
  subtitle: 'Java Backend Software Engineer · Spring Boot, PostgreSQL & CI/CD',
  summary:
    'Java Backend Software Engineer with 2+ years at Tata Consultancy Services maintaining 99% production reliability across banking services, cutting manual deployment effort by 40%, and accelerating releases by 30% via Bash, Jenkins, and Docker CI/CD. Builds Java 21, Spring Boot, PostgreSQL, and Next.js production systems.',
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
    slug: 'personal-knowledge-hub',
    href: '/projects/personal-knowledge-hub',
    name: 'TheLifeLibrary',
    stack: ['Java 21', 'Spring Boot', 'Spring Security (OIDC)', 'JDBC', 'PostgreSQL', 'Flyway', 'Docker', 'Next.js'],
    repoUrl: 'https://github.com/hkbharti/TheLifeLibrary',
    demoUrl: 'https://thelifelibrary-web.onrender.com',
    bullets: [
      'Built a live portfolio and knowledge vault with 59+ Spring Boot REST endpoints and 23 Flyway migrations.',
      'Prevented draft leaks via Auth0 OIDC and SQL-level RBAC; accelerated search with 7 PostgreSQL GIN indexes.',
      'Automated releases via 3-container Docker smoke tests in GitHub Actions and Jenkins deploying to GHCR and Render.',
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
      'Built a Java 21 engine and Spring Boot REST API benchmarking 6 OS scheduling policies up to 1,000 processes.',
      'Modeled preemption, Round Robin quanta, and context-switch cost with turnaround metrics and Gantt trace replay.',
    ],
  },
  {
    slug: 'vehicle-tracking-deep-learning',
    href: '/projects/vehicle-tracking-deep-learning',
    name: 'Vehicle Detection & Counting (YOLO + DeepSORT)',
    stack: ['Python', 'Deep Learning', 'YOLO', 'DeepSORT', 'Computer Vision'],
    repoUrl: 'https://github.com/hkbharti/vehicle_tracking_model',
    bullets: [
      'Prevented duplicate vehicle counts across occlusions by pairing YOLO detection with DeepSORT persistent ID tracking.',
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
  { name: 'Languages', items: ['Java 21', 'SQL', 'Bash', 'Python', 'TypeScript', 'JavaScript'] },
  { name: 'Backend', items: ['Spring Boot', 'Spring Security (OAuth2/OIDC)', 'REST APIs', 'JDBC', 'JUnit 5', 'Maven'] },
  { name: 'Databases', items: ['PostgreSQL', 'MySQL', 'Oracle Database', 'Flyway'] },
  { name: 'DevOps & Tools', items: ['Docker', 'Jenkins', 'GitHub Actions', 'Git', 'Linux', 'CI/CD'] },
  { name: 'Web & ML', items: ['Next.js', 'React', 'HTML/CSS', 'YOLO', 'DeepSORT'] },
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
