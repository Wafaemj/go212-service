update also the ui in the section **Notre Catalogue when users check there make this happen**

Goal: fully rebuild GoPrint pricing so filters (size/material/fold/etc.) always drive the correct price, with one consistent logic across all GoPrint UIs.

1. Root cause (confirmed)

- GoPrint currently has two separate configurators in `src/pages/GoPrintPage.tsx`:
  - `OrderModal` (has partial variant logic)
  - Main page stepper (still uses `selectedProduct.pricing` directly)
- Result: business card prices stay static in the main flow even when filters change.

2. Rebuild strategy

- Create a single pricing engine and make both UI flows consume it (no duplicated pricing logic).
- Convert product data to explicit rule-based pricing instead of mixed `pricing + variants` behavior.

3. Data model to implement

- Define per-product pricing rules:
  - Business Cards:
    - 300/350g + (85×55 | 85×85) → 120/220/350/550
    - 400g + (85×55 | 85×85 | 90×50) → 160/300/390/750
    - 300/350g + 95×50 → 140/220/380/600
    - PVC → 800/1250/2250/4300
  - Flyers:
    - A5 → 170/260/450/750
    - A4 → 240/480/740/1280
    - DL A4 (2 folds) → 640/880/1560/1800
    - 3 folds = +30 DH over DL A4 (2 folds) tiers
  - Large format:
    - Bâche 440g: 60 DH/m², Vinyl: 60, Mesh: 75, Transparent: 70
  - T-shirt:
    - 10/25/50/100 pcs at 150/120/100/80 per piece (display unit + total)

4. UI/logic refactor in `src/pages/GoPrintPage.tsx`

- Remove static `currentPricing = selectedProduct?.pricing`.
- Add shared resolver functions:
  - resolve valid combinations
  - compute active tier/rate from current filters
  - auto-correct invalid selections when a filter changes
- Make chips dependent:
  - disable or hide impossible size/material combinations
  - auto-switch to first valid option if current choice becomes invalid
- Add missing filter controls where needed:
  - Flyers: fold selector (2/3)
  - Large format: m² input (instead of fake quantity tiers)
- Keep active tariff indicator visible and always synced.

5. Unify both order experiences

- Both modal and page stepper use the same resolver and same computed pricing state.
- WhatsApp summary includes resolved variant details (material, size, fold, m², qty, unit price, total).

6. Technical structure

- Extract into reusable modules:
  - `src/lib/goprint-pricing.ts` (rules + resolver + calculators)
  - `src/lib/goprint-catalog.ts` (normalized catalog definitions)
- Keep `GoPrintPage.tsx` focused on rendering and interaction.

7. Validation plan (before finalizing)

```text
Business Cards:
300/350 + 85×55 -> 120
400 + 90×50 -> 160
300/350 + 95×50 -> 140
PVC -> 800

Flyers:
A5 -> 170
A4 -> 240
DL 2 folds -> 640
DL 3 folds -> 670

Large format:
material rate x m² (e.g., Mesh 3m² = 225)

T-shirt:
qty 25 -> 120/piece and total 3000
```

Files impacted

- `src/pages/GoPrintPage.tsx` (major refactor)
- `src/lib/goprint-pricing.ts` (new)
- `src/lib/goprint-catalog.ts` (new)
- `src/test/goprint-pricing.test.ts` (new, matrix tests)