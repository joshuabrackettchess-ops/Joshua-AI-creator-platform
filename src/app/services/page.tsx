import { ClosedRoom, roomIsOpen } from "@/components/closed-room";
import { WorkOrders } from "@/components/work-orders";

export default async function ServicesPage() {
  if (!(await roomIsOpen("services"))) {
    return <ClosedRoom title="Services" />;
  }
  return <WorkOrders kind="service" title="Services" description="Create service jobs, assign a technician, and complete them against inventory." />;
}
