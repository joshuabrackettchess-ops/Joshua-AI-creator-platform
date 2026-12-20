import { Banner, EmptyState, PageHeader, Panel } from "@/components/ui";
import { SaleForm } from "@/components/sale-form";
import { loadCompanyContext } from "@/lib/page-data";
import { listCustomers, listProducts } from "@/lib/store";

export default async function NewSalePage() {
  const { companyId } = await loadCompanyContext();
  if (!companyId) {
    return <Banner tone="info">Create a company before recording sales.</Banner>;
  }
  const [products, customers] = await Promise.all([
    listProducts(companyId),
    listCustomers(companyId),
  ]);

  return (
    <>
      <PageHeader
        title="New sale"
        description="Choose products and quantities. Completing the sale reduces stock and issues an invoice."
      />
      <Panel>
        {products.length === 0 ? (
          <EmptyState
            title="Add products first"
            body="A sale needs at least one product in inventory."
          />
        ) : (
          <SaleForm products={products} customers={customers} />
        )}
      </Panel>
    </>
  );
}
