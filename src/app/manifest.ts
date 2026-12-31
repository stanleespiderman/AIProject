import type { MetadataRoute } from "next";

/** Lets phones install WhatNxt to the home screen and open it full screen, like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WhatNxt | Pick your muscles, get your workout",
    short_name: "WhatNxt",
    description: "Your own trainer: tap the muscles you want to work and get a full workout, with how to do each exercise and a coach who counts your reps and times your rest.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#17191a",
    theme_color: "#17191a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
