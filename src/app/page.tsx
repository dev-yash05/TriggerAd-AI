"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Database,
  Eye,
  Gauge,
  MousePointerClick,
  RefreshCw,
  Sliders,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface AnalyticsData {
  summary: {
    impressions: number;
    clicks: number;
    ctr: number;
    cacheHitRate: number;
    avgLatencyMs: number;
  };
  byCampaign: {
    campaignId: string;
    name: string;
    brand: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }[];
  byCity: {
    city: string;
    impressions: number;
    clicks: number;
  }[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchAnalytics() {
    setLoading(true);
    try {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const summary = data?.summary ?? {
    impressions: 0,
    clicks: 0,
    ctr: 0,
    cacheHitRate: 0,
    avgLatencyMs: 0,
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
            Performance Analytics
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Real-time impression-to-click metrics and MongoDB TTL cache
            efficiency.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchAnalytics}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <Link
            href="/simulator"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Sliders className="h-3.5 w-3.5" />
            Open Simulator
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          icon={Eye}
          label="Impressions"
          value={String(summary.impressions)}
        />
        <KpiCard
          icon={MousePointerClick}
          label="Clicks"
          value={String(summary.clicks)}
        />
        <KpiCard
          icon={Activity}
          label="Overall CTR"
          value={`${summary.ctr}%`}
          accent
        />
        <KpiCard
          icon={Database}
          label="Cache Hit Rate"
          value={`${summary.cacheHitRate}%`}
        />
        <KpiCard
          icon={Gauge}
          label="Avg Latency"
          value={`${summary.avgLatencyMs}ms`}
        />
      </div>

      {/* Charts + Campaign Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-6">
          <h2 className="mb-4 text-sm font-semibold text-zinc-200">
            Impressions vs. Clicks by City
          </h2>
          {data?.byCity && data.byCity.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.byCity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis
                    dataKey="city"
                    stroke="#a1a1aa"
                    fontSize={12}
                    tickFormatter={(v) =>
                      String(v).charAt(0).toUpperCase() + String(v).slice(1)
                    }
                  />
                  <YAxis stroke="#a1a1aa" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #27272a",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="impressions"
                    name="Impressions"
                    fill="#3f3f46"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="clicks"
                    name="Clicks"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-zinc-500">
              No city telemetry yet. Serve a few ads in the Simulator.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-6">
          <h2 className="mb-4 text-sm font-semibold text-zinc-200">
            Campaign Performance Breakdown
          </h2>
          {data?.byCampaign && data.byCampaign.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400">
                    <th className="pb-2.5 font-medium">Campaign</th>
                    <th className="pb-2.5 text-right font-medium">Impr.</th>
                    <th className="pb-2.5 text-right font-medium">Clicks</th>
                    <th className="pb-2.5 text-right font-medium">CTR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {data.byCampaign.map((row) => (
                    <tr key={row.campaignId} className="text-zinc-200">
                      <td className="py-3 pr-3">
                        <div className="font-medium text-zinc-100">
                          {row.name}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {row.brand}
                        </div>
                      </td>
                      <td className="py-3 text-right font-mono">
                        {row.impressions}
                      </td>
                      <td className="py-3 text-right font-mono">
                        {row.clicks}
                      </td>
                      <td className="py-3 text-right font-mono text-emerald-400">
                        {row.ctr}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-zinc-500">
              No campaign events recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span>{label}</span>
        <Icon className="h-4 w-4 text-zinc-500" />
      </div>
      <p
        className={`mt-2 font-mono text-2xl font-semibold ${
          accent ? "text-emerald-400" : "text-zinc-100"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
