export type AssetKind = "crypto" | "stock" | "index";

export type Asset = {
  id: string;
  symbol: string;
  name: string;
  kind: AssetKind;
  yahoo: string;
  coingecko?: string;
};

export const WATCHLIST: Asset[] = [
  {
    id: "btc",
    symbol: "BTC",
    name: "Bitcoin",
    kind: "crypto",
    yahoo: "BTC-USD",
    coingecko: "bitcoin",
  },
  {
    id: "eth",
    symbol: "ETH",
    name: "Ethereum",
    kind: "crypto",
    yahoo: "ETH-USD",
    coingecko: "ethereum",
  },
  {
    id: "sol",
    symbol: "SOL",
    name: "Solana",
    kind: "crypto",
    yahoo: "SOL-USD",
    coingecko: "solana",
  },
  {
    id: "bnb",
    symbol: "BNB",
    name: "BNB",
    kind: "crypto",
    yahoo: "BNB-USD",
    coingecko: "binancecoin",
  },
  {
    id: "xrp",
    symbol: "XRP",
    name: "XRP",
    kind: "crypto",
    yahoo: "XRP-USD",
    coingecko: "ripple",
  },
  {
    id: "ada",
    symbol: "ADA",
    name: "Cardano",
    kind: "crypto",
    yahoo: "ADA-USD",
    coingecko: "cardano",
  },
  {
    id: "avax",
    symbol: "AVAX",
    name: "Avalanche",
    kind: "crypto",
    yahoo: "AVAX-USD",
    coingecko: "avalanche-2",
  },
  {
    id: "aapl",
    symbol: "AAPL",
    name: "Apple",
    kind: "stock",
    yahoo: "AAPL",
  },
  {
    id: "msft",
    symbol: "MSFT",
    name: "Microsoft",
    kind: "stock",
    yahoo: "MSFT",
  },
  {
    id: "nvda",
    symbol: "NVDA",
    name: "NVIDIA",
    kind: "stock",
    yahoo: "NVDA",
  },
  {
    id: "amzn",
    symbol: "AMZN",
    name: "Amazon",
    kind: "stock",
    yahoo: "AMZN",
  },
  {
    id: "googl",
    symbol: "GOOGL",
    name: "Alphabet",
    kind: "stock",
    yahoo: "GOOGL",
  },
  {
    id: "meta",
    symbol: "META",
    name: "Meta Platforms",
    kind: "stock",
    yahoo: "META",
  },
  {
    id: "tsla",
    symbol: "TSLA",
    name: "Tesla",
    kind: "stock",
    yahoo: "TSLA",
  },
  {
    id: "spy",
    symbol: "SPY",
    name: "SPDR S&P 500 ETF",
    kind: "index",
    yahoo: "SPY",
  },
];

export function getAsset(id: string): Asset | undefined {
  const needle = id.trim().toLowerCase();
  return WATCHLIST.find(
    (asset) => asset.id === needle || asset.symbol.toLowerCase() === needle,
  );
}

export function horizonBars(asset: Asset): number {
  return asset.kind === "crypto" ? 7 : 5;
}

export function horizonLabel(asset: Asset): string {
  return asset.kind === "crypto"
    ? "next 7 daily closes"
    : "next 5 trading sessions";
}

export function matchesQuery(asset: Asset, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [asset.id, asset.symbol, asset.name, asset.kind, asset.yahoo]
    .join(" ")
    .toLowerCase()
    .includes(needle);
}
