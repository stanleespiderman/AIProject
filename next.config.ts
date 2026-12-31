import type { NextConfig } from "next";

/** Screens from before the app was one workout flow. Old links and installed shortcuts land on the first screen. */
const RETIRED = ["/workout", "/equipment", "/muscle", "/level", "/results", "/unlock"];

const nextConfig: NextConfig = {
  redirects: async () => RETIRED.map((source) => ({ source, destination: "/", permanent: false })),
};

export default nextConfig;
