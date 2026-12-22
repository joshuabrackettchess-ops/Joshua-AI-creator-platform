import { WATCHLIST, type Asset } from "@/lib/watchlist";

export type Bar = {
  t: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
};

export type Quote = {
  price: number;
  change: number | null;
  changePct: number | null;
  asOf: number | null;
  high52w: number | null;
  low52w: number | null;
  currency: string;
};

export type HistoryResult = {
  asset: Asset;
  bars: Bar[];
  quote: Quote;
  source: string;
  sourceNote: string;
};

export type WatchlistRow = {
  asset: Asset;
  quote: Quote | null;
  sparkline: number[];
  source: string | null;
  error: string | null;
};

const REVALIDATE_SECONDS = 180;
const YAHOO_HOSTS = [
  "https://query1.finance.yahoo.com",
  "https://query2.finance.yahoo.com",
];

function userAgent(): string {
  return (
    process.env.MARKET_DATA_USER_AGENT?.trim() ||
    "Mozilla/5.0 (compatible; MarketResearch/1.0; +https://localhost)"
  );
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": userAgent(),
    },
    next: { revalidate: REVALIDATE_SECONDS },
  });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }
  return response.json();
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseYahooChart(payload: unknown, symbol: string): {
  bars: Bar[];
  quote: Quote;
} {
  const root = payload as {
    chart?: {
      result?: Array<{
        meta?: Record<string, unknown>;
        timestamp?: number[];
        indicators?: {
          quote?: Array<{
            open?: Array<number | null>;
            high?: Array<number | null>;
            low?: Array<number | null>;
            close?: Array<number | null>;
            volume?: Array<number | null>;
          }>;
          adjclose?: Array<{ adjclose?: Array<number | null> }>;
        };
      }>;
      error?: { description?: string } | null;
    };
  };

  const result = root.chart?.result?.[0];
  if (!result) {
    throw new Error(
      root.chart?.error?.description || `No chart data for ${symbol}`,
    );
  }

  const timestamps = result.timestamp ?? [];
  const quote = result.indicators?.quote?.[0];
  const adj = result.indicators?.adjclose?.[0]?.adjclose;
  const bars: Bar[] = [];

  for (let i = 0; i < timestamps.length; i += 1) {
    const close = finite(adj?.[i]) ?? finite(quote?.close?.[i]);
    if (close == null || close <= 0) continue;
    const open = finite(quote?.open?.[i]) ?? close;
    const high = finite(quote?.high?.[i]) ?? close;
    const low = finite(quote?.low?.[i]) ?? close;
    bars.push({
      t: timestamps[i],
      open,
      high,
      low,
      close,
      volume: finite(quote?.volume?.[i]),
    });
  }

  if (bars.length < 2) {
    throw new Error(`Not enough history for ${symbol}`);
  }

  const meta = result.meta ?? {};
  const last = bars[bars.length - 1];
  const prev = bars[bars.length - 2];
  const price = finite(meta.regularMarketPrice) ?? last.close;
  const changePctRaw = finite(meta.regularMarketChangePercent);
  const changePct =
    changePctRaw != null
      ? changePctRaw / 100
      : prev.close > 0
        ? price / prev.close - 1
        : null;
  const change =
    changePct != null ? price - price / (1 + changePct) : price - prev.close;

  return {
    bars,
    quote: {
      price,
      change,
      changePct,
      asOf: finite(meta.regularMarketTime) ?? last.t,
      high52w: finite(meta.fiftyTwoWeekHigh),
      low52w: finite(meta.fiftyTwoWeekLow),
      currency: typeof meta.currency === "string" ? meta.currency : "USD",
    },
  };
}

async function fetchYahoo(
  symbol: string,
  range: "3mo" | "1y" | "5y",
): Promise<{ bars: Bar[]; quote: Quote }> {
  let lastError: Error | null = null;
  for (const host of YAHOO_HOSTS) {
    try {
      const url = `${host}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=${range}&includePrePost=false`;
      return parseYahooChart(await fetchJson(url), symbol);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }
  throw lastError ?? new Error(`Yahoo Finance unavailable for ${symbol}`);
}

async function fetchCoinGeckoHistory(
  id: string,
  days: number,
): Promise<{ bars: Bar[]; quote: Quote }> {
  const url = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}&interval=daily`;
  const payload = (await fetchJson(url)) as {
    prices?: Array<[number, number]>;
    total_volumes?: Array<[number, number]>;
  };
  const prices = payload.prices ?? [];
  const volumes = payload.total_volumes ?? [];
  const bars: Bar[] = [];
  for (let i = 0; i < prices.length; i += 1) {
    const [ms, close] = prices[i];
    if (!Number.isFinite(close) || close <= 0) continue;
    bars.push({
      t: Math.round(ms / 1000),
      open: close,
      high: close,
      low: close,
      close,
      volume: finite(volumes[i]?.[1]),
    });
  }
  if (bars.length < 2) {
    throw new Error(`CoinGecko returned too little history for ${id}`);
  }
  const last = bars[bars.length - 1];
  const prev = bars[bars.length - 2];
  return {
    bars,
    quote: {
      price: last.close,
      change: last.close - prev.close,
      changePct: last.close / prev.close - 1,
      asOf: last.t,
      high52w: Math.max(...bars.map((bar) => bar.close)),
      low52w: Math.min(...bars.map((bar) => bar.close)),
      currency: "USD",
    },
  };
}

export async function loadHistory(
  asset: Asset,
  range: "3mo" | "1y" | "5y" = "5y",
): Promise<HistoryResult> {
  try {
    const yahoo = await fetchYahoo(asset.yahoo, range);
    return {
      asset,
      bars: yahoo.bars,
      quote: yahoo.quote,
      source: "Yahoo Finance chart API",
      sourceNote:
        "Public daily chart history from Yahoo Finance. This is an unofficial public endpoint and can lag or fail.",
    };
  } catch (yahooError) {
    if (asset.coingecko) {
      try {
        const days = range === "3mo" ? 90 : range === "1y" ? 365 : 365;
        const gecko = await fetchCoinGeckoHistory(asset.coingecko, days);
        return {
          asset,
          bars: gecko.bars,
          quote: gecko.quote,
          source: "CoinGecko market chart",
          sourceNote:
            "Yahoo Finance was unavailable, so this crypto series comes from CoinGecko's public API. Free history is limited to about one year.",
        };
      } catch (geckoError) {
        const yahooMessage =
          yahooError instanceof Error ? yahooError.message : "Yahoo failed";
        const geckoMessage =
          geckoError instanceof Error ? geckoError.message : "CoinGecko failed";
        throw new Error(`${yahooMessage}; ${geckoMessage}`);
      }
    }
    throw yahooError instanceof Error
      ? yahooError
      : new Error("Market data unavailable");
  }
}

export async function loadWatchlist(): Promise<WatchlistRow[]> {
  const rows = await Promise.all(
    WATCHLIST.map(async (asset) => {
      try {
        const history = await loadHistory(asset, "3mo");
        return {
          asset,
          quote: history.quote,
          sparkline: history.bars.slice(-30).map((bar) => bar.close),
          source: history.source,
          error: null,
        } satisfies WatchlistRow;
      } catch (error) {
        return {
          asset,
          quote: null,
          sparkline: [],
          source: null,
          error:
            error instanceof Error ? error.message : "Could not load market data",
        } satisfies WatchlistRow;
      }
    }),
  );
  return rows;
}
