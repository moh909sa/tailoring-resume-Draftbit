# Auth visual comparison

- [Full-height screen](auth-full-height.png): 682 × 1280 pixels, matching the supplied reference dimensions.
- [Full-height comparison](auth-full-height-comparison.png): reference on the left, app on the right.
- [Taller phone](auth-full-height-tall.png): 393 × 852 points at 2× density, with 59-point top and 34-point bottom safe areas; this supplemental capture omits simulated system indicators.

Captured from the actual Expo app in Chromium at a 341 × 640 point mobile viewport and 2× density, after iterative screenshot comparisons. The capture harness adds 44-point top and 18-point bottom safe areas and simulated iOS system indicators; these are not included in the app. Native iOS uses the system safe areas and status bar. This is a browser render, not an iOS simulator or physical-device screenshot.

The illustration and brand/provider marks reuse the supplied reference assets. All headings, body copy, buttons and links are live React Native elements using the app's Inter fonts and centralized theme tokens. Small differences in font rasterization and system indicators remain.

The scroll content fills the available safe-area height. The brand and legal links anchor its top and bottom, while the gaps between sections share extra room. Minimum gaps and intrinsic section heights preserve scrolling on shorter phones. Earlier captures remain in `auth-final.png` and `auth-final-comparison.png`.
