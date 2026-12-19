import fs from "node:fs";
import path from "node:path";
import { CURRENCY_PRESETS, type AppSettings } from "@/lib/app-settings-constants";

export { CURRENCY_PRESETS, type AppSettings };

const DATA_DIR = path.join(process.cwd(), "data");
const SETTINGS_FILE = path.join(DATA_DIR, "app-settings.json");

export function getAppSettings(): Required<AppSettings> {
  const defaultUploads = process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads");
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8")) as Partial<AppSettings>;
      return {
        currencyCode: raw.currencyCode || "USD",
        currencySymbol: raw.currencySymbol || "$",
        uploadsDir: raw.uploadsDir || defaultUploads,
      };
    }
  } catch {
    // ignore
  }
  return { currencyCode: "USD", currencySymbol: "$", uploadsDir: defaultUploads };
}

export function saveAppSettings(next: Partial<AppSettings>): Required<AppSettings> {
  const current = getAppSettings();
  const merged: Required<AppSettings> = {
    currencyCode: next.currencyCode || current.currencyCode,
    currencySymbol: next.currencySymbol || current.currencySymbol,
    uploadsDir: next.uploadsDir ?? current.uploadsDir,
  };
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), "utf8");
  return merged;
}
