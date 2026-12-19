import Link from "next/link";
import { Search } from "lucide-react";
import { dbQuery } from "@/db";
import { StatusBadge } from "@/components/status-badge";

export const dynamic = "force-dynamic";

export default async function GlobalSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const like = `%${q}%`;

  const results = q
    ? await Promise.all([
        dbQuery<{ id: number; title: string | null; code: string | null; status: number | null }>(
          `SELECT id, title, code, status FROM products
           WHERE (title LIKE ? OR code LIKE ? OR description LIKE ?) AND (status IS NULL OR status != 3)
           LIMIT 20`,
          [like, like, like]
        ),
        dbQuery<{
          id: number;
          description: string | null;
          color: string | null;
          color_abb: string | null;
          status: number | null;
        }>(
          `SELECT id, description, color, color_abb, status FROM product_variants
           WHERE (description LIKE ? OR color LIKE ? OR color_abb LIKE ?) AND (status IS NULL OR status != 3)
           LIMIT 20`,
          [like, like, like]
        ),
        dbQuery<{ id: number; name: string | null; code: string | null; status: number | null }>(
          `SELECT id, name, code, status FROM colors
           WHERE (name LIKE ? OR code LIKE ?) AND (status IS NULL OR status != 3)
           LIMIT 20`,
          [like, like]
        ),
        dbQuery<{
          id: number;
          material_name: string | null;
          unit: string | null;
          status: number | null;
        }>(
          `SELECT id, material_name, unit, status FROM materials
           WHERE (material_name LIKE ? OR type LIKE ?) AND (status IS NULL OR status != 3)
           LIMIT 20`,
          [like, like]
        ),
        dbQuery<{
          id: number;
          invoice_number: number | null;
          attn: string | null;
          status: number | null;
        }>(
          `SELECT id, invoice_number, attn, status FROM invoices
           WHERE (CAST(invoice_number AS CHAR) LIKE ? OR attn LIKE ? OR remarks LIKE ?) AND (status IS NULL OR status != 3)
           LIMIT 20`,
          [like, like, like]
        ),
        dbQuery<{ id: number; invoice_id: number | null; status: string | null }>(
          `SELECT id, invoice_id, status FROM marketing_order
           WHERE CAST(id AS CHAR) LIKE ? OR CAST(invoice_id AS CHAR) LIKE ?
           LIMIT 20`,
          [like, like]
        ),
        dbQuery<{ id: number; job_type: string | null; mo_id: number | null; status: number | null }>(
          `SELECT id, job_type, mo_id, status FROM purchase_orders
           WHERE CAST(id AS CHAR) LIKE ? OR job_type LIKE ?
           LIMIT 20`,
          [like, like]
        ),
        dbQuery<{ id: number; job_type: string | null; mo_id: number | null; status: number | null }>(
          `SELECT id, job_type, mo_id, status FROM job_orders
           WHERE CAST(id AS CHAR) LIKE ? OR job_type LIKE ?
           LIMIT 20`,
          [like, like]
        ),
      ])
    : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Global Search</h1>
        <p className="text-xs text-slate-500">
          Quick-find across Product Categories, Variants, Colors, Materials, Invoices, MOs, POs, and Job Orders
        </p>
      </div>

      <form action="/search" method="GET" className="flex gap-2 max-w-xl">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search by code, name, color, invoice #, MO #, job type..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg cursor-pointer"
        >
          Search
        </button>
      </form>

      {results && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SearchSection
            title="Product Categories"
            href="/categories"
            items={results[0].map((r) => ({
              id: r.id,
              label: `${r.code ? `[${r.code}] ` : ""}${r.title || "Untitled"}`,
              status: r.status,
              link: "/categories",
            }))}
          />
          <SearchSection
            title="Product Variants"
            href="/variants"
            items={results[1].map((r) => ({
              id: r.id,
              label: `${r.description || "Variant"} — ${r.color || ""} (${r.color_abb || ""})`,
              status: r.status,
              link: "/variants",
            }))}
          />
          <SearchSection
            title="Colors"
            href="/colors"
            items={results[2].map((r) => ({
              id: r.id,
              label: `${r.name || ""} (${r.code || ""})`,
              status: r.status,
              link: `/colors/${r.id}`,
            }))}
          />
          <SearchSection
            title="Materials"
            href="/materials"
            items={results[3].map((r) => ({
              id: r.id,
              label: `${r.material_name || ""} (${r.unit || ""})`,
              status: r.status,
              link: "/materials",
            }))}
          />
          <SearchSection
            title="Invoices"
            href="/invoices"
            items={results[4].map((r) => ({
              id: r.id,
              label: `INV #${r.invoice_number ?? r.id} — ${r.attn || ""}`,
              status: r.status,
              link: `/invoices/${r.id}`,
            }))}
          />
          <SearchSection
            title="Marketing Orders (MO)"
            href="/marketing-orders"
            items={results[5].map((r) => ({
              id: r.id,
              label: `MO #${r.id} (Invoice #${r.invoice_id ?? "—"})`,
              status: r.status,
              link: "/marketing-orders",
            }))}
          />
          <SearchSection
            title="Purchase Orders (PO)"
            href="/purchase-orders"
            items={results[6].map((r) => ({
              id: r.id,
              label: `PO #${r.id} — ${r.job_type || ""} (MO #${r.mo_id ?? "—"})`,
              status: r.status,
              link: "/purchase-orders",
            }))}
          />
          <SearchSection
            title="Job Orders (JO)"
            href="/job-orders"
            items={results[7].map((r) => ({
              id: r.id,
              label: `JO #${r.id} — ${r.job_type || ""} (MO #${r.mo_id ?? "—"})`,
              status: r.status,
              link: "/job-orders",
            }))}
          />
        </div>
      )}
    </div>
  );
}

function SearchSection({
  title,
  href,
  items,
}: {
  title: string;
  href: string;
  items: { id: number; label: string; status: number | string | null; link: string }[];
}) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-xs">
      <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">
          {title} <span className="text-xs font-normal text-slate-400">({items.length})</span>
        </h2>
        <Link href={href} className="text-xs text-emerald-700 hover:underline">
          Open module
        </Link>
      </div>
      <div className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="px-4 py-3 text-xs text-slate-400">No matches</div>
        ) : (
          items.map((item) => (
            <Link
              key={item.id}
              href={item.link}
              className="px-4 py-2 flex items-center justify-between hover:bg-slate-50 text-xs"
            >
              <span className="text-slate-700 truncate pr-2">{item.label}</span>
              <StatusBadge status={item.status} />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
