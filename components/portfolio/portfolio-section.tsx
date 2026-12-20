"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Cover } from "./cover";
import { siteConfig, socialLinks } from "@/lib/site-config";
import { projects } from "@/content/projects";
import { ProjectCard } from "./project-card";

type Repo = {
  name: string;
  language: string | null;
  description: string | null;
  pushed_at: string;
};
type Activity = {
  repos: Repo[] | null;
  links: { url: string; provider: string }[];
};
export function PortfolioSection({ archive = false }: { archive?: boolean }) {
  const [data, set] = useState<Activity>();
  const [limit, show] = useState(archive ? 9 : 3);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch("/api/activity", {
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        set(await response.json());
      } catch {
        if (!controller.signal.aborted) set({ repos: null, links: [] });
      }
    }
    refresh();
    const timer = setInterval(refresh, 900000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);
  return (
    <section id="portfolio" className="work">
      <div className="flex flex-wrap gap-4 items-center justify-between mb-7">
        <h2>
          Latest builds<span>.</span>
        </h2>
        <a href={siteConfig.github + "?tab=repositories"}>GitHub ↗</a>
      </div>
      {!data ? (
        <p role="status">Loading projects…</p>
      ) : data.repos?.length ? (
        <>
          <div className="builds">
            {data.repos.slice(0, limit).map((r) => (
              <a
                className="tile"
                key={r.name}
                href={siteConfig.github + "/" + r.name}
              >
                <Cover name={r.name} />
                <div className="p-6">
                  <small>
                    {r.language || "GitHub"} · {r.pushed_at.slice(0, 10)}
                  </small>
                  <h3>
                    <ArrowUpRight className="float-right" />
                    {r.name.replace(/[-_]+/g, " ")}
                  </h3>
                  <p>{r.description}</p>
                </div>
              </a>
            ))}
          </div>
          {limit < data.repos.length && (
            <button className="pill mt-6" onClick={() => show(limit + 6)}>
              Show more builds
            </button>
          )}
        </>
      ) : (
        <p>
          Recent builds are unavailable here.{" "}
          <a className="underline" href={siteConfig.github}>
            Visit GitHub
          </a>
        </p>
      )}
      <div className="flex flex-wrap gap-5 my-8 text-sm">
        {socialLinks.map((s) => (
          <a key={s.name} href={s.url}>
            {s.name} ↗
          </a>
        ))}
        {data?.links
          .filter((l) => !socialLinks.some((s) => s.url === l.url))
          .map((l) => (
            <a key={l.url} href={l.url}>
              {l.provider} ↗
            </a>
          ))}
      </div>
      {!archive && (
        <>
          <div className="flex justify-between items-center flex-wrap gap-4 mt-20 mb-7">
            <h2>
              Case studies<span>.</span>
            </h2>
            <Link href="/projects">View archive ↗</Link>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {projects.slice(0, 2).map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
