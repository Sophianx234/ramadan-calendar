import { NextRequest } from "next/server";
import {
  DRIVE_FILES,
  getUnlockedRamadanDay,
  googleDriveStreamUrl,
} from "@/data/ramadan";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ day: string }> }
) {
  const { day: rawDay } = await context.params;
  const day = Number(rawDay);

  if (!Number.isInteger(day) || day < 1 || day > 30) {
    return new Response("Invalid day", { status: 400 });
  }

  // Block streaming of future days server-side
  const unlockedDay = getUnlockedRamadanDay();
  if (day > unlockedDay) {
    return new Response("This day is not available yet", { status: 403 });
  }

  const fileId = DRIVE_FILES[day];
  if (!fileId) {
    return new Response("Audio not found", { status: 404 });
  }

  const upstreamUrl = googleDriveStreamUrl(fileId);
  const upstreamHeaders = new Headers();

  const range = request.headers.get("range");
  if (range) {
    upstreamHeaders.set("Range", range);
  }

  const upstream = await fetch(upstreamUrl, {
    headers: upstreamHeaders,
    redirect: "follow",
  });

  if (!upstream.ok && upstream.status !== 206) {
    return new Response("Unable to fetch audio from Google Drive", {
      status: upstream.status,
    });
  }

  const responseHeaders = new Headers();
  responseHeaders.set(
    "Content-Type",
    upstream.headers.get("content-type") || "audio/mp4"
  );
  responseHeaders.set("Content-Disposition", `inline; filename="Day-${day}.m4a"`);
  responseHeaders.set("Accept-Ranges", "bytes");
  responseHeaders.set(
    "Cache-Control",
    "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400"
  );

  const contentLength = upstream.headers.get("content-length");
  if (contentLength) {
    responseHeaders.set("Content-Length", contentLength);
  }

  const contentRange = upstream.headers.get("content-range");
  if (contentRange) {
    responseHeaders.set("Content-Range", contentRange);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
