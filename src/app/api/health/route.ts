import mongoose from "mongoose";
import { connection, NextResponse } from "next/server";
import { connectDB } from "@/lib/db/mongodb";

/** Liveness/readiness probe: 200 only when MongoDB answers a ping. */
export async function GET() {
  await connection();
  try {
    await connectDB();
    if (mongoose.connection.readyState !== 1) throw new Error("not connected");
    await mongoose.connection.db?.admin().ping();
    return NextResponse.json(
      { ok: true, db: "connected" },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, db: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
