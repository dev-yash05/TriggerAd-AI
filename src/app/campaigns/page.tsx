"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Power, Loader2 } from "lucide-react";

interface Rule {
  metric: "tempC" | "aqi" | "condition";
  operator: "gt" | "lt" | "gte" | "lte" | "eq" | "neq";
  value: number | string;
}

interface Campaign {
  _id: string;
  name: string;
  brand: string;
  productContext: string;
  targetCities: string[];
  rules: Rule[];
  priority: number;
  isActive: boolean;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [productContext, setProductContext] = useState("");
  const [citiesInput, setCitiesInput] = useState("*");
  const [priority, setPriority] = useState(5);
  const [metric, setMetric] = useState<Rule["metric"]>("aqi");
  const [operator, setOperator] = useState<Rule["operator"]>("gt");
  const [ruleValue, setRuleValue] = useState("150");

  async function loadCampaigns() {
    setLoading(true);
    try {
      const res = await fetch("/api/campaigns", { cache: "no-store" });
      const data = await res.json();
      setCampaigns(data.campaigns ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCampaigns();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const parsedCities = citiesInput
        .split(",")
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);

      const parsedValue =
        metric === "condition" ? ruleValue.trim() : Number(ruleValue);

      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          brand,
          productContext,
          targetCities: parsedCities.length ? parsedCities : ["*"],
          priority: Number(priority),
          rules: ruleValue.trim()
            ? [{ metric, operator, value: parsedValue }]
            : [],
          isActive: true,
        }),
      });

      if (res.ok) {
        setName("");
        setBrand("");
        setProductContext("");
        setCitiesInput("*");
        setPriority(5);
        await loadCampaigns();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive(c: Campaign) {
    await fetch(`/api/campaigns/${c._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await loadCampaigns();
  }

  async function deleteCampaign(id: string) {
    await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    await loadCampaigns();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Campaigns &amp; Trigger Rules
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Configure hyper-local ad campaigns and the live weather/AQI rules that
          activate them.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Form */}
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-4"
        >
          <h2 className="text-sm font-semibold text-zinc-200">New Campaign</h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block text-zinc-400">Campaign Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Heatwave Sunscreen Push"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:border-emerald-500/60"
              />
            </div>

            <div>
              <label className="mb-1 block text-zinc-400">Brand</label>
              <input
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., SunShield"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:border-emerald-500/60"
              />
            </div>

            <div>
              <label className="mb-1 block text-zinc-400">
                Product Context (for Gemini)
              </label>
              <textarea
                required
                rows={2}
                value={productContext}
                onChange={(e) => setProductContext(e.target.value)}
                placeholder="SPF 50+ matte sunscreen gel with 15-min delivery"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:border-emerald-500/60"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block text-zinc-400">
                  Cities (comma-separated or *)
                </label>
                <input
                  value={citiesInput}
                  onChange={(e) => setCitiesInput(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-zinc-400">Priority</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none"
                />
              </div>
            </div>

            <div className="border-t border-zinc-800 pt-3">
              <label className="mb-1.5 block text-zinc-400">Trigger Rule</label>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={metric}
                  onChange={(e) => setMetric(e.target.value as Rule["metric"])}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-2 text-zinc-100"
                >
                  <option value="aqi">AQI</option>
                  <option value="tempC">Temp (°C)</option>
                  <option value="condition">Condition</option>
                </select>
                <select
                  value={operator}
                  onChange={(e) =>
                    setOperator(e.target.value as Rule["operator"])
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-2 text-zinc-100"
                >
                  <option value="gt">&gt;</option>
                  <option value="gte">&gt;=</option>
                  <option value="lt">&lt;</option>
                  <option value="lte">&lt;=</option>
                  <option value="eq">==</option>
                  <option value="neq">!=</option>
                </select>
                <input
                  value={ruleValue}
                  onChange={(e) => setRuleValue(e.target.value)}
                  placeholder="150"
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-zinc-100 outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Create Campaign
          </button>
        </form>

        {/* Campaign List */}
        <div className="space-y-3 lg:col-span-8">
          {loading ? (
            <div className="flex h-48 items-center justify-center text-xs text-zinc-500">
              Loading campaigns...
            </div>
          ) : (
            campaigns.map((c) => (
              <div
                key={c._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-100">
                      {c.name}
                    </span>
                    <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                      P{c.priority}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        c.isActive
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-zinc-800 text-zinc-500"
                      }`}
                    >
                      {c.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {c.brand} — {c.productContext}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-400 ring-1 ring-zinc-800">
                      Cities: {c.targetCities.join(", ")}
                    </span>
                    {c.rules.length > 0 ? (
                      c.rules.map((r, idx) => (
                        <span
                          key={idx}
                          className="rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-300 ring-1 ring-emerald-500/20"
                        >
                          {r.metric} {r.operator} {String(r.value)}
                        </span>
                      ))
                    ) : (
                      <span className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-500 ring-1 ring-zinc-800">
                        Fallback (matches any)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleActive(c)}
                    title={c.isActive ? "Pause campaign" : "Activate campaign"}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 transition hover:text-zinc-100"
                  >
                    <Power className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteCampaign(c._id)}
                    title="Delete campaign"
                    className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
