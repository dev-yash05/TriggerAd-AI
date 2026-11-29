import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import Campaign from "@/models/Campaign";

const RuleSchema = z.object({
  metric: z.enum(["tempC", "aqi", "condition"]),
  operator: z.enum(["gt", "lt", "gte", "lte", "eq", "neq"]),
  value: z.union([z.number(), z.string()]),
});

const CreateCampaignSchema = z.object({
  name: z.string().min(2),
  brand: z.string().min(1),
  productContext: z.string().min(5),
  targetCities: z.array(z.string().toLowerCase()).default(["*"]),
  rules: z.array(RuleSchema).default([]),
  priority: z.number().int().min(1).max(100).default(5),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    await dbConnect();
    const campaigns = await Campaign.find()
      .sort({ priority: -1, createdAt: -1 })
      .lean();
    return NextResponse.json({ campaigns });
  } catch (error) {
    console.error("GET /api/campaigns error:", error);
    return NextResponse.json(
      { error: "Failed to fetch campaigns" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    const parsed = CreateCampaignSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const campaign = await Campaign.create(parsed.data);
    return NextResponse.json({ campaign }, { status: 201 });
  } catch (error) {
    console.error("POST /api/campaigns error:", error);
    return NextResponse.json(
      { error: "Failed to create campaign" },
      { status: 500 },
    );
  }
}
