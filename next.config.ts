import type { NextConfig } from "next";

const buildTimeParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Taipei",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})
  .formatToParts(new Date())
  .reduce<Record<string, string>>((acc, p) => {
    acc[p.type] = p.value;
    return acc;
  }, {});
const buildTime = `${buildTimeParts.year}/${buildTimeParts.month}/${buildTimeParts.day} ${buildTimeParts.hour}:${buildTimeParts.minute}`;

const nextConfig: NextConfig = {
  /* config options here */
  env: {
    NEXT_PUBLIC_BUILD_TIME: buildTime,
  },
  allowedDevOrigins: ["192.168.50.90", "localhost"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
