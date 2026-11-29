import { GoogleGenAI, Type } from "@google/genai";
import CreativeCache from "@/models/CreativeCache";
import mongoose from "mongoose";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
  apiVersion: "v1beta",
});

export async function getOrGenerateCreative(params: {
  campaignId: string;
  brand: string;
  productContext: string;
  city: string;
  tempC: number;
  aqi: number;
  condition: string;
}) {
  const start = Date.now();
  const aqiBucket =
    params.aqi > 200 ? "severe" : params.aqi > 100 ? "poor" : "normal";
  const tempBucket =
    params.tempC >= 34 ? "hot" : params.tempC <= 16 ? "cold" : "mild";
  const cacheKey = `${params.campaignId}:${params.city.toLowerCase()}:${params.condition}:${aqiBucket}:${tempBucket}`;

  // 1. Check MongoDB CreativeCache
  const cached = await CreativeCache.findOne({ cacheKey }).lean();
  if (cached) {
    return {
      headline: cached.headline,
      subtext: cached.subtext,
      cta: cached.cta,
      creativeCacheHit: true,
      creativeLatencyMs: Date.now() - start,
    };
  }

  // 2. Generate via Gemini 2.5 Flash (Strict JSON Schema)
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `You are a hyper-local performance ad copywriter.
Brand: ${params.brand}
Product: ${params.productContext}
City: ${params.city}
Live Weather: ${params.tempC}°C, AQI ${params.aqi}, Condition: ${params.condition}.

Write a punchy, localized ad tailored to these exact conditions.
Constraints:
- headline: max 8 words
- subtext: max 18 words
- cta: max 4 words`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          subtext: { type: Type.STRING },
          cta: { type: Type.STRING },
        },
        required: ["headline", "subtext", "cta"],
      },
    },
  });

  const parsed = JSON.parse(response.text!);
  const expiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000); // 6-hour TTL

  await CreativeCache.findOneAndUpdate(
    { cacheKey },
    {
      cacheKey,
      campaignId: new mongoose.Types.ObjectId(params.campaignId),
      headline: parsed.headline,
      subtext: parsed.subtext,
      cta: parsed.cta,
      expiresAt,
    },
    { upsert: true, new: true },
  );

  return {
    headline: parsed.headline,
    subtext: parsed.subtext,
    cta: parsed.cta,
    creativeCacheHit: false,
    creativeLatencyMs: Date.now() - start,
  };
}
