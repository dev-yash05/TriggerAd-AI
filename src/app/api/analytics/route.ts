import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import AdEvent from "@/models/AdEvent";

export async function GET() {
  try {
    await dbConnect();

    const [summaryAgg, byCampaign, byCity] = await Promise.all([
      AdEvent.aggregate([
        {
          $group: {
            _id: null,
            impressions: {
              $sum: { $cond: [{ $eq: ["$type", "impression"] }, 1, 0] },
            },
            clicks: { $sum: { $cond: [{ $eq: ["$type", "click"] }, 1, 0] } },
            creativeCacheHits: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$type", "impression"] },
                      { $eq: ["$creativeCacheHit", true] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            avgLatencyMs: {
              $avg: {
                $cond: [{ $eq: ["$type", "impression"] }, "$latencyMs", null],
              },
            },
          },
        },
      ]),
      AdEvent.aggregate([
        {
          $group: {
            _id: "$campaignId",
            impressions: {
              $sum: { $cond: [{ $eq: ["$type", "impression"] }, 1, 0] },
            },
            clicks: { $sum: { $cond: [{ $eq: ["$type", "click"] }, 1, 0] } },
          },
        },
        {
          $lookup: {
            from: "campaigns",
            localField: "_id",
            foreignField: "_id",
            as: "campaign",
          },
        },
        { $unwind: "$campaign" },
        {
          $project: {
            campaignId: "$_id",
            name: "$campaign.name",
            brand: "$campaign.brand",
            impressions: 1,
            clicks: 1,
            ctr: {
              $cond: [
                { $gt: ["$impressions", 0] },
                {
                  $round: [
                    {
                      $multiply: [
                        { $divide: ["$clicks", "$impressions"] },
                        100,
                      ],
                    },
                    2,
                  ],
                },
                0,
              ],
            },
          },
        },
        { $sort: { impressions: -1 } },
      ]),
      AdEvent.aggregate([
        {
          $group: {
            _id: "$city",
            impressions: {
              $sum: { $cond: [{ $eq: ["$type", "impression"] }, 1, 0] },
            },
            clicks: { $sum: { $cond: [{ $eq: ["$type", "click"] }, 1, 0] } },
          },
        },
        { $sort: { impressions: -1 } },
        { $limit: 8 },
      ]),
    ]);

    const raw = summaryAgg[0] ?? {
      impressions: 0,
      clicks: 0,
      creativeCacheHits: 0,
      avgLatencyMs: 0,
    };

    const ctr =
      raw.impressions > 0
        ? Number(((raw.clicks / raw.impressions) * 100).toFixed(2))
        : 0;
    const cacheHitRate =
      raw.impressions > 0
        ? Number(((raw.creativeCacheHits / raw.impressions) * 100).toFixed(1))
        : 0;

    return NextResponse.json({
      summary: {
        impressions: raw.impressions,
        clicks: raw.clicks,
        ctr,
        cacheHitRate,
        avgLatencyMs: Math.round(raw.avgLatencyMs ?? 0),
      },
      byCampaign,
      byCity: byCity.map((c) => ({
        city: c._id,
        impressions: c.impressions,
        clicks: c.clicks,
      })),
    });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 },
    );
  }
}
