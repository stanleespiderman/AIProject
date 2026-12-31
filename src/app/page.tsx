import { AccountLink } from "@/components/AccountLink";
import { BottomBar } from "@/components/BottomBar";
import { InstallBanner } from "@/components/InstallBanner";
import { MovesLink } from "@/components/MovesLink";
import { PhonePanel } from "@/components/PhonePanel";
import { ArrowRight } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import { EXERCISES } from "@/data/exercises";

const steps = [
  { n: "01", label: "Pick your kit" },
  { n: "02", label: "Pick a muscle" },
  { n: "03", label: "Pick a level" },
  { n: "04", label: "Lift" },
];

export default function Home() {
  return (
    <>
      <div className="flex items-center justify-between pt-6">
        <span className="font-display text-xl font-extrabold tracking-wide uppercase italic">
          What<span className="text-volt">Nxt</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">
            {EXERCISES.length}+ moves
          </span>
          <AccountLink />
        </span>
      </div>

      <section className="flex flex-1 flex-col justify-center py-10 lg:grid lg:grid-cols-[1.4fr_1fr] lg:items-center lg:gap-16">
        <div>
        <p className="inline-block w-fit -skew-x-12 bg-volt px-2 font-display text-sm font-extrabold tracking-widest text-ink uppercase">
          No signup. No plan needed.
        </p>
        <h1 className="mt-5 font-display text-[4.25rem] leading-[0.85] lg:text-[7rem] font-extrabold uppercase italic">
          Bored
          <br />
          mid-
          <br />
          workout?
        </h1>
        <p className="mt-6 text-xl leading-snug text-fg/90">
          Get your next set in <span className="font-semibold text-volt">10 seconds.</span>
        </p>

        <ol className="mt-10 grid grid-cols-4 gap-2">
          {steps.map((s) => (
            <li key={s.n} className="rounded-2xl border border-line bg-panel p-2.5">
              <span className="font-display text-2xl font-extrabold text-volt italic">{s.n}</span>
              <p className="mt-1 text-sm leading-tight text-muted">{s.label}</p>
            </li>
          ))}
        </ol>

        <MovesLink className="mt-6" />
        <InstallBanner className="mt-6" />
        </div>
        <PhonePanel />
      </section>

      <BottomBar>
        <ButtonLink href="/equipment">
          Quick set
          <ArrowRight />
        </ButtonLink>
        <ButtonLink href="/workout" variant="secondary" size="md" className="mt-2 w-full">
          Plan a full workout
        </ButtonLink>
      </BottomBar>
    </>
  );
}
