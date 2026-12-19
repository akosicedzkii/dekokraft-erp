import { dbQuery } from "@/db";
import { OrderModuleClient } from "@/components/order-module-client";

export const dynamic = "force-dynamic";

export default async function PurchaseOrdersPage() {
  const [rows, subcons, mos] = await Promise.all([
    dbQuery<{
      id: number;
      subcon_name: string | null;
      mo_id: number | null;
      job_type: string | null;
      deadline: string | null;
      remarks: string | null;
      status: number | null;
    }>(
      `SELECT po.id, s.name AS subcon_name, po.mo_id, po.job_type, po.deadline, po.remarks, po.status
       FROM purchase_orders po
       LEFT JOIN subcon s ON s.id = po.subcon_id
       WHERE po.status IS NULL OR po.status != 3
       ORDER BY po.id DESC LIMIT 300`
    ),
    dbQuery<{ id: number; name: string | null }>(
      `SELECT id, name FROM subcon WHERE status IS NULL OR status != 3 ORDER BY name ASC`
    ),
    dbQuery<{ id: number }>(
      `SELECT id FROM marketing_order WHERE status IS NULL OR status != '3' ORDER BY id DESC LIMIT 100`
    ),
  ]);

  return (
    <OrderModuleClient
      kind="purchase-orders"
      title="Purchase Order (PO)"
      subtitle="Subcontractor purchase orders with partial MO line splits & Sub-BQ"
      initialRows={rows}
      subcons={subcons}
      mos={mos}
      jobTypes={["Resin", "Finishing", "Spray", "Hand Paint"]}
    />
  );
}
