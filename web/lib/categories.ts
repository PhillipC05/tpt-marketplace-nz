export interface Category {
  value: string;
  label: string;
  icon: string;
  description: string;
  highValue: boolean;
}

export const CATEGORIES: Category[] = [
  { value: "vehicles",    label: "Vehicles",    icon: "🚗", description: "Cars, trucks, motorbikes & boats",     highValue: true  },
  { value: "property",    label: "Property",    icon: "🏠", description: "Homes, sections & commercial spaces", highValue: true  },
  { value: "electronics", label: "Electronics", icon: "💻", description: "Phones, computers & appliances",       highValue: false },
  { value: "services",    label: "Services",    icon: "🔧", description: "Tradespeople & professional services", highValue: true  },
  { value: "agriculture", label: "Agriculture", icon: "🌾", description: "Farm equipment, livestock & land",     highValue: false },
  { value: "jobs",        label: "Jobs",        icon: "💼", description: "Full-time, part-time & contract",      highValue: false },
  { value: "other",       label: "Other",       icon: "📦", description: "Everything else",                      highValue: false },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]));

export function getCategoryIcon(value: string): string {
  return CATEGORY_MAP[value]?.icon ?? "📦";
}

export function getCategoryLabel(value: string): string {
  return CATEGORY_MAP[value]?.label ?? value;
}
