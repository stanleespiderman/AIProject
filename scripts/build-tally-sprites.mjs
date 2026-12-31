/**
 * Draws Tally's sprite sheet: public/tally/sprites.webp (original artwork, generated here).
 *   node scripts/build-tally-sprites.mjs            writes the sheet
 *   node scripts/build-tally-sprites.mjs --preview <dir>   also writes a GIF of each animation
 *
 * One row per animation in ANIMATIONS order, FRAMES per row. Each frame is a pose: where the
 * body, hands and feet are. Elbows and knees are solved from that, so limbs keep their length.
 * Keep the order and frame count in step with src/components/Tally.tsx.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const FRAMES = 8;
const CELL = 200; // drawing units
const PX = 360; // rendered pixels per cell
const GROUND = 188;
const C = { chalk: "#f1eadb", shade: "#cbc0a9", deep: "#a99d86", tape: "#e2552b", tapeDark: "#a93815", ink: "#17191a", sweat: "#a9d3e0" };

const f = (n) => Number(n.toFixed(2));
const P = (x, y) => ({ x, y });

/** Elbow/knee position for a limb from a to b. bend: 1 or -1 picks the side. */
function joint(a, b, l1, l2, bend) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.max(Math.hypot(dx, dy), 0.01);
  const reach = Math.min(d, l1 + l2 - 0.01);
  const along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(l1 * l1 - along * along, 0)) * bend;
  const ux = dx / d, uy = dy / d;
  return P(a.x + ux * along - uy * out, a.y + uy * along + ux * out);
}

/** Pull b in so the limb never stretches past its length. */
function clampReach(a, b, max) {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  return d <= max ? b : P(a.x + ((b.x - a.x) / d) * max, a.y + ((b.y - a.y) / d) * max);
}

const mix = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const line = (pts) => "M" + pts.map((p) => `${f(p.x)} ${f(p.y)}`).join("L");
const stroke = (d, color, w) => `<path d="${d}" stroke="${color}" stroke-width="${w}"/>`;

/** A soft, hose-like arm: it curves instead of folding, so a hand close to the body never leaves a sharp elbow. */
function arm(shoulder, target, bend, { far = false, tail = 0 }) {
  const hand = clampReach(shoulder, target, 46);
  const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y;
  const d = Math.max(Math.hypot(dx, dy), 0.01);
  const bulge = Math.min(Math.sqrt(Math.max(46 * 46 - d * d, 0)) * 0.55, 17) * bend;
  const mid = P(shoulder.x + dx * 0.5 - (dy / d) * bulge, shoulder.y + dy * 0.5 + (dx / d) * bulge);
  const on = (t) => mix(mix(shoulder, mid, t), mix(mid, hand, t), t);
  const curve = `M${f(shoulder.x)} ${f(shoulder.y)}Q${f(mid.x)} ${f(mid.y)} ${f(hand.x)} ${f(hand.y)}`;
  const skin = far ? C.shade : C.chalk, tape = far ? C.tapeDark : C.tape, fold = far ? C.tape : C.tapeDark;
  let s = stroke(curve, C.ink, 15) + stroke(curve, skin, 9.6);
  // Loose end of the tape: thin, and tied at the forearm so it never reads as a finger.
  const t1 = on(0.5), t2 = on(0.82), a = (tail * Math.PI) / 180;
  const m = P(t1.x + Math.cos(a) * 7, t1.y + Math.sin(a) * 7 + 1.5), e = P(t1.x + Math.cos(a + 0.3) * 14, t1.y + Math.sin(a + 0.3) * 14);
  s += `<path d="M${f(t1.x)} ${f(t1.y)}Q${f(m.x)} ${f(m.y)} ${f(e.x)} ${f(e.y)}" stroke="${tape}" stroke-width="2.8"/>`;
  s += `<path d="${line([t1, on(0.66), t2])}" stroke="${tape}" stroke-width="11.4" stroke-linecap="butt"/>`;
  const w = on(0.66), nx = -(t2.y - t1.y), ny = t2.x - t1.x, n = Math.hypot(nx, ny) || 1;
  s += stroke(line([P(w.x + (nx / n) * 4.6, w.y + (ny / n) * 4.6), P(w.x - (nx / n) * 4.6, w.y - (ny / n) * 4.6)]), fold, 1.6);
  // A closed fist: knuckles forward, thumb folded across the side facing his body.
  const ang = (Math.atan2(hand.y - mid.y, hand.x - mid.x) * 180) / Math.PI;
  s += `<g transform="translate(${f(hand.x)} ${f(hand.y)}) rotate(${f(ang)}) scale(1 ${bend})"><path d="M-6 -7.5Q3 -10.5 9 -7Q12.5 -4 12 1Q11.5 8 4 8.8Q-4 9.4 -7 6.5Z" fill="${skin}" stroke="${C.ink}" stroke-width="2.8"/><path d="M-3 6.5Q-1 1.2 5.4 2.4" stroke="${C.ink}" stroke-width="2.2"/></g>`;
  return s;
}

function leg(hip, foot, { far = false, tilt = 0, bend = -1 }) {
  const ankle = clampReach(hip, P(foot.x, foot.y - 9), 35);
  const knee = joint(hip, ankle, 17, 18.5, bend);
  const skin = far ? C.shade : C.chalk;
  return (
    stroke(line([hip, knee, ankle]), C.ink, 14) +
    stroke(line([hip, knee, ankle]), skin, 9) +
    `<g transform="translate(${f(ankle.x)} ${f(ankle.y)}) rotate(${tilt})">` +
    `<path d="M-8 -3Q-8 -7 -3 -7H4Q6 -2 13 0Q19 2 18 7H-8Z" fill="${far ? C.tapeDark : C.tape}" stroke="${C.ink}" stroke-width="2.4"/>` +
    `<path d="M-8 7H18" stroke="${skin}" stroke-width="3.4"/><path d="M3 -4.5l4 -1M6 -2l4 -1.4" stroke="${C.chalk}" stroke-width="1.5"/></g>`
  );
}

const MOUTHS = {
  grin: `<path d="M-10 -31Q0 -23 11 -32" stroke="${C.ink}" stroke-width="3.6"/><path d="M11 -34l2.6 3" stroke="${C.ink}" stroke-width="2.6"/>`,
  shout: `<path d="M-13 -37Q0 -34 14 -37Q14 -17 0 -17T-13 -37Z" fill="${C.ink}"/><path d="M-10 -34.6Q0 -32.6 11 -34.6L10 -31Q0 -29.4 -9 -31Z" fill="${C.chalk}"/><path d="M-7 -21Q0 -27 8 -21Q4 -18 0 -18T-7 -21Z" fill="${C.tape}"/>`,
  grit: `<rect x="-11" y="-36" width="23" height="11" rx="3.5" fill="${C.chalk}" stroke="${C.ink}" stroke-width="3"/><path d="M-11 -30.5H12M-4 -36v11M4 -36v11" stroke="${C.ink}" stroke-width="1.8"/>`,
  puff: `<ellipse cx="1" cy="-29" rx="5" ry="6" fill="${C.ink}"/>`,
  sigh: `<ellipse cx="1" cy="-29" rx="3.4" ry="2.8" fill="${C.ink}"/>`,
};

function face({ eyes = "open", mouth = "grin", brow = 0, look = 0, gaze = 0 }) {
  const eye = (x) => {
    if (eyes === "shut") return `<path d="M${x - 5.5} -48q5.5 5 11 0" stroke="${C.ink}" stroke-width="3.2"/>`;
    if (eyes === "happy") return `<path d="M${x - 5.5} -45q5.5 -8 11 0" stroke="${C.ink}" stroke-width="3.6"/>`;
    if (eyes === "half") return `<path d="M${x - 5} -49H${x + 5}Q${x + 5} -42 ${x} -42T${x - 5} -49Z" fill="${C.ink}"/>`;
    return `<ellipse cx="${x}" cy="-48" rx="4.6" ry="6.6" fill="${C.ink}"/><circle cx="${x + 1.6 + gaze}" cy="-50.6" r="1.7" fill="${C.chalk}"/>`;
  };
  // Heavy uneven brows carry most of his expression. brow: + is fierce, - is worried.
  return (
    `<g transform="translate(${look} 0)">${eye(-10)}${eye(10)}` +
    `<path d="M-18 ${f(-59 - brow)}L-4 ${f(-58 + brow)}M18 ${f(-61 - brow)}L5 ${f(-58 + brow)}" stroke="${C.ink}" stroke-width="5.4"/>${MOUTHS[mouth]}</g>`
  );
}

/** Local origin is the bottom centre. A chalk stick with a snapped top and a flat shaded side. */
const BODY =
  `<path d="M-28 -72L-21 -84L-13 -81L-3 -94L6 -88L25 -106L29 -7Q29 1 21 1H-20Q-28 1 -28 -7Z" fill="${C.chalk}" stroke="${C.ink}" stroke-width="3.4"/>` +
  `<path d="M15 -96.5L25 -106L29 -7Q29 1 21 1H12Q19 -4 18.6 -13Z" fill="${C.shade}"/>` +
  `<path d="M-28 -72L-21 -84L-13 -81L-3 -94L6 -88L15 -96.5L15.4 -89L6 -81L-3 -86L-12 -74L-20 -77L-28 -66Z" fill="#fffaf0"/>` +
  `<path d="M-28 -24l6 3l-2 6l-4 1ZM29 -40l-6 3l2 6l4 1Z" fill="${C.ink}"/>` +
  `<path d="M-21 -11l8 4M-14 -14l5 2.4M-23 -36l4 1.6M22 -70l3 6M23 -22l2.6 5M-4 -72l6 -1.6" stroke="${C.deep}" stroke-width="1.8"/>` +
  `<circle cx="-18" cy="-20" r="1.2" fill="${C.deep}"/><circle cx="9" cy="-8" r="1.3" fill="${C.deep}"/><circle cx="-8" cy="-76" r="1.1" fill="${C.deep}"/>`;

const puff = (x, y, r, o = 1) =>
  `<g fill="${C.chalk}" opacity="${o}"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r * 1.1}" cy="${y + r * 0.35}" r="${f(r * 0.65)}"/><circle cx="${x - r}" cy="${y + r * 0.4}" r="${f(r * 0.55)}"/></g>`;
const drop = (x, y) => `<path d="M${x} ${y}q5 7 0 9.5q-5 -2.5 0 -9.5Z" fill="${C.sweat}"/>`;
const dash = (d, w = 3, o = 0.8) => `<path d="${d}" stroke="${C.chalk}" stroke-width="${w}" opacity="${o}"/>`;

function frame(p, seed) {
  const { x = 100, y = 0, lean = 0, sx = 1, sy = 1 } = p;
  const hipY = GROUND - 30 - y;
  const r = (lean * Math.PI) / 180;
  const at = (lx, ly) => P(x + lx * sx * Math.cos(r) - ly * sy * Math.sin(r), hipY + lx * sx * Math.sin(r) + ly * sy * Math.cos(r));
  const foot = (o) => P(x + o[0], GROUND - (o[1] ?? 0));
  const hand = (o) => P(x + o[0], hipY + o[1]);
  const near = arm(at(23, p.front ? -19 : -35), hand(p.R), p.Rb ?? -1, { tail: p.tail ?? 80 });
  // Shadow stays on the floor and shrinks as he leaves it.
  const shade = Math.max(0.35, 1 - y / 70);
  return (
    (p.air ? "" : `<ellipse cx="${x}" cy="${GROUND + 3}" rx="${f(34 * shade)}" ry="${f(4.5 * shade)}" fill="#000" opacity=".35"/>`) +
    `<g filter="url(#boil${seed})" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    (p.back ?? "") +
    leg(at(-12, -3), foot(p.l), { far: true, tilt: p.lt ?? 0, bend: p.lb ?? -1 }) +
    leg(at(12, -3), foot(p.r), { tilt: p.rt ?? 0, bend: p.rb ?? -1 }) +
    // Arms grow out from behind his sides. front: the near arm crosses his body.
    arm(at(-22, -35), hand(p.L), p.Lb ?? 1, { far: true, tail: p.tail ?? 100 }) +
    (p.front ? "" : near) +
    `<g transform="translate(${f(x)} ${f(hipY)}) rotate(${lean}) scale(${sx} ${sy})">${BODY}${face(p)}</g>` +
    (p.front ? near : "") +
    (p.fx ?? "") +
    "</g>"
  );
}

const TAU = Math.PI * 2;
const loop = (fn) => Array.from({ length: FRAMES }, (_, i) => fn(i, (i / FRAMES) * TAU));
const STAND = { l: [-15], r: [13] };

/** The tally mark, drawn down to t (0 to 1). */
const MARK_TOP = P(171, 50), MARK_END = P(166, 150);
const chalkLine = (t, o = 1) => (t > 0 ? dash(line([MARK_TOP, mix(MARK_TOP, MARK_END, t)]), 6.5, o) : "");
/** A pose leaning by lean degrees with the tip of his head (25, -106 on BODY) on the mark at t. */
const tipAt = (tip, lean) => {
  const r = (lean * Math.PI) / 180;
  return { lean, x: f(tip.x - (25 * Math.cos(r) + 106 * Math.sin(r))), y: f(GROUND - 30 - (tip.y - (25 * Math.sin(r) - 106 * Math.cos(r)))) };
};
function headOn(lean, t) {
  const tip = mix(MARK_TOP, MARK_END, t);
  return {
    ...tipAt(tip, lean),
    back: chalkLine(t),
    fx: puff(tip.x + 5, tip.y + 4, 3.5 + t * 2, 0.75) + dash(`M${f(tip.x + 7)} ${f(tip.y - 5)}l7 -5M${f(tip.x + 8)} ${f(tip.y + 11)}l6 6`, 2.4, 0.7),
  };
}

/** Flying head first. His tip stays put in the cell; the page moves him along the line he draws. */
function glide(lean, kick, tail) {
  const at = tipAt(P(171, 100), lean), high = at.y + 25;
  return { ...at, air: true, l: [-42, high + 5 + kick], r: [-39, high - 5 - kick], lt: 55, rt: 62, L: [-14, -44], R: [-4, 25], tail, brow: 7, mouth: "shout", look: 6, gaze: 1,
    fx: puff(177, 104, 5, 0.8) + dash("M178 92l8 -5M181 112l7 6", 2.6, 0.7), back: dash(`M${16 - kick} 78h-14M${10 + kick} 106h-10`, 3, 0.5) };
}

const ANIMATIONS = {
  // Weight shifting, hands on hips, one blink.
  idle: loop((i, t) => {
    const b = Math.sin(t);
    return { ...STAND, y: f(b * 1.6 - 1), sx: f(1 - b * 0.014), sy: f(1 + b * 0.022), lean: f(Math.sin(t) * 1.2),
      L: [-38, f(3 - b * 2)], R: [39, f(3 - b * 2)], Lb: 1, Rb: -1, tail: f(95 + Math.cos(t) * 14), eyes: i === 5 ? "shut" : "open", brow: 2.5, gaze: i > 5 ? -2 : 0 };
  }),
  // Full run cycle: contact, down, pass, up for each leg. Faces right.
  run: loop((i, t) => {
    const swing = Math.cos(t);
    const lift = (phase) => Math.max(0, -Math.sin(phase)) * 20;
    const hop = [3, 0, 6, 11, 3, 0, 6, 11][i];
    return { y: hop, front: true, lean: 11, sx: hop === 0 ? 1.05 : 0.98, sy: hop === 0 ? 0.94 : 1.03,
      l: [f(Math.cos(t + Math.PI) * 27), f(lift(t + Math.PI))], r: [f(swing * 27), f(lift(t))],
      lt: f(Math.cos(t + Math.PI) * -22 + (lift(t + Math.PI) ? 26 : 0)), rt: f(swing * -22 + (lift(t) ? 26 : 0)),
      L: [f(-14 + swing * 24), f(-10 - Math.max(0, swing) * 8)], R: [f(34 - swing * 26), f(-9 - Math.max(0, -swing) * 16)], Lb: -1, Rb: -1,
      tail: f(180 + Math.sin(t * 2) * 14), look: 6, gaze: 1.5, brow: 4, mouth: "shout",
      back: (i % 4 === 1 ? puff(66, GROUND - 5, 6, 0.8) : i % 4 === 2 ? puff(52, GROUND - 9, 8, 0.45) : i % 4 === 3 ? puff(42, GROUND - 13, 9, 0.18) : "") + dash(`M${34 - (i % 3) * 5} 112h-16M${30 + (i % 2) * 6} 136h-20`, 2.6, 0.45) };
  }),
  // He is the chalk: leap, plant his own broken tip at the top of the wall, drag it down, shake it off.
  mark: [
    { ...STAND, y: -3, lean: -3, L: [-38, 3], R: [39, 3], tail: 90, brow: 4, look: 3 },
    { l: [-20], r: [16], y: -11, lean: -9, sx: 1.09, sy: 0.89, L: [-44, -10], R: [30, -4], tail: 40, brow: 6, mouth: "grit", look: 4 },
    { ...headOn(20, 0), l: [-22, 12], r: [2, 22], lt: 30, rt: 24, L: [-36, -34], R: [54, 10], tail: 150, brow: 7, mouth: "shout", look: 5 },
    { ...headOn(38, 0.32), l: [-20, 3], r: [6, 6], lt: 16, rt: 8, L: [-26, -52], R: [54, 22], tail: 230, brow: 7, mouth: "grit", look: 5 },
    { ...headOn(58, 0.68), l: [-20], r: [10], L: [-14, -60], R: [48, 27], tail: 250, brow: 7, mouth: "grit", look: 5 },
    { ...headOn(72, 1), l: [-22], r: [14], L: [-8, -58], R: [54, 25], tail: 250, brow: 7, eyes: "shut", mouth: "grit", look: 4 },
    { x: 82, l: [-20], r: [18], y: -4, lean: 14, sx: 0.98, sy: 1.03, L: [-40, -36], R: [50, -10], tail: 130, brow: 0, eyes: "shut", mouth: "puff", look: 3,
      fx: chalkLine(1, 0.6) + puff(128, 58, 5, 0.7) + puff(148, 84, 3.5, 0.5) },
    { ...STAND, x: 96, y: -1, lean: -2, L: [-38, 3], R: [39, 3], tail: 95, brow: 2, eyes: "happy", look: 2, fx: chalkLine(1, 0.25) + puff(140, 96, 3.5, 0.25) },
  ],
  // The fifth rep: coil, launch, glide across the other four marks, drop, land.
  strike: [
    { ...STAND, y: -4, lean: -5, L: [-42, -8], R: [43, -8], tail: 100, brow: 6, mouth: "grin", look: 6 },
    { l: [-24], r: [16], y: -13, lean: 10, sx: 1.1, sy: 0.87, L: [-48, -30], R: [30, 6], tail: 60, brow: 7, mouth: "grit", look: 6, fx: puff(62, GROUND - 4, 6, 0.7) },
    glide(70, 0, 200),
    glide(76, 4, 170),
    glide(79, -3, 195),
    glide(74, 3, 165),
    { l: [-8, 8], r: [24, 12], y: 10, lean: -7, sx: 0.96, sy: 1.05, L: [-44, -62], R: [44, -62], Rb: 1, tail: 285, brow: 0, mouth: "shout", look: 3, rt: -14 },
    { l: [-14], r: [24], y: -11, lean: -8, sx: 1.1, sy: 0.89, L: [-46, -26], R: [46, -26], tail: 250, eyes: "happy", brow: 1, mouth: "grin", fx: puff(148, GROUND - 5, 7, 0.8) + puff(60, GROUND - 4, 5, 0.5) },
  ],
  // Bent over, hands on knees, catching his breath.
  rest: loop((i, t) => {
    const b = Math.sin(t);
    return { l: [-20], r: [20], y: f(-9 + b * 1.8), lean: 5, sx: f(1.03 + b * 0.025), sy: f(0.93 + b * 0.03),
      L: [-26, f(8 - b * 1.8)], R: [30, f(8 - b * 1.8)], Lb: 1, Rb: -1, tail: f(92 + b * 6), eyes: i > 1 && i < 6 ? "shut" : "half", brow: -2.5, mouth: b > 0 ? "puff" : "sigh",
      fx: (i < 5 ? drop(66 - i * 1.5, 78 + i * 9) : "") + (i > 3 ? drop(142 + (i - 4), 74 + (i - 4) * 10) : "") + (b < -0.3 ? puff(128 + i * 2, 128, 4, 0.4) : "") };
  }),
  // Crouch back, step in, punch, recoil.
  smash: [
    { ...STAND, y: -4, lean: -4, L: [-42, -12], R: [43, -12], tail: 90, brow: 4, look: 3 },
    { l: [-26], r: [14], front: true, y: -10, lean: -14, sx: 1.07, sy: 0.91, L: [34, -46], R: [6, -12], Lb: -1, Rb: -1, tail: 20, brow: 6, mouth: "grit", look: 4 },
    { l: [-28], r: [12, 4], front: true, y: -11, lean: -18, sx: 1.08, sy: 0.9, L: [32, -50], R: [0, -10], Lb: -1, Rb: -1, tail: 0, brow: 7, mouth: "grit", look: 5 },
    { x: 108, l: [-34], r: [26], y: 0, lean: 13, sx: 0.94, sy: 1.07, L: [-32, -36], R: [64, -46], tail: 185, brow: 7, mouth: "shout", look: 8, fx: dash("M88 96h-34M92 116h-44M84 136h-28", 4, 0.8) },
    { x: 114, l: [-38], r: [26], y: -6, lean: 19, sx: 1.02, sy: 0.98, L: [-34, -30], R: [68, -46], tail: 180, brow: 7, mouth: "shout", look: 9,
      fx: `<path d="M184 90l-4 12l12 -5l-7 11l12 5l-13 3l5 12l-11 -7l-3 13l-4 -13l-11 7l5 -12l-12 -4l12 -4l-7 -11l12 5l2 -13l5 11Z" fill="${C.tape}" stroke="${C.chalk}" stroke-width="2.4"/>` },
    { x: 112, l: [-36], r: [26], y: -5, lean: 14, sx: 1.03, sy: 0.97, L: [-34, -30], R: [62, -42], tail: 160, brow: 6, mouth: "shout", look: 8, fx: puff(180, 104, 9, 0.75) + dash("M186 84l8 -10M190 122l8 8", 4, 0.8) },
    { x: 105, l: [-24], r: [20], y: -3, lean: 5, L: [-36, -26], R: [48, -26], tail: 120, brow: 4, mouth: "grin", look: 5, fx: puff(182, 100, 11, 0.3) },
    { ...STAND, y: 0, L: [-38, 3], R: [39, 3], tail: 95, brow: 3, look: 2 },
  ],
  // Crouch, jump with both fists up, land with a squash.
  cheer: [
    { ...STAND, y: -9, sx: 1.09, sy: 0.9, L: [-40, -14], R: [40, -14], tail: 90, eyes: "happy", brow: -1, mouth: "shout" },
    { ...STAND, y: 6, sx: 0.94, sy: 1.08, L: [-42, -66], R: [42, -66], Lb: 1, Rb: 1, tail: 110, eyes: "happy", brow: -1, mouth: "shout", lt: 12, rt: 12 },
    { l: [-18, 18], r: [17, 24], y: 24, sx: 0.96, sy: 1.05, lean: -3, L: [-40, -80], R: [42, -80], Rb: 1, tail: 100, eyes: "happy", brow: -2, mouth: "shout", lt: 24, rt: 16 },
    { l: [-24, 38], r: [23, 40], y: 33, lean: 3, L: [-46, -78], R: [46, -80], Rb: 1, tail: 60, eyes: "happy", brow: -2, mouth: "shout", lt: 28, rt: -8, fx: dash("M36 60l-8 -8M164 58l8 -8M30 82h-11M170 82h11", 4, 0.8) },
    { l: [-22, 32], r: [21, 34], y: 30, lean: 4, L: [-46, -76], R: [46, -76], Rb: 1, tail: 280, eyes: "happy", brow: -2, mouth: "shout", lt: 20, rt: -4, fx: dash("M30 54l-6 -6M170 52l6 -6", 3, 0.4) },
    { l: [-17, 10], r: [16, 12], y: 13, sx: 0.96, sy: 1.05, L: [-44, -70], R: [44, -70], Rb: 1, tail: 290, eyes: "happy", brow: -1, mouth: "shout", lt: 8, rt: 4 },
    { l: [-20], r: [19], y: -11, sx: 1.12, sy: 0.87, L: [-46, -34], R: [46, -34], tail: 260, eyes: "shut", brow: 0, mouth: "grit", fx: puff(56, GROUND - 4, 6, 0.8) + puff(146, GROUND - 4, 6, 0.8) },
    { ...STAND, y: -3, sx: 1.02, sy: 0.98, L: [-42, -22], R: [42, -22], tail: 110, eyes: "happy", brow: -1, mouth: "grin", fx: puff(46, GROUND - 8, 8, 0.3) + puff(156, GROUND - 8, 8, 0.3) },
  ],
};

// Two alternating wobbles make the outline shimmer like something redrawn by hand.
const boil = [0, 1].map((s) => `<filter id="boil${s}" x="0" y="0" width="${CELL}" height="${CELL}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="${s + 3}"/><feDisplacementMap in="SourceGraphic" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("");
const svg = (pose, i) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="0 0 ${CELL} ${CELL}"><defs>${boil}</defs>${frame(pose, i % 2)}</svg>`);

const rows = Object.entries(ANIMATIONS);
const cells = await Promise.all(rows.flatMap(([, poses]) => poses.map((pose, i) => sharp(svg(pose, i)).png().toBuffer())));
const out = path.join(import.meta.dirname, "../public/tally");
mkdirSync(out, { recursive: true });
const info = await sharp({ create: { width: PX * FRAMES, height: PX * rows.length, channels: 4, background: "#0000" } })
  .composite(cells.map((input, n) => ({ input, left: (n % FRAMES) * PX, top: Math.floor(n / FRAMES) * PX })))
  .webp({ quality: 84, alphaQuality: 90, effort: 6 })
  .toFile(path.join(out, "sprites.webp"));
console.log(`sprites.webp ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB: ${rows.map(([n]) => n).join(", ")}`);

const flag = process.argv.indexOf("--preview");
if (flag > 0) {
  const dir = process.argv[flag + 1];
  const flat = await Promise.all(cells.map((c) => sharp(c).flatten({ background: C.ink }).png().toBuffer()));
  // All of them at once, four across.
  const sheets = await Promise.all(Array.from({ length: FRAMES }, (_, i) =>
    sharp({ create: { width: PX * 4, height: PX * 2, channels: 3, background: C.ink } })
      .composite(rows.map((_, r) => ({ input: flat[r * FRAMES + i], left: (r % 4) * PX, top: Math.floor(r / 4) * PX }))).png().toBuffer()));
  await sharp(sheets, { join: { animated: true } }).gif({ delay: 80, loop: 0 }).toFile(path.join(dir, "tally-preview.gif"));
  await sharp(path.join(out, "sprites.webp")).flatten({ background: C.ink }).resize(1600).png().toFile(path.join(dir, "tally-sheet.png"));
}
