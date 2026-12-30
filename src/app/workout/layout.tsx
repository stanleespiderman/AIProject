import type { ReactNode } from "react";
import { Column } from "@/components/Column";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Column>
      <div data-wall className="flex flex-1 flex-col text-chalk">
        {children}
      </div>
    </Column>
  );
}
