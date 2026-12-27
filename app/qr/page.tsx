import type { Metadata } from "next";
import { QrGenerator } from "@/components/QrGenerator";

export const metadata: Metadata = {
  title: "QR Code Generator — Ramadan 30 Day Calendar",
  robots: {
    index: false,
    follow: false,
  },
};

export default function QrPage() {
  return <QrGenerator />;
}
