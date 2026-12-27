"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Printer } from "lucide-react";

type ColorPreset = {
  id: "forest" | "black";
  label: string;
  hex: string;
};

const COLOR_PRESETS: ColorPreset[] = [
  { id: "forest", label: "Forest Green", hex: "#133a2b" },
  { id: "black", label: "Classic Black", hex: "#111111" },
];

type ErrorLevel = "M" | "Q" | "H";

const ERROR_LEVELS: { value: ErrorLevel; label: string }[] = [
  { value: "M", label: "M · 15%" },
  { value: "Q", label: "Q · 25% (Frame)" },
  { value: "H", label: "H · 30%" },
];

export function QrGenerator() {
  const [url, setUrl] = useState("https://ramadan-calendar-two.vercel.app/");
  const [color, setColor] = useState<string>("#133a2b");
  const [errorLevel, setErrorLevel] = useState<ErrorLevel>("Q");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [caption, setCaption] = useState("Scan for your daily Ramadan reminder");
  const [error, setError] = useState<string | null>(null);

  // Generate crisp SVG string whenever options change
  useEffect(() => {
    const trimmed = url.trim();
    if (!trimmed) {
      return;
    }

    let cancelled = false;
    QRCode.toString(trimmed, {
      type: "svg",
      margin: 4,
      errorCorrectionLevel: errorLevel,
      color: {
        dark: color,
        light: "#ffffff",
      },
    })
      .then((svg) => {
        if (!cancelled) {
          setSvgMarkup(svg);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            "Enter a valid URL (for example: https://ramadan-calendar-two.vercel.app/)."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [url, color, errorLevel]);

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "ramadan-30-qr.svg";
    link.click();
    URL.revokeObjectURL(objectUrl);
  };

  const handleDownloadPng = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    try {
      const dataUrl = await QRCode.toDataURL(trimmed, {
        width: 2048,
        margin: 4,
        errorCorrectionLevel: errorLevel,
        color: {
          dark: color,
          light: "#ffffff",
        },
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "ramadan-30-qr-2048px.png";
      link.click();
    } catch {
      setError("Could not generate PNG. Check the URL and try again.");
    }
  };

  const handleUseCurrentOrigin = () => {
    if (typeof window !== "undefined") {
      setUrl(window.location.origin);
    }
  };

  return (
    <div className="min-h-[100svh] w-full overflow-x-clip bg-background px-3 py-5 sm:px-6 sm:py-10">
      <main className="frame-outer mx-auto w-full max-w-[880px] overflow-hidden p-1.5 sm:p-2 print:border-0 print:p-0">
        <div className="frame-inner w-full min-w-0 px-5 py-8 sm:px-10 sm:py-11 print:border-0 print:px-0 print:py-0">
          {/* Header (hidden on print) */}
          <div className="print:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-moss transition-colors hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Back to calendar
            </Link>

            <h1 className="mt-5 text-[28px] font-semibold leading-tight tracking-[-0.025em] text-forest sm:text-[34px]">
              Frame QR Code Generator
            </h1>
            <p className="mt-2 max-w-[54ch] text-[14px] leading-relaxed text-[var(--muted)]">
              Enter your live custom domain below to download a print-ready vector
              SVG or high-resolution PNG for your Ramadan frame.
            </p>
          </div>

          <div className="mt-8 grid items-start gap-8 md:grid-cols-[1fr_300px] print:mt-0 print:block">
            {/* Controls (hidden when printing proof) */}
            <div className="space-y-6 print:hidden">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="qr-url"
                    className="text-[12px] font-medium uppercase tracking-[0.14em] text-moss"
                  >
                    Destination URL
                  </label>
                  <button
                    type="button"
                    onClick={handleUseCurrentOrigin}
                    className="text-[12px] font-medium text-forest underline decoration-forest/25 underline-offset-4"
                  >
                    Use current site URL
                  </button>
                </div>
                <input
                  id="qr-url"
                  type="url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://ramadan-calendar-two.vercel.app/"
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="mt-2 w-full rounded-[8px] border border-[var(--line-soft)] bg-background px-3.5 py-2.5 text-[16px] text-foreground outline-none transition-[border-color,box-shadow] duration-150 focus:border-forest focus:shadow-[0_0_0_3px_rgba(19,58,43,0.1)]"
                />
              </div>

              <div>
                <label
                  htmlFor="qr-caption"
                  className="text-[12px] font-medium uppercase tracking-[0.14em] text-moss"
                >
                  Proof Caption (Print Only)
                </label>
                <input
                  id="qr-caption"
                  type="text"
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  className="mt-2 w-full rounded-[8px] border border-[var(--line-soft)] bg-background px-3.5 py-2.5 text-[16px] text-foreground outline-none transition-[border-color,box-shadow] duration-150 focus:border-forest focus:shadow-[0_0_0_3px_rgba(19,58,43,0.1)]"
                />
              </div>

              {/* Color selector */}
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-moss">
                  QR Color
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((preset) => {
                    const active = color === preset.hex;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setColor(preset.hex)}
                        className={`btn-press inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium ${
                          active
                            ? "bg-forest text-white"
                            : "btn-outline bg-surface text-forest shadow-[0_0_0_1px_var(--line-soft)]"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full ring-1 ring-black/15"
                          style={{ backgroundColor: preset.hex }}
                          aria-hidden="true"
                        />
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Error correction */}
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-moss">
                  Error Correction
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ERROR_LEVELS.map((level) => {
                    const active = errorLevel === level.value;
                    return (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => setErrorLevel(level.value)}
                        className={`btn-press rounded-full px-3.5 py-1.5 text-[12.5px] font-medium tabular-nums ${
                          active
                            ? "bg-forest text-white"
                            : "btn-outline bg-surface text-moss shadow-[0_0_0_1px_var(--line-soft)]"
                        }`}
                      >
                        {level.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="rounded-[8px] bg-surface-tint px-3.5 py-2.5 text-[13px] text-forest">
                  {error}
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  disabled={!svgMarkup || !url.trim()}
                  className="btn-press btn-forest inline-flex h-11 items-center gap-2 rounded-full bg-forest px-5 text-[13.5px] font-medium text-white shadow-[0_6px_16px_rgba(19,58,43,0.18)] disabled:opacity-45"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  Download SVG (Print)
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!svgMarkup || !url.trim()}
                  className="btn-press btn-outline inline-flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-[13.5px] font-medium text-forest shadow-[0_0_0_1px_var(--line-soft)] disabled:opacity-45"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  PNG 2048px
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={!svgMarkup || !url.trim()}
                  className="btn-press btn-outline inline-flex h-11 items-center gap-2 rounded-full bg-background px-4 text-[13.5px] font-medium text-moss shadow-[0_0_0_1px_var(--line-soft)] disabled:opacity-45"
                >
                  <Printer className="h-4 w-4" strokeWidth={1.75} />
                  Print proof
                </button>
              </div>
            </div>

            {/* Live QR Preview */}
            <div className="flex flex-col items-center rounded-[12px] border border-[var(--line-soft)] bg-white p-6 text-center print:mx-auto print:max-w-[320px] print:border-[var(--line-strong)]">
              <div
                className="w-full max-w-[240px] [&_svg]:h-auto [&_svg]:w-full"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
              {caption.trim() && (
                <p className="mt-3 text-[13px] font-medium text-forest">
                  {caption}
                </p>
              )}
              <p className="mt-1 break-all text-[11px] text-moss print:hidden">
                {url.trim() || "No URL entered"}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
