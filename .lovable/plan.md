

## Problem

The GoPrint page imports 8 large PNG images as static imports, meaning they all load upfront when the page renders — causing slow page loads. The images are likely unoptimized AI-generated PNGs (potentially several MB each).

## Plan

### 1. Optimize all product images at build time

Since we can't run image optimization tools in this environment, the best approach is to ensure proper lazy loading and use browser-native optimizations:

- Add `loading="lazy"` and `decoding="async"` to every `<img>` tag in GoPrintPage.tsx that doesn't already have them (there are ~5 instances missing it)
- Add `fetchPriority="low"` to product card images (not hero)

### 2. Add width/height attributes to prevent layout shift

- Add explicit `width` and `height` attributes to all product images so browsers can allocate space before loading

### 3. Defer off-screen product images

- The hero image (`printHero`) should load eagerly with `fetchPriority="high"`
- All product catalog images below the fold should have `loading="lazy"` and `decoding="async"`

### 4. Scan other pages for similar issues

- Check GoRidePage, GoWashPage, GoCleanPage, GoFixPage, Index page for missing lazy loading or optimization attributes
- Apply the same `decoding="async"` pattern across the app

### Files to modify
- `src/pages/GoPrintPage.tsx` — add `decoding="async"` to all images, ensure `loading="lazy"` on all non-hero images, add `fetchPriority="high"` to hero
- `src/pages/Index.tsx` — add `decoding="async"` where missing
- `src/pages/GoCleanPage.tsx` — add `decoding="async"` where missing  
- `src/pages/GoRidePage.tsx` — same pattern
- `src/pages/GoWashPage.tsx` — same pattern
- `src/pages/GoFixPage.tsx` — same pattern
- `src/components/ServiceCard.tsx` — add `decoding="async"`

