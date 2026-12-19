import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { PrintButton } from "@/components/print-button";
import { formatDate } from "@/lib/legacy";

export const dynamic = "force-dynamic";

export default async function ChargeSlipPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const csId = Number(id);

  const cs = await dbQueryOne<{
    id: number;
    client: string | null;
    invoice_id: number | null;
    checked_by: string | null;
    released_by: string | null;
    prepared_by: string | null;
    noted_by: string | null;
    received_by: string | null;
    charge_slip_type: string | null;
    date_created: string | null;
    to_field: string | null;
    mo_id: number | null;
    subcon: number | null;
    count: number;
    subcon_name: string | null;
    subcon_address: string | null;
  }>(
    `SELECT cs.id, cs.client, cs.invoice_id, cs.checked_by, cs.released_by,
            cs.prepared_by, cs.noted_by, cs.received_by, cs.charge_slip_type,
            cs.date_created, cs.\`to\` AS to_field, cs.mo_id, cs.subcon, cs.count,
            s.name AS subcon_name, s.address AS subcon_address
     FROM charge_slip cs
     LEFT JOIN subcon s ON s.id = cs.subcon
     WHERE cs.id = ?`,
    [csId]
  );

  if (!cs) notFound();

  const items = await dbQuery<{
    id: number;
    invoice_lines_id: number;
    mo_id: number | null;
    charge_slip_type: string | null;
    count: number;
    article: string | null;
    product_code: string | null;
    variant_desc: string | null;
    mould_location: string | null;
    green_proto_location: string | null;
    pink_proto_location: string | null;
  }>(
    `SELECT ci.id, ci.invoice_lines_id, ci.mo_id, ci.charge_slip_type, ci.count,
            il.article, p.code AS product_code, pv.description AS variant_desc,
            p.mould_location, p.green_proto_location, p.pink_proto_location
     FROM cs_items ci
     LEFT JOIN invoice_lines il ON il.id = ci.invoice_lines_id
     LEFT JOIN product_variants pv ON pv.id = il.product_id
     LEFT JOIN products p ON p.id = pv.product_id
     WHERE ci.cs_id = ?
     ORDER BY ci.id ASC`,
    [csId]
  );

  function locationFor(it: (typeof items)[number]): string {
    const t = (it.charge_slip_type || cs?.charge_slip_type || "").toLowerCase();
    if (t.includes("green")) return it.green_proto_location || "—";
    if (t.includes("pink")) return it.pink_proto_location || "—";
    return it.mould_location || it.green_proto_location || it.pink_proto_location || "—";
  }

  const signatures = [
    { label: "Prepared By", name: cs.prepared_by },
    { label: "Checked By", name: cs.checked_by },
    { label: "Noted By", name: cs.noted_by },
    { label: "Released By", name: cs.released_by },
    { label: "Received By", name: cs.received_by },
  ];

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link
          href="/charge-slips"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Charge Slips
        </Link>
        <PrintButton />
      </div>

      {/* A4 Printable Sheet */}
      <div className="bg-white border border-slate-200 shadow-xs p-8 max-w-4xl mx-auto print:border-0 print:shadow-none print:p-0">
        {/* Header */}
        <div className="border-b-2 border-slate-800 pb-4 mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">DEKOKRAFT INC.</h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Manufacturing &amp; Export Operations &bull; Material Issuance &amp; Charge Slip
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm font-bold uppercase tracking-wider text-emerald-800">
              CHARGE SLIP #{cs.id}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Date: {formatDate(cs.date_created)}
            </div>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 p-4 rounded border border-slate-200 print:bg-white">
          <div className="space-y-1.5">
            <div>
              <span className="font-semibold text-slate-600">To:</span>{" "}
              <span className="text-slate-900">{cs.to_field || "—"}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-600">Subcontractor:</span>{" "}
              <span className="text-slate-900">{cs.subcon_name || "—"}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-600">Address:</span>{" "}
              <span className="text-slate-900">{cs.subcon_address || "—"}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <div>
              <span className="font-semibold text-slate-600">Client:</span>{" "}
              <span className="text-slate-900">{cs.client || "—"}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-600">Marketing Order (MO #):</span>{" "}
              <span className="font-mono text-slate-900">{cs.mo_id ?? "—"}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-600">Charge Slip Type:</span>{" "}
              <span className="text-slate-900">{cs.charge_slip_type || "—"}</span>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <table className="w-full text-xs border-collapse border border-slate-300 mb-10">
          <thead>
            <tr className="bg-slate-100 text-slate-700">
              <th className="border border-slate-300 px-3 py-2 text-left w-10">#</th>
              <th className="border border-slate-300 px-3 py-2 text-left w-24">Code</th>
              <th className="border border-slate-300 px-3 py-2 text-left">Product / Item</th>
              <th className="border border-slate-300 px-3 py-2 text-left w-32">Storage Location</th>
              <th className="border border-slate-300 px-3 py-2 text-left w-28">Type</th>
              <th className="border border-slate-300 px-3 py-2 text-right w-20">MO #</th>
              <th className="border border-slate-300 px-3 py-2 text-right w-20">Borrowed</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="border border-slate-300 px-3 py-6 text-center text-slate-400">
                  No line items recorded (Total Slip Count: {cs.count})
                </td>
              </tr>
            ) : (
              items.map((it, idx) => (
                <tr key={it.id}>
                  <td className="border border-slate-300 px-3 py-2">{idx + 1}</td>
                  <td className="border border-slate-300 px-3 py-2 font-mono">
                    {it.product_code || "—"}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-medium">
                    {it.variant_desc || it.article || `Invoice Line #${it.invoice_lines_id}`}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-mono">
                    {locationFor(it)}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {it.charge_slip_type || cs.charge_slip_type || "—"}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono">
                    {it.mo_id ?? cs.mo_id ?? "—"}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono font-semibold">
                    {it.count}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* 5 Signature Lines */}
        <div className="grid grid-cols-5 gap-4 pt-8 mt-8">
          {signatures.map((sig) => (
            <div key={sig.label} className="text-center">
              <div className="text-xs font-medium text-slate-900 min-h-5">
                {sig.name || ""}
              </div>
              <div className="border-t border-slate-800 pt-1 text-[11px] font-semibold text-slate-700">
                {sig.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
