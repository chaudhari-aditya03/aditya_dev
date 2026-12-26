/** Social links, skills, experience, and education seed documents. */

export const SEED_SOCIAL_LINKS: Record<string, unknown>[] = [
  {
    seedKey: "social:github",
    platform: "github",
    label: "GitHub",
    url: null,
    iconKey: null,
    visible: false,
    order: 0,
    needsReview: true,
  },
  {
    seedKey: "social:linkedin",
    platform: "linkedin",
    label: "LinkedIn",
    url: null,
    iconKey: null,
    visible: false,
    order: 1,
    needsReview: true,
  },
];

interface SkillSpec {
  slug: string;
  name: string;
  categorySlug: string;
  description: string;
}

const SKILL_SPECS: SkillSpec[] = [
  {
    slug: "javascript",
    name: "JavaScript",
    categorySlug: "frontend",
    description: "Language for interactive web interfaces and shared application logic.",
  },
  {
    slug: "typescript",
    name: "TypeScript",
    categorySlug: "frontend",
    description: "Typed JavaScript used to keep application and API contracts explicit.",
  },
  {
    slug: "react",
    name: "React",
    categorySlug: "frontend",
    description: "Component library for building maintainable user interfaces.",
  },
  {
    slug: "nextjs",
    name: "Next.js",
    categorySlug: "frontend",
    description: "Full-stack React framework for routing, rendering, and server logic.",
  },
  {
    slug: "tailwind-css",
    name: "Tailwind CSS",
    categorySlug: "frontend",
    description: "Utility-first styling approach for consistent design tokens and layouts.",
  },
  {
    slug: "java",
    name: "Java",
    categorySlug: "backend",
    description: "Object-oriented language used for backend services and application logic.",
  },
  {
    slug: "spring-boot",
    name: "Spring Boot",
    categorySlug: "backend",
    description: "Java framework for building production-ready REST APIs and services.",
  },
  {
    slug: "nodejs",
    name: "Node.js",
    categorySlug: "backend",
    description: "JavaScript runtime for server-side tooling and web services.",
  },
  {
    slug: "express",
    name: "Express",
    categorySlug: "backend",
    description: "Minimal Node.js web framework for APIs and HTTP middleware.",
  },
  {
    slug: "mongodb",
    name: "MongoDB",
    categorySlug: "database",
    description: "Document database used for flexible application data models.",
  },
  {
    slug: "mysql",
    name: "MySQL",
    categorySlug: "database",
    description: "Relational database for structured schemas and SQL queries.",
  },
  {
    slug: "postgresql",
    name: "PostgreSQL",
    categorySlug: "database",
    description: "Relational database with strong SQL support and extensibility.",
  },
  {
    slug: "react-native",
    name: "React Native",
    categorySlug: "mobile",
    description: "Framework for building native mobile apps with React and TypeScript.",
  },
  {
    slug: "git",
    name: "Git",
    categorySlug: "tools",
    description: "Distributed version control used for branching and collaboration.",
  },
  {
    slug: "docker",
    name: "Docker",
    categorySlug: "tools",
    description: "Container platform for reproducible local and deployment environments.",
  },
  {
    slug: "linux",
    name: "Linux",
    categorySlug: "tools",
    description: "Operating system and command-line environment for development workflows.",
  },
  {
    slug: "aws",
    name: "AWS",
    categorySlug: "tools",
    description: "Cloud platform covering compute, storage, and managed services.",
  },
  {
    slug: "ai-assisted-development",
    name: "AI-assisted development",
    categorySlug: "ai",
    description:
      "Using AI assistants for exploration, drafting, and code review with human verification.",
  },
];

export const SEED_SKILLS: Record<string, unknown>[] = SKILL_SPECS.map((skill, index) => ({
  seedKey: `skill:${skill.slug}`,
  slug: skill.slug,
  name: skill.name,
  categorySlug: skill.categorySlug,
  description: skill.description,
  usageNote: null,
  iconKey: null,
  isCore: false,
  visible: true,
  order: index,
  needsReview: true,
}));

export const SEED_EXPERIENCE: Record<string, unknown>[] = [
  {
    seedKey: "experience:akarvi-labs",
    company: "Akarvi Labs Pvt. Ltd.",
    companyUrl: "https://akarvi.com",
    role: "Junior Software Developer",
    employmentType: null,
    location: null,
    startDate: null,
    endDate: null,
    isCurrent: true,
    summary: "Junior Software Developer at Akarvi Labs.",
    description: null,
    skills: [],
    achievements: [],
    visible: true,
    order: 0,
    needsReview: true,
  },
];

export const SEED_EDUCATION: Record<string, unknown>[] = [
  {
    seedKey: "education:msc-computer-science",
    institution: null,
    institutionUrl: null,
    degree: "M.Sc. Computer Science",
    field: null,
    location: null,
    startDate: null,
    endDate: null,
    isCurrent: false,
    description: null,
    highlights: [],
    visible: true,
    order: 0,
    needsReview: true,
  },
];
