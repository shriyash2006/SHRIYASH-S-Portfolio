import { z } from "zod";
const repo = z.object({
  name: z.string(),
  language: z.string().nullable(),
  description: z.string().nullable(),
  pushed_at: z.string(),
  fork: z.boolean(),
  archived: z.boolean(),
});
async function github(path: string) {
  const result = await fetch(
    "https://api.github.com/users/shriyash2006/" + path,
    { next: { revalidate: 900 }, signal: AbortSignal.timeout(6000) },
  );
  if (!result.ok) throw Error("GitHub unavailable");
  return result.json();
}
export async function GET() {
  const [repos, links] = await Promise.allSettled([
    github("repos?sort=pushed&per_page=100").then((data) =>
      repo
        .array()
        .parse(data)
        .filter(
          (r) =>
            !r.fork &&
            !r.archived &&
            !["shriyash2006", "shriyash-s-portfolio"].includes(
              r.name.toLowerCase(),
            ),
        ),
    ),
    github("social_accounts").then((data) =>
      z
        .object({ provider: z.string(), url: z.string().url() })
        .array()
        .parse(data)
        .filter((s) => s.url.startsWith("https://")),
    ),
  ]);
  return Response.json({
    repos: repos.status === "fulfilled" ? repos.value : null,
    links: links.status === "fulfilled" ? links.value : [],
  });
}
