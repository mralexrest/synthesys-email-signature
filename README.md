# Synthesys email signature generator

Static, client-side tool (no backend, no storage, no analytics). Colleagues enter name, title, email and phone; the page shows a live preview and offers:

- **Download PNG**: 1100 x 550 px (2x of a 550 px-wide signature).
- **Copy HTML / Copy signature**: Outlook-friendly, table-based HTML with inline styles, web-safe font fallbacks, clickable `mailto:`, `tel:` and `https://synthesyshealth.com` links, and the fixed branding as hosted images (`/assets/signature-logo.png`, `/assets/signature-banner.png`, `/assets/icon-*.png`). Image URLs are absolute and use the origin the page is served from, so the site must be publicly reachable for recipients to see the images.

## Layout
- `public/` is the deployed site (`vercel.json` sets `outputDirectory: public`, no build step).
- `public/render.js` draws the signature on a canvas (same code produces the PNG download and the hosted banner/logo/icon PNGs).
- `public/assets/*.svg` come from the Synthesys 2026 template deck (`templates/synthesys-2026/Synthesys-Template.pptx`): stacked logo (recoloured Deep Navy), phone, globe and envelope icons.
- `public/fonts/` has Latin subsets of Josefin Sans and Urbanist (SIL OFL, from Google Fonts).
- `scripts/gen.sh` regenerates the hosted PNGs with headless Chrome, e.g. `scripts/gen.sh banner public/assets/signature-banner.png`. `scripts/compare.py` compares a render against the original template PNG.

## Local preview
`python3 -m http.server 8000 --directory public`

Brand: Deep Navy #00002E, Royal Blue #2464DF, Sky Blue #7EC2F3, Light Gray #E6F1FD, Cloud White #F8F9FC, Lime #D7DF23.
