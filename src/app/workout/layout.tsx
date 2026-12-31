import type { ReactNode } from "react";
import { Column } from "@/components/Column";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Column>
      <div className="flex flex-1 flex-col text-chalk">
        {children}
      </div>
    </Column>
  );
}
