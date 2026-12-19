import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppSettings, saveAppSettings } from "@/lib/app-settings";
import { getSessionUser } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

const Schema = z.object({
  uploadsDir: z.string().min(1),
});

function countImages(dir: string): { exists: boolean; count: number } {
  const resolved = path.resolve(dir);
  if (!fs.existsSync(resolved)) return { exists: false, count: 0 };
  let count = 0;
  const exts = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
  const subdirs = ["", "product_variants", "products", "user_profiles", "profile_image"];
  for (const sub of subdirs) {
    const p = sub ? path.join(resolved, sub) : resolved;
    try {
      for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
        if (entry.isFile() && exts.has(path.extname(entry.name).toLowerCase())) {
          count++;
        }
      }
    } catch {
      // ignore missing subdir
    }
  }
  return { exists: true, count };
}

export async function GET() {
  const { uploadsDir } = getAppSettings();
  return NextResponse.json({ uploadsDir, ...countImages(uploadsDir) });
}

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid uploads path" }, { status: 400 });
  }

  const next = saveAppSettings({ uploadsDir: parsed.data.uploadsDir.trim() });
  const stats = countImages(next.uploadsDir);
  await writeAuditLog("Settings", `Updated uploadsDir to ${next.uploadsDir}`, actor.username);

  return NextResponse.json({ ok: true, uploadsDir: next.uploadsDir, ...stats });
}
