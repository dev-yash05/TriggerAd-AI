"use client";

import { useState } from "react";
import {
  CloudRain,
  Database,
  Loader2,
  MapPin,
  MousePointerClick,
  Sparkles,
  Thermometer,
  Wind,
  CheckCircle2,
  Zap,
} from "lucide-react";

interface ServeResponse {
  campaign: {
    id: string;
    name: string;
    brand: string;
    rules: { metric: string; operator: string; value: number | string }[];
    priority: number;
  };
  signal: {
    city: string;
    tempC: number;
    aqi: number;
    condition: string;
  };
  creative: {
    headline: string;
    subtext: string;
    cta: string;
  };
  trace: {
    isOverridden: boolean;
    signalCacheHit: boolean;
    signalLatencyMs: number;
    creativeCacheHit: boolean;
    creativeLatencyMs: number;
    totalLatencyMs: number;
  };
}

const PRESET_CITIES = [
  "Delhi",
  "Mumbai",
  "Bengaluru",
  "Indore",
  "Sagar",
  "Shimla",
];
const CONDITIONS = ["clear", "cloudy", "rain", "haze", "extreme_heat"] as const;

export default function SimulatorPage() {
  const [city, setCity] = useState("Delhi");
  const [useOverride, setUseOverride] = useState(false);
  const [tempC, setTempC] = useState(38);
  const [aqi, setAqi] = useState(210);
  const [condition, setCondition] = useState<string>("haze");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ServeResponse | null>(null);
  const [clicked, setClicked] = useState(false);

  async function runSimulation() {
    setLoading(true);
    setError(null);
    setClicked(false);

    try {
      const params = new URLSearchParams({ city });
      if (useOverride) {
        params.set("tempC", String(tempC));
        params.set("aqi", String(aqi));
        params.set("condition", condition);
      }

      const res = await fetch(`/api/serve?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to serve ad");
      }

      setResult(data);

      // Fire impression event
      await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: data.campaign.id,
          city: data.signal.city,
          type: "impression",
          creativeCacheHit: data.trace.creativeCacheHit,
          signalCacheHit: data.trace.signalCacheHit,
          latencyMs: data.trace.totalLatencyMs,
          signalSnapshot: {
            tempC: data.signal.tempC,
            aqi: data.signal.aqi,
            condition: data.signal.condition,
          },
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleCtaClick() {
    if (!result || clicked) return;
    setClicked(true);

    await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: result.campaign.id,
        city: result.signal.city,
        type: "click",
        creativeCacheHit: result.trace.creativeCacheHit,
        signalCacheHit: result.trace.signalCacheHit,
        latencyMs: result.trace.totalLatencyMs,
        signalSnapshot: {
          tempC: result.signal.tempC,
          aqi: result.signal.aqi,
          condition: result.signal.condition,
        },
      }),
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Campaign Simulator
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Test live Open-Meteo weather &amp; AQI signals or override conditions
          to verify rule evaluation and TTL caching.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Controls */}
        <div className="space-y-6 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 backdrop-blur-sm lg:col-span-5">
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Target City
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Enter any city..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
                />
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PRESET_CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    city.toLowerCase() === c.toLowerCase()
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "bg-zinc-800/70 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-5">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-sm font-medium text-zinc-200">
                Override Live Signals
              </span>
              <input
                type="checkbox"
                checked={useOverride}
                onChange={(e) => setUseOverride(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <p className="mt-1 text-xs text-zinc-500">
              Simulate extreme heat, rain, or severe AQI regardless of real
              weather.
            </p>

            {useOverride && (
              <div className="mt-4 space-y-4 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-4">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-zinc-400">Temperature</span>
                    <span className="font-mono text-zinc-200">{tempC}°C</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={tempC}
                    onChange={(e) => setTempC(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-zinc-400">US AQI</span>
                    <span className="font-mono text-zinc-200">{aqi}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={400}
                    value={aqi}
                    onChange={(e) => setAqi(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-zinc-400">
                    Weather Condition
                  </label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none"
                  >
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={runSimulation}
            disabled={loading || !city.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            {loading ? "Evaluating & Generating..." : "Serve Context-Aware Ad"}
          </button>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* Right: Ad Preview + Execution Trace */}
        <div className="space-y-6 lg:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-85 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-8 text-center">
              <Sparkles className="mb-3 h-8 w-8 text-zinc-600" />
              <p className="text-sm font-medium text-zinc-300">
                No ad served yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-zinc-500">
                Select a city and click &ldquo;Serve Context-Aware Ad&rdquo; to
                evaluate rules, fetch signals, and generate a localized
                creative.
              </p>
            </div>
          ) : (
            <>
              {/* Live Ad Card */}
              <div className="relative overflow-hidden rounded-xl border border-emerald-500/30 bg-linear-to-br from-zinc-900 via-zinc-900 to-emerald-950/30 p-6 shadow-lg">
                <div className="mb-4 flex items-center justify-between">
                  <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300">
                    Sponsored · {result.campaign.brand}
                  </span>
                  <div className="flex items-center gap-3 text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Thermometer className="h-3.5 w-3.5 text-amber-400" />
                      {result.signal.tempC}°C
                    </span>
                    <span className="flex items-center gap-1">
                      <Wind className="h-3.5 w-3.5 text-sky-400" />
                      AQI {result.signal.aqi}
                    </span>
                    <span className="flex items-center gap-1 capitalize">
                      <CloudRain className="h-3.5 w-3.5 text-emerald-400" />
                      {result.signal.condition.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <h2 className="text-2xl font-bold tracking-tight text-white">
                  {result.creative.headline}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  {result.creative.subtext}
                </p>

                <div className="mt-6 flex items-center justify-between">
                  <button
                    onClick={handleCtaClick}
                    className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                      clicked
                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                        : "bg-white text-zinc-950 hover:bg-zinc-200"
                    }`}
                  >
                    {clicked ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Click Logged!
                      </>
                    ) : (
                      <>
                        <MousePointerClick className="h-4 w-4" />
                        {result.creative.cta}
                      </>
                    )}
                  </button>
                  <span className="text-xs text-zinc-500">
                    Impression auto-logged for {result.signal.city}
                  </span>
                </div>
              </div>

              {/* Execution Trace */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Execution Trace
                  </h3>
                  <span className="font-mono text-xs text-emerald-400">
                    Total: {result.trace.totalLatencyMs}ms
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <Database className="h-3.5 w-3.5" />
                      Signal Source
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-zinc-100">
                      {result.trace.isOverridden
                        ? "MANUAL OVERRIDE"
                        : result.trace.signalCacheHit
                          ? "MONGO TTL HIT"
                          : "OPEN-METEO LIVE"}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-500">
                      {result.trace.signalLatencyMs}ms
                    </p>
                  </div>

                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      Creative Source
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-zinc-100">
                      {result.trace.creativeCacheHit
                        ? "MONGO TTL HIT"
                        : "GEMINI 2.5 FLASH"}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-500">
                      {result.trace.creativeLatencyMs}ms
                    </p>
                  </div>

                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <Zap className="h-3.5 w-3.5" />
                      Matched Campaign
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold text-zinc-100">
                      {result.campaign.name}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-500">
                      Priority {result.campaign.priority}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
