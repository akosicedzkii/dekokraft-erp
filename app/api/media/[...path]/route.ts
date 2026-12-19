import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getAppSettings } from "@/lib/app-settings";

const MIME_MAP: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

const SUBFOLDERS = ["", "product_variants", "products", "user_profiles", "profile_image"];

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ error: "Missing file path" }, { status: 400 });
  }

  // Reject path traversal
  if (segments.some((s) => s === ".." || s.includes("\\") || s.includes("\0"))) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const { uploadsDir } = getAppSettings();
  const root = path.resolve(uploadsDir);
  const rel = segments.join("/");

  const candidates =
    segments.length > 1
      ? [path.resolve(root, rel)]
      : SUBFOLDERS.map((sub) => (sub ? path.resolve(root, sub, rel) : path.resolve(root, rel)));

  let foundPath: string | null = null;
  for (const cand of candidates) {
    if (!cand.startsWith(root)) continue;
    try {
      const stat = fs.statSync(cand);
      if (stat.isFile()) {
        foundPath = cand;
        break;
      }
    } catch {
      // continue checking next subfolder
    }
  }

  if (!foundPath) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const ext = path.extname(foundPath).toLowerCase();
  const contentType = MIME_MAP[ext] || "application/octet-stream";
  const buffer = fs.readFileSync(foundPath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
