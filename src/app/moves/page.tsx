import { Suspense } from "react";
import { MovesView } from "./MovesView";

export const metadata = { title: "Your moves | WhatNxt" };

export default function MovesPage() {
  return (
    <Suspense>
      <MovesView />
    </Suspense>
  );
}
