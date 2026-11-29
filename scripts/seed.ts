import { dbConnect } from "@/lib/db";
import Campaign from "@/models/Campaign";

const SEED_CAMPAIGNS = [
  {
    name: "Severe AQI Air Purifier Blitz",
    brand: "AeroPure",
    productContext: "HEPA H13 smart air purifier with 2-hour express delivery",
    targetCities: ["*"],
    rules: [{ metric: "aqi", operator: "gt", value: 150 }],
    priority: 10,
    isActive: true,
  },
  {
    name: "Heatwave Cold Brew Drop",
    brand: "Third Wave Roasters",
    productContext: "Chilled nitro cold brew coffee delivered in 20 minutes",
    targetCities: ["*"],
    rules: [{ metric: "tempC", operator: "gte", value: 34 }],
    priority: 8,
    isActive: true,
  },
  {
    name: "Monsoon Ride-Hailing Surge",
    brand: "SwiftCab",
    productContext: "Zero-cancellation AC sedan cabs with flat rainy-day fares",
    targetCities: ["*"],
    rules: [{ metric: "condition", operator: "eq", value: "rain" }],
    priority: 9,
    isActive: true,
  },
  {
    name: "Haze & Pollution N95 Masks",
    brand: "ShieldAir",
    productContext: "Breathable 5-layer N95 anti-pollution masks pack of 5",
    targetCities: ["delhi", "noida", "gurgaon", "indore", "sagar"],
    rules: [{ metric: "aqi", operator: "gte", value: 100 }],
    priority: 7,
    isActive: true,
  },
  {
    name: "Winter Thermal Wear Flash Sale",
    brand: "NordicWear",
    productContext: "Ultra-lightweight fleece jackets and thermal layers",
    targetCities: ["*"],
    rules: [{ metric: "tempC", operator: "lte", value: 16 }],
    priority: 6,
    isActive: true,
  },
  {
    name: "Clear Skies Weekend Getaway",
    brand: "EscapeNow",
    productContext: "Curated boutique stays and weekend road-trip packages",
    targetCities: ["*"],
    rules: [], // Fallback campaign when no strict weather rule matches
    priority: 1,
    isActive: true,
  },
];

async function seed() {
  await dbConnect();
  await Campaign.deleteMany({});
  await Campaign.insertMany(SEED_CAMPAIGNS);
  console.log(`Seeded ${SEED_CAMPAIGNS.length} campaigns successfully.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});