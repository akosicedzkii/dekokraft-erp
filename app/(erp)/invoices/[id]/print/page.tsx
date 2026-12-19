import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { dbQuery, dbQueryOne } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { PrintButton } from "@/components/print-button";
import { formatMoney } from "@/lib/legacy";

export const dynamic = "force-dynamic";

function computeCbm(masterCarton: string | null): number {
  if (!masterCarton) return 0;
  const nums = masterCarton
    .toUpperCase()
    .split("X")
    .map((s) => parseFloat(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length !== 3) return 0;
  return (nums[0] * nums[1] * nums[2]) / 61023.7;
}

function formatLongDate(val: string | null | undefined): string {
  if (!val) return "—";
  const d = new Date(String(val).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invId = Number(id);
  const { currencySymbol, currencyCode } = getAppSettings();

  const invoice = await dbQueryOne<Record<string, unknown>>(
    `SELECT i.*, c.company_name, c.customer_address, c.city, c.country,
            ua.username AS creator_username,
            (SELECT mo.id FROM marketing_order mo WHERE mo.invoice_id = i.id ORDER BY mo.id DESC LIMIT 1) AS linked_mo_id
     FROM invoices i
     LEFT JOIN customers c ON c.id = i.customer_id
     LEFT JOIN user_accounts ua ON ua.id = i.created_by
     WHERE i.id = ?`,
    [invId]
  );

  if (!invoice) notFound();

  const bankRow = invoice.bank
    ? await dbQueryOne<{
        name: string | null;
        address: string | null;
        bank_details: string | null;
        beneficiary_name: string;
      }>(
        `SELECT name, address, bank_details, beneficiary_name FROM banks WHERE name = ? OR code = ? LIMIT 1`,
        [String(invoice.bank), String(invoice.bank)]
      )
    : null;

  const lines = await dbQuery<{
    id: number;
    product_id: number | null;
    article: string;
    quantity: number | null;
    product_price: number | null;
    new_price: number | null;
    variant_desc: string | null;
    color: string | null;
    color_abb: string | null;
    product_class: string | null;
    product_code: string | null;
    in_: string | null;
    mstr: string | null;
    master_carton: string | null;
  }>(
    `SELECT il.id, il.product_id, il.article, il.quantity, il.product_price, il.new_price,
            pv.description AS variant_desc, pv.color, pv.color_abb,
            p.class AS product_class, p.code AS product_code, p.in_, p.mstr, p.master_carton
     FROM invoice_lines il
     LEFT JOIN product_variants pv ON pv.id = il.product_id
     LEFT JOIN products p ON p.id = pv.product_id
     WHERE il.invoice_id = ?
     ORDER BY il.arrangement ASC, il.id ASC`,
    [invId]
  );

  const invNum = Number(invoice.invoice_number || 0);
  const displayNo = invNum > 0 ? invNum : invoice.id;
  const moNum = Number(invoice.mo_number || 0) || Number(invoice.linked_mo_id || 0);

  let totalQty = 0;
  let totalCtn = 0;
  let totalEstCbm = 0;
  let grandTotal = 0;

  const computedLines = lines.map((l) => {
    const qty = Number(l.quantity ?? 0);
    const price = Number(l.new_price ?? l.product_price ?? 0);
    const lineTotal = qty * price;
    const cbm = computeCbm(l.master_carton);
    const mstrNum = parseFloat(l.mstr || "0") || 0;
    const ctn = mstrNum > 0 ? qty / mstrNum : 0;

    totalQty += qty;
    totalCtn += ctn;
    totalEstCbm += ctn * cbm;
    grandTotal += lineTotal;

    const stockNo = [l.product_class, l.product_code, l.color_abb]
      .filter(Boolean)
      .join("-");
    const inMstr = l.in_ || l.mstr ? `${l.in_ || "0"}/${l.mstr || "0"}` : "—";

    return { ...l, qty, price, lineTotal, cbm, stockNo, inMstr };
  });

  const titleText = String(invoice.invoice_type || "SAMPLE PROFORMA INVOICE").toUpperCase();

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link
          href={`/invoices/${invId}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 text-zinc-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Invoice
        </Link>
        <PrintButton />
      </div>

      {/* Official Dekokraft Inc. Proforma Invoice Print Sheet */}
      <div className="bg-white border border-zinc-200 p-8 max-w-5xl mx-auto text-black print:border-0 print:p-0 text-[11px] leading-snug">
        {/* Centered Company Header */}
        <div className="text-center space-y-0.5 mb-5">
          <div className="text-sm font-bold tracking-wide">DEKOKRAFT INC.</div>
          <div>No. 615 Lot 2C Jenny&apos;s Ave.,</div>
          <div>cor. F. Legaspi St., Maybunga, Pasig City, Philippines 1600</div>
          <div className="pt-2 text-base font-bold tracking-[0.22em]">{titleText}</div>
        </div>

        {/* Two-Column Metadata */}
        <div className="grid grid-cols-12 gap-4 mb-4">
          <div className="col-span-7 space-y-1">
            <div>
              <span className="font-bold">ID.#</span>
              {String(invoice.creator_username || invoice.created_by || "")}
            </div>
            <div>
              <span className="font-bold">IQ.#</span> {String(invoice.iq || "")}
            </div>
            <div>
              <span className="font-bold">DATE:</span>{" "}
              {formatLongDate(invoice.invoice_date as string)}
            </div>
            <div className="flex gap-2">
              <span className="font-bold shrink-0">TO:</span>
              <div className="whitespace-pre-line">
                {[
                  invoice.company_name,
                  invoice.customer_address,
                  invoice.city,
                  invoice.country,
                ]
                  .filter(Boolean)
                  .join("\n") || "—"}
              </div>
            </div>
            <div>
              <span className="font-bold">ATTN:</span> {String(invoice.attn || "—")}
            </div>
          </div>

          <div className="col-span-5 space-y-1 pl-6">
            <div className="font-bold uppercase">
              {String(invoice.invoice_type || "SAMPLE")}
            </div>
            <div>
              <span className="font-bold">M.O.#</span> {moNum > 0 ? moNum : "—"}
            </div>
            <div>
              <span className="font-bold">Inv.#</span> {String(displayNo)}
            </div>
            <div>
              <span className="font-bold">Remarks:</span> {String(invoice.remarks || "")}
            </div>
          </div>
        </div>

        {/* Packing & FOB Table */}
        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="border-t-2 border-black">
              <th colSpan={3}></th>
              <th colSpan={2} className="text-center font-bold py-0.5">
                PACKING
              </th>
              <th colSpan={5} className="text-right font-bold py-0.5">
                (STD FOB-MNL {currencyCode} {currencySymbol})
              </th>
            </tr>
            <tr className="border-b-2 border-black font-bold">
              <th className="py-1 pr-1.5 text-left w-8">ITEM</th>
              <th className="py-1 px-1.5 text-left w-28">STOCK #</th>
              <th className="py-1 px-1.5 text-left w-20">ARTICLE#</th>
              <th className="py-1 px-1.5 text-center w-16">IN/MSTR</th>
              <th className="py-1 px-1.5 text-right w-16">CBM.</th>
              <th className="py-1 px-2 text-left w-32">COLOR</th>
              <th className="py-1 px-1.5 text-right w-10">QTY</th>
              <th className="py-1 px-2 text-left">DESCRIPTION</th>
              <th className="py-1 px-1.5 text-right w-16">
                U.
                <br />
                PRICE
              </th>
              <th className="py-1 pl-1.5 text-right w-16">TOTAL</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {computedLines.map((l, idx) => (
              <tr key={l.id} className="align-top">
                <td className="py-1 pr-1.5 tabular-nums">{idx + 1}.</td>
                <td className="py-1 px-1.5 font-mono text-[10px]">
                  {l.stockNo || `#${l.product_id ?? "—"}`}
                </td>
                <td className="py-1 px-1.5">{l.article || ""}</td>
                <td className="py-1 px-1.5 text-center tabular-nums">{l.inMstr}</td>
                <td className="py-1 px-1.5 text-right tabular-nums">
                  {l.cbm > 0 ? l.cbm.toFixed(4) : "—"}
                </td>
                <td className="py-1 px-2">{l.color || "—"}</td>
                <td className="py-1 px-1.5 text-right tabular-nums">{l.qty}</td>
                <td className="py-1 px-2">{l.variant_desc || "—"}</td>
                <td className="py-1 px-1.5 text-right tabular-nums">{l.price.toFixed(2)}</td>
                <td className="py-1 pl-1.5 text-right tabular-nums">{l.lineTotal.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-b-2 border-black font-bold">
              <td className="py-1.5">TOTAL</td>
              <td colSpan={2} className="py-1.5 text-right pr-2">
                EST. CTN:
              </td>
              <td className="py-1.5 text-center tabular-nums">{totalCtn.toFixed(1)}</td>
              <td colSpan={2} className="py-1.5 tabular-nums">
                EST CBM= {totalEstCbm.toFixed(4)}
              </td>
              <td className="py-1.5 text-right px-1.5 tabular-nums">{totalQty}</td>
              <td></td>
              <td colSpan={2} className="py-1.5 text-right tabular-nums">
                {currencyCode} {formatMoney(grandTotal, currencySymbol)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* 3-Column Footer Box */}
        <div className="grid grid-cols-12 border-b-2 border-black py-3 text-[11px]">
          <div className="col-span-5 pr-3 border-r border-dashed border-zinc-400 space-y-1.5">
            <div className="font-bold">Banks:</div>
            <div className="whitespace-pre-line">
              {bankRow
                ? [bankRow.name, bankRow.address, bankRow.bank_details].filter(Boolean).join("\n")
                : String(invoice.bank || "—")}
            </div>
            {bankRow?.beneficiary_name && (
              <div>
                <span className="font-semibold">Beneficiary Name:</span> {bankRow.beneficiary_name}
              </div>
            )}
            <div className="pt-1">
              <span className="font-semibold">Payment Terms:</span>{" "}
              {String(invoice.payment_terms || "")}
            </div>
          </div>

          <div className="col-span-4 px-3 border-r border-dashed border-zinc-400 space-y-1.5">
            <div>
              <span className="font-semibold">Packing Instruction:</span>{" "}
              {String(invoice.packing_instruction || "")}
            </div>
            <div>
              <span className="font-semibold">Markings:</span> {String(invoice.markings || "")}
            </div>
            <div>
              <span className="font-semibold">Label Instructions:</span>{" "}
              {String(invoice.label_instructions || "")}
            </div>
          </div>

          <div className="col-span-3 pl-3 space-y-1.5">
            <div>
              <span className="font-semibold">Remarks:</span>
              <div className="mt-0.5">
                {String(invoice.invoice_remarks || invoice.remarks || "")}
              </div>
            </div>
            <div>
              <span className="font-semibold">PDF Due:</span> {String(invoice.pdf_due || "")}
            </div>
          </div>
        </div>

        {/* Legal Ownership Notice */}
        <div className="py-3 border-b border-black text-[10.5px] leading-relaxed">
          All samples and products are of the exclusive ownership and use of DEKOKRAFT. INC.,
          Unauthorized copying, distributing, selling, photocopying and use in any kind of form or
          demo, to represent other buyers, person, exhibitors, is strictly prohibited. The Company
          and its owners reserve the right to unilaterally rescind the contract or cut-off the
          services of the client/s who violates the foregoing prohibition. The person/s who
          violates the prohibition shall be held liable and be penalized and/or be criminally
          charged of qualified theft, forgery of products, samples and documents and be held
          accountable as provided by law.
        </div>

        {/* Bottom Sign-off */}
        <div className="pt-3 space-y-2 text-[11px]">
          <div>
            <span className="font-semibold">Completion Date:</span>{" "}
            {formatLongDate(invoice.delivery_time as string)}
          </div>
          <div>
            <span className="font-semibold">Shipping Instruction:</span>{" "}
            {String(invoice.shipping_instruction || "")}
          </div>
          <div className="pt-4">
            <span className="font-semibold">Authorized Signature:</span>{" "}
            <span className="inline-block w-64 border-b border-black ml-2"></span>
          </div>
        </div>
      </div>
    </div>
  );
}
