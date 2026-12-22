import { EmptyState } from "@/components/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      title="This path is dark"
      body="That page or game is not in the arcade."
    />
  );
}
