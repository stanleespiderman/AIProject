import { TARGETS, type Target } from "@/lib/workout";

/**
 * A chalk figure from the front and the back. Tapping a muscle picks it.
 * Only a shortcut for the labelled buttons under it, so it stays out of the accessibility tree.
 * Each path is the right half of the body, with x = 0 on the spine; the left half is its mirror.
 */
const FRONT: [Target, string][] = [
  ["shoulders", "M15 39C25 36 34 42 35 53C35 59 33 62 31 64C29 55 24 48 15 44Z"],
  ["chest", "M1 44L14 46C23 50 27 57 27 65C21 73 10 74 1 70Z"],
  ["biceps", "M31 67C35 64 38 69 39 77C40 87 39 93 36 97C32 94 29 86 29 78C29 73 30 69 31 67Z"],
  ["core", "M1 74C9 78 19 77 25 72C24 84 21 94 22 105C17 113 8 121 1 124Z"],
  ["legs", "M2 128C10 124 19 116 24 109C30 120 31 138 29 154C27 168 24 176 21 181L10 181C6 167 2 147 2 128Z"],
  ["legs", "M10 190L21 190C26 202 23 220 18 234L12 234C8 218 7 202 10 190Z"],
];
const BACK: [Target, string][] = [
  ["shoulders", FRONT[0][1]],
  ["back", "M1 40L6 41L14 46C23 49 28 57 28 66C27 80 22 90 19 99L1 103Z"],
  ["triceps", FRONT[2][1]],
  ["glutes", "M1 107C10 103 19 103 23 107C30 116 30 126 27 134C19 141 8 140 1 135Z"],
  ["legs", "M3 140C10 144 20 143 28 138C30 153 27 168 22 181L10 181C6 169 3 153 3 140Z"],
  ["legs", FRONT[5][1]],
];
const REST = [
  "M0 1C7 1 10 6 10 13C10 20 6 26 0 27Z",
  "M0 28L5.5 25.5L6 33C9 36 14 37 17 38.5L13 43L0 43Z",
  "M37 100C42 99 44 107 45 116C46 124 46 129 44 133L39 133C36 123 34 111 35 101Z",
  "M39 136L45 136C47 142 46 148 43 151C39 149 38 142 39 136Z",
  "M11 237L19 237L25 244L11 244Z",
];

interface BodyMapProps {
  chosen: Target[];
  /** Muscles that can't be picked right now. */
  blocked: (id: Target) => boolean;
  onToggle: (id: Target) => void;
  className?: string;
}

export function BodyMap({ chosen, blocked, onToggle, className = "" }: BodyMapProps) {
  const figure = (parts: [Target, string][], x: number) => (
    <g transform={`translate(${x} 0)`}>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          {REST.map((d) => (
            <path key={d} d={d} className="fill-chalk/10" />
          ))}
          {parts.map(([id, d]) => {
            const on = chosen.includes(id);
            const off = !on && blocked(id);
            return (
              <path
                key={d}
                d={d}
                data-muscle={id}
                strokeWidth={1.2}
                strokeLinejoin="round"
                onClick={off ? undefined : () => onToggle(id)}
                className={`transition-colors ${
                  on ? "fill-tape stroke-tape" : off ? "fill-chalk/5 stroke-chalk/20" : "fill-chalk/20 stroke-chalk/60 hover:fill-chalk/40"
                } ${off ? "" : "cursor-pointer"}`}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 220 248" className={className} aria-hidden="true">
      {figure(FRONT, 52)}
      {figure(BACK, 168)}
    </svg>
  );
}

export const targetLabel = (id: Target) => TARGETS.find((t) => t.id === id)?.label ?? id;
