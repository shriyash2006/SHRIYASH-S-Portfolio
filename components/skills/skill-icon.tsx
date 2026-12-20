import Image from "next/image";
import {
  Database,
  Network,
  BrainCircuit,
  Languages,
  Bot,
  Workflow,
  Zap,
  Terminal,
  ChartColumn,
  Blocks,
  Repeat2,
  Bug,
  GitBranch,
  BookOpen,
  Boxes,
  type LucideIcon,
} from "lucide-react";

const brands: Record<string, string> = {
  Python: "python",
  "C++": "c-plusplus",
  Java: "java",
  TypeScript: "typescript",
  JavaScript: "javascript",
  HTML5: "html-5",
  CSS3: "css-3",
  "React.js": "react",
  "Next.js (App Router)": "nextjs-icon",
  "Tailwind CSS": "tailwindcss-icon",
  "Node.js": "nodejs-icon",
  FastAPI: "fastapi-icon",
  Django: "django-icon",
  PostgreSQL: "postgresql",
  Supabase: "supabase-icon",
  Redis: "redis",
  MongoDB: "mongodb-icon",
  MySQL: "mysql-icon",
  AWS: "aws",
  "Google Cloud Platform": "google-cloud",
  "Vertex AI": "vertexai",
  Git: "git-icon",
  GitHub: "github-icon",
  Docker: "docker-icon",
  "n8n Automation": "n8n-icon",
  Postman: "postman-icon",
  Jupyter: "jupyter",
  Vercel: "vercel-icon",
  "Linux / Shell": "linux-tux",
};
const concepts: Record<string, LucideIcon> = {
  SQL: Database,
  "REST APIs": Network,
  "Machine Learning": BrainCircuit,
  "Natural Language Processing (NLP)": Languages,
  "LLM Applications": Bot,
  "RAG Pipelines": Workflow,
  "AI Automation": Zap,
  "Prompt Engineering": Terminal,
  "Data Science": ChartColumn,
  "System Design": Blocks,
  "Agile Development": Repeat2,
  "Test & Debugging": Bug,
  "Version Control": GitBranch,
  "API Documentation": BookOpen,
  Microservices: Boxes,
};
export function SkillIcon({ name }: { name: string }) {
  const brand = brands[name];
  const Icon = concepts[name] ?? Blocks;
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center w-5 h-5 transition-transform group-hover:scale-110"
    >
      {brand ? (
        <Image
          unoptimized
          alt=""
          src={"/stack/" + brand + ".svg"}
          width={20}
          height={20}
          className={
            "object-contain h-5 w-5 rounded-none " +
            ([
              "aws",
              "github-icon",
              "vercel-icon",
              "nextjs-icon",
              "django-icon",
            ].includes(brand)
              ? "dark:brightness-0 dark:invert"
              : "")
          }
        />
      ) : (
        <Icon size={17} strokeWidth={1.65} className="text-muted-foreground" />
      )}
    </span>
  );
}
