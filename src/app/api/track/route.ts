import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import AdEvent from "@/models/AdEvent";

const TrackSchema = z.object({
  campaignId: z.string().min(1),
  city: z.string().min(1),
  type: z.enum(["impression", "click"]),
  creativeCacheHit: z.boolean().default(false),
  signalCacheHit: z.boolean().default(false),
  latencyMs: z.number().nonnegative().default(0),
  signalSnapshot: z.object({
    tempC: z.number(),
    aqi: z.number(),
    condition: z.string(),
  }),
});

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    const parsed = TrackSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const event = await AdEvent.create({
      ...parsed.data,
      campaignId: new mongoose.Types.ObjectId(parsed.data.campaignId),
    });

    return NextResponse.json(
      { id: String(event._id), status: "recorded" },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error in /api/track:", error);
    return NextResponse.json(
      { error: "Failed to record event" },
      { status: 500 },
    );
  }
}
