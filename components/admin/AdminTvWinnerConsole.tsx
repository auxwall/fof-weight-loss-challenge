"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { useScreenWakeLock } from "@/lib/useScreenWakeLock";
import { Maximize2, Minimize2, Trophy, Medal, CheckCircle2, X, UserPlus } from "lucide-react";
import type { WinnerDisplayInfo, TopLeaderboardUser } from "@/components/public/TvWinnerCelebration";

export interface AdminCandidate {
  userId: string;
  name: string;
  mobile: string;
  gender: string;
  branchLabel: string;
  day1Weight: number;
  finalWeight: number;
  kgLost: number;
}

export interface AdminWinnerInfo extends WinnerDisplayInfo {
  userId: string;
}

interface AdminTvWinnerConsoleProps {
  candidates: AdminCandidate[];
  initialWinners: Record<number, AdminWinnerInfo>;
  initialTop50: TopLeaderboardUser[];
  totalRegistered: number;
}

const POSITION_LABELS: Record<number, string> = {
  1: "1ST PLACE CHAMPION",
  2: "2ND PLACE",
  3: "3RD PLACE",
};

export default function AdminTvWinnerConsole({ candidates, initialWinners, initialTop50, totalRegistered: initialTotalRegistered }: AdminTvWinnerConsoleProps) {
  const [winners, setWinners] = useState<Record<number, AdminWinnerInfo>>(initialWinners);
  useScreenWakeLock();
  const [top50, setTop50] = useState<TopLeaderboardUser[]>(initialTop50);
  const [totalRegistered, setTotalRegistered] = useState<number>(initialTotalRegistered);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");

  // Popup state for 5-second countdown -> winner details reveal
  const [revealModal, setRevealModal] = useState<{
    position: 1 | 2 | 3;
    seconds: number;
    candidate: AdminCandidate;
    prizeAed: number;
  } | null>(null);
  const [savingError, setSavingError] = useState<string | null>(null);

  const first = winners[1];
  const second = winners[2];
  const third = winners[3];
  const allThreePublished = Boolean(first && second && third);

  // Live Dubai clock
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

  // Refresh leaderboard from public endpoint so ranks stay accurate after each publish
  const refreshLeaderboard = async () => {
    try {
      const res = await fetch(`/api/public/winners?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        if (data.top10) {
          setTop50((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.top10) ? prev : data.top10
          );
        }
        if (typeof data.totalRegistered === "number") {
          setTotalRegistered((prev) =>
            prev === data.totalRegistered ? prev : data.totalRegistered
          );
        }
      }
    } catch (err) {
      console.error("Failed to refresh leaderboard:", err);
    }
  };

  // Celebratory confetti loop once any winner is published (paused during 5s countdown)
  const hasAnyWinner = Boolean(first || second || third);
  const isCountingDown = Boolean(revealModal && revealModal.seconds > 0);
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

    return () => clearInterval(loopInterval);
  }, [hasAnyWinner, isCountingDown]);

  // Multi-wave burst confetti helper for individual or grand reveals
  const fireRevealBurst = (isGrand: boolean) => {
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

  // Open popup with 5-second countdown, then reveal winner details + weights in the same popup
  const handleSelectWinner = (pos: 1 | 2 | 3) => {
    if (revealModal) return;

    const assignedElsewhere = new Set(
      Object.values(winners)
        .filter((w) => w.position !== pos)
        .map((w) => w.userId)
    );

    const preferred = candidates[pos - 1];
    const candidate =
      preferred && !assignedElsewhere.has(preferred.userId)
        ? preferred
        : candidates.find((c) => !assignedElsewhere.has(c.userId));

    if (!candidate) {
      setSavingError("No eligible participant available for this position.");
      return;
    }

    const prizeAed = pos === 1 ? 10000 : pos === 2 ? 5000 : 3000;
    setSavingError(null);
    setRevealModal({ position: pos, seconds: 5, candidate, prizeAed });

    // Trigger 5-second countdown simultaneously on all connected /winners TVs
    fetch("/api/admin/winners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "COUNTDOWN", position: pos }),
    }).catch(() => {});

    let remaining = 5;
    const timer = setInterval(async () => {
      remaining -= 1;
      if (remaining > 0) {
        setRevealModal((prev) =>
          prev ? { ...prev, seconds: remaining } : null
        );
      } else {
        clearInterval(timer);
        try {
          const res = await fetch("/api/admin/winners", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ position: pos, userId: candidate.userId }),
          });
          if (!res.ok) {
            const d = await res.json().catch(() => ({}));
            throw new Error(d.error || "Failed to publish winner.");
          }

          setWinners((prev) => {
            const next = { ...prev };
            for (const p of [1, 2, 3]) {
              if (next[p]?.userId === candidate.userId) {
                delete next[p];
              }
            }
            next[pos] = {
              position: pos,
              userId: candidate.userId,
              name: candidate.name,
              prizeAed,
              kgLost: candidate.kgLost,
              branchLabel: candidate.branchLabel,
            };
            return next;
          });
          setRevealModal((prev) => (prev ? { ...prev, seconds: 0 } : null));
          fireRevealBurst(pos === 1 || pos === 2);
          refreshLeaderboard();
        } catch (err: any) {
          setRevealModal(null);
          setSavingError(err?.message || "Failed to publish winner.");
        }
      }
    }, 1000);
  };

  const handleDeselect = async (pos: 1 | 2 | 3) => {
    setWinners((prev) => {
      const next = { ...prev };
      delete next[pos];
      return next;
    });
    try {
      await fetch(`/api/admin/winners?position=${pos}`, { method: "DELETE" });
      refreshLeaderboard();
    } catch (e) {
      console.error("Failed to deselect winner:", e);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Reset and clear all published winners?")) return;
    setWinners({});
    try {
      await fetch("/api/admin/winners", { method: "DELETE" });
      refreshLeaderboard();
    } catch (e) {
      console.error("Failed to clear winners:", e);
    }
  };

  const handleCloseRevealModal = () => {
    setRevealModal(null);
    fetch("/api/admin/winners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CLOSE_POPUP" }),
    }).catch(() => {});
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Pool of 100 participants, continuous CSS marquee until all 3 winners are published
  const basePool = useMemo(() => top50.slice(0, 100), [top50]);
  const isMarqueeActive = !allThreePublished && basePool.length > 1;
  const marqueeDurationSec = Math.max(10, basePool.length * 0.85);
  const marqueeRows = useMemo(
    () => (basePool.length > 1 ? [...basePool, ...basePool] : basePool),
    [basePool]
  );

  return (
    <div className="relative min-h-screen w-full bg-[#050505] text-white flex flex-col justify-between overflow-x-hidden select-none font-sans p-3 sm:p-5 lg:p-6 box-border">
      {/* Countdown & Winner Details Popup */}
      {revealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="relative w-full max-w-2xl rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black p-6 sm:p-10 text-center shadow-2xl shadow-amber-500/25">
            {revealModal.seconds > 0 ? (
              <div>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-400/20 border-2 border-amber-400 mb-4">
                  <Trophy className="w-8 h-8 text-amber-400 animate-bounce" />
                </div>
                <p className="text-xs sm:text-sm font-black uppercase tracking-[0.25em] text-amber-400 mb-3">
                  Revealing {POSITION_LABELS[revealModal.position]} In
                </p>
                <div
                  key={revealModal.seconds}
                  className="animate-winner-pop text-7xl sm:text-9xl font-black font-mono text-white tracking-tight leading-none drop-shadow-xl"
                >
                  {revealModal.seconds}
                </div>
                <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-zinc-400 mt-5">
                  Face Off Fitness · 30-Day Challenge
                </p>
              </div>
            ) : (
              <div className="animate-winner-pop">
                <button
                  type="button"
                  onClick={handleCloseRevealModal}
                  className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white transition-colors"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black text-xs sm:text-sm font-black uppercase tracking-widest shadow-lg mb-4">
                  <Trophy className="w-4 h-4 text-black" />
                  <span>{POSITION_LABELS[revealModal.position]}</span>
                </div>

                <p className="text-sm sm:text-base font-bold font-mono uppercase text-zinc-400 mb-1">
                  {revealModal.candidate.userId}
                </p>
                <h2 className="text-3xl sm:text-5xl font-black uppercase text-white tracking-tight leading-tight">
                  {revealModal.candidate.name}
                </h2>
                <p className="text-sm sm:text-base font-bold text-amber-400 mt-1">
                  {revealModal.candidate.branchLabel} Club
                </p>

                <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-zinc-800">
                  <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3 sm:p-4">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                      Start Weight
                    </span>
                    <span className="text-lg sm:text-2xl font-black font-mono text-white mt-1 block">
                      {revealModal.candidate.day1Weight.toFixed(3)} KG
                    </span>
                  </div>

                  <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3 sm:p-4">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                      Final Weight
                    </span>
                    <span className="text-lg sm:text-2xl font-black font-mono text-white mt-1 block">
                      {revealModal.candidate.finalWeight.toFixed(3)} KG
                    </span>
                  </div>

                  <div className="rounded-2xl bg-red-950/40 border border-gymRed/60 p-3 sm:p-4">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-red-300 block">
                      Total Lost
                    </span>
                    <span className="text-lg sm:text-2xl font-black font-mono text-gymRed mt-1 block">
                      -{revealModal.candidate.kgLost.toFixed(3)} KG
                    </span>
                  </div>
                </div>

                <div className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/50">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Cash Prize:
                  </span>
                  <span className="text-lg sm:text-2xl font-black font-mono text-amber-400">
                    {revealModal.prizeAed.toLocaleString()} AED
                  </span>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleCloseRevealModal}
                    className="px-8 py-3 rounded-2xl bg-white hover:bg-zinc-200 text-black text-sm sm:text-base font-black uppercase tracking-wider shadow-xl transition-all hover:scale-105"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Background Ambience Dynamic Lighting */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-[60vw] max-w-[800px] h-[350px] bg-gymRed/15 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="fixed top-1/2 left-8 w-[30vw] max-w-[450px] h-[300px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="fixed top-1/2 right-8 w-[30vw] max-w-[450px] h-[300px] bg-red-600/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Top Header Bar */}
      <header className="w-full grid grid-cols-1 sm:grid-cols-3 items-center shrink-0 gap-3">
        {/* Left: Live Status */}
        <div className="flex items-center justify-center sm:justify-start gap-3 order-2 sm:order-1">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-red-950/70 via-zinc-900 to-zinc-950 border border-gymRed/40 shadow-md">
            <span className="w-2.5 h-2.5 rounded-full bg-gymRed animate-ping" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-300">
              Live
            </span>
          </div>

          {savingError && (
            <span className="text-xs font-semibold text-red-400 bg-red-950/60 border border-red-700/50 px-3 py-1 rounded-full">
              {savingError}
            </span>
          )}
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

        {/* Right: Dubai Live Clock, Reset & Fullscreen Toggle */}
        <div className="flex items-center justify-center sm:justify-end gap-2 sm:gap-4 order-3">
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

      {/* Main Single-Window Showcase: Podium + Top 10 Leaders */}
      <main className="w-full flex-1 flex flex-col justify-start items-center  z-10 max-w-7xl mx-auto">
        {/* Title Announcement Header */}
        <div className="text-center shrink-0 space-y-1 mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-md">
            <Trophy className="w-3.5 h-3.5 text-amber-400 animate-bounce" />
            <span>30-Day Weight Loss Challenge</span>
          </div>

          <h1 className="text-xl sm:text-3xl md:text-4xl font-black uppercase text-white tracking-tight leading-tight drop-shadow-xl">
            Official Winners &{" "}
            <span className="text-gymRed">
              {allThreePublished ? "Top 10 Leaders" : "Live Leaderboard"}
            </span>
          </h1>
        </div>

        {/* Section 1: Top 3 Podium Champions */}
        <section className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-stretch md:items-end">
            {/* 2nd Place (Silver - Left) */}
            <div
              key={`admin-podium-2-${second?.userId || "tba"}`}
              className={`order-2 md:order-1 bg-gradient-to-b from-zinc-900/95 to-zinc-950/95 border-2 border-zinc-400/80 rounded-2xl p-4 sm:p-5 text-center relative shadow-2xl backdrop-blur-md flex flex-col justify-between ${
                second ? "animate-winner-pop" : ""
              }`}
            >
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-zinc-200 via-zinc-100 to-zinc-300 text-black text-[10px] sm:text-xs font-black uppercase tracking-widest px-3.5 py-0.5 rounded-full shadow-xl border border-white/60 whitespace-nowrap">
                🥈 2ND PLACE
              </div>

              {second && (
                <button
                  type="button"
                  onClick={() => handleDeselect(2)}
                  className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-zinc-900/80 border border-zinc-700/60 text-zinc-400 hover:text-white transition-colors"
                  title="Change 2nd Place"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="pt-2">
                {second ? (
                  <>
                    <p className="text-[10px] sm:text-xs font-bold font-mono text-zinc-400 uppercase line-clamp-1 mb-0.5">
                      {second.userId}
                    </p>
                    <h3 className="text-base sm:text-xl font-black text-white uppercase tracking-tight line-clamp-1">
                      {second.name}
                    </h3>
                    <p className="text-[10px] sm:text-xs font-bold text-zinc-400 mt-0.5">
                      {second.branchLabel} Club
                    </p>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2.5">
                    <h3 className="text-sm sm:text-base font-black text-zinc-400 uppercase tracking-wider">
                      To Be Announced
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleSelectWinner(2)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-zinc-200 hover:bg-white text-black text-sm sm:text-base font-black uppercase tracking-wider shadow-lg transition-all hover:scale-105"
                    >
                      <UserPlus className="w-5 h-5" />
                      <span>Select Winner</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-800/90 flex items-center justify-around gap-2">
                <div className="bg-black/70 rounded-xl py-1.5 px-3 border border-zinc-800 flex-1">
                  <span className="text-[9px] text-zinc-400 uppercase font-bold block">
                    Weight Lost
                  </span>
                  <span className="text-base sm:text-xl font-black text-gymRed font-mono tracking-tight block">
                    {second ? `-${Number(second.kgLost).toFixed(3)} KG` : "—"}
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
            <div
              key={`admin-podium-1-${first?.userId || "tba"}`}
              className={`order-1 md:order-2 bg-gradient-to-b from-zinc-900 via-zinc-900/95 to-zinc-950 border-4 border-amber-400 rounded-2xl p-4 sm:p-6 text-center relative shadow-2xl shadow-amber-950/40 md:-translate-y-2 backdrop-blur-md flex flex-col justify-between ${
                first ? "animate-winner-pop" : ""
              }`}
            >
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black text-xs sm:text-sm font-black uppercase tracking-widest px-4 py-1 rounded-full shadow-2xl border-2 border-amber-200 flex items-center gap-1.5 whitespace-nowrap">
                <Trophy className="w-3.5 h-3.5 text-black shrink-0" />
                <span>🥇 1ST PLACE CHAMPION</span>
              </div>

              {first && (
                <button
                  type="button"
                  onClick={() => handleDeselect(1)}
                  className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-zinc-900/80 border border-zinc-700/60 text-zinc-400 hover:text-white transition-colors"
                  title="Change 1st Place"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="pt-2">
                {first ? (
                  <>
                    <p className="text-xs sm:text-sm font-black font-mono text-amber-300/90 uppercase line-clamp-1 mb-0.5">
                      {first.userId}
                    </p>
                    <h2 className="text-xl sm:text-3xl font-black text-white uppercase tracking-tight leading-tight line-clamp-1">
                      {first.name}
                    </h2>
                    <p className="text-xs sm:text-sm font-black text-amber-400/90 mt-0.5">
                      {first.branchLabel} Club
                    </p>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <h2 className="text-base sm:text-xl font-black text-amber-300/80 uppercase tracking-wider">
                      To Be Announced
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectWinner(1)}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-black text-sm sm:text-base font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 transition-all hover:scale-105"
                    >
                      <UserPlus className="w-5 h-5" />
                      <span>Select Winner</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-800/90 flex items-center justify-around gap-2">
                <div className="bg-black/80 rounded-xl py-1.5 px-3 border border-zinc-800 shadow-inner flex-1">
                  <span className="text-[9px] text-zinc-400 uppercase font-black block">
                    Weight Lost
                  </span>
                  <span className="text-lg sm:text-2xl font-black text-gymRed font-mono tracking-tight block">
                    {first ? `-${Number(first.kgLost).toFixed(3)} KG` : "—"}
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
            <div
              key={`admin-podium-3-${third?.userId || "tba"}`}
              className={`order-3 bg-gradient-to-b from-zinc-900/95 to-zinc-950/95 border-2 border-amber-700/80 rounded-2xl p-4 sm:p-5 text-center relative shadow-2xl backdrop-blur-md flex flex-col justify-between ${
                third ? "animate-winner-pop" : ""
              }`}
            >
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 text-white text-[10px] sm:text-xs font-black uppercase tracking-widest px-3.5 py-0.5 rounded-full shadow-xl border border-amber-500/60 whitespace-nowrap">
                🥉 3RD PLACE
              </div>

              {third && (
                <button
                  type="button"
                  onClick={() => handleDeselect(3)}
                  className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-zinc-900/80 border border-zinc-700/60 text-zinc-400 hover:text-white transition-colors"
                  title="Change 3rd Place"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="pt-2">
                {third ? (
                  <>
                    <p className="text-[10px] sm:text-xs font-bold font-mono text-zinc-400 uppercase line-clamp-1 mb-0.5">
                      {third.userId}
                    </p>
                    <h3 className="text-base sm:text-xl font-black text-white uppercase tracking-tight line-clamp-1">
                      {third.name}
                    </h3>
                    <p className="text-[10px] sm:text-xs font-bold text-zinc-400 mt-0.5">
                      {third.branchLabel} Club
                    </p>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2.5">
                    <h3 className="text-sm sm:text-base font-black text-zinc-400 uppercase tracking-wider">
                      To Be Announced
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleSelectWinner(3)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white text-sm sm:text-base font-black uppercase tracking-wider shadow-lg transition-all hover:scale-105"
                    >
                      <UserPlus className="w-5 h-5" />
                      <span>Select Winner</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-zinc-800/90 flex items-center justify-around gap-2">
                <div className="bg-black/70 rounded-xl py-1.5 px-3 border border-zinc-800 flex-1">
                  <span className="text-[9px] text-zinc-400 uppercase font-bold block">
                    Weight Lost
                  </span>
                  <span className="text-base sm:text-xl font-black text-gymRed font-mono tracking-tight block">
                    {third ? `-${Number(third.kgLost).toFixed(3)} KG` : "—"}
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

        {/* Section 2: Top 10 Leaders */}
        <section className="w-full bg-zinc-950/90 border border-zinc-800/90 rounded-2xl p-3 sm:p-4 shadow-2xl backdrop-blur-xl mt-4">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
                <Medal className="w-4 h-4" />
              </div>
              <h2 className="text-sm sm:text-base font-black uppercase text-white tracking-tight flex items-center gap-2">
                <span>
                  {allThreePublished ? "Top 10 Leaders" : "Leaderboard"}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-gymRed/20 text-gymRed border border-gymRed/30 font-bold uppercase">
                  Live Rankings
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Verified 30-Day Floor Weigh-Ins</span>
            </div>
          </div>

          {/* Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-[10px] font-black uppercase tracking-wider text-zinc-400 mt-2">
            <div className="col-span-1 text-center">Rank</div>
            <div className={allThreePublished ? "col-span-4" : "col-span-5"}>
              Participant Name
            </div>
            <div
              className={`${
                allThreePublished ? "col-span-3" : "col-span-4"
              } text-center`}
            >
              Club
            </div>
            <div className="col-span-2 text-right">Start / Final</div>
            {allThreePublished && (
              <div className="col-span-2 text-right">Total Lost</div>
            )}
          </div>

          {/* Leaderboard Rows */}
          <div
            className={`mt-2 overflow-hidden ${
              isMarqueeActive ? "h-[380px] sm:h-[440px]" : ""
            }`}
          >
            {top50.length === 0 ? (
              <div className="py-6 text-center text-zinc-500 text-xs">
                No verified participants on the leaderboard yet.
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
                {(allThreePublished
                  ? basePool
                      .filter(
                        (u) =>
                          u.userId !== first?.userId &&
                          u.userId !== second?.userId &&
                          u.userId !== third?.userId
                      )
                      .slice(0, 7)
                      .map((u, i) => ({ ...u, rank: i + 4 }))
                  : marqueeRows
                ).map((user, idx) => {
                  const rowKey = `${user.userId || user.rank}-${idx}`;
                  const isFirst = allThreePublished && user.rank === 1;
                  const isSecond = allThreePublished && user.rank === 2;
                  const isThird = allThreePublished && user.rank === 3;

                  let rowBorder = "border-zinc-800/80";
                  let rowBg = "bg-zinc-900/50";
                  let rankLabel = allThreePublished ? `#${user.rank}` : "—";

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
                          allThreePublished ? "col-span-4" : "col-span-5"
                        } flex items-center gap-2 min-w-0`}
                      >
                        <span className="font-black uppercase text-white truncate">
                          {user.name}
                        </span>
                        {allThreePublished && user.userId && (
                          <span className="text-xs font-mono font-semibold text-zinc-400 shrink-0">
                            {user.userId}
                          </span>
                        )}
                      </div>

                      <div
                        className={`hidden md:block ${
                          allThreePublished ? "col-span-3" : "col-span-4"
                        } text-center text-zinc-300 text-xs truncate`}
                      >
                        {user.branchLabel}
                      </div>

                      <div className="hidden md:block col-span-2 text-right font-mono text-zinc-400 text-xs">
                        {user.day1WeightKg.toFixed(3)} →{" "}
                        {user.finalWeightKg.toFixed(3)} kg
                      </div>

                      {allThreePublished && (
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
