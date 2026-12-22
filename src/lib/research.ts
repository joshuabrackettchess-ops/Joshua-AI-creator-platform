import type { Bar } from "@/lib/market-data";
import { horizonBars, horizonLabel, type Asset } from "@/lib/watchlist";

export type MoveClass = "up" | "flat" | "down";
export type TrendSide = "above" | "below";
export type VolRegime = "high" | "low";
export type MomTercile = "weak" | "mid" | "strong";
export type MatchLevel = "strict" | "trend-vol" | "trend" | "unconditional";

export type Interval = {
  low: number;
  high: number;
};

export type ClassEstimate = {
  key: MoveClass;
  label: string;
  probability: number;
  count: number;
  interval: Interval;
};

export type SetupSnapshot = {
  close: number;
  sma50: number;
  trend: TrendSide;
  mom20: number;
  momTercile: MomTercile;
  vol20: number;
  volRegime: VolRegime;
  annualizedVol: number;
};

export type SimilarEpisode = {
  t: number;
  close: number;
  forwardReturn: number;
  outcome: MoveClass;
};

export type ResearchResult = {
  horizonBars: number;
  horizonLabel: string;
  historyStart: number;
  historyEnd: number;
  barCount: number;
  labeledCount: number;
  setup: SetupSnapshot;
  matchLevel: MatchLevel;
  matchDescription: string;
  sampleSize: number;
  effectiveSampleSize: number;
  estimates: ClassEstimate[];
  baseline: ClassEstimate[];
  band: number;
  similar: SimilarEpisode[];
  notes: string[];
};

const MIN_FEATURE_INDEX = 60;
const MIN_SAMPLE = 24;

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stdev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - avg) ** 2, 0) /
    (values.length - 1);
  return Math.sqrt(variance);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function quantile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * q;
  const lo = Math.floor(index);
  const hi = Math.ceil(index);
  if (lo === hi) return sorted[lo];
  return sorted[lo] * (hi - index) + sorted[hi] * (index - lo);
}

export function wilsonInterval(
  successes: number,
  n: number,
  z = 1.96,
): Interval {
  if (n <= 0) return { low: 0, high: 1 };
  const phat = successes / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (phat + z2 / (2 * n)) / denom;
  const margin =
    (z * Math.sqrt((phat * (1 - phat) + z2 / (4 * n)) / n)) / denom;
  return {
    low: Math.max(0, center - margin),
    high: Math.min(1, center + margin),
  };
}

type Features = {
  close: number;
  sma50: number;
  trend: TrendSide;
  mom20: number;
  vol20: number;
};

function featuresAt(closes: number[], i: number): Features | null {
  if (i < 50) return null;
  const window = closes.slice(i - 49, i + 1);
  if (window.some((value) => value <= 0)) return null;
  const sma50 = mean(window);
  const mom20 = closes[i] / closes[i - 20] - 1;
  const returns: number[] = [];
  for (let k = i - 19; k <= i; k += 1) {
    returns.push(Math.log(closes[k] / closes[k - 1]));
  }
  return {
    close: closes[i],
    sma50,
    trend: closes[i] >= sma50 ? "above" : "below",
    mom20,
    vol20: stdev(returns),
  };
}

function momTercile(value: number, history: number[]): MomTercile {
  const low = quantile(history, 1 / 3);
  const high = quantile(history, 2 / 3);
  if (value <= low) return "weak";
  if (value >= high) return "strong";
  return "mid";
}

function classify(forwardReturn: number, band: number): MoveClass {
  if (forwardReturn > band) return "up";
  if (forwardReturn < -band) return "down";
  return "flat";
}

function estimatesFrom(
  outcomes: MoveClass[],
  effectiveN: number,
): ClassEstimate[] {
  const n = outcomes.length;
  const labels: Record<MoveClass, string> = {
    up: "Up",
    flat: "Flat",
    down: "Down",
  };
  return (["up", "flat", "down"] as MoveClass[]).map((key) => {
    const count = outcomes.filter((outcome) => outcome === key).length;
    const probability = n === 0 ? 0 : count / n;
    const scaledSuccesses =
      n === 0 ? 0 : Math.round((count / n) * Math.max(effectiveN, 1));
    return {
      key,
      label: labels[key],
      probability,
      count,
      interval: wilsonInterval(scaledSuccesses, Math.max(effectiveN, 1)),
    };
  });
}

function matchDescription(level: MatchLevel): string {
  switch (level) {
    case "strict":
      return "Same 50-day trend side, same volatility regime, and same 20-day momentum tercile.";
    case "trend-vol":
      return "Same 50-day trend side and volatility regime. Momentum was relaxed because the stricter sample was small.";
    case "trend":
      return "Same 50-day trend side only. Volatility and momentum were relaxed because stricter samples were small.";
    default:
      return "All completed historical windows. No similar-setup filter was applied because matching samples were too small.";
  }
}

export function analyzeHistory(asset: Asset, bars: Bar[]): ResearchResult {
  const closes = bars.map((bar) => bar.close);
  const h = horizonBars(asset);
  const featureRows: Array<Features | null> = closes.map((_, i) =>
    featuresAt(closes, i),
  );

  const lastIndex = closes.length - 1;
  const current = featureRows[lastIndex];
  if (!current || bars.length < MIN_FEATURE_INDEX + h + 5) {
    throw new Error("Not enough clean history to estimate next-move frequencies.");
  }

  const momHistory: number[] = [];
  const volHistory: number[] = [];
  for (let i = MIN_FEATURE_INDEX; i <= lastIndex; i += 1) {
    const row = featureRows[i];
    if (!row) continue;
    momHistory.push(row.mom20);
    volHistory.push(row.vol20);
  }

  const currentMomTercile = momTercile(current.mom20, momHistory);
  const volCut = median(volHistory);
  const currentVolRegime: VolRegime = current.vol20 >= volCut ? "high" : "low";
  const periodsPerYear = asset.kind === "crypto" ? 365 : 252;
  const setup: SetupSnapshot = {
    close: current.close,
    sma50: current.sma50,
    trend: current.trend,
    mom20: current.mom20,
    momTercile: currentMomTercile,
    vol20: current.vol20,
    volRegime: currentVolRegime,
    annualizedVol: current.vol20 * Math.sqrt(periodsPerYear),
  };

  type Labeled = {
    i: number;
    features: Features;
    trend: TrendSide;
    volRegime: VolRegime;
    momTercile: MomTercile;
    forwardReturn: number;
    outcome: MoveClass;
    band: number;
  };

  const labeled: Labeled[] = [];
  const expandingMom: number[] = [];
  const expandingVol: number[] = [];

  for (let i = MIN_FEATURE_INDEX; i < closes.length - h; i += 1) {
    const features = featureRows[i];
    if (!features) continue;
    expandingMom.push(features.mom20);
    expandingVol.push(features.vol20);
    if (expandingMom.length < 20) continue;

    const band = 0.5 * features.vol20 * Math.sqrt(h);
    const forwardReturn = closes[i + h] / closes[i] - 1;
    labeled.push({
      i,
      features,
      trend: features.trend,
      volRegime: features.vol20 >= median(expandingVol) ? "high" : "low",
      momTercile: momTercile(features.mom20, expandingMom),
      forwardReturn,
      outcome: classify(forwardReturn, band),
      band,
    });
  }

  const filters: Record<MatchLevel, (row: Labeled) => boolean> = {
    strict: (row) =>
      row.trend === setup.trend &&
      row.volRegime === setup.volRegime &&
      row.momTercile === setup.momTercile,
    "trend-vol": (row) =>
      row.trend === setup.trend && row.volRegime === setup.volRegime,
    trend: (row) => row.trend === setup.trend,
    unconditional: () => true,
  };

  const order: MatchLevel[] = [
    "strict",
    "trend-vol",
    "trend",
    "unconditional",
  ];
  let matchLevel: MatchLevel = "unconditional";
  let matched = labeled;
  for (const level of order) {
    const subset = labeled.filter(filters[level]);
    if (subset.length >= MIN_SAMPLE || level === "unconditional") {
      matchLevel = level;
      matched = subset;
      break;
    }
  }

  const sampleSize = matched.length;
  const effectiveSampleSize = Math.max(1, Math.round(sampleSize / h));
  const currentBand = 0.5 * current.vol20 * Math.sqrt(h);
  const similar = matched
    .slice(-8)
    .reverse()
    .map((row) => ({
      t: bars[row.i].t,
      close: row.features.close,
      forwardReturn: row.forwardReturn,
      outcome: row.outcome,
    }));

  const notes = [
    "Frequencies come from this asset's own completed history. They are estimates with sampling uncertainty, not guaranteed predictions.",
    "Past patterns do not guarantee future results. This is not financial advice.",
    `A move is labeled up or down only if the ${horizonLabel(asset)} return exceeds half of one horizon-scaled volatility unit (0.5 × 20-day volatility × √horizon). Smaller moves count as flat.`,
    `Raw sample size is ${sampleSize} overlapping windows. Intervals use an effective sample of about ${effectiveSampleSize} because neighboring windows share most of the same days.`,
    "The watchlist covers a fixed set of large cryptocurrencies, US stocks, and SPY. It does not include every asset that has ever traded.",
  ];

  if (matchLevel !== "strict") {
    notes.push(
      "The similar-setup filter was loosened so the estimate would not rest on a tiny sample. Read the match description before comparing assets.",
    );
  }

  return {
    horizonBars: h,
    horizonLabel: horizonLabel(asset),
    historyStart: bars[0].t,
    historyEnd: bars[bars.length - 1].t,
    barCount: bars.length,
    labeledCount: labeled.length,
    setup,
    matchLevel,
    matchDescription: matchDescription(matchLevel),
    sampleSize,
    effectiveSampleSize,
    estimates: estimatesFrom(
      matched.map((row) => row.outcome),
      effectiveSampleSize,
    ),
    baseline: estimatesFrom(
      labeled.map((row) => row.outcome),
      Math.max(1, Math.round(labeled.length / h)),
    ),
    band: currentBand,
    similar,
    notes,
  };
}
