import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getAppSettings } from "@/lib/app-settings";
import { getSessionUser } from "@/lib/auth";

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);

export async function POST(req: NextRequest) {
  const actor = await getSessionUser();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXT.has(ext)) {
    return NextResponse.json({ error: "Only PNG, JPG, WEBP, or GIF images allowed" }, { status: 400 });
  }

  const { uploadsDir } = getAppSettings();
  const targetDir = path.resolve(uploadsDir, "product_variants");
  fs.mkdirSync(targetDir, { recursive: true });

  const safeBase = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 60);
  const filename = `${safeBase}_${Date.now()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(targetDir, filename), buffer);

  return NextResponse.json({ filename });
}
