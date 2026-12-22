import Link from "next/link";
import { notFound } from "next/navigation";
import { PriceChart } from "@/components/price-chart";
import { ProbabilityBars } from "@/components/probability-bars";
import { Banner, Disclaimer, EmptyState, PageHeader, Panel } from "@/components/ui";
import {
  changeClass,
  compact,
  money,
  pct,
  pctPoints,
  whenDate,
  whenDateTime,
} from "@/lib/format";
import { loadHistory } from "@/lib/market-data";
import { analyzeHistory } from "@/lib/research";
import { getAsset } from "@/lib/watchlist";

export const revalidate = 180;

export default async function AssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const asset = getAsset(id);
  if (!asset) notFound();

  try {
    const history = await loadHistory(asset, "5y");
    const recent = [...history.bars].slice(-12).reverse();
    let researchError: string | null = null;
    let research = null;
    try {
      research = analyzeHistory(asset, history.bars);
    } catch (error) {
      researchError =
        error instanceof Error
          ? error.message
          : "Could not estimate next-move frequencies.";
    }

    return (
      <>
        <p className="mb-3 text-sm">
          <Link href="/" className="text-[var(--accent)] underline">
            Back to watchlist
          </Link>
        </p>
        <PageHeader
          title={`${asset.name} (${asset.symbol})`}
          description={`${history.source}. Last update ${whenDateTime(history.quote.asOf)} UTC.`}
          action={
            <div className="text-right">
              <p className="text-2xl font-semibold">{money(history.quote.price)}</p>
              <p className={changeClass(history.quote.changePct)}>
                {pct(history.quote.changePct)} today
              </p>
            </div>
          }
        />
        <Disclaimer />
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Panel>
            <h2 className="mb-3 font-medium">Price chart</h2>
            <PriceChart
              points={history.bars.map((bar) => ({ t: bar.t, close: bar.close }))}
            />
            <p className="mt-3 text-xs text-[var(--muted)]">{history.sourceNote}</p>
          </Panel>
          <Panel>
            <h2 className="mb-3 font-medium">Snapshot</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Stat label="52-week high" value={money(history.quote.high52w)} />
              <Stat label="52-week low" value={money(history.quote.low52w)} />
              <Stat
                label="History bars"
                value={String(history.bars.length)}
              />
              <Stat
                label="History from"
                value={whenDate(history.bars[0]?.t)}
              />
              {research ? (
                <>
                  <Stat
                    label="20-day return"
                    value={pct(research.setup.mom20)}
                  />
                  <Stat
                    label="Annualized vol"
                    value={pctPoints(research.setup.annualizedVol)}
                  />
                  <Stat
                    label="Vs 50-day average"
                    value={
                      research.setup.trend === "above"
                        ? "Above trend"
                        : "Below trend"
                    }
                  />
                  <Stat
                    label="Vol regime"
                    value={
                      research.setup.volRegime === "high"
                        ? "Higher than median"
                        : "Lower than median"
                    }
                  />
                </>
              ) : null}
            </dl>
          </Panel>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel>
            <h2 className="mb-3 font-medium">Recent history</h2>
            {recent.length === 0 ? (
              <EmptyState
                title="No recent bars"
                body="The data source returned a quote but no usable daily history."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-[var(--muted)]">
                    <tr className="border-b border-[var(--line)]">
                      <th className="py-2 font-medium">Date</th>
                      <th className="py-2 font-medium">Close</th>
                      <th className="py-2 font-medium">Volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((bar) => (
                      <tr key={bar.t} className="border-b border-[var(--line)]/70">
                        <td className="py-2">{whenDate(bar.t)}</td>
                        <td className="py-2">{money(bar.close)}</td>
                        <td className="py-2">{compact(bar.volume)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-1 font-medium">Next-move estimates</h2>
            {research ? (
              <>
                <p className="mb-4 text-sm text-[var(--muted)]">
                  Historical frequencies for a {research.horizonLabel} move
                  larger than {pctPoints(research.band)} in either direction.
                  These are uncertain estimates, not a forecast.
                </p>
                <ProbabilityBars estimates={research.estimates} />
                <div className="mt-5 space-y-2 text-sm text-[var(--muted)]">
                  <p>
                    <span className="text-[var(--foreground)]">Method. </span>
                    {research.matchDescription}
                  </p>
                  <p>
                    <span className="text-[var(--foreground)]">Sample. </span>
                    {research.sampleSize} matching windows from{" "}
                    {research.labeledCount} completed windows, using{" "}
                    {research.barCount} daily bars from{" "}
                    {whenDate(research.historyStart)} to{" "}
                    {whenDate(research.historyEnd)}. Effective sample about{" "}
                    {research.effectiveSampleSize}.
                  </p>
                  <p>
                    <span className="text-[var(--foreground)]">
                      Current setup.{" "}
                    </span>
                    Price is {research.setup.trend} the 50-day average, 20-day
                    momentum is {research.setup.momTercile} versus this asset’s
                    own history, and volatility is {research.setup.volRegime}.
                  </p>
                </div>
              </>
            ) : (
              <EmptyState
                title="Estimates unavailable"
                body={
                  researchError ??
                  "There is not enough history to estimate next-move frequencies."
                }
              />
            )}
          </Panel>
        </div>

        {research ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel>
              <h2 className="mb-3 font-medium">Unconditional baseline</h2>
              <p className="mb-4 text-sm text-[var(--muted)]">
                How often up, flat, and down moves occurred in all completed
                windows, without matching the current setup.
              </p>
              <ProbabilityBars estimates={research.baseline} />
            </Panel>
            <Panel>
              <h2 className="mb-3 font-medium">Recent similar setups</h2>
              {research.similar.length === 0 ? (
                <EmptyState
                  title="No similar setups"
                  body="The matching filter found no completed historical windows."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-[var(--muted)]">
                      <tr className="border-b border-[var(--line)]">
                        <th className="py-2 font-medium">Date</th>
                        <th className="py-2 font-medium">Then close</th>
                        <th className="py-2 font-medium">Later move</th>
                        <th className="py-2 font-medium">Label</th>
                      </tr>
                    </thead>
                    <tbody>
                      {research.similar.map((episode) => (
                        <tr
                          key={episode.t}
                          className="border-b border-[var(--line)]/70"
                        >
                          <td className="py-2">{whenDate(episode.t)}</td>
                          <td className="py-2">{money(episode.close)}</td>
                          <td className={`py-2 ${changeClass(episode.forwardReturn)}`}>
                            {pct(episode.forwardReturn)}
                          </td>
                          <td className="py-2 capitalize">{episode.outcome}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <Panel className="lg:col-span-2">
              <h2 className="mb-3 font-medium">Uncertainty and limits</h2>
              <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--muted)]">
                {research.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
              <p className="mt-4 text-sm">
                <Link href="/method" className="text-[var(--accent)] underline">
                  Read the full method
                </Link>
              </p>
            </Panel>
          </div>
        ) : (
          <Banner tone="info">
            Price history loaded, but the research view needs a longer clean
            series.
          </Banner>
        )}
      </>
    );
  } catch (error) {
    return (
      <>
        <p className="mb-3 text-sm">
          <Link href="/" className="text-[var(--accent)] underline">
            Back to watchlist
          </Link>
        </p>
        <PageHeader
          title={`${asset.name} (${asset.symbol})`}
          description="This watchlist asset is known, but public market data could not be loaded."
        />
        <Panel>
          <EmptyState
            title="Could not load market data"
            body={
              error instanceof Error
                ? error.message
                : "The public chart endpoints failed. Try again later."
            }
          />
        </Panel>
      </>
    );
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  );
}
