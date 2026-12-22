import Link from "next/link";
import { Sparkline } from "@/components/sparkline";
import { Banner, Disclaimer, EmptyState, PageHeader, Panel } from "@/components/ui";
import { changeClass, money, pct } from "@/lib/format";
import { loadWatchlist } from "@/lib/market-data";
import { matchesQuery, type AssetKind } from "@/lib/watchlist";

export const revalidate = 180;

const GROUPS: Array<{ kind: AssetKind | "equity"; title: string; body: string }> =
  [
    {
      kind: "crypto",
      title: "Major cryptocurrencies",
      body: "Large-cap coins on the fixed watchlist.",
    },
    {
      kind: "equity",
      title: "US stocks and index proxy",
      body: "A handful of large US names plus SPY as a broad-market proxy.",
    },
  ];

export default async function WatchlistPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const rows = await loadWatchlist();
  const filtered = rows.filter((row) => matchesQuery(row.asset, q));
  const loaded = rows.filter((row) => row.quote);
  const failed = rows.filter((row) => row.error);

  return (
    <>
      <PageHeader
        title="Watchlist"
        description="Prices, recent charts, and a research view for a fixed set of major cryptocurrencies and stocks. Open an asset to see history and next-move probability estimates."
      />
      <Disclaimer />
      <form className="mb-5 flex flex-wrap gap-2" action="/" method="get">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Filter by name or symbol"
          className="min-w-64 flex-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
        <button className="rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[var(--accent-ink)]">
          Filter
        </button>
      </form>

      {loaded.length === 0 ? (
        <Panel>
          <EmptyState
            title="Market data unavailable"
            body="Public chart endpoints did not return prices. Try again in a few minutes. No API key is required for the default sources."
          />
        </Panel>
      ) : filtered.length === 0 ? (
        <Panel>
          <EmptyState
            title="No watchlist assets match"
            body={`Nothing on this fixed watchlist matches “${q}”. Try BTC, ETH, AAPL, or SPY.`}
          />
        </Panel>
      ) : (
        <div className="space-y-6">
          {failed.length > 0 ? (
            <Banner tone="info">
              {failed.length} asset{failed.length === 1 ? "" : "s"} could not be
              loaded: {failed.map((row) => row.asset.symbol).join(", ")}.
            </Banner>
          ) : null}
          {GROUPS.map((group) => {
            const groupRows = filtered.filter((row) =>
              group.kind === "crypto"
                ? row.asset.kind === "crypto"
                : row.asset.kind !== "crypto",
            );
            if (groupRows.length === 0) return null;
            return (
              <Panel key={group.kind}>
                <div className="mb-4">
                  <h2 className="font-medium">{group.title}</h2>
                  <p className="text-sm text-[var(--muted)]">{group.body}</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-[var(--muted)]">
                      <tr className="border-b border-[var(--line)]">
                        <th className="py-2 font-medium">Asset</th>
                        <th className="py-2 font-medium">Last</th>
                        <th className="py-2 font-medium">1-day</th>
                        <th className="py-2 font-medium">30-day</th>
                        <th className="py-2 font-medium">Research</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupRows.map((row) => (
                        <tr
                          key={row.asset.id}
                          className="border-b border-[var(--line)]/70"
                        >
                          <td className="py-3">
                            <Link
                              href={`/assets/${row.asset.id}`}
                              className="font-medium hover:text-[var(--accent)]"
                            >
                              {row.asset.symbol}
                            </Link>
                            <p className="text-xs text-[var(--muted)]">
                              {row.asset.name}
                            </p>
                          </td>
                          <td className="py-3">
                            {row.quote ? money(row.quote.price) : "—"}
                          </td>
                          <td
                            className={`py-3 ${changeClass(row.quote?.changePct)}`}
                          >
                            {pct(row.quote?.changePct)}
                          </td>
                          <td className="py-3">
                            <Sparkline
                              values={row.sparkline}
                              positive={
                                row.sparkline.length > 1
                                  ? row.sparkline[row.sparkline.length - 1] >=
                                    row.sparkline[0]
                                  : null
                              }
                            />
                          </td>
                          <td className="py-3">
                            {row.quote ? (
                              <Link
                                href={`/assets/${row.asset.id}`}
                                className="text-[var(--accent)] underline"
                              >
                                Open
                              </Link>
                            ) : (
                              <span className="text-[var(--muted)]">
                                Unavailable
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </>
  );
}
