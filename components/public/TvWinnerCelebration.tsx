"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { useScreenWakeLock } from "@/lib/useScreenWakeLock";
import {
  Maximize2,
  Minimize2,
  Trophy,
  Medal,
  Search,
  X,
} from "lucide-react";

export interface WinnerDisplayInfo {
  position: number;
  userId?: string;
  name: string;
  prizeAed: number;
  kgLost: number;
  branchLabel: string;
  day1WeightKg?: number;
  finalWeightKg?: number;
}

export interface TopLeaderboardUser {
  rank: number;
  userId: string;
  name: string;
  branchLabel: string;
  day1WeightKg: number;
  finalWeightKg: number;
  kgLost: number;
  prizeAed?: number;
  isOfficialWinner?: boolean;
}

interface TvWinnerCelebrationProps {
  winners: Record<number, WinnerDisplayInfo>;
  top10?: TopLeaderboardUser[];
  totalRegistered?: number;
}

export default function TvWinnerCelebration({
  winners: initialWinners,
  top10: initialTop10 = [],
  totalRegistered: initialTotalRegistered = 0,
}: TvWinnerCelebrationProps) {
  const [winners, setWinners] = useState<Record<number, WinnerDisplayInfo>>(initialWinners);
  useScreenWakeLock();
  const [top10, setTop10] = useState<TopLeaderboardUser[]>(initialTop10);
  const [totalRegistered, setTotalRegistered] = useState<number>(initialTotalRegistered);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TopLeaderboardUser[]>([]);
  const [searchingBackend, setSearchingBackend] = useState(false);
  const [tvPopup, setTvPopup] = useState<{
    position: number;
    seconds: number;
    winner?: WinnerDisplayInfo;
  } | null>(null);
  const popupTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [winnersRevealed, setWinnersRevealed] = useState<boolean>(() =>
    Boolean(
      ((initialWinners as any)?.[1] || (initialWinners as any)?.["1"]) &&
        ((initialWinners as any)?.[2] || (initialWinners as any)?.["2"]) &&
        ((initialWinners as any)?.[3] || (initialWinners as any)?.["3"])
    )
  );

  // Sync state if initial props change
  useEffect(() => {
    setWinners(initialWinners);
    setTop10(initialTop10);
    setTotalRegistered(initialTotalRegistered);
  }, [initialWinners, initialTop10, initialTotalRegistered]);

  // Live time ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          timeZone: "Asia/Dubai",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
      setCurrentDate(
        now.toLocaleDateString("en-US", {
          timeZone: "Asia/Dubai",
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const triggerTvRevealBurst = (isGrand: boolean) => {
    const colors = ["#EC1C23", "#FFD700", "#FFFFFF", "#FFA500"];
    const fireWave = (centerCount: number, sideCount: number) => {
      confetti({
        particleCount: centerCount,
        spread: 120,
        origin: { x: 0.5, y: 0.35 },
        colors,
        disableForReducedMotion: true,
        zIndex: 9999,
      });
      confetti({
        particleCount: sideCount,
        angle: 60,
        spread: 75,
        origin: { x: 0.08, y: 0.65 },
        colors,
        disableForReducedMotion: true,
        zIndex: 9999,
      });
      confetti({
        particleCount: sideCount,
        angle: 120,
        spread: 75,
        origin: { x: 0.92, y: 0.65 },
        colors,
        disableForReducedMotion: true,
        zIndex: 9999,
      });
    };

    fireWave(isGrand ? 140 : 95, isGrand ? 95 : 70);
    setTimeout(() => fireWave(isGrand ? 110 : 80, isGrand ? 85 : 60), 320);
    setTimeout(() => {
      confetti({
        particleCount: isGrand ? 120 : 80,
        angle: 55,
        spread: 85,
        origin: { x: 0.25, y: 0.25 },
        colors,
        disableForReducedMotion: true,
        zIndex: 9999,
      });
      confetti({
        particleCount: isGrand ? 120 : 80,
        angle: 125,
        spread: 85,
        origin: { x: 0.75, y: 0.25 },
        colors,
        disableForReducedMotion: true,
        zIndex: 9999,
      });
    }, 680);
    if (isGrand) {
      setTimeout(() => fireWave(130, 90), 1050);
    }
  };

  // Fetch latest winners, leaderboard, and total registration count
  const refreshData = async (revealedPosition?: number) => {
    try {
      const res = await fetch(`/api/public/winners?t=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        if (data.winners) {
          setWinners((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.winners)
              ? prev
              : data.winners
          );
          if (revealedPosition && data.winners[revealedPosition]) {
            if (popupTimerRef.current) clearInterval(popupTimerRef.current);
            setTvPopup({
              position: revealedPosition,
              seconds: 0,
              winner: data.winners[revealedPosition],
            });
            triggerTvRevealBurst(revealedPosition === 1 || revealedPosition === 2);
          }
        }
        if (data.top10) {
          setTop10((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.top10)
              ? prev
              : data.top10
          );
        }
        if (typeof data.totalRegistered === "number") {
          setTotalRegistered((prev) =>
            prev === data.totalRegistered ? prev : data.totalRegistered
          );
        }
      }
    } catch (err) {
      console.error("Failed to refresh winners:", err);
    }
  };

  // Real-time Push via Server-Sent Events (SSE)
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;

    const connectSSE = () => {
      try {
        eventSource = new EventSource("/api/public/winners/stream");

        eventSource.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data || "{}");
            if (payload.action === "REVEAL_COUNTDOWN" && payload.position) {
              if (popupTimerRef.current) clearInterval(popupTimerRef.current);

              let remaining = payload.seconds || 5;
              setTvPopup({ position: payload.position, seconds: remaining });

              popupTimerRef.current = setInterval(() => {
                remaining -= 1;
                if (remaining > 0) {
                  setTvPopup((prev) =>
                    prev ? { ...prev, seconds: remaining } : null
                  );
                } else {
                  if (popupTimerRef.current) clearInterval(popupTimerRef.current);
                }
              }, 1000);
              return;
            }

            if (payload.action === "CLOSE_POPUP") {
              if (popupTimerRef.current) clearInterval(popupTimerRef.current);
              setTvPopup(null);
              return;
            }

            if (payload.action === "WINNERS_UPDATED") {
              refreshData(payload.revealedPosition);
              return;
            }
          } catch {
            // Non-JSON ping
          }
          refreshData();
        };

        eventSource.onerror = () => {
          eventSource?.close();
          reconnectTimeout = setTimeout(connectSSE, 4000);
        };
      } catch (e) {
        // SSE not supported or blocked
      }
    };

    connectSSE();

    return () => {
      if (eventSource) {
        eventSource.close();
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      if (popupTimerRef.current) {
        clearInterval(popupTimerRef.current);
      }
    };
  }, []);

  const first = (winners as any)?.[1] || (winners as any)?.["1"];
  const second = (winners as any)?.[2] || (winners as any)?.["2"];
  const third = (winners as any)?.[3] || (winners as any)?.["3"];
  const hasOfficialWinners = Boolean(first && second && third);

  // Failsafe 6s polling only before official winners are selected
  useEffect(() => {
    if (hasOfficialWinners) return;
    const fallbackInterval = setInterval(() => refreshData(), 6000);
    return () => clearInterval(fallbackInterval);
  }, [hasOfficialWinners]);

  // Sync winnersRevealed immediately once all 3 winners are published
  useEffect(() => {
    setWinnersRevealed(hasOfficialWinners);
  }, [hasOfficialWinners]);

  // Celebratory Confetti Loop (once any winner is published, paused during 5s countdown)
  const hasAnyWinner = Boolean(first || second || third);
  const isCountingDown = Boolean(tvPopup && tvPopup.seconds > 0);
  useEffect(() => {
    if (!hasAnyWinner || isCountingDown) return;

    const fireLeft = (count = 75) => {
      confetti({
        particleCount: count,
        angle: 60,
        spread: 75,
        origin: { x: 0, y: 0.65 },
        colors: ["#EC1C23", "#FFD700", "#FFFFFF", "#FFA500"],
        disableForReducedMotion: true,
        zIndex: 9999,
      });
    };

    const fireRight = (count = 75) => {
      confetti({
        particleCount: count,
        angle: 120,
        spread: 75,
        origin: { x: 1, y: 0.65 },
        colors: ["#EC1C23", "#FFD700", "#FFFFFF", "#FFA500"],
        disableForReducedMotion: true,
        zIndex: 9999,
      });
    };

    const fireCenter = (count = 100) => {
      confetti({
        particleCount: count,
        spread: 120,
        origin: { x: 0.5, y: 0.3 },
        colors: ["#EC1C23", "#FFD700", "#FFFFFF", "#FF3B30"],
        disableForReducedMotion: true,
        zIndex: 9999,
      });
    };

    // Grand opening salvo
    fireCenter(110);
    fireLeft(70);
    fireRight(70);
    const t1 = setTimeout(() => {
      fireLeft(80);
      fireRight(80);
    }, 350);
    const t2 = setTimeout(() => {
      fireCenter(100);
    }, 750);
    const t3 = setTimeout(() => {
      fireLeft(75);
      fireRight(75);
    }, 1200);

    let step = 0;
    const loopInterval = setInterval(() => {
      if (step % 3 === 0) {
        fireLeft();
        fireRight();
        fireCenter(70);
      } else if (step % 3 === 1) {
        fireCenter(100);
      } else {
        fireLeft();
        fireRight();
      }
      step++;
    }, 2800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearInterval(loopInterval);
    };
  }, [hasAnyWinner, isCountingDown]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const basePool = useMemo(() => top10.slice(0, 100), [top10]);
  const trimmedSearch = searchQuery.trim();
  const isSearching = trimmedSearch.length > 0;

  // Public backend search (returns only name, club, and weights)
  useEffect(() => {
    if (!trimmedSearch) {
      setSearchResults([]);
      setSearchingBackend(false);
      return;
    }

    const controller = new AbortController();
    setSearchingBackend(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/public/winners?search=${encodeURIComponent(trimmedSearch)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!res.ok) {
          setSearchingBackend(false);
          return;
        }
        const data = await res.json();
        const rankById = new Map(basePool.map((u) => [u.userId, u.rank]));
        const mapped: TopLeaderboardUser[] = (data.results || []).map(
          (u: any, idx: number) => ({
            rank: rankById.get(u.userId) ?? idx + 1,
            userId: u.userId,
            name: u.name,
            branchLabel: u.branchLabel,
            day1WeightKg: u.day1WeightKg,
            finalWeightKg: u.finalWeightKg,
            kgLost: u.kgLost,
          })
        );
        setSearchResults(mapped);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.error("Public search failed:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchingBackend(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedSearch, basePool]);

  const isMarqueeActive =
    !winnersRevealed && !isSearching && basePool.length > 1;
  const marqueeDurationSec = Math.max(10, basePool.length * 0.85);
  const marqueeRows = useMemo(
    () => (basePool.length > 1 ? [...basePool, ...basePool] : basePool),
    [basePool]
  );

  const tvPositionLabel = (pos: number) =>
    pos === 1 ? "1ST PLACE CHAMPION" : pos === 2 ? "2ND PLACE" : "3RD PLACE";

  return (
    <div className="relative min-h-screen w-full bg-[#050505] text-white flex flex-col justify-between overflow-x-hidden select-none font-sans p-3 sm:p-5 lg:p-6 box-border">
      {/* Synced Countdown & Winner Reveal Popup for Gym TVs */}
      {tvPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 pointer-events-none">
          <div className="relative w-full max-w-2xl rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black p-6 sm:p-10 text-center shadow-2xl shadow-amber-500/25">
            {tvPopup.seconds > 0 ? (
              <div>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-400/20 border-2 border-amber-400 mb-4">
                  <Trophy className="w-8 h-8 text-amber-400 animate-bounce" />
                </div>
                <p className="text-xs sm:text-sm font-black uppercase tracking-[0.25em] text-amber-400 mb-3">
                  Revealing {tvPositionLabel(tvPopup.position)} In
                </p>
                <div
                  key={tvPopup.seconds}
                  className="animate-winner-pop text-7xl sm:text-9xl font-black font-mono text-white tracking-tight leading-none drop-shadow-xl"
                >
                  {tvPopup.seconds}
                </div>
                <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-zinc-400 mt-5">
                  Face Off Fitness · 30-Day Challenge
                </p>
              </div>
            ) : tvPopup.winner ? (
              <div className="animate-winner-pop">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black text-xs sm:text-sm font-black uppercase tracking-widest shadow-lg mb-4">
                  <Trophy className="w-4 h-4 text-black" />
                  <span>{tvPositionLabel(tvPopup.position)}</span>
                </div>

                {tvPopup.winner.userId && (
                  <p className="text-sm sm:text-base font-bold font-mono uppercase text-zinc-400 mb-1">
                    {tvPopup.winner.userId}
                  </p>
                )}
                <h2 className="text-3xl sm:text-5xl font-black uppercase text-white tracking-tight leading-tight">
                  {tvPopup.winner.name}
                </h2>
                <p className="text-sm sm:text-base font-bold text-amber-400 mt-1">
                  {tvPopup.winner.branchLabel} Club
                </p>

                <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-zinc-800">
                  <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3 sm:p-4">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                      Start Weight
                    </span>
                    <span className="text-lg sm:text-2xl font-black font-mono text-white mt-1 block">
                      {typeof tvPopup.winner.day1WeightKg === "number"
                        ? `${tvPopup.winner.day1WeightKg.toFixed(3)} KG`
                        : "—"}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3 sm:p-4">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                      Final Weight
                    </span>
                    <span className="text-lg sm:text-2xl font-black font-mono text-white mt-1 block">
                      {typeof tvPopup.winner.finalWeightKg === "number"
                        ? `${tvPopup.winner.finalWeightKg.toFixed(3)} KG`
                        : "—"}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-red-950/40 border border-gymRed/60 p-3 sm:p-4">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-red-300 block">
                      Total Lost
                    </span>
                    <span className="text-lg sm:text-2xl font-black font-mono text-gymRed mt-1 block">
                      -{Number(tvPopup.winner.kgLost).toFixed(3)} KG
                    </span>
                  </div>
                </div>

                <div className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/50">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Cash Prize:
                  </span>
                  <span className="text-lg sm:text-2xl font-black font-mono text-amber-400">
                    {tvPopup.winner.prizeAed.toLocaleString()} AED
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Background Ambience Dynamic Lighting */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-[60vw] max-w-[800px] h-[350px] bg-gymRed/15 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="fixed top-1/2 left-8 w-[30vw] max-w-[450px] h-[300px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="fixed top-1/2 right-8 w-[30vw] max-w-[450px] h-[300px] bg-red-600/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Top Header Bar */}
      <header className="w-full grid grid-cols-1 sm:grid-cols-3 items-center shrink-0  gap-3">
        {/* Left: Live Registration Counter */}
        <div className="flex items-center justify-center sm:justify-start order-2 sm:order-1">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-red-950/70 via-zinc-900 to-zinc-950 border border-gymRed/40 shadow-md">
            <span className="w-2.5 h-2.5 rounded-full bg-gymRed animate-ping" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-300">
              Live
            </span>
          </div>
        </div>

        {/* Center: Brand Logo */}
        <div className="flex items-center justify-center order-1 sm:order-2">
          <div className="relative w-36 h-10 sm:w-48 sm:h-14 lg:w-56 lg:h-16">
            <Image
              src="/logo.png"
              alt="Face Off Fitness"
              fill
              className="object-contain object-center"
              priority
            />
          </div>
        </div>

        {/* Right: Dubai Live Clock & Fullscreen Toggle */}
        <div className="flex items-center justify-center sm:justify-end gap-3 sm:gap-5 order-3">
          {currentTime && (
            <div className="text-right">
              <span className="text-xs sm:text-base lg:text-lg xl:text-xl font-mono font-black text-white tracking-widest block">
                {currentTime}
              </span>
              <span className="text-[8px] sm:text-[10px] uppercase tracking-widest text-zinc-400 font-semibold block">
                {currentDate} · Dubai, UAE
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 sm:p-2 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-all shadow-md hover:scale-105"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Main Single-Window Showcase: Podium + Top 10 Leaders together without toggle */}
      <main className="w-full flex-1 flex flex-col justify-start items-center z-10 max-w-7xl mx-auto">
        {/* Title Announcement Header */}
        <div className="text-center shrink-0 space-y-1 mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-md">
            <Trophy className="w-3.5 h-3.5 text-amber-400 animate-bounce" />
            <span>30-Day Weight Loss Challenge</span>
          </div>

          <h1 className="text-xl sm:text-3xl md:text-4xl font-black uppercase text-white tracking-tight leading-tight drop-shadow-xl">
            Official Winners &{" "}
            <span className="text-gymRed">
              {winnersRevealed ? "Top 10 Leaders" : "Leaderboard"}
            </span>
          </h1>
        </div>

        {/* Section 1: Top 3 Podium Champions */}
        <section className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-stretch md:items-end">
            {/* 2nd Place (Silver - Left) */}
            <div className="order-2 md:order-1 bg-gradient-to-b from-zinc-900/95 to-zinc-950/95 border-2 border-zinc-400/80 rounded-2xl p-4 sm:p-5 text-center relative shadow-2xl backdrop-blur-md flex flex-col justify-between ">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-zinc-200 via-zinc-100 to-zinc-300 text-black text-[10px] sm:text-xs font-black uppercase tracking-widest px-3.5 py-0.5 rounded-full shadow-xl border border-white/60 whitespace-nowrap">
                🥈 2ND PLACE
              </div>

              <div className="pt-2">
                {second && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 2) && second.userId && (
                  <p className="text-[10px] sm:text-xs font-bold font-mono text-zinc-400 uppercase line-clamp-1 mb-0.5">
                    {second.userId}
                  </p>
                )}
                <h3 className="text-base sm:text-xl font-black text-white uppercase tracking-tight line-clamp-1">
                  {second && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 2) ? second.name : "To Be Announced"}
                </h3>
                <p className="text-[10px] sm:text-xs font-bold text-zinc-400 mt-0.5">
                  {second && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 2)
                    ? `${second.branchLabel} Club`
                    : "Face Off Fitness"}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-800/90 flex items-center justify-around gap-2">
                <div className="bg-black/70 rounded-xl py-1.5 px-3 border border-zinc-800 flex-1">
                  <span className="text-[9px] text-zinc-400 uppercase font-bold block">
                    Weight Lost
                  </span>
                  <span className="text-base sm:text-xl font-black text-gymRed font-mono tracking-tight block">
                    {second && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 2) ? `-${Number(second.kgLost).toFixed(3)} KG` : "—"}
                  </span>
                </div>

                <div className="bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 rounded-xl py-1.5 px-3 border-2 border-amber-400/60 shadow-lg flex-1">
                  <span className="text-[9px] text-amber-300 uppercase font-black block">
                    Cash Prize
                  </span>
                  <span className="text-sm sm:text-lg font-black text-amber-400 font-mono tracking-tight block">
                    5,000 AED
                  </span>
                </div>
              </div>
            </div>

            {/* 1st Place (Gold Champion - Center Hero) */}
            <div className="order-1 md:order-2 bg-gradient-to-b from-zinc-900 via-zinc-900/95 to-zinc-950 border-4 border-amber-400 rounded-2xl p-4 sm:p-6 text-center relative shadow-2xl shadow-amber-950/40 md:-translate-y-2 backdrop-blur-md flex flex-col justify-between">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black text-xs sm:text-sm font-black uppercase tracking-widest px-4 py-1 rounded-full shadow-2xl border-2 border-amber-200 flex items-center gap-1.5 whitespace-nowrap">
                <Trophy className="w-3.5 h-3.5 text-black shrink-0" />
                <span> 1ST PLACE CHAMPION</span>
              </div>

              <div className="pt-2">
                {first && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 1) && first.userId && (
                  <p className="text-xs sm:text-sm font-black font-mono text-amber-300/90 uppercase line-clamp-1 mb-0.5">
                    {first.userId}
                  </p>
                )}
                <h2 className="text-xl sm:text-3xl font-black text-white uppercase tracking-tight leading-tight line-clamp-1">
                  {first && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 1) ? first.name : "To Be Announced"}
                </h2>
                <p className="text-xs sm:text-sm font-black text-amber-400/90 mt-0.5">
                  {first && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 1)
                    ? `${first.branchLabel} Club`
                    : "Official Champion"}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-800/90 flex items-center justify-around gap-2">
                <div className="bg-black/80 rounded-xl py-1.5 px-3 border border-zinc-800 shadow-inner flex-1">
                  <span className="text-[9px] text-zinc-400 uppercase font-black block">
                    Weight Lost
                  </span>
                  <span className="text-lg sm:text-2xl font-black text-gymRed font-mono tracking-tight block">
                    {first && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 1) ? `-${Number(first.kgLost).toFixed(3)} KG` : "—"}
                  </span>
                </div>

                <div className="bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 rounded-xl py-1.5 px-3 border-2 border-amber-400/60 shadow-lg flex-1">
                  <span className="text-[9px] text-amber-300 uppercase font-black block">
                    Grand Prize
                  </span>
                  <span className="text-base sm:text-2xl font-black text-amber-400 font-mono tracking-tight block">
                    10,000 AED
                  </span>
                </div>
              </div>
            </div>

            {/* 3rd Place (Bronze - Right) */}
            <div className="order-3 bg-gradient-to-b from-zinc-900/95 to-zinc-950/95 border-2 border-amber-700/80 rounded-2xl p-4 sm:p-5 text-center relative shadow-2xl backdrop-blur-md flex flex-col justify-between ">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 text-white text-[10px] sm:text-xs font-black uppercase tracking-widest px-3.5 py-0.5 rounded-full shadow-xl border border-amber-500/60 whitespace-nowrap">
                🥉 3RD PLACE
              </div>

              <div className="pt-2">
                {third && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 3) && third.userId && (
                  <p className="text-[10px] sm:text-xs font-bold font-mono text-zinc-400 uppercase line-clamp-1 mb-0.5">
                    {third.userId}
                  </p>
                )}
                <h3 className="text-base sm:text-xl font-black text-white uppercase tracking-tight line-clamp-1">
                  {third && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 3) ? third.name : "To Be Announced"}
                </h3>
                <p className="text-[10px] sm:text-xs font-bold text-zinc-400 mt-0.5">
                  {third && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 3)
                    ? `${third.branchLabel} Club`
                    : "Face Off Fitness"}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-800/90 flex items-center justify-around gap-2">
                <div className="bg-black/70 rounded-xl py-1.5 px-3 border border-zinc-800 flex-1">
                  <span className="text-[9px] text-zinc-400 uppercase font-bold block">
                    Weight Lost
                  </span>
                  <span className="text-base sm:text-xl font-black text-gymRed font-mono tracking-tight block">
                    {third && !(tvPopup && tvPopup.seconds > 0 && tvPopup.position === 3) ? `-${Number(third.kgLost).toFixed(3)} KG` : "—"}
                  </span>
                </div>

                <div className="bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 rounded-xl py-1.5 px-3 border-2 border-amber-400/60 shadow-lg flex-1">
                  <span className="text-[9px] text-amber-300 uppercase font-black block">
                    Cash Prize
                  </span>
                  <span className="text-sm sm:text-lg font-black text-amber-400 font-mono tracking-tight block">
                    3,000 AED
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Top 10 Leaders on the SAME window */}
        <section className="w-full bg-zinc-950/90 border border-zinc-800/90 rounded-2xl p-3 sm:p-4 shadow-2xl backdrop-blur-xl mt-4">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <Medal className="w-4 h-4" />
              </div>
              <h2 className="text-sm sm:text-base font-black uppercase text-white tracking-tight flex items-center gap-2">
                <span>
                  {winnersRevealed ? "Top 10 Leaders" : "Leaderboard"}
                </span>
                
              </h2>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search participant or club..."
                className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-gymRed transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-[10px] font-black uppercase tracking-wider text-zinc-400 mt-2">
            <div className="col-span-1 text-center">Rank</div>
            <div className={winnersRevealed ? "col-span-4" : "col-span-5"}>Participant Name</div>
            <div className={`${winnersRevealed ? "col-span-3" : "col-span-4"} text-center`}>Club</div>
            <div className="col-span-2 text-right">Start / Final</div>
            {winnersRevealed && <div className="col-span-2 text-right">Total Lost</div>}
          </div>

          {/* Leaderboard Rows */}
          <div
            className={`mt-2 overflow-hidden ${
              isMarqueeActive ? "h-[380px] sm:h-[440px]" : ""
            }`}
          >
            {top10.length === 0 && !isSearching ? (
              <div className="py-6 text-center text-zinc-500 text-xs">
                No verified participants on the leaderboard yet.
              </div>
            ) : isSearching && searchingBackend ? (
              <div className="py-6 text-center text-zinc-400 text-xs">
                Searching participants...
              </div>
            ) : isSearching && searchResults.length === 0 ? (
              <div className="py-6 text-center text-zinc-500 text-xs">
                No participants match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div
                style={
                  isMarqueeActive
                    ? ({
                        "--marquee-duration": `${marqueeDurationSec}s`,
                      } as React.CSSProperties)
                    : undefined
                }
                className={`flex flex-col gap-1.5 ${
                  isMarqueeActive ? "animate-tv-marquee" : ""
                }`}
              >
                {(isSearching
                  ? searchResults
                  : winnersRevealed
                  ? basePool.filter((u) => !u.isOfficialWinner && u.rank >= 4).slice(0, 7)
                  : marqueeRows
                ).map((user, idx) => {
                  const rowKey = `${user.userId || user.rank}-${idx}`;
                  const isFirst = winnersRevealed && user.rank === 1;
                  const isSecond = winnersRevealed && user.rank === 2;
                  const isThird = winnersRevealed && user.rank === 3;

                  let rowBorder = "border-zinc-800/80";
                  let rowBg = "bg-zinc-900/50";
                  let rankLabel = winnersRevealed ? `#${user.rank}` : "—";

                  if (isFirst) {
                    rowBorder = "border-amber-400/80";
                    rowBg =
                      "bg-gradient-to-r from-amber-500/20 via-zinc-900/90 to-zinc-950";
                    rankLabel = "🥇 1";
                  } else if (isSecond) {
                    rowBorder = "border-zinc-300/80";
                    rowBg =
                      "bg-gradient-to-r from-zinc-300/20 via-zinc-900/90 to-zinc-950";
                    rankLabel = "🥈 2";
                  } else if (isThird) {
                    rowBorder = "border-amber-700/80";
                    rowBg =
                      "bg-gradient-to-r from-amber-700/20 via-zinc-900/90 to-zinc-950";
                    rankLabel = "🥉 3";
                  }

                  return (
                    <div
                      key={rowKey}
                      className={`w-full rounded-xl border ${rowBorder} ${rowBg} px-3 py-1.5 sm:py-2 flex items-center justify-between md:grid md:grid-cols-12 gap-2 shadow-sm text-xs sm:text-sm shrink-0`}
                    >
                      <div className="col-span-1 flex items-center md:justify-center">
                        <span className="font-mono font-black text-xs sm:text-sm text-white">
                          {rankLabel}
                        </span>
                      </div>

                      <div
                        className={`${
                          winnersRevealed ? "col-span-4" : "col-span-5"
                        } flex items-center gap-2 min-w-0`}
                      >
                        <span className="font-black uppercase text-white truncate">
                          {user.name}
                        </span>
                        {user.userId && (
                          <span className="text-xs font-mono font-semibold text-zinc-400 shrink-0">
                            {user.userId}
                          </span>
                        )}
                      </div>

                      <div
                        className={`hidden md:block ${
                          winnersRevealed ? "col-span-3" : "col-span-4"
                        } text-center text-zinc-300 text-xs truncate`}
                      >
                        {user.branchLabel}
                      </div>

                      <div className="hidden md:block col-span-2 text-right font-mono text-zinc-400 text-xs">
                        {user.day1WeightKg.toFixed(3)} →{" "}
                        {user.finalWeightKg.toFixed(3)} kg
                      </div>

                      {winnersRevealed && (
                        <div className="col-span-2 text-right">
                          <span className="font-mono font-black text-gymRed text-sm sm:text-base">
                            -{Number(user.kgLost).toFixed(3)} KG
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full shrink-0 pt-3 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between text-[10px] text-zinc-500 uppercase tracking-widest font-semibold z-10 gap-2">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center sm:justify-start">
          <span>Official 30-Day Fitness Challenge</span>
          <span>·</span>
          <span>Verified Floor Staff</span>
          <span>·</span>
          <span>Live Results</span>
        </div>
        <div>
          <span>Face Off Fitness · Dubai, UAE</span>
        </div>
      </footer>
    </div>
  );
}
