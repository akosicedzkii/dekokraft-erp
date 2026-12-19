import { OrderPrintView } from "@/components/order-print-view";

export const dynamic = "force-dynamic";

export default async function JobOrderPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const mode =
    sp.mode === "sub_bq" ? "sub_bq" : sp.mode === "no_price" ? "no_price" : "formal";
  return <OrderPrintView kind="job-orders" id={Number(id)} mode={mode} />;
}
