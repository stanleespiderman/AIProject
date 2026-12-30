export type TallyMood = "ready" | "work" | "rest" | "win";

const CHALK = "#f1eadb";
const SHADE = "#cfc5b0";
const TAPE = "#e2552b";
const INK = "#17181a";

/**
 * Tally, WhatNxt's coach: a worn stick of gym chalk with taped wrists. Original artwork, drawn here.
 * Decorative: whatever he says is rendered as text next to him.
 */
export function Tally({ mood, className = "" }: { mood: TallyMood; className?: string }) {
  const armsUp = mood === "win";
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* legs */}
      <g stroke={CHALK} strokeWidth="7">
        <path d={mood === "work" ? "M50 112 L40 128 L46 141" : "M50 112 V141"} />
        <path d={mood === "work" ? "M70 112 L82 124 L78 141" : "M70 112 V141"} />
      </g>
      <path d="M36 143h14M72 143h14" stroke={TAPE} strokeWidth="8" />

      {/* far arm */}
      <path d={armsUp ? "M38 74 L18 54 L22 30" : mood === "rest" ? "M38 76 L24 92 L38 106" : "M38 76 L20 88 L26 104"} stroke={SHADE} strokeWidth="8" />
      <path d={armsUp ? "M20 43 L22 35" : mood === "rest" ? "M29 97 L35 103" : "M22 93 L25 101"} stroke={TAPE} strokeWidth="9" />

      {/* body: a chalk stick, snapped at an angle on top */}
      <path d="M36 40 L48 25 L61 31 L84 14 L86 108 Q86 116 78 116 H44 Q36 116 36 108Z" fill={CHALK} />
      <path d="M75 21 L84 14 L86 108 Q86 116 78 116 H71 Q77 112 76 104Z" fill={SHADE} />
      <path d="M43 94l7 5M44 103l4 3M66 37l5-3" stroke={SHADE} strokeWidth="2.5" />

      {/* face */}
      {mood === "rest" ? (
        <path d="M45 62q4 4 9 0M63 62q4 4 9 0" stroke={INK} strokeWidth="3.5" />
      ) : (
        <>
          <ellipse cx="50" cy="62" rx="4" ry="5.5" fill={INK} />
          <ellipse cx="67" cy="62" rx="4" ry="5.5" fill={INK} />
        </>
      )}
      <path d={mood === "rest" ? "M43 53h11M63 53h11" : "M42 50l13 4M75 49l-13 5"} stroke={INK} strokeWidth="5" />
      {mood === "rest" ? (
        <ellipse cx="59" cy="79" rx="5" ry="4" fill={INK} />
      ) : mood === "ready" ? (
        <path d="M49 77q10 7 20-1" stroke={INK} strokeWidth="4" />
      ) : (
        <>
          <path d="M47 73h24q-1 16-12 16T47 73Z" fill={INK} />
          <path d="M52 84q7-4 14 0-3 5-7 5t-7-5Z" fill={TAPE} />
        </>
      )}

      {/* near arm, holding a nub of chalk while he marks the wall */}
      <path d={armsUp ? "M84 74 L102 54 L98 30" : mood === "work" ? "M84 74 L102 66 L104 42" : mood === "rest" ? "M84 76 L98 92 L84 106" : "M84 76 L103 86 L92 98"} stroke={CHALK} strokeWidth="8" />
      <path d={armsUp ? "M100 43 L98 35" : mood === "work" ? "M103 55 L104 47" : mood === "rest" ? "M93 97 L87 103" : "M100 89 L95 95"} stroke={TAPE} strokeWidth="9" />
      {mood === "work" && <path d="M104 35 L108 22" stroke={CHALK} strokeWidth="6" />}
    </svg>
  );
}
