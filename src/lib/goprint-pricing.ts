/**
 * GoPrint Pricing Engine
 * Single source of truth for all pricing resolution.
 */

export interface PricingTier {
  qty: number;
  price: number;
}

export interface RateBasedPricing {
  type: "rate";
  unit: string; // "m²"
  rate: number; // DH per unit
}

export interface TierBasedPricing {
  type: "tier";
  tiers: PricingTier[];
}

export type ResolvedPricing = RateBasedPricing | TierBasedPricing;

// ── Business Cards ──
const BC_300_STANDARD: PricingTier[] = [
  { qty: 100, price: 120 }, { qty: 250, price: 220 }, { qty: 500, price: 350 }, { qty: 1000, price: 550 },
];
const BC_400: PricingTier[] = [
  { qty: 100, price: 160 }, { qty: 250, price: 300 }, { qty: 500, price: 390 }, { qty: 1000, price: 750 },
];
const BC_300_95x50: PricingTier[] = [
  { qty: 100, price: 140 }, { qty: 250, price: 220 }, { qty: 500, price: 380 }, { qty: 1000, price: 600 },
];
const BC_PVC: PricingTier[] = [
  { qty: 100, price: 800 }, { qty: 250, price: 1250 }, { qty: 500, price: 2250 }, { qty: 1000, price: 4300 },
];

// ── Flyers ──
const FLYER_A5: PricingTier[] = [
  { qty: 100, price: 170 }, { qty: 250, price: 260 }, { qty: 500, price: 450 }, { qty: 1000, price: 750 },
];
const FLYER_A4: PricingTier[] = [
  { qty: 100, price: 240 }, { qty: 250, price: 480 }, { qty: 500, price: 740 }, { qty: 1000, price: 1280 },
];
const FLYER_DL_2FOLDS: PricingTier[] = [
  { qty: 100, price: 640 }, { qty: 250, price: 880 }, { qty: 500, price: 1560 }, { qty: 1000, price: 1800 },
];
const FLYER_DL_3FOLDS: PricingTier[] = [
  { qty: 100, price: 670 }, { qty: 250, price: 910 }, { qty: 500, price: 1590 }, { qty: 1000, price: 1830 },
];

// ── Large Format rates (DH/m²) ──
const BANNER_RATES: Record<string, number> = {
  "Bâche 440g": 60,
  "Vinyle": 60,
  "Bâche Mesh": 75,
  "Vinyle transparent": 70,
};

// ── T-Shirts ──
const TSHIRT_TIERS: PricingTier[] = [
  { qty: 10, price: 1500 }, { qty: 25, price: 3000 }, { qty: 50, price: 5000 }, { qty: 100, price: 8000 },
];

/**
 * Resolve pricing based on product id and current filter state.
 */
export function resolvePricing(
  productId: string,
  material: string,
  size: string,
  folds?: number,
): ResolvedPricing {
  switch (productId) {
    case "business-cards":
      return { type: "tier", tiers: resolveBusinessCardTiers(material, size) };
    case "flyers":
      return { type: "tier", tiers: resolveFlyerTiers(size, folds) };
    case "banners":
      return resolveBannerPricing(material);
    case "tshirts":
      return { type: "tier", tiers: TSHIRT_TIERS };
    default:
      // fallback — won't change with filters
      return { type: "tier", tiers: [] };
  }
}

function resolveBusinessCardTiers(material: string, size: string): PricingTier[] {
  if (material === "PVC") return BC_PVC;
  if (material === "400g") return BC_400;
  // 300g / 350g
  if (size === "95×50mm") return BC_300_95x50;
  return BC_300_STANDARD;
}

function resolveFlyerTiers(size: string, folds?: number): PricingTier[] {
  if (size === "A5") return FLYER_A5;
  if (size === "A4") return FLYER_A4;
  if (size === "DL A4") {
    return folds === 3 ? FLYER_DL_3FOLDS : FLYER_DL_2FOLDS;
  }
  return FLYER_A5;
}

function resolveBannerPricing(material: string): ResolvedPricing {
  const rate = BANNER_RATES[material] ?? 60;
  return { type: "rate", unit: "m²", rate };
}

/**
 * Get the valid sizes for a product given the selected material.
 */
export function getValidSizes(productId: string, material: string, allSizes: string[]): string[] {
  if (productId === "business-cards") {
    if (material === "PVC") return ["85×55mm"];
    if (material === "400g") return ["85×55mm", "85×85mm", "90×50mm"];
    // 300g / 350g
    return ["85×55mm", "85×85mm", "95×50mm"];
  }
  return allSizes;
}

/**
 * Get the valid materials for a product.
 */
export function getValidMaterials(productId: string, allMaterials: string[]): string[] {
  return allMaterials;
}

/**
 * Get a human-readable label for the active pricing variant.
 */
export function getVariantLabel(
  productId: string,
  material: string,
  size: string,
  folds?: number,
): string {
  switch (productId) {
    case "business-cards":
      if (material === "PVC") return "PVC";
      if (material === "400g") return `400g (${size})`;
      if (size === "95×50mm") return "300g / 350g (95×50)";
      return `300g / 350g (${size})`;
    case "flyers":
      if (size === "DL A4") return `DL A4 (${folds === 3 ? "3 plis" : "2 plis"})`;
      return `Flyer ${size}`;
    case "banners":
      return `${material}`;
    case "tshirts":
      return "Coton 100%";
    default:
      return "";
  }
}

export function formatPrice(n: number): string {
  return n.toLocaleString("fr-MA") + " MAD";
}
