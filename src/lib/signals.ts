import SignalCache from "@/models/SignalCache";

export interface LiveSignal {
  city: string;
  tempC: number;
  aqi: number;
  condition: "clear" | "cloudy" | "rain" | "haze" | "extreme_heat";
  signalCacheHit: boolean;
  signalLatencyMs: number;
}

function mapWeatherCode(
  code: number,
  tempC: number,
  aqi: number,
): LiveSignal["condition"] {
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code))
    return "rain";
  if (tempC >= 38) return "extreme_heat";
  if (aqi >= 150 || [45, 48].includes(code)) return "haze";
  if ([1, 2, 3].includes(code)) return "cloudy";
  return "clear";
}

export async function getCitySignals(cityInput: string): Promise<LiveSignal> {
  const start = Date.now();
  const cityKey = cityInput.trim().toLowerCase();

  // 1. Check MongoDB SignalCache
  const cached = await SignalCache.findOne({ cityKey }).lean();
  if (cached) {
    return {
      city: cached.cityName,
      tempC: cached.tempC,
      aqi: cached.aqi,
      condition: cached.condition,
      signalCacheHit: true,
      signalLatencyMs: Date.now() - start,
    };
  }

  // 2. Geocode city via Open-Meteo
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityKey)}&count=1&language=en&format=json`,
  );
  const geoData = await geoRes.json();
  const location = geoData?.results?.[0];

  if (!location) {
    throw new Error(`City not found: ${cityInput}`);
  }

  const { latitude, longitude, name } = location;

  // 3. Fetch Weather & Air Quality concurrently
  const [weatherRes, aqiRes] = await Promise.all([
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`,
    ),
    fetch(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi`,
    ),
  ]);

  const [weatherData, aqiData] = await Promise.all([
    weatherRes.json(),
    aqiRes.json(),
  ]);

  const tempC = Math.round(weatherData?.current?.temperature_2m ?? 25);
  const weatherCode = weatherData?.current?.weather_code ?? 0;
  const aqi = Math.round(aqiData?.current?.us_aqi ?? 50);
  const condition = mapWeatherCode(weatherCode, tempC, aqi);

  // 4. Cache for 30 minutes
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await SignalCache.findOneAndUpdate(
    { cityKey },
    { cityKey, cityName: name, tempC, aqi, condition, expiresAt },
    { upsert: true, new: true },
  );

  return {
    city: name,
    tempC,
    aqi,
    condition,
    signalCacheHit: false,
    signalLatencyMs: Date.now() - start,
  };
}
