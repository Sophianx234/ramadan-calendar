import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ramadan — Thirty Days of Remembrance",
    short_name: "Ramadan 30",
    description:
      "Daily Quran, Zikr, and advice audio reminders for Day 1 to Day 30.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#133a2b",
  };
}
