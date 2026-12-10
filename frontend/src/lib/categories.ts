/**
 * product-service has no "list categories" endpoint and GET /api/products is admin-only,
 * so customers browse this known list (fetched per category with ROLE_USER).
 * Add a new entry here when you add a new category in the backend.
 */
export interface CategoryMeta {
  name: string;
  emoji: string;
  tile: string; // tailwind gradient classes for product tiles
}

export const CATEGORIES: CategoryMeta[] = [
  { name: "Beverages", emoji: "🥤", tile: "from-royal-100 to-royal-50" },
  { name: "Snacks", emoji: "🍿", tile: "from-peach-100 to-peach-50" },
  { name: "Ready-to-Prepare", emoji: "🍜", tile: "from-peach-100 to-royal-50" },
  { name: "Ingredients", emoji: "🧂", tile: "from-royal-50 to-peach-50" },
  { name: "Medicine", emoji: "💊", tile: "from-royal-100 to-white" },
  { name: "Supplements", emoji: "💪", tile: "from-peach-100 to-white" },
  { name: "Medical Equipment", emoji: "🩺", tile: "from-royal-100 to-peach-50" },
  { name: "Hygiene", emoji: "🧴", tile: "from-royal-50 to-white" },
  { name: "Protective Gear", emoji: "😷", tile: "from-peach-50 to-royal-50" },
  { name: "Diagnostics", emoji: "🔬", tile: "from-royal-100 to-royal-50" },
];

const FALLBACK: CategoryMeta = { name: "Other", emoji: "🍽️", tile: "from-royal-50 to-peach-50" };

export function categoryMeta(name?: string): CategoryMeta {
  if (!name) return FALLBACK;
  return CATEGORIES.find((c) => c.name.toLowerCase() === name.toLowerCase()) ?? { ...FALLBACK, name };
}
