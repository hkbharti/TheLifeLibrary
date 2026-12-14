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
  { name: 'Languages', items: ['Java (primary)', 'SQL', 'Python', 'Bash'] },
  { name: 'Frameworks and APIs', items: ['Spring Boot', 'JUnit', 'REST API development'] },
  { name: 'Developer tools', items: ['Git', 'Jenkins', 'Docker', 'Linux', 'CI/CD pipelines'] },
  { name: 'Databases', items: ['MySQL', 'Oracle Database', 'DBMS concepts'] },
  { name: 'AI and ML concepts', items: ['Generative AI', 'Large language models', 'NLP', 'ML models'] },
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
