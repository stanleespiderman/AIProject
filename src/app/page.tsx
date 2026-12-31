import { AccountLink } from "@/components/AccountLink";
import { BottomBar } from "@/components/BottomBar";
import { InstallBanner } from "@/components/InstallBanner";
import { LearnedWall } from "@/components/LearnedWall";
import { PhonePanel } from "@/components/PhonePanel";
import { ArrowRight } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import { EXERCISES } from "@/data/exercises";

const actions = (
  <>
    <ButtonLink href="/equipment">
      Find a new move
      <ArrowRight />
    </ButtonLink>
    <ButtonLink href="/workout" variant="secondary" size="md" className="mt-2 w-full">
      Plan a full workout
    </ButtonLink>
  </>
);

export default function Home() {
  return (
    <>
      <div className="flex min-h-11 items-center justify-between pt-4">
        <span className="font-display text-2xl font-extrabold tracking-wide uppercase">
          What<span className="text-tape">Nxt</span>
        </span>
        <AccountLink />
      </div>

      <section className="flex flex-1 flex-col pt-8 pb-6 lg:grid lg:grid-cols-[1.25fr_1fr] lg:content-center lg:items-end lg:gap-x-16 lg:gap-y-14 lg:py-12">
        <div>
          <h1 className="font-display text-[clamp(2.9rem,15.6vw,4.4rem)] leading-[0.9] font-extrabold uppercase lg:text-[5.5rem]">
            Bored <span className="block whitespace-nowrap">mid-workout?</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-snug text-chalk/85 lg:text-xl">
            Say what kit is free and what you&apos;re training. Get something new to try, from {EXERCISES.length} exercises. No signup.
          </p>
          <div className="mt-8 hidden max-w-sm lg:block">{actions}</div>
        </div>
        <LearnedWall className="mt-auto pt-8 lg:mt-0 lg:pt-0" />
        <InstallBanner className="mt-6" />
        <PhonePanel className="lg:col-start-2" />
      </section>

      <div className="contents lg:hidden">
        <BottomBar>{actions}</BottomBar>
      </div>
    </>
  );
}
