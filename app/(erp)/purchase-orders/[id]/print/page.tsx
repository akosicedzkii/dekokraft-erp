import { OrderPrintView } from "@/components/order-print-view";

export const dynamic = "force-dynamic";

export default async function PurchaseOrderPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const mode = sp.mode === "sub_bq" ? "sub_bq" : "formal";
  return <OrderPrintView kind="purchase-orders" id={Number(id)} mode={mode} />;
}
