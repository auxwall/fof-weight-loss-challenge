import prisma from "@/lib/prisma";
import AdminNav from "@/components/admin/AdminNav";
import WinnerSelector from "@/components/admin/WinnerSelector";
import AdminTvWinnerConsole, {
  AdminCandidate,
  AdminWinnerInfo,
} from "@/components/admin/AdminTvWinnerConsole";
import { TopLeaderboardUser } from "@/components/public/TvWinnerCelebration";
import { getDaysRemaining, nowDubai } from "@/lib/dayjs";
import dayjs from "dayjs";

export const dynamic = "force-dynamic";

export default async function AdminWinnersPage({
  searchParams,
}: {
  searchParams?: { view?: string };
}) {
  const [settings, existingWinners, totalRegisteredCount, completedUsers] =
    await Promise.all([
      prisma.challengeSettings.findUnique({ where: { id: "singleton" } }),
      prisma.winner.findMany({
        include: {
          user: { include: { registeredBranch: true, weighIns: true } },
        },
        orderBy: { position: "asc" },
      }),
      prisma.user.count(),
      prisma.user.findMany({
        where: {
          status: { not: "DISQUALIFIED" },
          disqualifiedAt: null,
          AND: [
            { weighIns: { some: { type: "DAY_1" } } },
            { weighIns: { some: { type: "FINAL" } } },
          ],
        },
        include: { registeredBranch: true, weighIns: true },
      }),
    ]);

  const now = nowDubai();
  const finalizeDate = settings?.finalizeDate
    ? dayjs(settings.finalizeDate).tz("Asia/Dubai")
    : null;
  const isFinalizeAllowed = finalizeDate
    ? now.isAfter(finalizeDate) || now.isSame(finalizeDate)
    : true;

  const candidates: AdminCandidate[] = completedUsers
    .map((u): AdminCandidate | null => {
      if (u.status === "DISQUALIFIED" || u.disqualifiedAt !== null) return null;
      if (u.status === "ACTIVE" && u.deadlineDate) {
        if (getDaysRemaining(u.deadlineDate).isExpired) return null;
      }

      const day1 = u.weighIns.find((w) => w.type === "DAY_1");
      const finalW = u.weighIns.find((w) => w.type === "FINAL");
      if (!day1 || !finalW) return null;

      const day1Weight = Number(day1.weightKg);
      const finalWeight = Number(finalW.weightKg);
      const kgLost = parseFloat((day1Weight - finalWeight).toFixed(3));
      if (kgLost <= 0) return null;

      return {
        userId: u.id,
        name: u.name,
        mobile: u.mobile,
        gender: String(u.gender),
        branchLabel: u.registeredBranch.label,
        day1Weight,
        finalWeight,
        kgLost,
      };
    })
    .filter((c): c is AdminCandidate => c !== null)
    .sort((a, b) => b.kgLost - a.kgLost);

  const winnersMap: Record<number, AdminWinnerInfo> = {};
  const officialWinnerUserIds = new Set<string>();

  for (const w of existingWinners) {
    winnersMap[w.position] = {
      position: w.position,
      userId: w.userId,
      name: w.user.name,
      prizeAed: w.prizeAed,
      kgLost: Number(w.kgLost),
      branchLabel: w.user.registeredBranch.label,
    };
    officialWinnerUserIds.add(w.userId);
  }

  // Assemble Top 50 leaderboard pool
  const initialTop50: TopLeaderboardUser[] = [];
  const prizeLookup: Record<number, number> = { 1: 10000, 2: 5000, 3: 3000 };

  if (existingWinners.length > 0) {
    for (const pos of [1, 2, 3]) {
      const w = existingWinners.find((win) => win.position === pos);
      if (w) {
        const day1 = w.user.weighIns.find((wi) => wi.type === "DAY_1");
        const finalW = w.user.weighIns.find((wi) => wi.type === "FINAL");
        initialTop50.push({
          rank: pos,
          userId: w.userId,
          name: w.user.name,
          branchLabel: w.user.registeredBranch.label,
          day1WeightKg: day1 ? Number(day1.weightKg) : 0,
          finalWeightKg: finalW ? Number(finalW.weightKg) : 0,
          kgLost: Number(w.kgLost),
          prizeAed: w.prizeAed,
          isOfficialWinner: true,
        });
      }
    }

    const remainingCandidates = candidates.filter(
      (c) => !officialWinnerUserIds.has(c.userId)
    );
    let nextRank = initialTop50.length + 1;
    for (const cand of remainingCandidates) {
      if (initialTop50.length >= 100) break;
      initialTop50.push({
        rank: nextRank++,
        userId: cand.userId,
        name: cand.name,
        branchLabel: cand.branchLabel,
        day1WeightKg: cand.day1Weight,
        finalWeightKg: cand.finalWeight,
        kgLost: cand.kgLost,
        isOfficialWinner: false,
      });
    }
  } else {
    candidates.slice(0, 100).forEach((c, idx) => {
      const rank = idx + 1;
      initialTop50.push({
        rank,
        userId: c.userId,
        name: c.name,
        branchLabel: c.branchLabel,
        day1WeightKg: c.day1Weight,
        finalWeightKg: c.finalWeight,
        kgLost: c.kgLost,
        prizeAed: prizeLookup[rank],
        isOfficialWinner: false,
      });
    });
  }

  if (searchParams?.view === "list") {
    return (
      <div className="min-h-screen bg-background text-white flex flex-col">
        <AdminNav />
        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-tight flex items-center gap-2">
                <span>🏆 Official Winner Announcement</span>
              </h1>
            </div>
            <a
              href="/admin/winners"
              className="inline-flex items-center gap-2 py-2 px-4 rounded-xl bg-gymRed hover:bg-gymRed-hover text-white text-xs font-bold uppercase transition-all shadow-md shrink-0 w-fit"
            >
              <span>Open Live TV Console</span>
            </a>
          </div>

          <WinnerSelector
            candidates={candidates}
            initialWinners={winnersMap}
            finalizeDate={
              settings?.finalizeDate ? settings.finalizeDate.toISOString() : null
            }
            isFinalizeAllowed={isFinalizeAllowed}
          />
        </main>
        <footer className="border-t border-surface-border py-4 text-center text-xs text-zinc-500">
          Management Terminal · Winner Finalization
        </footer>
      </div>
    );
  }

  return (
    <AdminTvWinnerConsole
      candidates={candidates}
      initialWinners={winnersMap}
      initialTop50={initialTop50}
      totalRegistered={totalRegisteredCount}
    />
  );
}
