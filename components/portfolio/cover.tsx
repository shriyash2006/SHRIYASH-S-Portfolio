import { BuildLogo } from "./build-logo";
import {
  Keyboard,
  ChartColumn,
  Map,
  Hand,
  CodeXml,
  AudioLines,
  Shield,
  Brain,
  BookOpen,
} from "lucide-react";
export function Cover({ name }: { name: string }) {
  const Icon = /haptic|type/i.test(name)
    ? Keyboard
    : /analytics/i.test(name)
      ? ChartColumn
      : /travel/i.test(name)
        ? Map
        : /gesture/i.test(name)
          ? Hand
          : /ear|audio/i.test(name)
            ? AudioLines
            : /safe/i.test(name)
              ? Shield
              : /ai.buddy/i.test(name)
                ? Brain
                : /recovery/i.test(name)
                  ? BookOpen
                  : CodeXml;
  const hue = Array.from(name).reduce(
    (v, c) => (v * 31 + c.charCodeAt(0)) % 360,
    0,
  );
  return (
    <div
      aria-hidden
      className="cover"
      style={{ backgroundColor: "hsl(" + hue + " 68% 48%)" }}
    >
      <BuildLogo name={name} fallback={<Icon size={68} strokeWidth={1.3} />} />
    </div>
  );
}
