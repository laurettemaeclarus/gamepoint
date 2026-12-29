import { revalidatePath } from "next/cache";
import { LeaderboardService } from "@/lib/services/LeaderboardService";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { ActivityLogRepository } from "@/lib/repositories/ActivityLogRepository";

const leaderboardService = new LeaderboardService();
const activityLog = new ActivityLogRepository();
const db = process.env.SUPABASE_SERVICE_ROLE_KEY ? supabaseAdmin : supabase;

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    // Admin-only: verify against users.is_admin in the database.
    const body = await req.json().catch(() => ({}));
    const adminId = typeof body?.admin_id === "string" ? body.admin_id.trim() : "";
    const adminName = typeof body?.admin_name === "string" ? body.admin_name.trim() : "";

    if (!adminId && !adminName) {
      return Response.json(
        { success: false, error: "Unauthorized - admin access required" },
        { status: 403 }
      );
    }

    let query = db.from("users").select("id, name, is_admin");
    if (adminId) query = query.eq("id", adminId);
    else query = query.eq("name", adminName);

    const { data: adminUser, error: adminError } = await query.maybeSingle();
    if (adminError || !adminUser || (adminUser as { is_admin?: boolean }).is_admin !== true) {
      return Response.json(
        { success: false, error: "Unauthorized - admin access required" },
        { status: 403 }
      );
    }

    // Step 1: Capture current top 5 leaderboard into history
    await leaderboardService.captureLeaderboardHistory(5);

    // Step 2: Reset the leaderboard (clears all session minutes)
    await leaderboardService.resetLeaderboard();

    // Log admin action (non-blocking)
    void activityLog.log({
      actor_id: (adminUser as { id?: string }).id ?? null,
      actor_name: (adminUser as { name?: string }).name || "Admin",
      actor_role: "admin",
      action: "leaderboard_reset",
      target_type: "leaderboard",
      details: { previousTop5Saved: true },
    });

    // Invalidate cached leaderboard pages/routes so new ranking shows immediately
    revalidatePath("/api/top-players");
    revalidatePath("/api/leaderboard/history");
    revalidatePath("/");
    revalidatePath("/login");

    return Response.json({
      success: true,
      message: "Leaderboard reset complete. Previous top 5 saved, ranking started fresh.",
    });
  } catch (error) {
    console.error("Leaderboard reset error:", error);
    const message =
      (error as { message?: string } | null)?.message || "Failed to reset leaderboard";
    return Response.json({ success: false, error: message }, { status: 500 });
  }
}
