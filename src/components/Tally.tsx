"use client";

import { useState, type CSSProperties } from "react";

/** Rows of public/tally/sprites.webp, top to bottom. Keep in step with scripts/build-tally-sprites.mjs. */
const SHEET = [
  { name: "idle", ms: 1100 },
  { name: "run", ms: 560 },
  { name: "mark", ms: 720 },
  { name: "strike", ms: 1000 },
  { name: "rest", ms: 1300 },
  { name: "smash", ms: 640 },
  { name: "cheer", ms: 760 },
] as const;
const FRAMES = 8;

export type TallyAnimation = (typeof SHEET)[number]["name"];

interface TallyProps {
  /** Played in order, once each; the last one loops. Change `key` to start over. */
  play: [TallyAnimation, ...TallyAnimation[]] | TallyAnimation[];
  /** Mirror his run, for running left. */
  runLeft?: boolean;
  /** Sets the size. The sprite is square with headroom for jumps. */
  className?: string;
}

/**
 * Tally, WhatNxt's coach: a worn stick of gym chalk with taped wrists. Original artwork.
 * Decorative: whatever he says is rendered as text next to him.
 */
export function Tally({ play, runLeft = false, className = "" }: TallyProps) {
  const [step, setStep] = useState(0);
  const index = Math.min(step, play.length - 1);
  const last = index === play.length - 1;
  const row = SHEET.findIndex((a) => a.name === play[index]);
  const style: CSSProperties = {
    backgroundImage: "url(/tally/sprites.webp)",
    backgroundSize: `${FRAMES * 100}% ${SHEET.length * 100}%`,
    backgroundPositionY: `${(row / (SHEET.length - 1)) * 100}%`,
    animation: last
      ? `tally-loop ${SHEET[row].ms}ms steps(${FRAMES}) infinite`
      : `tally ${SHEET[row].ms}ms steps(${FRAMES}, jump-none) both`,
    transform: runLeft && play[index] === "run" ? "scaleX(-1)" : undefined,
  };
  return <span key={index} aria-hidden="true" data-tally={play[index]} className={`block ${className}`} style={style} onAnimationEnd={() => setStep(index + 1)} />;
}
