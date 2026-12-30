import { NextResponse } from "next/server";
import { db } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Perform a lightweight table read so Supabase always counts it as activity
    await db.user.count();
    return NextResponse.json(
      { ok: true, database: "reachable", timestamp: new Date().toISOString() },
      { status: 200 }
    );
  } catch (error) {
    console.error("Health check failed:", error);
    return NextResponse.json(
      { ok: false, database: "unreachable", timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}
