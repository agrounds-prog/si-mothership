# Crew Quarters asset standard
Draft v1. Classic 2D cartoon, bold outlines, cel shading. Use approved reference artwork.
## Room items
Generate one isolated object, transparent PNG, 1024x1024, full silhouette, no text or shadow. Match the room camera and lighting. Trim transparent padding consistently and record a floor anchor and display dimensions. Preview in room before publishing.
Prompt: Create a game-ready SI Crew Quarters [ITEM] in [THEME], classic 2D cartoon, bold clean outlines, vibrant colors, subtle cel shading, matching supplied room reference perspective and lighting. One isolated object, transparent background, full silhouette, no text, prices, borders or watermark.
## Avatar layers
Use the exact canonical base pose and canvas; do not change anatomy, camera or scale. Generate only the requested layer, transparent elsewhere. Register layers to fixed landmarks. Separate rear and front hair when necessary. Canonical canvas and landmarks must be finalized against production artwork before publishing clothing.
## Catalog contract (draft)
Each item has immutable id, display name, category, theme, integer nonnegative credit price, asset path, thumbnail path, placement slot, anchor (normalized x/y), display dimensions, layer order, enabled flag and asset version. Validate on server; never accept client-supplied prices. Retire items without deleting owned assets. No real-money purchases.
## Teacher workflow
Upload, validate PNG and dimensions, preview, assign metadata and price, publish or archive. Restrict publishing to authenticated teachers. Keep existing inventory references stable.
## Profile and credit security
Use server-generated opaque profile IDs, teacher-authorized enrollment, rate-limited authentication, scoped sessions, atomic purchase and award transactions, idempotency keys, and an audit ledger. Guests are temporary and cannot spend persistent credits. Do not use the local demo for real student records.
