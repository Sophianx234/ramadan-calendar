"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Pause,
  Play,
  Volume2,
  X,
} from "lucide-react";
import {
  RAMADAN_DAYS,
  formatUnlockDate,
  getUnlockedRamadanDay,
  type RamadanDay,
} from "@/data/ramadan";

const STORAGE_KEY = "ramadan-30-completed-days";
const STORAGE_EVENT = "ramadan-30-storage-change";
const EMPTY_DAYS: number[] = [];

const MODAL_PHOTOS = [
  {
    src: "/images/unsplash-community.jpg",
    alt: "Smiling Muslim women celebrating together outdoors during a gathering",
  },
  {
    src: "/images/unsplash-mosque.jpg",
    alt: "Serene white mosque with forest green roofs and tall minaret under clear skies",
  },
  {
    src: "/images/unsplash-dates-tasbih.jpg",
    alt: "Bowl of dates beside prayer beads prepared for Ramadan reflection",
  },
] as const;

let cachedRaw: string | null = null;
let cachedParsed: number[] = EMPTY_DAYS;

function subscribeCompletedDays(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getCompletedDaysSnapshot(): number[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_DAYS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter(
          (n): n is number => typeof n === "number" && n >= 1 && n <= 30
        )
      : EMPTY_DAYS;
    return cachedParsed;
  } catch {
    return EMPTY_DAYS;
  }
}

function getCompletedDaysServerSnapshot(): number[] {
  return EMPTY_DAYS;
}

function subscribeNothing() {
  return () => {};
}

function getUnlockedDayClient(): number {
  return getUnlockedRamadanDay();
}

function getUnlockedDayServer(): number {
  return 0;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/** Minimal geometric mosque silhouette (dome + twin minarets) in forest green */
function MosqueSilhouette({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <line
        x1="4"
        y1="62"
        x2="176"
        y2="62"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect x="26" y="18" width="9" height="44" fill="currentColor" />
      <polygon points="30.5,6 24,18 37,18" fill="currentColor" />
      <rect x="24" y="29" width="13" height="2" fill="currentColor" />
      <rect x="145" y="18" width="9" height="44" fill="currentColor" />
      <polygon points="149.5,6 143,18 156,18" fill="currentColor" />
      <rect x="143" y="29" width="13" height="2" fill="currentColor" />
      <path
        d="M58 62V48C58 34 73 25 90 25C107 25 122 34 122 48V62H58Z"
        fill="currentColor"
      />
      <line
        x1="90"
        y1="14"
        x2="90"
        y2="26"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="90" cy="13" r="2" fill="currentColor" />
    </svg>
  );
}

/** Delicate thin-stroke crescent moon used inside each calendar day tile */
function CrescentIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M19.5 14.4A8.2 8.2 0 1 1 9.6 4.5a6.5 6.5 0 0 0 9.9 9.9Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RamadanCalendarApp() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const completedDays = useSyncExternalStore(
    subscribeCompletedDays,
    getCompletedDaysSnapshot,
    getCompletedDaysServerSnapshot
  );

  const unlockedDay = useSyncExternalStore(
    subscribeNothing,
    getUnlockedDayClient,
    getUnlockedDayServer
  );

  const [selectedDayNum, setSelectedDayNum] = useState<number>(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [playingDayNum, setPlayingDayNum] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const selectedDay: RamadanDay = useMemo(
    () => RAMADAN_DAYS[selectedDayNum - 1] ?? RAMADAN_DAYS[0],
    [selectedDayNum]
  );

  const modalPhoto = useMemo(
    () => MODAL_PHOTOS[(selectedDayNum - 1) % MODAL_PHOTOS.length],
    [selectedDayNum]
  );

  const persistCompleted = useCallback((next: number[]) => {
    try {
      const raw = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, raw);
      cachedRaw = raw;
      cachedParsed = next;
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors (private mode)
    }
  }, []);

  const markComplete = useCallback(
    (dayNum: number) => {
      if (completedDays.includes(dayNum)) return;
      const next = [...completedDays, dayNum].sort((a, b) => a - b);
      persistCompleted(next);
    },
    [completedDays, persistCompleted]
  );

  const toggleComplete = useCallback(
    (dayNum: number) => {
      const exists = completedDays.includes(dayNum);
      const next = exists
        ? completedDays.filter((n) => n !== dayNum)
        : [...completedDays, dayNum].sort((a, b) => a - b);
      persistCompleted(next);
    },
    [completedDays, persistCompleted]
  );

  const startDayAudio = useCallback(
    (day: RamadanDay) => {
      if (day.day > unlockedDay) {
        return;
      }
      const audio = audioRef.current;
      if (!audio) return;

      setAudioError(null);

      if (
        playingDayNum === day.day &&
        audio.getAttribute("src") === day.audioUrl
      ) {
        if (isPlaying) {
          audio.pause();
        } else {
          setIsLoading(true);
          audio
            .play()
            .then(() => {
              setIsPlaying(true);
              setIsLoading(false);
            })
            .catch(() => {
              setIsLoading(false);
              setIsPlaying(false);
              setAudioError("Could not start playback. Please tap play again.");
            });
        }
        return;
      }

      setPlayingDayNum(day.day);
      setCurrentTime(0);
      setDuration(0);
      setIsLoading(true);

      audio.src = day.audioUrl;
      audio.load();
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        })
        .catch(() => {
          setIsLoading(false);
          setIsPlaying(false);
          setAudioError("Unable to play this reminder right now. Please try again.");
        });
    },
    [playingDayNum, isPlaying, unlockedDay]
  );

  const handleOpenDay = useCallback(
    (day: RamadanDay) => {
      setSelectedDayNum(day.day);
      setAudioError(null);
      setModalOpen(true);
      if (day.day <= unlockedDay) {
        startDayAudio(day);
      }
    },
    [startDayAudio, unlockedDay]
  );

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const handleStepDay = useCallback(
    (delta: -1 | 1) => {
      const nextNum = Math.min(30, Math.max(1, selectedDayNum + delta));
      if (nextNum === selectedDayNum) return;
      const nextDay = RAMADAN_DAYS[nextNum - 1];
      setSelectedDayNum(nextNum);
      setAudioError(null);
      if (nextNum <= unlockedDay && isPlaying) {
        startDayAudio(nextDay);
      } else if (nextNum > unlockedDay && audioRef.current && isPlaying) {
        audioRef.current.pause();
      }
    },
    [selectedDayNum, isPlaying, startDayAudio, unlockedDay]
  );

  const handleSeek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  // Lock body scroll & bind Escape / Arrow keys while modal is open
  useEffect(() => {
    if (!modalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleCloseModal();
      } else if (event.key === "ArrowLeft") {
        handleStepDay(-1);
      } else if (event.key === "ArrowRight") {
        handleStepDay(1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen, handleCloseModal, handleStepDay]);

  // Wire Media Session API for iOS/Android lock-screen controls
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    const activeDay =
      playingDayNum !== null ? RAMADAN_DAYS[playingDayNum - 1] : selectedDay;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: `Day ${activeDay.day} — Ramadan Reminder`,
      artist: "Ramadan 30 Day Calendar",
      album: "Daily Audio Reminders",
    });

    navigator.mediaSession.setActionHandler("play", () =>
      startDayAudio(activeDay)
    );
    navigator.mediaSession.setActionHandler("pause", () =>
      audioRef.current?.pause()
    );
    navigator.mediaSession.setActionHandler("previoustrack", () => {
      const prev = RAMADAN_DAYS[Math.max(0, activeDay.day - 2)];
      setSelectedDayNum(prev.day);
      startDayAudio(prev);
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      const next = RAMADAN_DAYS[Math.min(29, activeDay.day)];
      setSelectedDayNum(next.day);
      startDayAudio(next);
    });
  }, [playingDayNum, selectedDay, startDayAudio]);

  const isSelectedPlaying = playingDayNum === selectedDay.day && isPlaying;
  const isSelectedCompleted = completedDays.includes(selectedDay.day);
  const isSelectedLocked = selectedDay.day > unlockedDay;
  const showingProgress =
    playingDayNum === selectedDay.day && duration > 0
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0;

  return (
    <div className="min-h-[100svh] w-full overflow-x-clip px-3 py-5 sm:px-6 sm:py-10">
      {/* Single shared audio element for seamless playback */}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => {
          setIsPlaying(true);
          setIsLoading(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onTimeUpdate={(event) => {
          setCurrentTime(event.currentTarget.currentTime);
        }}
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration);
        }}
        onEnded={() => {
          setIsPlaying(false);
          if (playingDayNum !== null) {
            markComplete(playingDayNum);
          }
        }}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
          setAudioError("Could not load this reminder right now. Please try again.");
        }}
      />

      {/* Double-framed architectural print container */}
      <main className="frame-outer mx-auto w-full max-w-[980px] overflow-hidden p-1.5 sm:p-2">
        <div className="frame-inner w-full min-w-0 px-4 py-8 sm:px-10 sm:py-12 md:px-12 md:py-14">
          {/* Ceremonial Header */}
          <header className="relative text-center">
            <p className="hero-enter text-[11px] font-medium uppercase tracking-[0.26em] text-gold/90 sm:tracking-[0.3em]">
              A Month of Reflection &amp; Renewal
            </p>

            <div className="mt-5 grid items-end gap-4 md:grid-cols-[150px_1fr_150px] lg:grid-cols-[180px_1fr_180px]">
              <MosqueSilhouette className="hidden h-auto w-full text-gold-mid/95 md:block" />

              <div className="hero-enter hero-enter-d1 min-w-0">
                <h1 className="text-[clamp(1.85rem,7.2vw,3.2rem)] font-semibold leading-[1.06] tracking-[0.06em] text-gold">
                  RAMADAN 30
                  <br />
                  DAY CALENDAR
                </h1>
                <p className="mt-3 text-[15px] font-normal tracking-[0.03em] text-ivory/80 sm:text-[16px]">
                  Thirty days · Thirty daily audio reminders
                </p>
              </div>

              <MosqueSilhouette className="hidden h-auto w-full text-gold-mid/95 md:block" />
            </div>

            <div className="mx-auto mt-8 max-w-[820px] border-t border-[var(--line-soft)]" />

            <div
              className="mt-4 flex items-center justify-center gap-4 text-[10px] text-gold"
              aria-hidden="true"
            >
              <span>✦</span>
              <span>◇</span>
              <span>✦</span>
            </div>

            <p className="hero-enter hero-enter-d2 mx-auto mt-3 max-w-[52ch] text-[13.5px] leading-relaxed text-ivory/85 sm:text-[14px]">
              Choose a day to listen to its daily Quran, Zikr, and advice audio
              reminder throughout the blessed month.
            </p>
          </header>

          {/* The 30 Days Section */}
          <section aria-labelledby="days-heading" className="mt-10 sm:mt-11">
            <div className="ornament-rule mb-5 text-[11px] font-medium uppercase tracking-[0.28em] text-gold/90">
              <span id="days-heading">The 30 Days</span>
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
              {RAMADAN_DAYS.map((day) => {
                const isLocked = day.day > unlockedDay;
                const isToday = unlockedDay > 0 && day.day === unlockedDay;
                const isSelected =
                  !isLocked &&
                  ((modalOpen && selectedDayNum === day.day) ||
                    playingDayNum === day.day);
                const isCompleted = !isLocked && completedDays.includes(day.day);
                const isThisPlaying =
                  !isLocked && playingDayNum === day.day && isPlaying;

                return (
                  <button
                    key={day.day}
                    type="button"
                    data-selected={isSelected}
                    data-completed={isCompleted}
                    data-locked={isLocked}
                    data-today={isToday}
                    aria-pressed={isSelected}
                    aria-disabled={isLocked}
                    aria-label={
                      isLocked
                        ? `Day ${day.day}, locked until ${formatUnlockDate(day.day)}`
                        : `Day ${day.day}${isToday ? ", today" : ""}${isCompleted ? ", completed" : ""}`
                    }
                    onClick={() => handleOpenDay(day)}
                    className="cal-tile flex min-h-[86px] min-w-0 flex-col justify-between px-3.5 py-3 text-left sm:min-h-[90px]"
                  >
                    <div className="flex w-full items-start justify-between">
                      {isLocked ? (
                        <Lock
                          className="h-[15px] w-[15px] shrink-0 text-gold/50"
                          strokeWidth={1.6}
                        />
                      ) : (
                        <CrescentIcon
                          className={`h-[17px] w-[17px] shrink-0 ${
                            isSelected ? "text-gold-ink/85" : "text-gold/85"
                          }`}
                        />
                      )}
                      <span
                        className={`text-[22px] font-semibold leading-none tracking-[-0.02em] tabular-nums ${
                          isSelected
                            ? "text-gold-ink"
                            : isLocked
                              ? "text-gold/45"
                              : "text-gold"
                        }`}
                      >
                        {day.padded}
                      </span>
                    </div>

                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`text-[10px] font-medium uppercase tracking-[0.14em] tabular-nums ${
                          isSelected
                            ? "text-gold-ink/75"
                            : isLocked
                              ? "text-[var(--muted)]/70"
                              : "text-[var(--muted)]"
                        }`}
                      >
                        {isToday && !isSelected ? "Today" : `Day ${day.padded}`}
                      </span>

                      {isThisPlaying ? (
                        <Volume2
                          className={`h-3 w-3 shrink-0 ${
                            isSelected ? "text-gold-ink" : "text-gold"
                          }`}
                          strokeWidth={1.75}
                        />
                      ) : isCompleted ? (
                        <Check
                          className={`h-3 w-3 shrink-0 ${
                            isSelected ? "text-gold-ink" : "text-gold"
                          }`}
                          strokeWidth={2.25}
                        />
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Quiet progress summary + closing blessing */}
          <footer className="mt-10 flex flex-col items-center gap-2 text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-gold/75 tabular-nums">
              {completedDays.length} / 30 days completed
            </p>
            <p className="text-[14px] font-normal tracking-[0.02em] text-ivory/75">
              May this month bring peace, purpose &amp; blessings{" "}
              <span className="text-gold">✦</span>
            </p>
          </footer>
        </div>
      </main>

      {/* Split-Layout Day Modal (Unsplash photo left · Midnight navy & gold player right) */}
      <div
        className="day-modal-backdrop fixed inset-0 z-40 bg-[#030a15]/75 backdrop-blur-[4px]"
        data-open={modalOpen}
        aria-hidden="true"
        onClick={handleCloseModal}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Day ${selectedDay.day} audio reminder`}
        data-open={modalOpen}
        className="day-modal-panel fixed left-1/2 top-1/2 z-50 flex max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-[780px] flex-col overflow-hidden rounded-[12px] border border-[var(--line-strong)] bg-[var(--frame-bg)] shadow-[0_28px_72px_rgba(0,0,0,0.65)] md:flex-row"
      >
        {/* Left: Unsplash photo */}
        <div className="relative h-[220px] w-full shrink-0 overflow-hidden bg-[var(--surface)] sm:h-[260px] md:h-auto md:w-[46%]">
          <Image
            key={modalPhoto.src}
            src={modalPhoto.src}
            alt={modalPhoto.alt}
            fill
            sizes="(max-width: 768px) 100vw, 360px"
            className="object-cover object-top"
            priority={modalOpen}
          />
        </div>

        {/* Right: Audio player & controls */}
        <div className="flex min-w-0 flex-1 flex-col justify-between overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
          <div>
            {/* Modal header */}
            <div className="flex items-start justify-between gap-3">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.22em] text-gold/85 tabular-nums">
                Day {selectedDay.padded} · Audio Reminder
              </p>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleCloseModal}
                aria-label="Close modal"
                className="btn-press btn-outline -mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-gold shadow-[0_0_0_1px_var(--line-soft)]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div key={selectedDay.day} className="panel-swap mt-4">
              <h2 className="text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] text-gold sm:text-[36px]">
                Day {selectedDay.day}
              </h2>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--muted)]">
                {isSelectedLocked
                  ? `This daily audio reminder unlocks on ${formatUnlockDate(selectedDay.day)}. Please check back on that day to listen.`
                  : "Daily Quran, Zikr & advice recording. Take a quiet moment to listen and reflect."}
              </p>
            </div>

            {isSelectedLocked ? (
              <div className="mt-6 flex items-center gap-3 rounded-[10px] border border-[var(--line-soft)] bg-[var(--surface)] px-4 py-3.5 text-[13.5px] font-medium text-gold">
                <Lock className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Available {formatUnlockDate(selectedDay.day)}</span>
              </div>
            ) : (
              <>
                {/* Play / Pause Button */}
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => startDayAudio(selectedDay)}
                    aria-label={
                      isSelectedPlaying
                        ? `Pause Day ${selectedDay.day}`
                        : `Play Day ${selectedDay.day}`
                    }
                    className="btn-press btn-gold inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full px-6 text-[14px] font-semibold"
                  >
                    {isSelectedPlaying ? (
                      <>
                        <Pause className="h-4 w-4 fill-current" strokeWidth={1.5} />
                        Pause Audio
                      </>
                    ) : (
                      <>
                        <Play
                          className="h-4 w-4 translate-x-[0.5px] fill-current"
                          strokeWidth={1.5}
                        />
                        {isLoading && playingDayNum === selectedDay.day
                          ? "Loading…"
                          : "Play Audio"}
                      </>
                    )}
                  </button>
                </div>

                {/* Scrub Bar */}
                <div className="mt-5">
                  <input
                    type="range"
                    min={0}
                    max={
                      playingDayNum === selectedDay.day && duration > 0
                        ? duration
                        : 100
                    }
                    step={0.1}
                    value={
                      playingDayNum === selectedDay.day && duration > 0
                        ? currentTime
                        : 0
                    }
                    disabled={playingDayNum !== selectedDay.day || duration <= 0}
                    onChange={(event) => handleSeek(Number(event.target.value))}
                    aria-label={`Day ${selectedDay.day} audio progress`}
                    className="audio-scrub w-full disabled:opacity-45"
                    style={{
                      background: `linear-gradient(to right, #e5ca8c ${showingProgress}%, rgba(201,168,97,0.22) ${showingProgress}%)`,
                    }}
                  />
                  <div className="mt-2 flex items-center justify-between text-[11.5px] font-medium text-gold/80 tabular-nums">
                    <span>
                      {playingDayNum === selectedDay.day
                        ? formatTime(currentTime)
                        : "0:00"}
                    </span>
                    <span>
                      {playingDayNum === selectedDay.day && duration > 0
                        ? formatTime(duration)
                        : "—"}
                    </span>
                  </div>
                </div>

                {audioError && (
                  <p className="mt-3 rounded-[6px] border border-[var(--line-soft)] bg-[var(--surface)] px-3.5 py-2 text-[12.5px] text-gold">
                    {audioError}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Footer controls: Mark complete + Prev/Next Day */}
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--line-faint)] pt-5">
            {isSelectedLocked ? (
              <span className="text-[12px] font-medium text-[var(--muted)]">
                Locked until date arrives
              </span>
            ) : (
              <button
                type="button"
                onClick={() => toggleComplete(selectedDay.day)}
                className={`btn-press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium ${
                  isSelectedCompleted
                    ? "bg-gold/15 text-gold shadow-[0_0_0_1px_rgba(229,202,140,0.45)]"
                    : "btn-outline bg-[var(--surface)] text-ivory/85 shadow-[0_0_0_1px_var(--line-soft)]"
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                {isSelectedCompleted ? "Completed" : "Mark complete"}
              </button>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedDay.day <= 1}
                onClick={() => handleStepDay(-1)}
                aria-label="Previous day"
                className="nav-square flex h-9 w-9 items-center justify-center rounded-[5px] text-gold disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                disabled={selectedDay.day >= 30}
                onClick={() => handleStepDay(1)}
                aria-label="Next day"
                className="nav-square flex h-9 w-9 items-center justify-center rounded-[5px] text-gold disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
