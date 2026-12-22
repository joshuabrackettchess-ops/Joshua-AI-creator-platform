import { EmptyState, Panel } from "@/components/ui";

export function ConfigNeeded({ feature }: { feature: string }) {
  return (
    <Panel>
      <EmptyState
        title={`${feature} needs a dedicated Supabase project`}
        body="No dedicated market-research Supabase project is connected yet. Create one, apply supabase/migrations/20261222010000_market_research.sql, and set NEXT_PUBLIC_SUPABASE_URL plus NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Watchlist research still works without those credentials."
      />
    </Panel>
  );
}
