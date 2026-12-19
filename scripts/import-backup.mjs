import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { DatabaseSync } from "node:sqlite";

const SQL_PATH = process.argv[2] || "c:\\backup2.sql";
const DB_PATH = path.join(process.cwd(), "data", "dekokraft.db");

const ERP_TABLES = new Set([
  "banks",
  "customers",
  "colors",
  "color_materials",
  "materials",
  "materials_price_history",
  "payment_terms",
  "subcon",
  "products",
  "product_variants",
  "product_profiles",
  "product_material_group",
  "product_profile_materials",
  "product_price_history",
  "stocks",
  "invoices",
  "invoice_lines",
  "marketing_order",
  "purchase_orders",
  "purchase_order_lines",
  "job_orders",
  "job_order_lines",
  "charge_slip",
  "cs_items",
  "roles",
  "role_modules",
  "user_accounts",
  "user_profiles",
  "logs",
]);

function parseMysqlTuples(valuesStr) {
  const rows = [];
  let i = 0;
  const n = valuesStr.length;

  while (i < n) {
    while (i < n && valuesStr[i] !== "(") i++;
    if (i >= n) break;
    i++; // skip '('

    const row = [];
    while (i < n) {
      while (i < n && (valuesStr[i] === " " || valuesStr[i] === "\t")) i++;
      if (valuesStr[i] === ")") {
        i++;
        break;
      }

      if (valuesStr[i] === "'") {
        i++; // skip opening quote
        let str = "";
        while (i < n) {
          const ch = valuesStr[i];
          if (ch === "\\") {
            i++;
            const esc = valuesStr[i];
            if (esc === "n") str += "\n";
            else if (esc === "r") str += "\r";
            else if (esc === "t") str += "\t";
            else if (esc === "0") str += "\0";
            else str += esc ?? "";
            i++;
          } else if (ch === "'") {
            if (valuesStr[i + 1] === "'") {
              str += "'";
              i += 2;
            } else {
              i++;
              break;
            }
          } else {
            str += ch;
            i++;
          }
        }
        row.push(str);
      } else {
        let token = "";
        while (i < n && valuesStr[i] !== "," && valuesStr[i] !== ")") {
          token += valuesStr[i];
          i++;
        }
        const trimmed = token.trim();
        if (trimmed.toUpperCase() === "NULL") {
          row.push(null);
        } else if (trimmed !== "" && !Number.isNaN(Number(trimmed))) {
          row.push(Number(trimmed));
        } else {
          row.push(trimmed);
        }
      }

      while (i < n && (valuesStr[i] === " " || valuesStr[i] === "\t")) i++;
      if (valuesStr[i] === ",") {
        i++;
      } else if (valuesStr[i] === ")") {
        i++;
        break;
      }
    }
    rows.push(row);
    while (i < n && valuesStr[i] !== "(" && valuesStr[i] !== ";") i++;
    if (valuesStr[i] === ";") break;
  }
  return rows;
}

async function main() {
  if (!fs.existsSync(SQL_PATH)) {
    console.error(`SQL file not found: ${SQL_PATH}`);
    process.exit(1);
  }
  if (!fs.existsSync(DB_PATH)) {
    console.error(`SQLite DB not found: ${DB_PATH}. Start the app once first.`);
    process.exit(1);
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA synchronous = OFF");
  db.exec("PRAGMA temp_store = MEMORY");

  const tableCols = new Map();
  let currentCreateTable = null;
  const clearedTables = new Set();
  const stmtCache = new Map();
  const counts = new Map();

  const rl = readline.createInterface({
    input: fs.createReadStream(SQL_PATH, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  db.exec("BEGIN");
  try {
    for await (const line of rl) {
      const createMatch = line.match(/^CREATE TABLE `([^`]+)` \(/);
      if (createMatch) {
        const tbl = createMatch[1];
        currentCreateTable = ERP_TABLES.has(tbl) ? tbl : null;
        if (currentCreateTable) tableCols.set(currentCreateTable, []);
        continue;
      }

      if (currentCreateTable) {
        if (line.startsWith(")")) {
          currentCreateTable = null;
        } else {
          const colMatch = line.match(/^\s+`([^`]+)`\s+/);
          if (colMatch) {
            tableCols.get(currentCreateTable).push(colMatch[1]);
          }
        }
        continue;
      }

      const insMatch = line.match(/^INSERT INTO `([^`]+)` VALUES (.+);$/);
      if (!insMatch) continue;

      const tbl = insMatch[1];
      if (!ERP_TABLES.has(tbl)) continue;

      const cols = tableCols.get(tbl);
      if (!cols || cols.length === 0) continue;

      if (!clearedTables.has(tbl)) {
        db.exec(`DELETE FROM \`${tbl}\``);
        clearedTables.add(tbl);
      }

      let stmt = stmtCache.get(tbl);
      if (!stmt) {
        const colList = cols.map((c) => `\`${c}\``).join(", ");
        const placeholders = cols.map(() => "?").join(", ");
        stmt = db.prepare(`INSERT OR IGNORE INTO \`${tbl}\` (${colList}) VALUES (${placeholders})`);
        stmtCache.set(tbl, stmt);
      }

      const tuples = parseMysqlTuples(insMatch[2]);
      for (const row of tuples) {
        if (row.length === cols.length) {
          stmt.run(...row);
          counts.set(tbl, (counts.get(tbl) || 0) + 1);
        }
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  console.log("Imported rows from backup2.sql:");
  for (const [tbl, cnt] of [...counts.entries()].sort()) {
    console.log(`  ${tbl}: ${cnt.toLocaleString()}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
