import {
  mysqlTable,
  int,
  varchar,
  text,
  timestamp,
  decimal,
  double,
  float,
  datetime,
  date,
  year,
} from "drizzle-orm/mysql-core";

export const banks = mysqlTable("banks", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }),
  bankDetails: varchar("bank_details", { length: 255 }),
  address: varchar("address", { length: 255 }),
  createdBy: int("created_by"),
  dateCreated: timestamp("date_created"),
  modifiedBy: int("modified_by"),
  dateModified: timestamp("date_modified"),
  status: int("status"),
  code: varchar("code", { length: 255 }),
  beneficiaryName: varchar("beneficiary_name", { length: 255 }).notNull(),
});

export const customers = mysqlTable("customers", {
  id: int("id").autoincrement().primaryKey(),
  customerName: varchar("customer_name", { length: 255 }),
  customerAddress: varchar("customer_address", { length: 255 }),
  customerMobile: varchar("customer_mobile", { length: 255 }),
  customerFax: varchar("customer_fax", { length: 255 }),
  customerEmail: varchar("customer_email", { length: 255 }),
  companyName: varchar("company_name", { length: 255 }),
  state: varchar("state", { length: 255 }),
  city: varchar("city", { length: 255 }),
  country: varchar("country", { length: 255 }),
  postalCode: varchar("postal_code", { length: 255 }),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  modifiedBy: int("modified_by"),
  dateModified: timestamp("date_modified"),
  status: varchar("status", { length: 255 }),
  attn: varchar("attn", { length: 255 }).notNull(),
});

export const colors = mysqlTable("colors", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }),
  code: varchar("code", { length: 100 }),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  status: int("status"),
});

export const colorMaterials = mysqlTable("color_materials", {
  id: int("id").autoincrement().primaryKey(),
  materialId: int("material_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  qty: text("qty"),
  colorId: int("color_id"),
});

export const chargeSlip = mysqlTable("charge_slip", {
  id: int("id").autoincrement().primaryKey(),
  client: varchar("client", { length: 100 }),
  invoiceId: int("invoice_id"),
  checkedBy: varchar("checked_by", { length: 100 }),
  releasedBy: varchar("released_by", { length: 100 }),
  preparedBy: varchar("prepared_by", { length: 100 }),
  notedBy: varchar("noted_by", { length: 100 }),
  receivedBy: varchar("received_by", { length: 100 }),
  chargeSlipType: varchar("charge_slip_type", { length: 100 }),
  createdBy: varchar("created_by", { length: 100 }),
  modifiedBy: varchar("modified_by", { length: 100 }),
  dateCreated: timestamp("date_created"),
  dateModified: timestamp("date_modified"),
  status: int("status").default(0),
  to: varchar("to", { length: 100 }),
  moId: int("mo_id"),
  subcon: int("subcon"),
  count: int("count").notNull(),
});

export const csItems = mysqlTable("cs_items", {
  id: int("id").autoincrement().primaryKey(),
  invoiceLinesId: int("invoice_lines_id").notNull(),
  moId: int("mo_id"),
  chargeSlipType: varchar("charge_slip_type", { length: 100 }),
  csId: int("cs_id"),
  count: int("count").notNull(),
});

export const materials = mysqlTable("materials", {
  id: int("id").autoincrement().primaryKey(),
  materialName: varchar("material_name", { length: 255 }),
  unit: varchar("unit", { length: 255 }),
  cost: decimal("cost", { precision: 10, scale: 2 }),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  status: int("status"),
  jp: varchar("jp", { length: 255 }),
  type: varchar("type", { length: 255 }).notNull(),
  conversionUnit: varchar("conversion_unit", { length: 30 }).notNull(),
  conversionType: float("conversion_type").notNull(),
  conversionValue: varchar("conversion_value", { length: 30 }).notNull(),
});

export const materialsPriceHistory = mysqlTable("materials_price_history", {
  id: int("id").autoincrement().primaryKey(),
  materialsId: int("materials_id"),
  price: decimal("price", { precision: 30, scale: 2 }),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
});

export const paymentTerms = mysqlTable("payment_terms", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }),
  details: varchar("details", { length: 255 }),
  status: int("status"),
  createdBy: int("created_by"),
  dateCreated: timestamp("date_created"),
  modifiedBy: int("modified_by"),
  dateModified: timestamp("date_modified"),
  code: varchar("code", { length: 255 }),
});

export const subcon = mysqlTable("subcon", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }),
  subconDetails: varchar("subcon_details", { length: 255 }),
  address: varchar("address", { length: 255 }),
  createdBy: int("created_by"),
  dateCreated: timestamp("date_created"),
  modifiedBy: int("modified_by"),
  dateModified: timestamp("date_modified"),
  status: int("status"),
  code: varchar("code", { length: 255 }),
});

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 9999 }),
  description: varchar("description", { length: 9999 }),
  coverImage: text("cover_image"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  status: int("status"),
  class: text("class"),
  code: varchar("code", { length: 100 }),
  color: text("color"),
  colorAbb: text("color_abb"),
  innerCarton: text("inner_carton"),
  masterCarton: text("master_carton"),
  weightOfBox: text("weight_of_box"),
  minimumOfQuantity: text("minimum_of_quantity"),
  lowestCost: float("lowest_cost"),
  bestPrice: float("best_price"),
  productYear: year("product_year"),
  productMonth: int("product_month"),
  location: text("location"),
  proto: varchar("proto", { length: 255 }),
  molds: varchar("molds", { length: 255 }),
  fob: double("fob").default(0),
  in_: varchar("in_", { length: 255 }).notNull(),
  mstr: varchar("mstr", { length: 255 }).notNull(),
  protoLocation: text("proto_location"),
  mouldLocation: text("mould_location"),
  greenProto: varchar("green_proto", { length: 100 }),
  greenProtoLocation: varchar("green_proto_location", { length: 100 }),
  pinkProto: varchar("pink_proto", { length: 100 }),
  pinkProtoLocation: varchar("pink_proto_location", { length: 100 }),
});

export const productVariants = mysqlTable("product_variants", {
  id: int("id").autoincrement().primaryKey(),
  description: text("description"),
  count: int("count").default(0),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  status: int("status"),
  color: varchar("color", { length: 255 }),
  colorAbb: varchar("color_abb", { length: 255 }),
  location: varchar("location", { length: 255 }),
  productId: int("product_id"),
  coverImage: text("cover_image"),
  productYear: int("product_year"),
  productMonth: int("product_month"),
  molds: varchar("molds", { length: 255 }),
  proto: varchar("proto", { length: 255 }),
});

export const productProfiles = mysqlTable("product_profiles", {
  id: int("id").autoincrement().primaryKey(),
  productVariantId: int("product_variant_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  netWeight: varchar("net_weight", { length: 1000 }).notNull(),
  providedResinCast: varchar("provided_resin_cast", { length: 255 }).notNull(),
  providedResinClean: varchar("provided_resin_clean", { length: 255 }).notNull(),
  providedFinishing: varchar("provided_finishing", { length: 255 }).notNull(),
  sellingLc: varchar("selling_lc", { length: 255 }).notNull(),
  subconLc: varchar("subcon_lc", { length: 255 }).notNull(),
  derivedPriceA: varchar("derived_price_a", { length: 255 }).notNull(),
  derivedPriceB: varchar("derived_price_b", { length: 255 }).notNull(),
  pesoConversion: varchar("peso_conversion", { length: 255 }).notNull(),
  providedResinMat: varchar("provided_resin_mat", { length: 255 }).notNull(),
  providedResinLab: varchar("provided_resin_lab", { length: 255 }).notNull(),
  providedFinishingMat: varchar("provided_finishing_mat", { length: 255 }).notNull(),
  providedFinishingLab: varchar("provided_finishing_lab", { length: 255 }).notNull(),
  providedArtistMat: varchar("provided_artist_mat", { length: 255 }).notNull(),
  providedArtistLab: varchar("provided_artist_lab", { length: 255 }).notNull(),
  providedTrading: varchar("provided_trading", { length: 255 }).notNull(),
  inBoxCost: varchar("in_box_cost", { length: 11 }).notNull(),
  mstrBoxCost: varchar("mstr_box_cost", { length: 11 }).notNull(),
  inPolyCont: int("in_poly_cont").notNull(),
  mstrPolyCont: int("mstr_poly_cont").notNull(),
  inPolyCost: varchar("in_poly_cost", { length: 11 }).notNull(),
  mstrPolyCost: varchar("mstr_poly_cost", { length: 11 }).notNull(),
  resinUnitPrice: varchar("resin_unit_price", { length: 255 }).notNull(),
  finishingUnitPrice: varchar("finishing_unit_price", { length: 255 }).notNull(),
  sprayUnitPrice: varchar("spray_unit_price", { length: 255 }).notNull(),
  handPaintUnitPrice: varchar("hand_paint_unit_price", { length: 255 }).notNull(),
  inPolySize: varchar("in_poly_size", { length: 50 }).notNull(),
  mstrPolySize: varchar("mstr_poly_size", { length: 50 }).notNull(),
});

export const productMaterialGroup = mysqlTable("product_material_group", {
  id: int("id").autoincrement().primaryKey(),
  materialGroupName: varchar("material_group_name", { length: 300 }),
  productProfileId: int("product_profile_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
});

export const productProfileMaterials = mysqlTable("product_profile_materials", {
  id: int("id").autoincrement().primaryKey(),
  materialId: int("material_id"),
  qty: text("qty"),
  productMaterialGroupId: int("product_material_group_id"),
  productProfileId: int("product_profile_id"),
  productVariantId: int("product_variant_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
});

export const productPriceHistory = mysqlTable("product_price_history", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("product_id"),
  price: decimal("price", { precision: 30, scale: 2 }),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
});

export const stocks = mysqlTable("stocks", {
  id: int("id").autoincrement().primaryKey(),
  productVariantId: int("product_variant_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  status: int("status").default(0),
});

export const invoices = mysqlTable("invoices", {
  id: int("id").autoincrement().primaryKey(),
  invoiceDate: datetime("invoice_date"),
  customerId: int("customer_id").notNull(),
  moNumber: int("mo_number"),
  iq: varchar("iq", { length: 255 }),
  remarks: varchar("remarks", { length: 255 }),
  packingInstruction: varchar("packing_instruction", { length: 255 }),
  invoiceType: varchar("invoice_type", { length: 255 }),
  bank: varchar("bank", { length: 255 }),
  paymentTerms: varchar("payment_terms", { length: 255 }),
  deliveryTime: timestamp("delivery_time"),
  shippingInstruction: varchar("shipping_instruction", { length: 255 }),
  markings: varchar("markings", { length: 255 }),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  totalAmount: double("total_amount"),
  status: int("status"),
  invoiceNumber: int("invoice_number"),
  invoiceRemarks: varchar("invoice_remarks", { length: 255 }),
  labelInstructions: varchar("label_instructions", { length: 255 }),
  attn: varchar("attn", { length: 255 }).notNull(),
  pdfDue: text("pdf_due").notNull(),
});

export const invoiceLines = mysqlTable("invoice_lines", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("product_id"),
  invoiceId: int("invoice_id"),
  productPriceId: int("product_price_id"),
  newPrice: double("new_price"),
  discount: double("discount"),
  quantity: int("quantity"),
  productName: double("product_name"),
  tax: double("tax"),
  productPrice: decimal("product_price", { precision: 10, scale: 2 }),
  article: varchar("article", { length: 255 }).notNull(),
  arrangement: int("arrangement").notNull(),
});

export const marketingOrder = mysqlTable("marketing_order", {
  id: int("id").autoincrement().primaryKey(),
  invoiceId: int("invoice_id"),
  status: varchar("status", { length: 255 }),
  createdBy: int("created_by"),
  dateCreated: timestamp("date_created"),
  modifiedBy: int("modified_by"),
  dateModified: timestamp("date_modified"),
});

export const purchaseOrders = mysqlTable("purchase_orders", {
  id: int("id").autoincrement().primaryKey(),
  subconId: int("subcon_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  jobType: varchar("job_type", { length: 255 }),
  moId: int("mo_id"),
  status: int("status"),
  remarks: varchar("remarks", { length: 1000 }),
  deadline: timestamp("deadline"),
});

export const purchaseOrderLines = mysqlTable("purchase_order_lines", {
  id: int("id").autoincrement().primaryKey(),
  subconId: int("subcon_id"),
  invoiceId: int("invoice_id"),
  invoiceLineId: int("invoice_line_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  jobType: varchar("job_type", { length: 255 }),
  moId: int("mo_id"),
  poId: int("po_id"),
  poCount: int("po_count").notNull(),
});

export const jobOrders = mysqlTable("job_orders", {
  id: int("id").autoincrement().primaryKey(),
  subconId: int("subcon_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  jobType: varchar("job_type", { length: 255 }),
  moId: int("mo_id"),
  deadline: datetime("deadline").notNull(),
  status: int("status"),
  remarks: varchar("remarks", { length: 1000 }),
});

export const jobOrderLines = mysqlTable("job_order_lines", {
  id: int("id").autoincrement().primaryKey(),
  subconId: int("subcon_id"),
  invoiceId: int("invoice_id"),
  invoiceLineId: int("invoice_line_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  jobType: varchar("job_type", { length: 255 }),
  moId: int("mo_id"),
  joId: int("jo_id"),
  joCount: int("jo_count").notNull(),
});

export const roles = mysqlTable("roles", {
  id: int("id").autoincrement().primaryKey(),
  roleName: text("role_name"),
  createdBy: text("created_by"),
  dateCreated: timestamp("date_created"),
  description: text("description"),
  modifiedBy: int("modified_by"),
  dateModified: timestamp("date_modified"),
  defaultPage: text("default_page"),
});

export const roleModules = mysqlTable("role_modules", {
  id: int("id").autoincrement().primaryKey(),
  roleId: int("role_id"),
  module: text("module"),
});

export const userAccounts = mysqlTable("user_accounts", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 20 }),
  password: text("password"),
  salt: text("salt"),
  dateCreated: timestamp("date_created"),
  dateModified: timestamp("date_modified"),
  createdBy: int("created_by"),
  modifiedBy: int("modified_by"),
  roleId: int("role_id"),
  status: int("status"),
});

export const userProfiles = mysqlTable("user_profiles", {
  id: int("id").autoincrement().primaryKey(),
  firstName: varchar("first_name", { length: 100 }),
  middleName: varchar("middle_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  contactNumber: varchar("contact_number", { length: 20 }),
  address: text("address"),
  userId: int("user_id"),
  dateCreated: timestamp("date_created"),
  createdBy: int("created_by"),
  dateModified: timestamp("date_modified"),
  modifiedBy: int("modified_by"),
  emailAddress: varchar("email_address", { length: 50 }),
  profileImage: text("profile_image"),
  birthday: date("birthday"),
});

export const logs = mysqlTable("logs", {
  id: int("id").autoincrement().primaryKey(),
  log: text("log"),
  createdBy: text("created_by"),
  dateCreated: timestamp("date_created"),
  module: text("module"),
  details: text("details"),
});
