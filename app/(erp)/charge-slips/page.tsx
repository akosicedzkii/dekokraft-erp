import Link from "next/link";
import { Printer } from "lucide-react";
import { dbQuery } from "@/db";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function ChargeSlipsPage() {
  const rows = await dbQuery<{
    id: number;
    client: string | null;
    invoice_id: number | null;
    mo_id: number | null;
    to_field: string | null;
    charge_slip_type: string | null;
    count: number;
    status: number | null;
    date_created: string | null;
    subcon_name: string | null;
  }>(
    `SELECT cs.id, cs.client, cs.invoice_id, cs.mo_id, cs.\`to\` AS to_field,
            cs.charge_slip_type, cs.count, cs.status, cs.date_created,
            s.name AS subcon_name
     FROM charge_slip cs
     LEFT JOIN subcon s ON s.id = cs.subcon
     WHERE cs.status IS NULL OR cs.status != 3
     ORDER BY cs.id DESC LIMIT 300`
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Charge Slip</h1>
        <p className="text-xs text-slate-500">Material issuance slips &amp; A4 printouts</p>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5">CS #</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Client</th>
              <th className="px-4 py-2.5">To</th>
              <th className="px-4 py-2.5">Subcon</th>
              <th className="px-4 py-2.5">MO #</th>
              <th className="px-4 py-2.5 text-right">Count</th>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Print</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((cs) => (
              <tr key={cs.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-mono text-xs font-semibold">#{cs.id}</td>
                <td className="px-4 py-2.5 text-xs">{cs.charge_slip_type || "—"}</td>
                <td className="px-4 py-2.5 text-xs font-medium text-slate-800">
                  {cs.client || "—"}
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-600">{cs.to_field || "—"}</td>
                <td className="px-4 py-2.5 text-xs text-slate-600">{cs.subcon_name || "—"}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{cs.mo_id ?? "—"}</td>
                <td className="px-4 py-2.5 text-right font-mono text-xs">{cs.count}</td>
                <td className="px-4 py-2.5 text-xs text-slate-500">
                  {formatDate(cs.date_created)}
                </td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={cs.status} />
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`/charge-slips/${cs.id}/print`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    A4 Print
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
