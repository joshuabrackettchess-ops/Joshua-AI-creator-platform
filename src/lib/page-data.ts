import { requireCompanyId } from "./actions";
import { getCompany, listCompanies } from "./store";

export async function loadCompanyContext() {
  const companies = await listCompanies();
  if (companies.length === 0) {
    return { companies, company: null, companyId: null as number | null };
  }
  const companyId = await requireCompanyId();
  const company = await getCompany(companyId);
  return { companies, company, companyId };
}
