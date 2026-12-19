import { dbQuery } from "@/db";
import { OrderModuleClient } from "@/components/order-module-client";

export const dynamic = "force-dynamic";

export default async function JobOrdersPage() {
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
      `SELECT jo.id, s.name AS subcon_name, jo.mo_id, jo.job_type, jo.deadline, jo.remarks, jo.status
       FROM job_orders jo
       LEFT JOIN subcon s ON s.id = jo.subcon_id
       WHERE jo.status IS NULL OR jo.status != 3
       ORDER BY jo.id DESC LIMIT 300`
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
      kind="job-orders"
      title="Job Order (JO)"
      subtitle="Production job orders with partial MO line splits & Sub-BQ"
      initialRows={rows}
      subcons={subcons}
      mos={mos}
      jobTypes={["Resin", "Finishing"]}
    />
  );
}
