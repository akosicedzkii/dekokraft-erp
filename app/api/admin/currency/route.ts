import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppSettings, saveAppSettings } from "@/lib/app-settings";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

const CurrencySchema = z.object({
  currencyCode: z.string().min(1).max(10),
  currencySymbol: z.string().min(1).max(5),
});

export async function GET() {
  return NextResponse.json({ settings: getAppSettings() });
}

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = CurrencySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid currency" },
      { status: 400 }
    );
  }

  saveAppSettings({
    currencyCode: parsed.data.currencyCode.trim().toUpperCase(),
    currencySymbol: parsed.data.currencySymbol.trim(),
  });
  await writeAuditLog(
    "Settings",
    `Updated currency to ${parsed.data.currencyCode} (${parsed.data.currencySymbol})`,
    actor.username
  );

  return NextResponse.json({ ok: true, settings: getAppSettings() });
}
