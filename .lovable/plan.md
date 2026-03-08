

## Problem

The Size and Material chip selectors in the order modal are decorative -- they don't change the pricing. Only the explicit "Variante & Tarif" buttons update prices. Users expect that changing size or material filters should automatically update the displayed prices to match the correct variant.

## Plan

### Approach: Link chip selectors to variant pricing

Instead of having separate "Variante & Tarif" buttons AND size/material chips, restructure the configuration step so that selecting a size or material automatically resolves to the correct pricing variant.

### Changes to `src/pages/GoPrintPage.tsx`

1. **Restructure product data** to map size+material combinations to specific pricing tiers. For Business Cards, selecting "300g / 350g" + "85×55mm" should auto-select the first variant pricing. Selecting "PVC" material should auto-select PVC pricing regardless of size.

2. **Remove the separate "Variante & Tarif" selector** -- it's redundant. Instead, compute `selectedVariant` automatically based on the current `size` and `material` selection using a lookup function.

3. **Add a `variantKey` mapping to each product** that maps `{material, size}` combinations to variant indices:
   - Business Cards: material "300g / 350g" + sizes "85×55", "85×85" -> variant 0; material "400g" -> variant 1; material "300g / 350g" + size "95×50" -> variant 2; material "PVC" -> variant 3
   - Flyers: size "A5" -> variant 0; size "A4" -> variant 1; size "DL A4" -> variant 2/3
   - Large Format: material-based variants

4. **Auto-compute `selectedVariant`** using a `useEffect` or derived value that watches `size` and `material` state, then resolves the correct variant index. Reset `qtyIdx` to 0 when variant changes.

5. **Filter available sizes/materials** per product so only valid combinations are selectable (e.g., PVC cards don't show paper weights as materials).

6. **Keep the pricing display** (quantity buttons + live price card) exactly as-is -- it already works with `activePricing`.

### Files to modify
- `src/pages/GoPrintPage.tsx` -- restructure variant resolution logic, remove manual variant selector, add auto-mapping

