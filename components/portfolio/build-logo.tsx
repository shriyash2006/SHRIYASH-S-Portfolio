const paths = {
  leetcodesolutions: (
    <>
      <path
        d="M60 9 28 41Q19 50 28 59L41 72Q50 81 60 72L68 64"
        stroke="#ffbd42"
      />
      <path d="M30 39 41 28Q51 18 61 28L69 36" />
      <path className="solution-bar" d="M48 50H79" />
    </>
  ),
  haptictype: (
    <>
      <g className="keycap">
        <rect x="24" y="18" width="48" height="48" rx="13" />
        <path d="M40 32V52M56 32V52M40 42H56" />
      </g>
      <path d="M29 73Q48 80 67 73" />
      <path className="vibration" d="M13 33Q8 42 13 51M83 33Q88 42 83 51" />
    </>
  ),
  codesync: (
    <>
      <path d="m39 36-12 12 12 12m18-24 12 12-12 12" strokeWidth="5" />
      <g className="sync-arrows">
        <path d="M14 40A35 35 0 0 1 74 25L74 10M74 25H59" />
        <path d="M82 56A35 35 0 0 1 22 71V86M22 71H37" />
      </g>
    </>
  ),
};
export function BuildLogo({
  name,
  fallback,
}: {
  name: string;
  fallback: React.ReactNode;
}) {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!Object.hasOwn(paths, key)) return fallback;
  return (
    <svg
      className="build-logo"
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[key as keyof typeof paths]}
    </svg>
  );
}
