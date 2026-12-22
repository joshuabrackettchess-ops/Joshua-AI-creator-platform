import { ClosedRoom, roomIsOpen } from "@/components/closed-room";
import { WorkOrders } from "@/components/work-orders";

export default async function ManufacturingPage() {
  if (!(await roomIsOpen("manufacturing"))) {
    return <ClosedRoom title="Manufacturing" />;
  }
  return <WorkOrders kind="manufacturing" title="Manufacturing" description="Create work orders that consume raw materials when completed." />;
}
