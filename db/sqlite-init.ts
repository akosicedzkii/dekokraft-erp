import type { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS banks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  bank_details TEXT,
  address TEXT,
  created_by INTEGER,
  date_created TEXT,
  modified_by INTEGER,
  date_modified TEXT,
  status INTEGER,
  code TEXT,
  beneficiary_name TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT,
  customer_address TEXT,
  customer_mobile TEXT,
  customer_fax TEXT,
  customer_email TEXT,
  company_name TEXT,
  state TEXT,
  city TEXT,
  country TEXT,
  postal_code TEXT,
  date_created TEXT,
  created_by INTEGER,
  modified_by INTEGER,
  date_modified TEXT,
  status TEXT,
  attn TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS colors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  code TEXT,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  status INTEGER
);

CREATE TABLE IF NOT EXISTS color_materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  material_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  qty TEXT,
  color_id INTEGER
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  material_name TEXT,
  unit TEXT,
  cost REAL,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  status INTEGER,
  jp TEXT,
  type TEXT NOT NULL DEFAULT '',
  conversion_unit TEXT NOT NULL DEFAULT '',
  conversion_type REAL NOT NULL DEFAULT 1,
  conversion_value TEXT NOT NULL DEFAULT '1'
);

CREATE TABLE IF NOT EXISTS materials_price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  materials_id INTEGER,
  price REAL,
  date_created TEXT,
  created_by INTEGER
);

CREATE TABLE IF NOT EXISTS payment_terms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  details TEXT,
  status INTEGER,
  created_by INTEGER,
  date_created TEXT,
  modified_by INTEGER,
  date_modified TEXT,
  code TEXT
);

CREATE TABLE IF NOT EXISTS subcon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  subcon_details TEXT,
  address TEXT,
  created_by INTEGER,
  date_created TEXT,
  modified_by INTEGER,
  date_modified TEXT,
  status INTEGER,
  code TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  description TEXT,
  cover_image TEXT,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  status INTEGER,
  class TEXT,
  code TEXT UNIQUE,
  color TEXT,
  color_abb TEXT,
  inner_carton TEXT,
  master_carton TEXT,
  weight_of_box TEXT,
  minimum_of_quantity TEXT,
  lowest_cost REAL,
  best_price REAL,
  product_year INTEGER,
  product_month INTEGER,
  location TEXT,
  proto TEXT,
  molds TEXT,
  fob REAL DEFAULT 0,
  in_ TEXT NOT NULL DEFAULT '',
  mstr TEXT NOT NULL DEFAULT '',
  proto_location TEXT,
  mould_location TEXT,
  green_proto TEXT,
  green_proto_location TEXT,
  pink_proto TEXT,
  pink_proto_location TEXT
);

CREATE TABLE IF NOT EXISTS product_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  description TEXT,
  count INTEGER DEFAULT 0,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  status INTEGER,
  color TEXT,
  color_abb TEXT,
  location TEXT,
  product_id INTEGER,
  cover_image TEXT,
  product_year INTEGER,
  product_month INTEGER,
  molds TEXT,
  proto TEXT
);

CREATE TABLE IF NOT EXISTS product_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_variant_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  net_weight TEXT NOT NULL DEFAULT '',
  provided_resin_cast TEXT NOT NULL DEFAULT '0',
  provided_resin_clean TEXT NOT NULL DEFAULT '0',
  provided_finishing TEXT NOT NULL DEFAULT '0',
  selling_lc TEXT NOT NULL DEFAULT '0',
  subcon_lc TEXT NOT NULL DEFAULT '0',
  derived_price_a TEXT NOT NULL DEFAULT '0',
  derived_price_b TEXT NOT NULL DEFAULT '0',
  peso_conversion TEXT NOT NULL DEFAULT '56',
  provided_resin_mat TEXT NOT NULL DEFAULT '0',
  provided_resin_lab TEXT NOT NULL DEFAULT '0',
  provided_finishing_mat TEXT NOT NULL DEFAULT '0',
  provided_finishing_lab TEXT NOT NULL DEFAULT '0',
  provided_artist_mat TEXT NOT NULL DEFAULT '0',
  provided_artist_lab TEXT NOT NULL DEFAULT '0',
  provided_trading TEXT NOT NULL DEFAULT '0',
  in_box_cost TEXT NOT NULL DEFAULT '0',
  mstr_box_cost TEXT NOT NULL DEFAULT '0',
  in_poly_cont INTEGER NOT NULL DEFAULT 0,
  mstr_poly_cont INTEGER NOT NULL DEFAULT 0,
  in_poly_cost TEXT NOT NULL DEFAULT '0',
  mstr_poly_cost TEXT NOT NULL DEFAULT '0',
  resin_unit_price TEXT NOT NULL DEFAULT '0',
  finishing_unit_price TEXT NOT NULL DEFAULT '0',
  spray_unit_price TEXT NOT NULL DEFAULT '0',
  hand_paint_unit_price TEXT NOT NULL DEFAULT '0',
  in_poly_size TEXT NOT NULL DEFAULT '',
  mstr_poly_size TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS product_material_group (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  material_group_name TEXT,
  product_profile_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER
);

CREATE TABLE IF NOT EXISTS product_profile_materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  material_id INTEGER,
  qty TEXT,
  product_material_group_id INTEGER,
  product_profile_id INTEGER,
  product_variant_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER
);

CREATE TABLE IF NOT EXISTS product_price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER,
  price REAL,
  date_created TEXT,
  created_by INTEGER
);

CREATE TABLE IF NOT EXISTS stocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_variant_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  status INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_date TEXT,
  customer_id INTEGER NOT NULL,
  mo_number INTEGER,
  iq TEXT,
  remarks TEXT,
  packing_instruction TEXT,
  invoice_type TEXT,
  bank TEXT,
  payment_terms TEXT,
  delivery_time TEXT,
  shipping_instruction TEXT,
  markings TEXT,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  total_amount REAL,
  status INTEGER,
  invoice_number INTEGER,
  invoice_remarks TEXT,
  label_instructions TEXT,
  attn TEXT NOT NULL DEFAULT '',
  pdf_due TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS invoice_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER,
  invoice_id INTEGER,
  product_price_id INTEGER,
  new_price REAL,
  discount REAL,
  quantity INTEGER,
  product_name REAL,
  tax REAL,
  product_price REAL,
  article TEXT NOT NULL DEFAULT '',
  arrangement INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS marketing_order (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER,
  status TEXT,
  created_by INTEGER,
  date_created TEXT,
  modified_by INTEGER,
  date_modified TEXT
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subcon_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  job_type TEXT,
  mo_id INTEGER,
  status INTEGER,
  remarks TEXT,
  deadline TEXT
);

CREATE TABLE IF NOT EXISTS purchase_order_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subcon_id INTEGER,
  invoice_id INTEGER,
  invoice_line_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  job_type TEXT,
  mo_id INTEGER,
  po_id INTEGER,
  po_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS job_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subcon_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  job_type TEXT,
  mo_id INTEGER,
  deadline TEXT NOT NULL DEFAULT '',
  status INTEGER,
  remarks TEXT
);

CREATE TABLE IF NOT EXISTS job_order_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subcon_id INTEGER,
  invoice_id INTEGER,
  invoice_line_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  job_type TEXT,
  mo_id INTEGER,
  jo_id INTEGER,
  jo_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS charge_slip (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client TEXT,
  invoice_id INTEGER,
  checked_by TEXT,
  released_by TEXT,
  prepared_by TEXT,
  noted_by TEXT,
  received_by TEXT,
  charge_slip_type TEXT,
  created_by TEXT,
  modified_by TEXT,
  date_created TEXT,
  date_modified TEXT,
  status INTEGER DEFAULT 0,
  "to" TEXT,
  mo_id INTEGER,
  subcon INTEGER,
  count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cs_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_lines_id INTEGER NOT NULL DEFAULT 0,
  mo_id INTEGER,
  charge_slip_type TEXT,
  cs_id INTEGER,
  count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_name TEXT,
  created_by TEXT,
  date_created TEXT,
  description TEXT,
  modified_by INTEGER,
  date_modified TEXT,
  default_page TEXT
);

CREATE TABLE IF NOT EXISTS role_modules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_id INTEGER,
  module TEXT
);

CREATE TABLE IF NOT EXISTS user_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT,
  password TEXT,
  salt TEXT,
  date_created TEXT,
  date_modified TEXT,
  created_by INTEGER,
  modified_by INTEGER,
  role_id INTEGER,
  status INTEGER
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT,
  middle_name TEXT,
  last_name TEXT,
  contact_number TEXT,
  address TEXT,
  user_id INTEGER,
  date_created TEXT,
  created_by INTEGER,
  date_modified TEXT,
  modified_by INTEGER,
  email_address TEXT,
  profile_image TEXT,
  birthday TEXT
);

CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  log TEXT,
  created_by TEXT,
  date_created TEXT,
  module TEXT,
  details TEXT
);
`;

export function initializeSqliteDatabase(db: DatabaseSync): void {
  db.exec(SCHEMA_SQL);

  const existingUsers = db
    .prepare("SELECT COUNT(*) as cnt FROM user_accounts")
    .get() as { cnt: number };

  if (existingUsers.cnt > 0) return;

  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  const thisMonth = new Date().toISOString().slice(0, 7) + "-10 09:00:00";
  const adminHash = bcrypt.hashSync("admin123", 10);

  db.exec("BEGIN");
  try {
    // Roles
    db.prepare(
      `INSERT INTO roles (id, role_name, created_by, date_created, description, default_page) VALUES
       (1, 'Super Admin', '0', ?, 'Full system administrator', 'dashboard'),
       (2, 'Normal User', '0', ?, 'Standard viewer', 'products'),
       (3, 'Encoder 1', '1', ?, 'Product and BOM encoder', 'dashboard'),
       (4, 'Proto and Molds', '1', ?, 'Proto and Molds tracker', 'proto-molds'),
       (5, 'MO and INVOICE', '1', ?, 'Marketing Order and Invoice staff', 'invoices')`
    ).run(now, now, now, now, now);

    // Users & Profiles
    db.prepare(
      `INSERT INTO user_accounts (id, username, password, salt, date_created, role_id, status) VALUES
       (1, 'superadmin', ?, '', ?, 1, 1),
       (2, 'rhea.regencia', ?, '', '2025-10-04 08:30:00', 3, 1),
       (3, 'mildred.arillado', ?, '', '2025-11-15 09:15:00', 4, 1),
       (4, 'mercy.ilagan', ?, '', '2025-12-08 10:00:00', 5, 1)`
    ).run(adminHash, now, adminHash, adminHash, adminHash);

    db.prepare(
      `INSERT INTO user_profiles (first_name, middle_name, last_name, contact_number, email_address, user_id, date_created) VALUES
       ('Admin', '', 'Dekokraft', '+63 917 555 0100', 'admin@dekokraft.local', 1, ?),
       ('Rhea', '', 'Regencia', '+63 917 555 0101', 'rhea@dekokraft.local', 2, '2025-10-04 08:30:00'),
       ('Mildred', '', 'Arillado', '+63 917 555 0102', 'mildred@dekokraft.local', 3, '2025-11-15 09:15:00'),
       ('Mercy', 'A', 'Ilagan', '+63 917 555 0103', 'mercy@dekokraft.local', 4, '2025-12-08 10:00:00')`
    ).run(now);

    // Banks
    db.prepare(
      `INSERT INTO banks (id, name, bank_details, address, status, code, beneficiary_name, date_created, created_by) VALUES
       (1, 'BDO Unibank', 'Acct # 0045-8812-3391 (USD)', 'Makati Ave, Makati City', 1, 'BDO-USD', 'DEKOKRAFT INC.', ?, 1),
       (2, 'Metrobank', 'Acct # 221-7-091234-5 (PHP)', 'Ortigas Center, Pasig City', 1, 'MBTC-PHP', 'DEKOKRAFT INC.', ?, 1)`
    ).run(now, now);

    // Payment Terms
    db.prepare(
      `INSERT INTO payment_terms (id, name, details, status, code, date_created, created_by) VALUES
       (1, 'T/T 30% Deposit, 70% Balance', '30% upon MO confirmation, 70% prior to shipment', 1, 'TT30-70', ?, 1),
       (2, 'Irrevocable L/C at Sight', 'Letter of Credit at sight against shipping docs', 1, 'LC-SIGHT', ?, 1)`
    ).run(now, now);

    // Customers
    db.prepare(
      `INSERT INTO customers (id, customer_name, company_name, customer_address, city, country, customer_email, customer_mobile, attn, status, date_created, created_by) VALUES
       (1, 'Clara Vance', 'Nordic Holiday Imports', '440 Pine St, Suite 300', 'Seattle', 'USA', 'buying@nordicholiday.example', '+1-206-555-0192', 'Clara Vance', '1', ?, 1),
       (2, 'Hans Mueller', 'Alpen Festdekoration GmbH', 'Bahnhofstrasse 18', 'Munich', 'Germany', 'orders@alpenfest.example', '+49-89-555-0144', 'Hans Mueller', '1', ?, 1),
       (3, 'Kenji Sato', 'Sakura Seasonal Co.', '2-14 Shibuya', 'Tokyo', 'Japan', 'k.sato@sakuraseasonal.example', '+81-3-5555-0188', 'Kenji Sato', '1', ?, 1)`
    ).run(now, now, now);

    // Subcontractors
    db.prepare(
      `INSERT INTO subcon (id, name, subcon_details, address, status, code, date_created, created_by) VALUES
       (1, 'San Mateo Resin Works', 'Resin casting & primary cleaning', 'San Mateo, Rizal', 1, 'SC-SMR', ?, 1),
       (2, 'Antipolo Fine Finishing', 'Hand painting & glitter application', 'Antipolo, Rizal', 1, 'SC-AFF', ?, 1)`
    ).run(now, now);

    // Materials
    db.prepare(
      `INSERT INTO materials (id, material_name, unit, cost, status, type, conversion_unit, conversion_type, conversion_value, date_created, created_by) VALUES
       (1, 'Polyresin Liquid R-20', 'kg', 145.50, 1, 'Resin', 'g', 1000, '1000', ?, 1),
       (2, 'Titanium White Pigment', 'kg', 320.00, 1, 'Paint', 'g', 1000, '1000', ?, 1),
       (3, 'Metallic Platinum Lacquer', 'L', 480.00, 1, 'Spray', 'ml', 1000, '1000', ?, 1),
       (4, 'Fine Silver Glitter #008', 'kg', 260.00, 1, 'Finishing', 'g', 1000, '1000', ?, 1),
       (5, 'MEKP Hardener', 'L', 210.00, 1, 'Resin', 'ml', 1000, '1000', ?, 1)`
    ).run(now, now, now, now, now);

    // Colors & Color Materials BOM
    db.prepare(
      `INSERT INTO colors (id, name, code, status, date_created, created_by) VALUES
       (1, 'PLATINUM', 'PL', 1, ?, 1),
       (2, 'AQUATIC', 'AQ', 1, ?, 1),
       (3, 'EVERGREEN', 'EV', 1, ?, 1),
       (4, 'WINTER WHITE', 'WW', 1, ?, 1)`
    ).run(now, now, now, now);

    db.prepare(
      `INSERT INTO color_materials (material_id, qty, color_id, date_created, created_by) VALUES
       (3, '.600', 1, ?, 1),
       (4, '0.15', 1, ?, 1),
       (2, '0.45', 4, ?, 1),
       (4, '.05', 4, ?, 1)`
    ).run(now, now, now, now);

    // Products (Product Categories in legacy UI)
    db.prepare(
      `INSERT INTO products (id, title, description, status, class, code, fob, in_, mstr, location, proto, molds, proto_location, mould_location, green_proto, green_proto_location, pink_proto, pink_proto_location, product_year, product_month, date_created, created_by) VALUES
       (1, '5" WHIMSICAL GLAD TIDINGS ANGEL ORN. (RESIN W.)', '5" WHIMSICAL GLAD TIDINGS ANGEL ORN. (RESIN W.)', 1, 'VL', '0D354', 3.60, '6', '72', 'CNR SIDE#1', '1', '1', 'RACK A-1', 'MOULD BAY 2', '1', 'A3BOX2', '1', 'B1 BOX5', 2026, 12, ?, 1),
       (2, 'STARLIGHT 3" BALL ORN.', 'STARLIGHT 3" BALL ORN. WITH RESIN RELIEF', 1, 'BL', '0B108', 2.45, '12', '144', 'CNR SIDE#2', '1', '1', 'RACK A-4', 'MOULD BAY 1', '1', 'A1BOX1', '0', '', 2026, 12, ?, 1),
       (3, 'MILLIE 4" BALL W/RESIN TOP ORN.', 'MILLIE 4" BALL W/RESIN TOP ORN.', 0, 'BL', '0B219', 2.95, '6', '72', 'CNR SIDE#3', '1', '0', 'RACK B-2', '', '0', '', '0', '', 2026, 12, ?, 1),
       (4, 'FIVE FLOWER 3.5" CORSAGE NO.5 ORN.', 'FIVE FLOWER 3.5" CORSAGE NO.5 ORN.', 1, 'FL', '0F505', 3.10, '12', '96', 'MAIN FLOOR', '1', '1', 'RACK C-1', 'MOULD BAY 3', '1', 'C2BOX1', '1', 'C2BOX2', 2026, 11, '2026-11-18 14:00:00', 1)`
    ).run(thisMonth, thisMonth, thisMonth);

    // Product Variants (Products in legacy UI)
    db.prepare(
      `INSERT INTO product_variants (id, description, count, status, color, color_abb, location, product_id, product_year, product_month, proto, molds, date_created, created_by) VALUES
       (1, 'STARLIGHT 3" BALL ORN.', 420, 1, 'PLATINUM', 'PL', 'WH-A1', 2, 2026, 12, '1', '1', ?, 1),
       (2, 'MILLIE 4" BALL W/RESIN TOP ORN.', 180, 0, 'AQUATIC', 'AQ', 'WH-A2', 3, 2026, 12, '1', '0', ?, 1),
       (3, 'FIVE FLOWER 3.5" CORSAGE NO.5 ORN.', 650, 1, 'EVERGREEN', 'EV', 'WH-B1', 4, 2026, 11, '1', '1', '2026-11-19 11:00:00', 1),
       (4, '5" WHIMSICAL GLAD TIDINGS ANGEL ORN.', 310, 1, 'WINTER WHITE', 'WW', 'WH-B3', 1, 2026, 12, '1', '1', ?, 1)`
    ).run(thisMonth, thisMonth, thisMonth);

    // Product Profiles & Material Groups
    db.prepare(
      `INSERT INTO product_profiles (id, product_variant_id, net_weight, provided_resin_mat, provided_resin_lab, provided_finishing_mat, provided_finishing_lab, provided_artist_mat, provided_artist_lab, selling_lc, subcon_lc, derived_price_a, derived_price_b, peso_conversion, in_box_cost, mstr_box_cost, date_created, created_by) VALUES
       (1, 1, '125g', '18.50', '12.00', '14.20', '16.50', '8.00', '10.00', '2.45', '42.00', '2.35', '2.55', '56.00', '4.50', '28.00', ?, 1),
       (2, 4, '165g', '24.00', '15.00', '18.00', '20.00', '12.00', '14.00', '3.60', '58.00', '3.45', '3.75', '56.00', '5.20', '32.00', ?, 1)`
    ).run(now, now);

    db.prepare(
      `INSERT INTO product_material_group (id, material_group_name, product_profile_id, date_created, created_by) VALUES
       (1, 'Resin Casting', 1, ?, 1),
       (2, 'Spray & Glitter', 1, ?, 1)`
    ).run(now, now);

    db.prepare(
      `INSERT INTO product_profile_materials (material_id, qty, product_material_group_id, product_profile_id, product_variant_id, date_created, created_by) VALUES
       (1, '0.115', 1, 1, 1, ?, 1),
       (5, '0.005', 1, 1, 1, ?, 1),
       (3, '0.035', 2, 1, 1, ?, 1),
       (4, '0.012', 2, 1, 1, ?, 1)`
    ).run(now, now, now, now);

    // Stocks
    db.prepare(
      `INSERT INTO stocks (product_variant_id, date_created, created_by, status) VALUES
       (1, ?, 1, 1), (1, ?, 1, 1), (2, ?, 1, 0), (3, ?, 1, 1), (4, ?, 1, 1)`
    ).run(now, now, now, now, now);

    // Invoices & Lines
    db.prepare(
      `INSERT INTO invoices (id, invoice_number, invoice_date, customer_id, mo_number, invoice_type, bank, payment_terms, total_amount, status, attn, remarks, date_created, created_by) VALUES
       (1, 2026001, ?, 1, 8401, 'Proforma Invoice', 'BDO Unibank', 'T/T 30% Deposit, 70% Balance', 4320.00, 1, 'Clara Vance', 'Q4 Holiday Replenishment', ?, 1),
       (2, 2026002, ?, 2, 8402, 'Commercial Invoice', 'Metrobank', 'Irrevocable L/C at Sight', 1764.00, 0, 'Hans Mueller', 'Awaiting L/C confirmation', ?, 1)`
    ).run(thisMonth, thisMonth, thisMonth, thisMonth);

    db.prepare(
      `INSERT INTO invoice_lines (id, product_id, invoice_id, new_price, quantity, product_price, article, arrangement) VALUES
       (1, 1, 1, 2.45, 720, 2.45, 'STARLIGHT 3" BALL ORN. (PL)', 1),
       (2, 4, 1, 3.60, 720, 3.60, '5" WHIMSICAL ANGEL ORN. (WW)', 2),
       (3, 1, 2, 2.45, 720, 2.45, 'STARLIGHT 3" BALL ORN. (PL)', 1)`
    ).run();

    // Marketing Orders, Purchase Orders, Job Orders
    db.prepare(
      `INSERT INTO marketing_order (id, invoice_id, status, created_by, date_created) VALUES
       (8401, 1, '1', 1, ?),
       (8402, 2, '0', 1, ?)`
    ).run(thisMonth, thisMonth);

    db.prepare(
      `INSERT INTO purchase_orders (id, subcon_id, job_type, mo_id, status, remarks, deadline, date_created, created_by) VALUES
       (1, 1, 'Resin Casting', 8401, 1, 'Cast 720 pcs Starlight + 720 pcs Angel', '2026-12-30 17:00:00', ?, 1)`
    ).run(now);

    db.prepare(
      `INSERT INTO purchase_order_lines (subcon_id, invoice_id, invoice_line_id, job_type, mo_id, po_id, po_count, date_created, created_by) VALUES
       (1, 1, 1, 'Resin Casting', 8401, 1, 720, ?, 1)`
    ).run(now);

    db.prepare(
      `INSERT INTO job_orders (id, subcon_id, job_type, mo_id, deadline, status, remarks, date_created, created_by) VALUES
       (1, 2, 'Finishing & Hand Paint', 8401, '2027-01-05 17:00:00', 1, 'Platinum spray + silver glitter finish', ?, 1)`
    ).run(now);

    db.prepare(
      `INSERT INTO job_order_lines (subcon_id, invoice_id, invoice_line_id, job_type, mo_id, jo_id, jo_count, date_created, created_by) VALUES
       (2, 1, 1, 'Finishing & Hand Paint', 8401, 1, 720, ?, 1)`
    ).run(now);

    // Charge Slip & CS Items
    db.prepare(
      `INSERT INTO charge_slip (id, client, invoice_id, prepared_by, checked_by, noted_by, released_by, received_by, charge_slip_type, status, "to", mo_id, subcon, count, created_by, date_created) VALUES
       (1, 'Nordic Holiday Imports', 1, 'Rhea Regencia', 'Mildred Arillado', 'Admin Dekokraft', 'Warehouse Lead', 'San Mateo Resin Works', 'Material Issuance', 1, 'San Mateo Resin Works - Casting Dept', 8401, 1, 720, '1', ?)`
    ).run(now);

    db.prepare(
      `INSERT INTO cs_items (invoice_lines_id, mo_id, charge_slip_type, cs_id, count) VALUES
       (1, 8401, 'Material Issuance', 1, 720),
       (2, 8401, 'Material Issuance', 1, 720)`
    ).run();

    // Logs
    db.prepare(
      `INSERT INTO logs (log, created_by, date_created, module, details) VALUES
       ('Initialized local SQLite ERP database', 'superadmin', ?, 'System', 'Seeded main_new compatible schema')`
    ).run(now);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
