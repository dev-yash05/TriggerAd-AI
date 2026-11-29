import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Campaign from "@/models/Campaign";
import { getCitySignals } from "@/lib/signals";
import { matchesCampaign } from "@/lib/rule-engine";
import { getOrGenerateCreative } from "@/lib/gemini";

export async function GET(req: NextRequest) {
  const totalStart = Date.now();
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const city = searchParams.get("city") || "Delhi";
    const overrideTemp = searchParams.get("tempC");
    const overrideAqi = searchParams.get("aqi");
    const overrideCondition = searchParams.get("condition");

    // 1. Resolve live or overridden signals
    const isOverridden = Boolean(
      overrideTemp || overrideAqi || overrideCondition,
    );
    const baseSignal = await getCitySignals(city);

    const activeSignal = {
      city: baseSignal.city,
      tempC: overrideTemp !== null ? Number(overrideTemp) : baseSignal.tempC,
      aqi: overrideAqi !== null ? Number(overrideAqi) : baseSignal.aqi,
      condition:
        (overrideCondition as typeof baseSignal.condition) ||
        baseSignal.condition,
    };

    // 2. Fetch active campaigns targeting this city (or wildcard "*"), sorted by highest priority
    const cityKey = city.trim().toLowerCase();
    const candidates = await Campaign.find({
      isActive: true,
      targetCities: { $in: ["*", cityKey] },
    })
      .sort({ priority: -1 })
      .lean();

    // 3. Evaluate rules
    const matched = candidates.find((c) =>
      matchesCampaign(c.rules, activeSignal),
    );
    if (!matched) {
      return NextResponse.json(
        { message: "No matching campaign found", signal: activeSignal },
        { status: 404 },
      );
    }

    // 4. Generate or fetch cached creative
    const creative = await getOrGenerateCreative({
      campaignId: String(matched._id),
      brand: matched.brand,
      productContext: matched.productContext,
      city: activeSignal.city,
      tempC: activeSignal.tempC,
      aqi: activeSignal.aqi,
      condition: activeSignal.condition,
    });

    return NextResponse.json({
      campaign: {
        id: String(matched._id),
        name: matched.name,
        brand: matched.brand,
        rules: matched.rules,
        priority: matched.priority,
      },
      signal: activeSignal,
      creative: {
        headline: creative.headline,
        subtext: creative.subtext,
        cta: creative.cta,
      },
      trace: {
        isOverridden,
        signalCacheHit: baseSignal.signalCacheHit,
        signalLatencyMs: baseSignal.signalLatencyMs,
        creativeCacheHit: creative.creativeCacheHit,
        creativeLatencyMs: creative.creativeLatencyMs,
        totalLatencyMs: Date.now() - totalStart,
      },
    });
  } catch (error) {
    console.error("Error in /api/serve:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 },
    );
  }
}
