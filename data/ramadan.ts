export type RamadanDay = {
  day: number;
  label: string;
  padded: string;
  fileName: string;
  driveFileId: string;
  audioUrl: string;
  driveViewUrl: string;
};

export const SHARED_FOLDER_URL =
  "https://drive.google.com/drive/folders/1SX5S8OP8j6EsdCwFX9fVZ349_ePkX_Ux";

/**
 * Day 1 of Ramadan (YYYY-MM-DD).
 * Update this single date whenever moon sighting shifts by a day or for a new year.
 * Future days remain locked (no audio playback) until their date arrives.
 * Past days and today are always unlocked.
 */
export const RAMADAN_START_DATE = "2026-12-27";

/**
 * Returns the local calendar date for a given Ramadan day (1..30).
 */
export function getUnlockDateForDay(day: number): Date {
  const [year, month, dayOfMonth] = RAMADAN_START_DATE.split("-").map(Number);
  return new Date(year, month - 1, dayOfMonth + (day - 1));
}

/**
 * Formats a Ramadan day's unlock date (e.g., "Feb 8, 2027").
 */
export function formatUnlockDate(day: number): string {
  return getUnlockDateForDay(day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Returns the current unlocked Ramadan day number relative to `now`:
 * - 0 before Day 1 starts (all days locked)
 * - 1..30 during Ramadan (only days <= returned value are unlocked)
 * - 30 after Ramadan ends (all days unlocked)
 */
export function getUnlockedRamadanDay(now: Date = new Date()): number {
  const [year, month, dayOfMonth] = RAMADAN_START_DATE.split("-").map(Number);
  const start = new Date(year, month - 1, dayOfMonth);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / 86_400_000) + 1;

  if (diffDays < 1) return 0;
  if (diffDays > 30) return 30;
  return diffDays;
}

/**
 * Verified Google Drive direct-stream URL (returns HTTP 200, audio/mp4, Accept-Ranges: bytes).
 */
export function googleDriveStreamUrl(fileId: string): string {
  return `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`;
}

export function googleDriveViewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

/**
 * All 30 daily audio files extracted directly from the shared Google Drive folder.
 * Each day maps to one .m4a audio reminder (Day 1.m4a – Day 30.m4a).
 */
export const DRIVE_FILES: Record<number, string> = {
  1: "1ccWYwb56WlTnFkqj21tvw_aUIkTPu78L",
  2: "16t9Z4XqyJj9jkKvLdmONewFy3AKQgzU5",
  3: "1kn0evExzf8ehLUiTeGHjiR1pJl3iCCnm",
  4: "1eO5j2YKmqu7KZhPXKz4wO3dp1ZRlHNwm",
  5: "136f68f_MVgp_ioOLNFjxb1fClusjyknp",
  6: "1_nryfgDm3rVyHy1FYqRZ9CFoDvYt_jp2",
  7: "1tCsaShPPhTDS3vAn8_O8viKe76eEBD6U",
  8: "1n6JpIRc7Zqj63qPqQk6KOBdYrkk5q9Fy",
  9: "1JFDz5xPscORNYRiYdFlCKmjfLoDpHa5q",
  10: "15hEAv5zqDxblE9M0WXWVuYBtA-UtB4ym",
  11: "1mTyE1Ofo6Few7goDKGoLFiXhccGqgmUM",
  12: "16245f5Np7jmhAIbD0XreShcTbkQzH-1p",
  13: "1W8lIUtqHvJA_kieFi-7WKzkfNvmXVnUm",
  14: "1XzIQ5EJQRRNurjOEI0Y-NELtnf8lBndb",
  15: "1o0ky11oAK7DK3rlMiQZ4cld6ofO6SuXy",
  16: "1W9R4ERXeKFZXF0nxjRn614tmL5oSzUup",
  17: "1yren6wvQvwgI9IZDPszAwDzXJCnDIoph",
  18: "1CXd5PsT-3mKBJn9tfMh34KcdQ5krhpwS",
  19: "1uFNGO4Ryya_wDCyHDFuWROyROAJk6n56",
  20: "1_wxnSBwMwzs3zALWYqiOudRpb1WX8okh",
  21: "1tHhMLxNFY7SoCOfjNwmCQMX0a0Ubwlv0",
  22: "1bQXDSOgmIaLcQgZXE5dShKgm9H-KZ4lG",
  23: "1kNnJu89VqeSgVSIX9G91XgWru6sH7Oqi",
  24: "1cnPgwOaKT9prd0W7f9O6YEAkFTwSC7Rw",
  25: "10n8ohB5vjiqKXV56RJWoTf3I09fIdw-L",
  26: "1jvQ1537CezLJSorkhCjTk6V6fJnsEJOF",
  27: "1O3nlo_NiJNQhf-YoWHkKy0ROXp2_fQwt",
  28: "1Pmu7s6gAVWkzh_VCD2IwWYNTOVJ3TyJM",
  29: "1EjnJ2ZlEnZAGuD0aU2EyVEyPpT58FYuo",
  30: "1gEUtZQqU6sEhkda20NWiXpK4mxwAiQVD",
};

export const RAMADAN_DAYS: RamadanDay[] = Array.from({ length: 30 }, (_, i) => {
  const day = i + 1;
  const padded = String(day).padStart(2, "0");
  const driveFileId = DRIVE_FILES[day];

  return {
    day,
    label: `Day ${day}`,
    padded,
    fileName: `Day ${day}.m4a`,
    driveFileId,
    // Proxied same-origin so browsers aren't blocked by Google Drive's
    // `Cross-Origin-Resource-Policy: same-site` header.
    audioUrl: `/api/audio/${day}`,
    driveViewUrl: googleDriveViewUrl(driveFileId),
  };
});
