# সাইবারতরী — Website (PWA)

Free Bangla cyber-emergency help website for Bangladesh.
Live: https://md-rabiul-islam26.github.io/cybertori/

## Files
| File | What it is |
|---|---|
| `index.html` | The app: design + code. You normally don't need to edit this. |
| **`*.json`** | **All the content** — edit these to change text (see below). |
| `*-protarona.html`, `*-hack.html` … | 16 separate guide pages for Google search |
| `*.woff2` | Bangla font |
| `qrcode.js`, `html2canvas.min.js`, `jspdf.umd.min.js` | QR poster and PDF download |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Install on phone + offline use |
| `sitemap.xml`, `robots.txt` | Help Google find every page |

## Editing content (JSON files)
Open the file on GitHub → click ✏️ → edit → **Commit changes**.
Keep the quotes `"..."` and commas exactly as they are — only change the Bangla text inside the quotes.

| File | Contains |
|---|---|
| `alerts.json` | New scam alerts (newest first) |
| `categories.json` | The 16 problems: steps, "don't" list, evidence list, helplines |
| `helplines.json` | All helpline names and numbers |
| `examples.json` | Sample scam messages |
| `questions.json` | "এটা কি প্রতারণা?" questions (`w` = how risky a "yes" is) |
| `articles.json` | শিখুন page articles |
| `faq.json` | Common questions |
| `evidence_guides.json` | Screenshot / link / transaction / rights guides |
| `twofa.json` | Two-step verification guides |
| `urgent.json` | "কী ঘটছে এখন?" emergency list |
| `site.json` | Last-checked date, contact email, visitor-counter code |

### Add a new scam alert
In `alerts.json`, copy this block to the **top** (right after the first `[`), fill it in, and keep the comma after `}`:
```
 {"d": "জানুয়ারি ২০২৭", "t": "শিরোনাম", "p": "এক-দুই লাইনের বিবরণ ও করণীয়।", "s": "সূত্রের নাম, তারিখ", "c": "money"},
```
`c` = which guide to open: social, money, malware, phone, blackmail, breach, job, shop, bully, link, sim, voice, page, romance, pc, child.

### After ANY change
In `sw.js`, change `cybertori-v10` to `cybertori-v11` (then v12, v7 …). This makes visitors' phones download the new version.

## Visitor counting (optional, no cookies)
1. Create a free account at goatcounter.com (e.g. code `cybertori`).
2. In `site.json`, set `"goatcounter": "cybertori"`.
