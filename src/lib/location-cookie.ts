import { cookies } from "next/headers";

export const LOCATION_COOKIE = "store_ops_location_id";

export async function readLocationCookie(): Promise<number | null> {
  const store = await cookies();
  const raw = store.get(LOCATION_COOKIE)?.value;
  if (!raw || raw === "all") return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
