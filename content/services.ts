import { ServiceItem } from "@/types";

export const services: ServiceItem[] = [
  {
    number: "01",
    title: "Web Development",
    shortDesc: "End-to-end full-stack web applications with modern typography and resilient architecture.",
    longDesc:
      "Crafting performant web experiences using Next.js App Router, React, TypeScript, and Tailwind CSS. Emphasizing semantic markup, accessibility, server components, and responsive, fluid design systems that balance aesthetic restraint with technical rigor.",
    capabilities: [
      "Next.js App Router architecture & Server Components",
      "TypeScript type-safety from database to client",
      "Tailwind CSS design systems & micro-interactions",
      "RESTful API design and third-party integrations",
    ],
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js"],
  },
  {
    number: "02",
    title: "Data & AI",
    shortDesc: "Intelligent pipelines, NLP document summarization, and pragmatic ML modeling.",
    longDesc:
      "Building practical AI solutions that automate complex workflows. From integrating LLM prompt engineering and vector retrieval (RAG) to building document extraction microservices in Python, focusing on deterministic outputs and real-world utility.",
    capabilities: [
      "Natural language extraction & automated summarization",
      "LLM application design & structured output validation",
      "Computer vision & semantic segmentation experimentation",
      "n8n and webhook-based intelligent workflow automation",
    ],
    techStack: ["Python", "FastAPI", "NLP", "Vertex AI", "n8n"],
  },
  {
    number: "03",
    title: "Cloud & Infrastructure",
    shortDesc: "Scalable data stores, containerization, and modern edge deployments.",
    longDesc:
      "Designing robust backend foundations that remain reliable under load. Configuring relational PostgreSQL tables with Row-Level Security, Redis caching layers, Docker containerization, and cloud services across AWS and Google Cloud Platform.",
    capabilities: [
      "PostgreSQL schema modeling & Supabase RLS security",
      "In-memory Redis caching for query optimization",
      "Docker containerization for portable microservices",
      "Edge caching, CI/CD, and Vercel cloud deployments",
    ],
    techStack: ["PostgreSQL", "Supabase", "Redis", "Docker", "AWS", "GCP"],
  },
  {
    number: "04",
    title: "Technical Projects",
    shortDesc: "Hackathon execution, rapid software prototyping, and student developer leadership.",
    longDesc:
      "Taking zero-to-one concepts from technical problem formulation to functional prototypes under compressed timelines. Experienced in leading hackathon operations, coordinating multi-disciplinary teams, and championing developer communities.",
    capabilities: [
      "Hackathon prototyping & competitive technical execution",
      "System design trade-off evaluations & architecture playbooks",
      "Developer workshop instruction & AI literacy leadership",
      "Collaborative open-source contributions & Git workflows",
    ],
    techStack: ["System Design", "Agile Sprints", "Git / GitHub", "Team Leadership"],
  },

  {
    number: "05",
    title: "Forward Deployed Engineer",
    shortDesc: "From customer workflows to working software",
    longDesc: "I start by watching how a team gets a task done. If someone copies data between tools every day, I prototype an integration, try it with the people doing the work, and measure how much time it saves.",
    capabilities: ["Map a workflow with end users", "Connect existing tools through APIs", "Test a pilot and refine it from feedback"],
    techStack: ["Python", "TypeScript", "REST APIs", "SQL"],
  },
  {
    number: "06",
    title: "Agentic AI",
    shortDesc: "AI assistants that use tools and check results",
    longDesc: "I explore how an AI assistant can break a request into steps, look up relevant information, and use tools to complete a task. For actions like sending a message, I design a review step so the user stays in control.",
    capabilities: ["Define tool inputs and outputs", "Retrieve context from documents", "Test how agents recover from failed steps"],
    techStack: ["Python", "LLMs", "Tool calling", "Retrieval"],
  },
  {
    number: "07",
    title: "AWS Global Infrastructure",
    shortDesc: "Regions, Availability Zones and edge delivery",
    longDesc: "I study how to keep an application fast and available as its audience grows. I compare AWS Regions for latency and cost, plan for an Availability Zone outage, and explore which files to cache closer to users.",
    capabilities: ["Compare regional deployment options", "Design for failover across zones", "Plan edge caching for static assets"],
    techStack: ["Amazon EC2", "Amazon S3", "CloudFront", "Route 53"],
  },
];
