import { Disclaimer, PageHeader, Panel } from "@/components/ui";

export default function MethodPage() {
  return (
    <>
      <PageHeader
        title="Method"
        description="How the dashboard turns public chart history into uncertain next-move estimates."
      />
      <Disclaimer />
      <div className="space-y-4">
        <Panel>
          <h2 className="font-medium">What this app covers</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            The watchlist is a fixed set of major cryptocurrencies, several large
            US stocks, and SPY as a broad US index proxy. It is a research view
            of those names, not a catalog of every asset that has ever traded.
          </p>
        </Panel>
        <Panel>
          <h2 className="font-medium">Data</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--muted)]">
            <li>
              Primary source: Yahoo Finance public daily chart endpoint. No API
              key is required.
            </li>
            <li>
              Crypto fallback: CoinGecko public market-chart API if Yahoo fails.
              Free history is shorter, about one year.
            </li>
            <li>
              If both sources fail, the page shows an empty or error state
              instead of invented prices.
            </li>
          </ul>
        </Panel>
        <Panel>
          <h2 className="font-medium">Setup features</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            For each day with enough history, the app measures 20-day return,
            20-day realized volatility, and whether price is above or below its
            50-day average. Volatility is labeled high or low versus the median
            of earlier readings. Momentum is labeled weak, mid, or strong using
            terciles of earlier 20-day returns.
          </p>
        </Panel>
        <Panel>
          <h2 className="font-medium">Similar past setups</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            The current setup is compared with earlier days on the same asset.
            The first match uses trend, volatility regime, and momentum tercile.
            If that sample is smaller than 24 completed windows, the filter
            relaxes to trend plus volatility, then trend only, then the
            unconditional history. Each historical day is classified with
            information that would have been available then.
          </p>
        </Panel>
        <Panel>
          <h2 className="font-medium">Up, flat, and down</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Crypto uses the next 7 daily closes. Stocks and SPY use the next 5
            trading sessions. A move counts as up or down only when the forward
            return is larger than half of one horizon-scaled volatility unit.
            Smaller moves count as flat. Probabilities are the share of matching
            windows in each class.
          </p>
        </Panel>
        <Panel>
          <h2 className="font-medium">Uncertainty</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Each class shows a 95% Wilson interval. Neighboring windows overlap,
            so the interval uses an effective sample of about raw matches divided
            by the horizon length. That still does not make the windows fully
            independent, and it does not account for regime change, missing
            data, or the fact that a historical frequency is not a forecast.
          </p>
        </Panel>
        <Panel>
          <h2 className="font-medium">What this is not</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            The app does not claim to predict markets. It does not place trades,
            rank assets as buys or sells, or replace professional advice. Past
            patterns do not guarantee future results.
          </p>
        </Panel>
      </div>
    </>
  );
}
