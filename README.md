# WhatNxt

> Pick your muscles, get your workout.

A mobile-first self-trainer. Tap up to three muscles on the body map and get a full workout: exercises, sets × reps, how to do each one, and Tally, a coach who counts reps and times rest.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (optional accounts and cloud storage). Without Supabase configured there is no backend: everything the app remembers lives in `localStorage`. With it, signed-in users also get their equipment and votes saved to their account. Every route is statically prerendered. See `docs/deploy-accounts.md` to switch accounts on.

---

## Run locally

Requires Node 20.9+ (Node 22 LTS recommended).

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run lint       # ESLint (next/core-web-vitals + TypeScript rules)
npm run build      # production build (runs check:data first, also type-checks)
npm run check:data       # verify every exercise has a details entry and the data is consistent
npm run build:details    # regenerate src/data/exerciseDetails.ts from the JSON in docs/data
npm run build:prompts    # regenerate the ChatGPT image prompts (docs/exercise-image-prompts-sample.md) from the same JSON
npm start          # serve the production build
```

To test on your phone, run `npm run dev -- -H 0.0.0.0` and open `http://<your-laptop-ip>:3000` on the same Wi-Fi.

**Reset your local state:** in DevTools → Application → Local Storage, delete the keys starting with `whatnext:`. That brings back the disclaimer, your votes and your saved equipment.

## Deploy to Netlify

Push to GitHub, then "Add new site" → "Import an existing project" in Netlify and pick the repo. `netlify.toml` sets the build command and Node version. It deploys with no settings. To turn on accounts, add the Supabase variables (`.env.example`) in Site configuration → Environment variables and follow `docs/deploy-accounts.md`.

---

## Project structure

```
src/
├─ app/                        # Routes (App Router)
│  ├─ layout.tsx               # Fonts, page shell, footer, first-run disclaimer
│  ├─ globals.css              # Design tokens (colors, fonts, animations)
│  ├─ page.tsx                 # The whole workout flow: muscles -> plan -> session
│  ├─ moves/                   # Mark exercises as known or learned
│  ├─ feedback/                # Feedback form (wrong exercise info, bugs, ideas). See docs/deploy-accounts.md
│  └─ api/feedback/route.ts    # Stores feedback in Supabase (server only)
├─ components/
│  ├─ ui/                      # Generic building blocks: Button, DifficultyDots
│  ├─ workout/                 # BodyMap, Planner (muscles and plan), Session (the wall)
│  ├─ ExerciseGuide.tsx        # One exercise: a row that opens to image, cues, how-to and votes
│  ├─ FeedbackLink.tsx         # Link to /feedback that remembers the current page
│  ├─ MuscleParts.tsx          # "Muscle parts worked" reveal animation
│  ├─ VoteButtons.tsx          # Thumbs up / down
│  ├─ StepHeader.tsx           # Back button + step label + big title
│  ├─ BottomBar.tsx            # Sticky thumb-zone action area
│  ├─ DisclaimerModal.tsx      # One-time safety notice
│  ├─ Footer.tsx               # Disclaimer in the footer
│  └─ icons.tsx                # Inline SVG icons
├─ data/
│  ├─ exercises.ts             # ← The exercise library: names, groups, equipment, sets, reps (168)
│  └─ exerciseDetails.ts       # Form cues, how-to, safety, image specs. AUTO-GENERATED, don't edit
└─ lib/
   ├─ types.ts                 # Exercise model and shared types
   ├─ constants.ts             # Equipment/muscle lists, labels, storage keys, disclaimer text
   ├─ workout.ts               # Builds the workout (pure functions)
   ├─ recommend.ts             # Equipment filter + vote-weighted random picks
   ├─ votes.ts                 # Thumbs up/down persistence
   ├─ storage.ts               # Safe localStorage helpers + React hook
   └─ youtube.ts               # Builds YouTube *search* URLs
```

Outside `src/`:

```
docs/data/whatnext-exercise-form-data.json   # SOURCE OF TRUTH for form content (cues, steps, safety, image specs)
scripts/build-exercise-details.mjs           # JSON -> src/data/exerciseDetails.ts
scripts/check-exercise-data.ts               # fails the build if exercises and details are out of step
docs/exercise-image-design.md                # style guide for exercise illustrations
```

### Tally, the set coach

Starting an exercise opens a full-screen set. Tally (original artwork) counts at a chosen pace, says the count out loud, marks each rep on the wall and times the rest. He **does not detect reps**: the pace is a metronome, and the count can be corrected during the rest. Mid-set the whole screen is the stop button, because the user's hands are full. The logic is a pure reducer in `src/lib/setCoach.ts`. Distances, intervals and other uncountable formats are never put in a workout.

His sprite sheet, `public/tally/sprites.webp`, is drawn by `scripts/build-tally-sprites.mjs`: seven animations (idle, run, mark, strike, rest, smash, cheer) of 8 frames, each frame a pose in that file. He is the chalk, so he marks reps with his own head, and flies across the first four to strike the fifth. Change a pose, run `npm run build:tally`, and add `-- --preview <dir>` to get a GIF. `<Tally play={["mark", "run", "idle"]} />` plays them in order and loops the last one. With reduced motion on, he holds still.

### Workouts and the wall

The home screen plans a session before it starts: pick up to 3 muscles on the body map or the buttons under it (biceps and triceps are separate), and optionally change the kit (full gym by default) and length. A started workout replaces the home screen until it is finished. The old routes (`/equipment`, `/results` and so on) redirect home from `next.config.ts`. `buildWorkout()` in `src/lib/workout.ts` splits the exercises between them, varies movement patterns, puts compound lifts first, leaves out advanced lifts the user hasn't marked, and adds at most two moves that are new to them. Each finished set lays a brick, one row per exercise. When every exercise is done or skipped, three hits break the wall and the workout is over. Progress is kept in `localStorage`, so a refresh or a locked phone doesn't lose it.

### Known and learned moves

`/moves` is where people mark moves and see how many they knew and have learned, by muscle. Once something is marked, `buildWorkout()` mixes in up to two unmarked moves per session. A 👍 makes an exercise 3x as likely to be picked and a 👎 0.25x (`VOTE_WEIGHT`). Signed-in users sync through the `exercise_moves` table (`supabase/migrations/20261230000000_exercise_moves.sql`).

### localStorage keys

All keys are listed in `STORAGE_KEYS` in `src/lib/constants.ts`:

| Key | What |
| --- | --- |
| `whatnext:equipment` | Last equipment selection |
| `whatnext:votes` | `{ [exerciseId]: 1 \| -1 }` |
| `whatnext:moves` | `{ [exerciseId]: "known" \| "learned" }`; unmarked = new to the user |
| `whatnext:workout` | The workout in progress |
| `whatnext:coach-voice` | Whether Tally counts out loud |
| `whatnext:disclaimer-ack` | Disclaimer dismissed |

---

## Adding exercises

An exercise lives in **two places**, joined by its `id`:

1. **`src/data/exercises.ts`**: the basics you edit by hand.

```ts
ex({
  name: "Dumbbell Romanian Deadlift",
  primaryMuscle: "glutes",                 // chest | back | shoulders | arms | legs | glutes | core | fullBody
  secondaryMuscles: ["legs", "back"],      // orders a workout: big lifts first
  equipment: ["dumbbells"],                // ANY one of these is enough
  difficulty: "beginner",                  // beginner | intermediate | advanced
  sets: 3,
  reps: "10–12",                           // free text: "8–10", "30s", "10/side"
}),
```

2. **`docs/data/whatnext-exercise-form-data.json`**: the form content (3 form cues, setup and execution steps, breathing, common mistakes, safety, rest, easier/harder option, image spec). Add an entry with the same `id`, then run:

```bash
npm run build:details   # regenerates src/data/exerciseDetails.ts (never edit that file by hand)
npm run check:data      # confirms every exercise has details; also runs automatically before `npm run build`
```

If you add an exercise to `exercises.ts` without a details entry, `check:data` fails and so does the build, so it can't ship by accident.

- **`id`** is generated from the name (`dumbbell-romanian-deadlift`). Votes are stored against the id, so **don't rename a shipped exercise** unless you pass the old `id` explicitly: `ex({ id: "old-id", name: "New Name", ... })`.
- **`videoUrl`** defaults to a YouTube search: `https://www.youtube.com/results?search_query=<name>+form`. Don't paste video ids. They rot, and nobody has checked them.
- **`equipment` means "any of"**: `["dumbbells", "kettlebell"]` means either one works. If you list more than one, give the exercise a neutral name ("Goblet Squat", not "Kettlebell Goblet Squat").
- Keep exactly 3 short, imperative form cues. Stick to common, safe movements.

### Angle ranges

For the exercises that have them, `angleRanges` in the JSON gives each key angle a target and an acceptable range (for example knee at the bottom of a squat: about 90°, 70–100° is fine). The card shows them under "How to do it", and the image prompts use them for the `~` labels and the optional range wedge. They are drafts until a trainer approves them. Only the 10 test exercises have them so far.

### Install to home screen

`src/app/manifest.ts` + `public/icons/` make WhatNxt installable (icons drawn by `scripts/build-app-icons.mjs`). `InstallBanner` shows on the first screen: on Android/Chrome an Install button opens the browser's dialog; on iPhone it shows the Share > Add to Home Screen steps. It hides once installed, waits for the first-run safety notice, and a dismissal hides it for 30 days. `/install` is a shareable page (bio, message or QR code) that shows only the steps for the visitor's phone: the Install button on Android, Share steps on iPhone, "open in your browser" inside Instagram/Facebook, and a QR code on desktop. There is deliberately no service worker, so nothing is cached offline yet.

### Muscle parts

Each details entry has `muscleParts` (`primary` / `secondary`): the specific part of the muscle worked, in everyday words ("Upper chest", "Lats", "Mid traps"). It is shown when an exercise is opened. It is generated from the anatomical `muscles` names by `node scripts/build-muscle-parts.mjs`, which holds the label table and the per-exercise exceptions (for example incline push-up is lower chest, decline push-up is upper chest). Run it after changing `muscles`, then `npm run build:details`. `node scripts/build-muscle-parts.mjs --check --fedb <path to free-exercise-db exercises.json>` compares the main muscles with free-exercise-db.

### Trainer review

Every details entry has `review.status` in the JSON (`"pending"` or `"approved"`). All 168 are currently **pending**: the content was written from established coaching standards but has not been signed off by a certified trainer. Cards show a "Guidance pending trainer review" note inside "How to do it" until an entry is set to `"approved"` (then run `npm run build:details`). Review the advanced and higher-risk lifts first.

**Adding a new equipment type or muscle group:** add it to the union type in `src/lib/types.ts` and to the list in `src/lib/constants.ts`. TypeScript will then point you at everything that needs updating.

---

## Safety

`DISCLAIMER` in `src/lib/constants.ts` is shown once as a modal on first visit and permanently in the footer.
