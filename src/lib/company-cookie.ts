import { cookies } from "next/headers";

export const COMPANY_COOKIE = "store_ops_company_id";

export async function readCompanyCookie(): Promise<number | null> {
  const store = await cookies();
  const raw = store.get(COMPANY_COOKIE)?.value;
  if (!raw) return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
