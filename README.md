# সাইবারতরী — Website

Free Bangla cyber-emergency help website for Bangladesh.

## Files
| File / folder | What it is |
|---|---|
| `index.html` | The main website (all tools, guides, alerts, poster) |
| `guide/*.html` | 16 separate guide pages — these are what Google shows in search results |
| `fonts/`, `icons/`, `js/` | Bangla font, app icons, QR code library |
| `manifest.webmanifest`, `sw.js` | Lets visitors "Add to Home screen" and use the site offline |
| `sitemap.xml`, `robots.txt` | Help Google find every page |

## Put it online (GitHub Pages, free)
1. Create a GitHub repository named `cybertori` (Public).
2. **Add file → Upload files** → drag in *everything inside this folder* (keep the folders) → **Commit changes**.
3. **Settings → Pages → Branch: `main` / `(root)` → Save.**
4. After 1–2 minutes the site is live at `https://YOUR-USERNAME.github.io/cybertori/`.
5. Open `sitemap.xml` and `robots.txt` on GitHub (✏️ pencil) and replace `YOUR-USERNAME` with your real GitHub username. (Or send me the address and I'll regenerate them.)

## Get found on Google
1. Go to Google Search Console → add your site address → verify (choose "HTML tag", paste the tag into `index.html` `<head>`).
2. **Sitemaps** → submit `sitemap.xml`.

## Visitor counting (optional, no cookies)
1. Create a free account at goatcounter.com (pick a code, e.g. `cybertori`).
2. In `index.html`, find `const GOATCOUNTER_CODE="";` and put your code inside the quotes.
3. You will then see visits per page and the "এই গাইড কি কাজে লেগেছে? হ্যাঁ/না" answers as events.

## Monthly updates
- **New scam alert:** in `index.html`, find `const ALERTS=[` and copy one `{d:..., t:..., p:..., s:..., c:...}` block to the top. Fill in date, title, text, source and the related guide id.
- **After any change:** in `sw.js`, change `cybertori-v1` to `cybertori-v2` (v3, …) so visitors' phones get the new version.
- Re-check helpline numbers every 3 months and update `const VERIFIED=` in `index.html`.

## Poster
Open your live site → menu → **প্রচারের পোস্টার** → the QR code uses your real address automatically → **প্রিন্ট করুন** (A4).
