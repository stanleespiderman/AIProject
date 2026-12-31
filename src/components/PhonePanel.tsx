"use client";

import Image from "next/image";
import { useQr } from "@/lib/qr";
import { useHydrated } from "@/lib/storage";

/** Desktop only: a QR code that opens the app on a phone, where it's meant to be used. */
export function PhonePanel({ className = "" }: { className?: string }) {
  const hydrated = useHydrated();
  const qr = useQr(hydrated, () => window.location.origin, 320, []);

  return (
    <aside aria-label="Open WhatNxt on your phone" className={`hidden items-center gap-5 lg:flex ${className}`}>
      <div className="grid size-28 shrink-0 place-items-center rounded-md bg-white p-1.5">
        {qr && <Image src={qr} alt="QR code that opens WhatNxt on your phone" width={100} height={100} unoptimized className="size-25" />}
      </div>
      <p className="max-w-64 text-muted">
        <span className="block font-semibold text-chalk">Take it to the gym</span>
        Scan this with your phone. It&apos;s made for one hand, between sets.
      </p>
    </aside>
  );
}
