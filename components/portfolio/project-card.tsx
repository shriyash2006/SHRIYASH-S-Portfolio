import { Project } from "@/types";
import Image from "next/image";
import { Cover } from "./cover";
export function ProjectCard({
  project: p,
}: {
  project: Project;
  layout?: string;
}) {
  return (
    <a href={"/projects/" + p.slug} className="tile">
      {p.image?.startsWith("/projects/") ? (
        <Image
          src={p.image}
          alt=""
          width={800}
          height={400}
          className="w-full aspect-[2/1] object-cover"
        />
      ) : (
        <Cover name={p.title} />
      )}
      <div className="p-6">
        <small>{p.category}</small>
        <h3>{p.title} ↗</h3>
        <p>{p.subtitle}</p>
      </div>
    </a>
  );
}
