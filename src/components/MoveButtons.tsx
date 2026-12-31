import type { MoveStatus } from "@/lib/types";
import { Check } from "./icons";

interface MoveButtonsProps {
  exerciseName: string;
  status: MoveStatus | undefined;
  onMark: (status: MoveStatus) => void;
}

const OPTIONS: { status: MoveStatus; label: string }[] = [
  { status: "known", label: "Knew it" },
  { status: "learned", label: "Learned it" },
];

/** "Knew it" (before the app) or "Learned it" (since). Neither pressed = new to the user. */
export function MoveButtons({ exerciseName, status, onMark }: MoveButtonsProps) {
  return (
    <div className="flex gap-2">
      {OPTIONS.map((o) => {
        const active = status === o.status;
        return (
          <button
            key={o.status}
            type="button"
            aria-pressed={active}
            aria-label={`${o.label}: ${exerciseName}`}
            onClick={() => onMark(o.status)}
            className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-semibold whitespace-nowrap transition active:scale-[0.97] ${
              active ? "border-chalk bg-chalk text-slate" : "border-chalk/30 text-chalk hover:border-chalk/70"
            }`}
          >
            {active && <Check width={14} height={14} strokeWidth={3} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
