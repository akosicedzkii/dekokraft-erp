import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { dbQuery } from "@/db";
import { getAppSettings } from "@/lib/app-settings";
import { InvoiceBuilder } from "@/components/invoice-builder";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const { currencySymbol } = getAppSettings();
  const [customers, banks, paymentTerms] = await Promise.all([
    dbQuery<{ id: number; company_name: string | null; customer_name: string | null }>(
      `SELECT id, company_name, customer_name FROM customers WHERE status IS NULL OR status != '3' ORDER BY id DESC`
    ),
    dbQuery<{ name: string }>(
      `SELECT name FROM banks WHERE (status IS NULL OR status != 3) AND name IS NOT NULL ORDER BY name ASC`
    ),
    dbQuery<{ name: string }>(
      `SELECT name FROM payment_terms WHERE (status IS NULL OR status != 3) AND name IS NOT NULL ORDER BY name ASC`
    ),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/invoices"
          className="p-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">New Invoice</h1>
          <p className="text-xs text-zinc-500">Create a Proforma or Commercial Invoice</p>
        </div>
      </div>

      <InvoiceBuilder
        customers={customers.map((c) => ({
          id: c.id,
          label: c.company_name || c.customer_name || `Customer #${c.id}`,
        }))}
        banks={banks}
        paymentTerms={paymentTerms}
        currencySymbol={currencySymbol}
      />
    </div>
  );
}
