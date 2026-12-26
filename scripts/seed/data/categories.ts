import type { CategoryKind } from "../../../src/models/category";

export interface CategorySeedDoc {
  seedKey: string;
  kind: CategoryKind;
  name: string;
  slug: string;
  description: string;
  iconKey: string;
  order: number;
  isVisible: boolean;
  [key: string]: unknown;
}

interface CategorySpec {
  kind: CategoryKind;
  items: Array<[slug: string, name: string, description: string, iconKey: string]>;
}

const SPECS: CategorySpec[] = [
  {
    kind: "project",
    items: [
      [
        "full-stack",
        "Full Stack",
        "End-to-end product builds spanning interface, API, and data.",
        "layers",
      ],
      [
        "frontend",
        "Frontend",
        "Interface engineering, interaction design, and design systems.",
        "layout",
      ],
      [
        "backend",
        "Backend",
        "APIs, services, persistence, and server-side architecture.",
        "server",
      ],
      [
        "mobile",
        "Mobile",
        "Cross-platform mobile experiences and mobile-first flows.",
        "smartphone",
      ],
      [
        "ai-experimental",
        "AI / Experimental",
        "AI-assisted tools and exploratory product ideas.",
        "sparkles",
      ],
    ],
  },
  {
    kind: "article",
    items: [
      [
        "development-journey",
        "Development Journey",
        "Notes on learning, building, and growing as a developer.",
        "book-open",
      ],
      [
        "technical-articles",
        "Technical Articles",
        "Deep dives into implementation patterns and tooling.",
        "file-text",
      ],
      [
        "lessons-learned",
        "Lessons Learned",
        "Practical takeaways from projects and debugging sessions.",
        "check-circle",
      ],
      [
        "project-development",
        "Project Development",
        "How individual products are scoped, built, and refined.",
        "boxes",
      ],
      [
        "career-growth",
        "Career Growth",
        "Reflections on craft, collaboration, and career direction.",
        "rocket",
      ],
      [
        "experiments",
        "Experiments",
        "Short write-ups tied to Lab experiments and prototypes.",
        "zap",
      ],
    ],
  },
  {
    kind: "learning",
    items: [
      [
        "java",
        "Java Development",
        "Core Java, backend fundamentals, and language practice.",
        "code",
      ],
      [
        "spring-boot",
        "Spring Boot",
        "REST APIs, services, and production-minded Java development.",
        "server",
      ],
      [
        "mern-stack",
        "MERN Stack",
        "MongoDB, Express, React, and Node.js full-stack work.",
        "layers",
      ],
      [
        "nextjs",
        "Next.js",
        "App Router, rendering models, and full-stack React patterns.",
        "layout",
      ],
      [
        "react-native",
        "React Native",
        "Mobile layouts, navigation, and cross-platform fundamentals.",
        "smartphone",
      ],
      [
        "git-github",
        "Git and GitHub",
        "Version control workflows, reviews, and collaboration.",
        "git-branch",
      ],
      [
        "docker-devops",
        "Docker and DevOps",
        "Containers, deployment basics, and operational habits.",
        "container",
      ],
      [
        "system-design",
        "System Design",
        "Architecture building blocks, trade-offs, and scalability.",
        "workflow",
      ],
      [
        "ai-development",
        "AI Development",
        "Using AI tools responsibly in a development workflow.",
        "brain",
      ],
    ],
  },
  {
    kind: "skill",
    items: [
      ["frontend", "Frontend", "Interface technologies used in web experiences.", "layout"],
      ["backend", "Backend", "Server-side languages and application frameworks.", "server"],
      ["database", "Database", "Data stores and persistence technologies.", "database"],
      ["mobile", "Mobile", "Mobile application development.", "smartphone"],
      [
        "tools",
        "Tools",
        "Version control, containers, operating systems, and cloud platforms.",
        "wrench",
      ],
      ["ai", "AI / Other", "AI-assisted development tools and practices.", "brain"],
    ],
  },
  {
    kind: "experiment",
    items: [
      ["ui", "UI", "Interface details and layout explorations.", "layout"],
      ["animation", "Animation", "Motion, easing, and interaction timing studies.", "activity"],
      ["utility", "Utility", "Small tools that solve a focused developer problem.", "wrench"],
      ["mini-project", "Mini Project", "Compact builds that test a single idea.", "rocket"],
      ["prototype", "Prototype", "Rough explorations used to validate a direction.", "pen-tool"],
    ],
  },
  {
    kind: "activity",
    items: [
      ["project", "Project", "Project milestones and releases.", "boxes"],
      ["experiment", "Experiment", "Lab experiments and prototypes.", "zap"],
      ["article", "Article", "Journal entries and technical writing.", "file-text"],
      ["learning", "Learning", "Learning notes and study milestones.", "book-open"],
      ["open-source", "Open Source", "Open-source contributions and collaboration.", "git-branch"],
      ["milestone", "Milestone", "Personal and professional milestones.", "award"],
    ],
  },
  {
    kind: "collaboration",
    items: [
      [
        "student-project",
        "Student Project",
        "Learning-focused builds with students and early developers.",
        "graduation-cap",
      ],
      [
        "open-source",
        "Open Source",
        "Contributions to shared tools and public learning resources.",
        "git-branch",
      ],
      ["hackathon", "Hackathon", "Time-boxed experiments built with a small team.", "rocket"],
      [
        "technical-discussion",
        "Technical Discussion",
        "Architecture reviews and problem-solving conversations.",
        "message-square",
      ],
      [
        "startup-idea",
        "Startup Idea",
        "Early product explorations with a practical focus.",
        "sparkles",
      ],
      [
        "learning-group",
        "Learning Group",
        "Peer study groups and shared learning accountability.",
        "users",
      ],
    ],
  },
];

export const SEED_CATEGORIES: CategorySeedDoc[] = SPECS.flatMap((spec) =>
  spec.items.map(([slug, name, description, iconKey], index) => ({
    seedKey: `category:${spec.kind}:${slug}`,
    kind: spec.kind,
    name,
    slug,
    description,
    iconKey,
    order: index,
    isVisible: true,
  })),
);
