import Link from "next/link";
import { ConfigNeeded } from "@/components/config-needed";
import { HoldingForm } from "@/components/holding-form";
import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { signOut } from "@/lib/actions";
import { getAuthUser } from "@/lib/auth";
import { getCrypto } from "@/lib/crypto-catalog";
import { changeClass, money, pct } from "@/lib/format";
import { loadHistory } from "@/lib/market-data";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { removeHolding } from "@/lib/actions";

export const dynamic = "force-dynamic";

type Holding = {
  id: string;
  asset_id: string;
  symbol: string;
  name: string;
  quantity: number | string;
};

export default async function PortfolioPage() {
  if (!isSupabaseConfigured()) {
    return (
      <>
        <PageHeader
          title="Portfolio"
          description="Add cryptocurrencies, review holdings, and remove them. Each portfolio belongs to one account."
        />
        <ConfigNeeded feature="Portfolios" />
      </>
    );
  }

  const user = await getAuthUser();
  if (!user) {
    return (
      <>
        <PageHeader
          title="Portfolio"
          description="Sign in to see holdings that belong to your account."
        />
        <Panel>
          <EmptyState
            title="Sign in required"
            body="Portfolios are private. Create an account or sign in to add cryptocurrencies."
          />
          <p className="mt-4 text-center text-sm">
            <Link href="/signin" className="text-[var(--accent)] underline">
              Sign in
            </Link>
          </p>
        </Panel>
      </>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("portfolio_holdings")
    .select("id, asset_id, symbol, name, quantity")
    .eq("user_id", user.id)
    .order("symbol");

  const holdings = (data ?? []) as Holding[];
  const priced = await Promise.all(
    holdings.map(async (holding) => {
      const asset = getCrypto(holding.asset_id);
      const quantity = Number(holding.quantity);
      if (!asset) {
        return { holding, quantity, price: null, changePct: null, value: null };
      }
      try {
        const history = await loadHistory(asset, "3mo");
        return {
          holding,
          quantity,
          price: history.quote.price,
          changePct: history.quote.changePct,
          value: history.quote.price * quantity,
        };
      } catch {
        return { holding, quantity, price: null, changePct: null, value: null };
      }
    }),
  );
  const total = priced.reduce((sum, row) => sum + (row.value ?? 0), 0);

  return (
    <>
      <PageHeader
        title="Portfolio"
        description="Holdings belong to the signed-in account. Other users cannot read this list."
        action={
          <form action={signOut}>
            <button className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
              Sign out
            </button>
          </form>
        }
      />
      {error ? <Banner tone="error">{error.message}</Banner> : null}
      <Panel className="mb-4">
        <h2 className="mb-3 font-medium">Add a cryptocurrency</h2>
        <HoldingForm />
      </Panel>
      <Panel>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-medium">Holdings</h2>
            <p className="text-sm text-[var(--muted)]">
              Estimated value uses the latest public price and is not a forecast.
            </p>
          </div>
          <p className="text-lg font-semibold">{money(total)}</p>
        </div>
        {priced.length === 0 ? (
          <EmptyState
            title="No holdings yet"
            body="Add a cryptocurrency and quantity to start this personal portfolio."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[var(--muted)]">
                <tr className="border-b border-[var(--line)]">
                  <th className="py-2 font-medium">Asset</th>
                  <th className="py-2 font-medium">Quantity</th>
                  <th className="py-2 font-medium">Price</th>
                  <th className="py-2 font-medium">Value</th>
                  <th className="py-2 font-medium"> </th>
                </tr>
              </thead>
              <tbody>
                {priced.map((row) => (
                  <tr
                    key={row.holding.id}
                    className="border-b border-[var(--line)]/70"
                  >
                    <td className="py-3">
                      <p className="font-medium">{row.holding.symbol}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {row.holding.name}
                      </p>
                    </td>
                    <td className="py-3">{row.quantity}</td>
                    <td className="py-3">
                      <div>{money(row.price)}</div>
                      <div className={`text-xs ${changeClass(row.changePct)}`}>
                        {pct(row.changePct)}
                      </div>
                    </td>
                    <td className="py-3">{money(row.value)}</td>
                    <td className="py-3 text-right">
                      <form action={removeHolding}>
                        <input
                          type="hidden"
                          name="holding_id"
                          value={row.holding.id}
                        />
                        <button className="text-sm text-[var(--down)] underline">
                          Remove
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
