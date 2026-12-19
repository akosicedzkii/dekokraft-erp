export interface AppSettings {
  currencyCode: string;
  currencySymbol: string;
  uploadsDir?: string;
}

export const CURRENCY_PRESETS: AppSettings[] = [
  { currencyCode: "USD", currencySymbol: "$" },
  { currencyCode: "PHP", currencySymbol: "₱" },
  { currencyCode: "EUR", currencySymbol: "€" },
  { currencyCode: "JPY", currencySymbol: "¥" },
  { currencyCode: "GBP", currencySymbol: "£" },
];
