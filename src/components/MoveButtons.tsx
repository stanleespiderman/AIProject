import type { MoveStatus } from "@/lib/types";
import { Check } from "./icons";

interface MoveButtonsProps {
  exerciseName: string;
  status: MoveStatus | undefined;
  onMark: (status: MoveStatus) => void;
}

const OPTIONS: { status: MoveStatus; label: string; on: string }[] = [
  { status: "known", label: "Knew it", on: "border-fg/60 bg-panel-2 text-fg" },
  { status: "learned", label: "Learned it", on: "border-volt bg-volt/15 text-volt" },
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
            className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl border px-3 text-sm font-semibold whitespace-nowrap transition active:scale-[0.97] ${
              active ? o.on : "border-line text-muted hover:text-fg"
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
