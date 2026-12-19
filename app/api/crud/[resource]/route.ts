import { NextRequest, NextResponse } from "next/server";
import { dbExecute, dbQuery } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { nowSqlTimestamp } from "@/lib/legacy";

interface ResourceConfig {
  table: string;
  fields: string[];
  orderBy?: string;
  softDeleteStatus?: string | number;
}

const RESOURCES: Record<string, ResourceConfig> = {
  categories: {
    table: "products",
    fields: [
      "code",
      "title",
      "description",
      "class",
      "fob",
      "in_",
      "mstr",
      "location",
      "proto",
      "molds",
      "proto_location",
      "mould_location",
      "green_proto",
      "green_proto_location",
      "pink_proto",
      "pink_proto_location",
      "status",
    ],
    softDeleteStatus: 3,
  },
  variants: {
    table: "product_variants",
    fields: [
      "product_id",
      "description",
      "color",
      "color_abb",
      "cover_image",
      "count",
      "location",
      "proto",
      "molds",
      "status",
    ],
    softDeleteStatus: 3,
  },
  materials: {
    table: "materials",
    fields: [
      "material_name",
      "unit",
      "cost",
      "type",
      "jp",
      "conversion_unit",
      "conversion_type",
      "conversion_value",
      "status",
    ],
    softDeleteStatus: 3,
  },
  colors: {
    table: "colors",
    fields: ["name", "code", "status"],
    softDeleteStatus: 3,
  },
  banks: {
    table: "banks",
    fields: ["code", "name", "beneficiary_name", "bank_details", "address", "status"],
    softDeleteStatus: 3,
  },
  "payment-terms": {
    table: "payment_terms",
    fields: ["code", "name", "details", "status"],
    softDeleteStatus: 3,
  },
  customers: {
    table: "customers",
    fields: [
      "customer_name",
      "company_name",
      "attn",
      "customer_email",
      "customer_mobile",
      "customer_fax",
      "customer_address",
      "city",
      "state",
      "country",
      "postal_code",
      "status",
    ],
    softDeleteStatus: "3",
  },
  subcon: {
    table: "subcon",
    fields: ["code", "name", "subcon_details", "address", "status"],
    softDeleteStatus: 3,
  },
  "marketing-orders": {
    table: "marketing_order",
    fields: ["invoice_id", "status"],
    softDeleteStatus: "3",
  },
  "purchase-orders": {
    table: "purchase_orders",
    fields: ["subcon_id", "mo_id", "job_type", "deadline", "remarks", "status"],
    softDeleteStatus: 3,
  },
  "job-orders": {
    table: "job_orders",
    fields: ["subcon_id", "mo_id", "job_type", "deadline", "remarks", "status"],
    softDeleteStatus: 3,
  },
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params;
  const cfg = RESOURCES[resource];
  if (!cfg) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });

  const rows = await dbQuery(
    `SELECT * FROM ${cfg.table} WHERE status IS NULL OR status != ? ORDER BY id DESC LIMIT 500`,
    [cfg.softDeleteStatus ?? 3]
  );
  return NextResponse.json({ rows });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ resource: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { resource } = await context.params;
  const cfg = RESOURCES[resource];
  if (!cfg) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });

  const body = (await req.json()) as Record<string, unknown>;
  const cols: string[] = [];
  const vals: unknown[] = [];

  for (const field of cfg.fields) {
    if (body[field] !== undefined) {
      cols.push(field);
      vals.push(body[field]);
    }
  }
  cols.push("date_created", "created_by");
  vals.push(nowSqlTimestamp(), user.id);

  const placeholders = cols.map(() => "?").join(", ");
  const res = await dbExecute(
    `INSERT INTO ${cfg.table} (${cols.join(", ")}) VALUES (${placeholders})`,
    vals
  );
  await writeAuditLog(resource, `Created ${resource} #${res.insertId}`, user.username);
  return NextResponse.json({ id: res.insertId });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ resource: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { resource } = await context.params;
  const cfg = RESOURCES[resource];
  if (!cfg) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });

  const body = (await req.json()) as Record<string, unknown>;
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const sets: string[] = [];
  const vals: unknown[] = [];

  for (const field of cfg.fields) {
    if (body[field] !== undefined) {
      sets.push(`${field} = ?`);
      vals.push(body[field]);
    }
  }
  sets.push("date_modified = ?", "modified_by = ?");
  vals.push(nowSqlTimestamp(), user.id, id);

  await dbExecute(`UPDATE ${cfg.table} SET ${sets.join(", ")} WHERE id = ?`, vals);
  await writeAuditLog(resource, `Updated ${resource} #${id}`, user.username);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ resource: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { resource } = await context.params;
  const cfg = RESOURCES[resource];
  if (!cfg) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await dbExecute(
    `UPDATE ${cfg.table} SET status = ?, date_modified = ?, modified_by = ? WHERE id = ?`,
    [cfg.softDeleteStatus ?? 3, nowSqlTimestamp(), user.id, id]
  );
  await writeAuditLog(resource, `Archived ${resource} #${id}`, user.username);
  return NextResponse.json({ ok: true });
}
