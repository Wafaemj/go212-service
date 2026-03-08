import { describe, it, expect } from "vitest";
import { resolvePricing, getValidSizes, getVariantLabel } from "@/lib/goprint-pricing";

describe("GoPrint Pricing Engine", () => {
  describe("Business Cards", () => {
    it("300/350g + 85×55 → 120/220/350/550", () => {
      const r = resolvePricing("business-cards", "300g / 350g", "85×55mm");
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([120, 220, 350, 550]);
      }
    });

    it("400g + 90×50 → 160/300/390/750", () => {
      const r = resolvePricing("business-cards", "400g", "90×50mm");
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([160, 300, 390, 750]);
      }
    });

    it("300/350g + 95×50 → 140/220/380/600", () => {
      const r = resolvePricing("business-cards", "300g / 350g", "95×50mm");
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([140, 220, 380, 600]);
      }
    });

    it("PVC → 800/1250/2250/4300", () => {
      const r = resolvePricing("business-cards", "PVC", "85×55mm");
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([800, 1250, 2250, 4300]);
      }
    });
  });

  describe("Flyers", () => {
    it("A5 → 170/260/450/750", () => {
      const r = resolvePricing("flyers", "Couché 135g", "A5");
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([170, 260, 450, 750]);
      }
    });

    it("A4 → 240/480/740/1280", () => {
      const r = resolvePricing("flyers", "Couché 135g", "A4");
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([240, 480, 740, 1280]);
      }
    });

    it("DL 2 folds → 640/880/1560/1800", () => {
      const r = resolvePricing("flyers", "Couché 135g", "DL A4", 2);
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([640, 880, 1560, 1800]);
      }
    });

    it("DL 3 folds → 670/910/1590/1830", () => {
      const r = resolvePricing("flyers", "Couché 135g", "DL A4", 3);
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers.map(t => t.price)).toEqual([670, 910, 1590, 1830]);
      }
    });
  });

  describe("Large Format (Banners)", () => {
    it("Bâche 440g → 60 DH/m²", () => {
      const r = resolvePricing("banners", "Bâche 440g", "Sur mesure");
      expect(r).toEqual({ type: "rate", unit: "m²", rate: 60 });
    });

    it("Bâche Mesh → 75 DH/m²", () => {
      const r = resolvePricing("banners", "Bâche Mesh", "Sur mesure");
      expect(r).toEqual({ type: "rate", unit: "m²", rate: 75 });
    });

    it("Vinyle transparent → 70 DH/m²", () => {
      const r = resolvePricing("banners", "Vinyle transparent", "Sur mesure");
      expect(r).toEqual({ type: "rate", unit: "m²", rate: 70 });
    });
  });

  describe("T-Shirts", () => {
    it("returns tier pricing with per-piece rates", () => {
      const r = resolvePricing("tshirts", "Coton 100%", "M");
      expect(r.type).toBe("tier");
      if (r.type === "tier") {
        expect(r.tiers[0]).toEqual({ qty: 10, price: 1500 }); // 150/piece
        expect(r.tiers[1]).toEqual({ qty: 25, price: 3000 }); // 120/piece
      }
    });
  });

  describe("getValidSizes", () => {
    it("PVC only shows 85×55mm", () => {
      expect(getValidSizes("business-cards", "PVC", [])).toEqual(["85×55mm"]);
    });

    it("400g shows 85×55, 85×85, 90×50", () => {
      expect(getValidSizes("business-cards", "400g", [])).toEqual(["85×55mm", "85×85mm", "90×50mm"]);
    });

    it("300g shows 85×55, 85×85, 95×50", () => {
      expect(getValidSizes("business-cards", "300g / 350g", [])).toEqual(["85×55mm", "85×85mm", "95×50mm"]);
    });
  });

  describe("getVariantLabel", () => {
    it("returns correct label for PVC", () => {
      expect(getVariantLabel("business-cards", "PVC", "85×55mm")).toBe("PVC");
    });

    it("returns correct label for DL 3 folds", () => {
      expect(getVariantLabel("flyers", "Couché 135g", "DL A4", 3)).toBe("DL A4 (3 plis)");
    });
  });
});
