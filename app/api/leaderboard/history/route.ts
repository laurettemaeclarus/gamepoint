import { LeaderboardService } from "@/lib/services/LeaderboardService";

const leaderboardService = new LeaderboardService();

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const previous = await leaderboardService.getPreviousLeaderboardHistory();
    return Response.json(
      { previous },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Leaderboard history error:", error);
    return Response.json(
      { success: false, error: "Failed to fetch leaderboard history" },
      { status: 500 }
    );
  }
}
