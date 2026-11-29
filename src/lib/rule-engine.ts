import { IRule } from "@/models/Campaign";

export interface SignalSnapshot {
  tempC: number;
  aqi: number;
  condition: string;
}

export function evaluateRule(rule: IRule, signal: SignalSnapshot): boolean {
  const actual = signal[rule.metric];
  switch (rule.operator) {
    case "gt":
      return Number(actual) > Number(rule.value);
    case "lt":
      return Number(actual) < Number(rule.value);
    case "gte":
      return Number(actual) >= Number(rule.value);
    case "lte":
      return Number(actual) <= Number(rule.value);
    case "eq":
      return String(actual).toLowerCase() === String(rule.value).toLowerCase();
    case "neq":
      return String(actual).toLowerCase() !== String(rule.value).toLowerCase();
    default:
      return false;
  }
}

export function matchesCampaign(
  rules: IRule[],
  signal: SignalSnapshot,
): boolean {
  if (!rules || rules.length === 0) return true;
  return rules.every((rule) => evaluateRule(rule, signal));
}
