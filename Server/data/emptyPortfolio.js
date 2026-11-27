export function createEmptyPortfolioContent() {
  return {
    theme: {
      primary: '#10a37f',
      primaryHover: '#0d8c6d',
      bgPrimary: '#171717',
      bgSecondary: '#1b1b1b',
      bgCard: '#1e1e1e',
      textPrimary: '#e8e8e8',
      textSecondary: '#a3a3a3',
      borderColor: '#333333',
    },
    identity: {
      fullName: '',
      preferredName: '',
      location: '',
      occupation: '',
      currentStatus: '',
      portfolio: '',
      email: '',
      phone: '',
      github: '',
      linkedin: '',
      profileImage: '',
      resumeUrl: '',
    },
    objective: '',
    about: [],
    sectionCopy: {
      hero: { greetingPrefix: "Hi, I'm", locationPrefix: 'Based in' },
      about: { label: 'About', title: 'About Me' },
      experience: { label: 'Experience', title: "Where I've Worked" },
      education: { label: 'Education', title: 'My Academic Path' },
      certifications: {
        label: 'Certifications',
        title: 'Courses & Credentials',
        description:
          'Certifications representing my continued learning in programming, data structures, problem-solving, and professional aptitude.',
      },
      interests: {
        label: 'Interests',
        title: 'What Drives Me',
        description:
          'The technologies, challenges, and professional values that continuously motivate me to learn, build, and improve.',
      },
      skills: {
        label: 'Skills',
        title: 'Technologies & Expertise',
        description:
          'Technologies, development tools, and professional skills I use to build secure, scalable, and AI-powered software solutions.',
        categoryLabels: {
          languages: 'Programming Languages',
          frontend: 'Frontend Development',
          backend: 'Backend Development',
          cloudStorage: 'Cloud Storage',
          databaseAndStorage: 'Databases',
          machineLearning: 'AI & Machine Learning',
          tools: 'Tools & Platforms',
          developmentPractices: 'Development Practices',
          softSkills: 'Soft Skills',
        },
      },
      projects: {
        label: 'Selected work',
        title: 'Projects built for real-world impact.',
        description:
          'Full-stack platforms, intelligent systems, client products, academic applications, and independent experiments.',
        categoryDescriptions: {
          'Production & Client Projects':
            'Platforms built for real users, organizations, and operational workflows.',
          'Full-Stack & AI Projects':
            'Full-stack, machine-learning, security, and academic applications built to solve practical problems.',
          'Independent Projects':
            'Personal AI products, browser experiences, and developer tools created through independent exploration.',
        },
        defaultCategoryDescription:
          'Selected work across software, technology, and product development.',
      },
      achievements: {
        label: 'Achievements',
        title: 'Milestones & Recognition',
        description:
          'Leadership experiences, competition achievements, and hackathon participation that strengthened my technical, collaborative, and problem-solving abilities.',
        highlightsLabel: 'Key highlights',
      },
      languages: {
        label: 'Languages',
        title: 'Languages I Speak',
        description:
          'Languages I use for everyday conversations, professional communication, collaboration, and technical discussions.',
        proficiencyLabel: 'Proficiency',
      },
      contact: {
        label: 'Contact',
        title: "Let's Work Together",
        description:
          "Have an opportunity, project idea, or technical challenge in mind? Send me a message and I'll be happy to discuss it.",
      },
      projectPage: {
        galleryTitle: 'Project gallery',
        featuresTitle: 'Core features',
        architectureTitle: 'System architecture',
        challengesTitle: 'Challenges & solutions',
        technologyTitle: 'Technology stack',
        outcomesTitle: 'Results & learning',
      },
    },
    education: [],
    experience: [],
    summaryStats: [],
    skills: {
      languages: [],
      frontend: [],
      backend: [],
      databaseAndStorage: [],
      cloudStorage: [],
      machineLearning: [],
      tools: [],
      developmentPractices: [],
      softSkills: [],
    },
    projectDetails: {},
    certifications: [],
    achievementDetails: [],
    languages: [],
    interests: [],
  }
}
