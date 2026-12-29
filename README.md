# Synthesys email signature generator

Static, client-side tool (no backend, no storage, no analytics). Colleagues enter name, title, email, phone, and an optional booking link; the page shows a live rich-text preview and copies Outlook-safe HTML.

- **Copy Signature**: primary action. Copies `text/html` and `text/plain` so the signature pastes into Outlook (Classic, New Outlook, Web, Mobile) and Gmail with clickable `mailto:`, `tel:`, website, and booking links.
- **Download PNG**: secondary option. A picture of the signature with no clickable links.

Copied signature HTML uses company-owned HubSpot File Manager URLs (`https://info.synthesyshealth.com/hubfs/synthesys-email-signatures/...`) with explicit width and height. The optional PNG canvas export still loads the same images from local `/assets/` files.

## Layout
- `public/` is the deployed site (`vercel.json` sets `outputDirectory: public`, no build step).
- `public/app.js` builds the rich-text signature and handles copy.
- `public/render.js` draws the optional PNG export.
- `public/assets/synthesys-logo.png`, `icon-phone.png`, `icon-email.png`, and `icon-web.png` are the consultant Word-template images.
- Co-brand lockups: `public/assets/lifelines-logo.png`, `public/assets/neurovative-logo.png`.

## Local preview
`python3 -m http.server 8000 --directory public`

Brand: Deep Navy #00002E, Royal Blue #2464DF, Sky Blue #7EC2F3, White #FFFFFF.
Font stack: Aptos, Calibri, Arial, Helvetica, sans-serif.
