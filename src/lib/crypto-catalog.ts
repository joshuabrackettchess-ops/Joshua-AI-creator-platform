import type { Asset } from "@/lib/watchlist";

export const CRYPTO_CATALOG: Asset[] = [
  { id: "btc", symbol: "BTC", name: "Bitcoin", kind: "crypto", yahoo: "BTC-USD", coingecko: "bitcoin" },
  { id: "eth", symbol: "ETH", name: "Ethereum", kind: "crypto", yahoo: "ETH-USD", coingecko: "ethereum" },
  { id: "sol", symbol: "SOL", name: "Solana", kind: "crypto", yahoo: "SOL-USD", coingecko: "solana" },
  { id: "bnb", symbol: "BNB", name: "BNB", kind: "crypto", yahoo: "BNB-USD", coingecko: "binancecoin" },
  { id: "xrp", symbol: "XRP", name: "XRP", kind: "crypto", yahoo: "XRP-USD", coingecko: "ripple" },
  { id: "ada", symbol: "ADA", name: "Cardano", kind: "crypto", yahoo: "ADA-USD", coingecko: "cardano" },
  { id: "avax", symbol: "AVAX", name: "Avalanche", kind: "crypto", yahoo: "AVAX-USD", coingecko: "avalanche-2" },
  { id: "doge", symbol: "DOGE", name: "Dogecoin", kind: "crypto", yahoo: "DOGE-USD", coingecko: "dogecoin" },
  { id: "dot", symbol: "DOT", name: "Polkadot", kind: "crypto", yahoo: "DOT-USD", coingecko: "polkadot" },
  { id: "link", symbol: "LINK", name: "Chainlink", kind: "crypto", yahoo: "LINK-USD", coingecko: "chainlink" },
  { id: "ltc", symbol: "LTC", name: "Litecoin", kind: "crypto", yahoo: "LTC-USD", coingecko: "litecoin" },
  { id: "atom", symbol: "ATOM", name: "Cosmos", kind: "crypto", yahoo: "ATOM-USD", coingecko: "cosmos" },
  { id: "uni", symbol: "UNI", name: "Uniswap", kind: "crypto", yahoo: "UNI-USD", coingecko: "uniswap" },
  { id: "near", symbol: "NEAR", name: "NEAR Protocol", kind: "crypto", yahoo: "NEAR-USD", coingecko: "near" },
  { id: "apt", symbol: "APT", name: "Aptos", kind: "crypto", yahoo: "APT-USD", coingecko: "aptos" },
];

export function getCrypto(id: string): Asset | undefined {
  const needle = id.trim().toLowerCase();
  return CRYPTO_CATALOG.find(
    (asset) => asset.id === needle || asset.symbol.toLowerCase() === needle,
  );
}
