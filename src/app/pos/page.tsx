import { PageHeader } from "@/components/ui";
import { PosRegister } from "@/components/pos-register";
import { requireCompanyId } from "@/lib/actions";
import { getBusiness } from "@/lib/platform";
import { listCustomers, listProducts } from "@/lib/store";

export default async function PosPage() {
  const companyId = await requireCompanyId();
  const [products, customers, business] = await Promise.all([
    listProducts(companyId),
    listCustomers(companyId),
    getBusiness(companyId),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Sell"
        title="Register"
        description="Tap a product, take payment, and the sale updates stock and the invoice."
      />
      <PosRegister
        products={products}
        customers={customers}
        taxRate={Number(business?.tax_rate ?? 0)}
        taxName={business?.tax_name ?? "Tax"}
      />
    </>
  );
}
