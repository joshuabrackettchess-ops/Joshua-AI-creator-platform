import Link from "next/link";
import { EmptyState, Panel } from "@/components/ui";

export default function NotFound() {
  return (
    <Panel>
      <EmptyState
        title="Asset or page not found"
        body="This app only serves a fixed watchlist of major cryptocurrencies, large US stocks, and SPY."
      />
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="text-[var(--accent)] underline">
          Back to watchlist
        </Link>
      </p>
    </Panel>
  );
}
