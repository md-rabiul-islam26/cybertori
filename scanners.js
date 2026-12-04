/* সাইবারতরী — on-device scanners (link, file, message). Bilingual (bn / en).
   Everything here runs inside the visitor's browser. Nothing is fetched or sent anywhere:
   links are only read as text (never opened), files are only read locally. */
(function (root) {
  "use strict";
  const EN = () => root.CT_LANG === "en";
  const L = (bn, en) => (EN() ? en : bn);

  /* ---------- shared helpers ---------- */
  const BN = "০১২৩৪৫৬৭৮৯";
  const toEnDigits = s => String(s).replace(/[০-৯]/g, d => BN.indexOf(d));
  const lev = (a, b) => {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const c = [i];
      for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[n];
  };
  const level = score =>
    score >= 70 ? { k: "high", t: L("অত্যন্ত ঝুঁকিপূর্ণ", "Extremely risky") } :
    score >= 40 ? { k: "high", t: L("উচ্চ ঝুঁকি", "High risk") } :
    score >= 15 ? { k: "mid", t: L("মাঝারি ঝুঁকি", "Medium risk") } :
                  { k: "low", t: L("কম ঝুঁকি", "Low risk") };

  /* ---------- official domains of commonly impersonated brands ---------- */
  const BRANDS = [
    { k: ["bkash"], n: ["বিকাশ", "bKash"], d: ["bkash.com"] },
    { k: ["nagad"], n: ["নগদ", "Nagad"], d: ["nagad.com.bd"] },
    { k: ["rocket", "dbbl", "dutchbangla"], n: ["রকেট / ডাচ-বাংলা ব্যাংক", "Rocket / Dutch-Bangla Bank"], d: ["dutchbanglabank.com"] },
    { k: ["upay"], n: ["উপায়", "Upay"], d: ["upaybd.com"] },
    { k: ["facebook", "fb"], n: ["ফেসবুক", "Facebook"], d: ["facebook.com", "fb.com", "fb.me", "facebook.net", "fbcdn.net"] },
    { k: ["meta"], n: ["মেটা", "Meta"], d: ["meta.com", "facebook.com"] },
    { k: ["messenger"], n: ["মেসেঞ্জার", "Messenger"], d: ["messenger.com", "facebook.com"] },
    { k: ["instagram", "insta"], n: ["ইনস্টাগ্রাম", "Instagram"], d: ["instagram.com"] },
    { k: ["whatsapp", "whatsap"], n: ["হোয়াটসঅ্যাপ", "WhatsApp"], d: ["whatsapp.com", "wa.me"] },
    { k: ["google", "gmail"], n: ["গুগল", "Google"], d: ["google.com", "gmail.com", "google.com.bd", "goo.gl", "youtube.com"] },
    { k: ["youtube"], n: ["ইউটিউব", "YouTube"], d: ["youtube.com", "youtu.be"] },
    { k: ["grameenphone", "mygp"], n: ["গ্রামীণফোন", "Grameenphone"], d: ["grameenphone.com"] },
    { k: ["robi"], n: ["রবি", "Robi"], d: ["robi.com.bd"] },
    { k: ["banglalink"], n: ["বাংলালিংক", "Banglalink"], d: ["banglalink.net"] },
    { k: ["teletalk"], n: ["টেলিটক", "Teletalk"], d: ["teletalk.com.bd"] },
    { k: ["daraz"], n: ["দারাজ", "Daraz"], d: ["daraz.com.bd", "daraz.com"] },
    { k: ["sonalibank", "sonali"], n: ["সোনালী ব্যাংক", "Sonali Bank"], d: ["sonalibank.com.bd"] },
    { k: ["bracbank"], n: ["ব্র্যাক ব্যাংক", "BRAC Bank"], d: ["bracbank.com"] },
    { k: ["bangladeshbank"], n: ["বাংলাদেশ ব্যাংক", "Bangladesh Bank"], d: ["bb.org.bd"] },
    { k: ["police"], n: ["বাংলাদেশ পুলিশ", "Bangladesh Police"], d: ["police.gov.bd"] },
    { k: ["btrc"], n: ["বিটিআরসি", "BTRC"], d: ["btrc.gov.bd"] },
    { k: ["paypal"], n: ["পেপ্যাল", "PayPal"], d: ["paypal.com"] },
    { k: ["microsoft", "outlook"], n: ["মাইক্রোসফট", "Microsoft"], d: ["microsoft.com", "live.com", "outlook.com", "office.com"] }
  ];
  const bName = b => (EN() ? b.n[1] : b.n[0]);
  const MULTI_SUFFIX = ["com.bd", "gov.bd", "org.bd", "net.bd", "edu.bd", "ac.bd", "co.uk", "org.uk", "ac.uk", "com.au", "co.in", "gov.in", "com.pk", "co.jp", "com.br", "com.cn"];
  const BAD_TLD = ["xyz", "top", "click", "link", "work", "loan", "win", "bid", "gq", "tk", "ml", "ga", "cf", "zip", "mov", "country", "stream", "download", "icu", "cyou", "buzz", "monster", "rest", "kim", "men", "party", "review", "date", "racing", "accountant", "faith", "science", "cricket", "trade", "webcam", "online", "site", "fun", "live", "best", "cfd", "sbs", "lol", "quest", "today"];
  const SHORTENERS = ["bit.ly", "tinyurl.com", "t.ly", "cutt.ly", "is.gd", "goo.gl", "ow.ly", "rb.gy", "shorturl.at", "s.id", "rebrand.ly", "tiny.cc", "t.co", "bitly.com", "v.gd", "shrtco.de", "short.gy", "lnkd.in", "buff.ly", "tinu.be", "bit.do", "cli.re", "u.to"];
  const KEYWORDS = ["otp", "pin", "login", "log-in", "signin", "sign-in", "verify", "verification", "validate", "update", "secure", "security", "account", "kyc", "unlock", "suspend", "blocked", "confirm", "password", "wallet", "free", "free-mb", "freemb", "bonus", "offer", "gift", "reward", "prize", "lottery", "claim", "cashback", "recharge", "winner", "jackpot", "support", "helpdesk", "refund"];
  const DANGER_EXT = ["apk", "xapk", "apks", "apkm", "exe", "msi", "scr", "bat", "cmd", "com", "pif", "vbs", "vbe", "js", "jse", "wsf", "wsh", "ps1", "jar", "lnk", "hta", "dll", "cpl", "reg", "sh", "run", "bin", "app", "dmg", "pkg", "iso", "img", "vhd"];
  const DOC_EXT = ["pdf", "jpg", "jpeg", "png", "gif", "webp", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "mp4", "mp3", "mkv", "avi", "csv", "rtf", "heic"];
  const ARCHIVE_EXT = ["zip", "rar", "7z", "tar", "gz", "cab"];
  const MACRO_EXT = ["docm", "xlsm", "pptm", "dotm", "xlam"];

  function registered(host) {
    const parts = host.split(".");
    const last2 = parts.slice(-2).join(".");
    if (parts.length >= 3 && MULTI_SUFFIX.includes(last2)) return parts.slice(-3).join(".");
    return last2;
  }
  const isOfficial = (host, doms) => doms.some(d => host === d || host.endsWith("." + d));
  const deLeet = s => s.replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b").replace(/rn/g, "m").replace(/vv/g, "w");

  /* ---------- 1. link inspector ---------- */
  function inspectUrl(input) {
    const raw = String(input || "").trim().replace(/^[<("'\s]+|[>)"'\s.,]+$/g, "");
    const F = []; let score = 0;
    const add = (w, sev, t, d) => { score += w; F.push({ sev, t, d }); };
    if (!raw) return null;
    if (/\s/.test(raw)) add(10, "mid", L("লিংকে ফাঁকা জায়গা আছে", "The link contains spaces"), L("আসল ওয়েব ঠিকানায় সাধারণত ফাঁকা জায়গা থাকে না।", "Real web addresses normally don't contain spaces."));
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : "http://" + raw;
    const scheme = withScheme.split(":")[0].toLowerCase();
    if (["javascript", "data", "vbscript", "file", "intent"].includes(scheme))
      return { score: 100, lv: level(100), F: [{ sev: "high", t: L("এটি সাধারণ ওয়েব লিংক নয়", "This is not a normal web link"), d: L("এই ধরনের লিংক ফোনে কোড চালাতে বা অ্যাপ খুলতে পারে। কখনো চাপ দেবেন না।", "Links like this can run code or open apps on your phone. Never tap it.") }], host: "", reg: "" };
    const afterScheme = withScheme.replace(/^[a-z][a-z0-9+.-]*:\/*/i, "");
    const authority = afterScheme.split(/[\/?#]/)[0];
    const rawHost = authority.includes("@") ? authority.slice(authority.lastIndexOf("@") + 1) : authority;
    let u;
    try { u = new URL(withScheme); } catch (e) { return { score: 0, lv: { k: "idle", t: L("সঠিক লিংক নয়", "Not a valid link") }, F: [{ sev: "mid", t: L("লিংকটি পড়া যায়নি", "The link couldn't be read"), d: L("পুরো লিংকটি কপি করে আবার পেস্ট করুন।", "Copy the whole link and paste it again.") }], host: "", reg: "" }; }
    const host = u.hostname.replace(/\.$/, "").toLowerCase();
    const reg = registered(host);
    const full = (host + u.pathname + u.search + u.hash).toLowerCase();

    if (authority.includes("@")) {
      const fake = authority.slice(0, authority.lastIndexOf("@"));
      add(60, "high", L("‘@’ চিহ্নের কৌশল", "The ‘@’ symbol trick"), L(`লিংকের শুরুতে “${fake}” দেখালেও আসলে এটি নিয়ে যাবে “${host}”-এ। ‘@’-এর আগের অংশ শুধু ধোঁকা।`, `The link starts with “${fake}”, but it actually goes to “${host}”. Everything before ‘@’ is just a decoy.`));
    }
    const nonAscii = [...rawHost].filter(ch => ch.charCodeAt(0) > 127);
    if (nonAscii.length) add(60, "high", L("দেখতে একই রকম ভিন্ন অক্ষর", "Look-alike characters"), L(`ঠিকানায় ইংরেজি নয় এমন অক্ষর আছে (${[...new Set(nonAscii)].join(" ")})। চেনা নামের মতো দেখালেও এটি সম্পূর্ণ আলাদা ওয়েবসাইট।`, `The address contains non-English characters (${[...new Set(nonAscii)].join(" ")}). It looks like a familiar name but is a completely different website.`));
    else if (host.split(".").some(l => l.startsWith("xn--"))) add(55, "high", L("ছদ্মবেশী অক্ষরে লেখা ঠিকানা (পানিকোড)", "Disguised address (Punycode)"), L("‘xn--’ দিয়ে শুরু ঠিকানা মানে এতে দেখতে-একই ভিন্ন ভাষার অক্ষর আছে। প্রতারকেরা এভাবে আসল নাম নকল করে।", "An address starting with ‘xn--’ contains look-alike letters from other alphabets. Scammers use this to copy real names."));
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || /^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host))
      add(45, "high", L("নামের বদলে সংখ্যার ঠিকানা (আইপি)", "Numeric address instead of a name (IP)"), L("আসল প্রতিষ্ঠান কখনো সংখ্যা দিয়ে তৈরি ঠিকানা পাঠায় না।", "Real organisations never send links made of raw numbers."));
    if (u.port && !["80", "443"].includes(u.port)) add(15, "mid", L("অস্বাভাবিক পোর্ট নম্বর", "Unusual port number"), L(`ঠিকানায় “:${u.port}” আছে — সাধারণ ওয়েবসাইটে এটি থাকে না।`, `The address contains “:${u.port}” — normal websites don't have this.`));
    const labels = host.split(".");
    const tokens = host.split(/[.\-_]/);
    const regName = reg.split(".")[0];
    let officialOf = null;
    for (const b of BRANDS) {
      if (isOfficial(host, b.d)) { if (!officialOf) officialOf = b; continue; }
      const hit = b.k.some(k => k.length >= 5 ? full.includes(k) : tokens.includes(k));
      const leetHit = b.k.find(k => k.length >= 5 && !full.includes(k) && deLeet(full).includes(k));
      const N = bName(b);
      if (b.d.some(d => (host + ".").includes(d + ".") && !host.endsWith(d))) {
        const shown = b.d.find(d => host.includes(d + "."));
        add(60, "high", L("ভুয়া সাবডোমেইন কৌশল", "Fake subdomain trick"), L(`ঠিকানার শুরুতে “${shown}” লেখা থাকলেও আসল ওয়েবসাইট হলো “${reg}”। ${N}-এর আসল ঠিকানা নয়।`, `The address starts with “${shown}”, but the real website is “${reg}”. This is not ${N}'s real address.`));
      } else if (leetHit) {
        add(60, "high", L(`${N}-এর নামের নকল বানান`, `Fake spelling of ${N}`), L(`“${reg}” — অক্ষরের বদলে সংখ্যা বা মিল-থাকা অক্ষর দিয়ে ${N}-এর নাম নকল করা হয়েছে। অফিসিয়াল ঠিকানা ${b.d[0]}।`, `“${reg}” copies ${N}'s name using numbers or similar-looking letters. The official address is ${b.d[0]}.`));
      } else if (hit) {
        add(45, "high", L(`${N}-এর নাম ব্যবহার করা ভুয়া ঠিকানা`, `Fake address using ${N}'s name`), L(`লিংকে “${N}”-এর নাম আছে, কিন্তু আসল ওয়েবসাইট “${reg}” — ${N}-এর অফিসিয়াল ঠিকানা ${b.d[0]}।`, `The link uses the name “${N}”, but the real website is “${reg}” — ${N}'s official address is ${b.d[0]}.`));
      } else {
        const cand = deLeet(regName);
        const near = b.k.find(k => k.length >= 5 && cand !== k && (lev(cand, k) <= (k.length >= 8 ? 2 : 1) || cand.replace(/-/g, "") === k));
        if (near || b.k.some(k => k.length >= 5 && deLeet(regName) === k && regName !== k))
          add(55, "high", L(`${N}-এর নামের নকল বানান`, `Fake spelling of ${N}`), L(`“${reg}” দেখতে ${N}-এর মতো, কিন্তু বানান আলাদা। অফিসিয়াল ঠিকানা ${b.d[0]}।`, `“${reg}” looks like ${N} but is spelled differently. The official address is ${b.d[0]}.`));
      }
    }
    if (SHORTENERS.includes(host) || SHORTENERS.includes(reg)) add(25, "mid", L("ছোট করা লিংক", "Shortened link"), L("আসল গন্তব্য লুকানো থাকে। অচেনা কেউ পাঠালে চাপ দেবেন না।", "The real destination is hidden. Don't tap it if a stranger sent it."));
    const tld = labels[labels.length - 1];
    if (BAD_TLD.includes(tld)) add(25, "mid", L(`ঝুঁকিপূর্ণ ডোমেইন শেষাংশ (.${tld})`, `High-risk domain ending (.${tld})`), L("এই ধরনের সস্তা ডোমেইন প্রতারণায় বেশি ব্যবহার হয়।", "Cheap domains like this are used heavily in scams."));
    const kw = KEYWORDS.filter(k => new RegExp("(^|[^a-z])" + k.replace(/-/g, "\\-") + "([^a-z]|$)").test(full));
    if (kw.length) add(Math.min(30, 10 + kw.length * 6), "mid", L("সন্দেহজনক শব্দ", "Suspicious words"), L(`লিংকে আছে: ${kw.join(", ")} — প্রতারণার লিংকে এ ধরনের শব্দ বেশি থাকে।`, `The link contains: ${kw.join(", ")} — words common in scam links.`));
    let fname = ""; try { fname = decodeURIComponent(u.pathname.split("/").pop() || ""); } catch (e) { fname = u.pathname.split("/").pop() || ""; }
    if (fname.includes(".")) {
      const fr = scanName(fname);
      if (fr && fr.score >= 40) add(50, "high", L("লিংকটি একটি ঝুঁকিপূর্ণ ফাইল নামায়", "The link downloads a dangerous file"), L(`ফাইলের নাম “${fname}”। ${fr.F[0].d}`, `File name “${fname}”. ${fr.F[0].d}`));
    }
    if (labels.length >= 5) add(10, "mid", L("অনেকগুলো অংশে ভাগ করা ঠিকানা", "Address split into many parts"), L("অতিরিক্ত লম্বা ঠিকানা দিয়ে আসল নাম আড়াল করা হতে পারে।", "Very long addresses can hide the real name."));
    if (!reg.startsWith("xn--") && (reg.match(/-/g) || []).length >= 2) add(10, "mid", L("নামে একাধিক হাইফেন (-)", "Several hyphens (-) in the name"), L("যেমন ‘secure-bkash-login’ — প্রতারণার ঠিকানায় এটি বেশি দেখা যায়।", "e.g. ‘secure-bkash-login’ — common in scam addresses."));
    if (raw.length > 120) add(5, "low", L("খুব লম্বা লিংক", "Very long link"), "");
    if (u.protocol === "http:" && /^[a-z]+:/i.test(raw)) add(10, "mid", L("নিরাপদ সংযোগ নয় (http)", "Not a secure connection (http)"), L("তথ্য এনক্রিপ্ট হয় না। তবে মনে রাখবেন, ‘https’ বা তালা চিহ্ন থাকলেই কোনো সাইট নিরাপদ হয় না।", "Data isn't encrypted. But remember: ‘https’ or a padlock alone doesn't make a site safe."));

    if (officialOf && !F.some(f => f.sev === "high")) {
      F.unshift({ sev: "ok", t: L(`${bName(officialOf)}-এর অফিসিয়াল ঠিকানার সাথে মেলে`, `Matches ${bName(officialOf)}'s official address`), d: L(`মূল ঠিকানা “${reg}”। তবু লগইন করতে হলে লিংক থেকে নয়, সরাসরি অফিসিয়াল অ্যাপ থেকে ঢুকুন।`, `Main address “${reg}”. Still, to log in, use the official app rather than a link.`) });
      score = Math.min(score, 10);
    }
    if (!F.length) F.push({ sev: "ok", t: L("পরিচিত কোনো ঝুঁকির লক্ষণ পাওয়া যায়নি", "No known warning signs found"), d: L(`মূল ঠিকানা “${reg}”। তবে এই পরীক্ষা সব প্রতারণা ধরতে পারে না — অচেনা উৎসের লিংকে কখনো পাসওয়ার্ড, পিন বা কার্ডের তথ্য দেবেন না।`, `Main address “${reg}”. This check can't catch every scam — never enter passwords, PINs or card details on links from unknown sources.`) });
    score = Math.min(100, score);
    return { score, lv: level(score), F, host, reg };
  }

  /* ---------- 2. file guard ---------- */
  function scanName(name) {
    let n = String(name || "").trim();
    if (!n) return null;
    if (/^[a-z]+:\/\//i.test(n)) { try { n = decodeURIComponent(new URL(n).pathname.split("/").pop() || n); } catch (e) {} }
    const F = []; let score = 0;
    const add = (w, sev, t, d) => { score += w; F.push({ sev, t, d }); };
    if (/[‪-‮⁦-⁩‎‏]/.test(n)) add(80, "high", L("নামের ভেতরে উল্টো লেখার লুকানো চিহ্ন", "Hidden reverse-text character in the name"), L("ফাইলের আসল ধরন লুকাতে নামের অক্ষর উল্টো দেখানো হয়েছে — নিশ্চিত প্রতারণার কৌশল।", "The name is shown backwards to hide the real file type — a definite scam trick."));
    const clean = n.replace(/[‪-‮⁦-⁩‎‏]/g, "").toLowerCase();
    const parts = clean.split(".").map(p => p.trim());
    const ext = parts.length > 1 ? parts[parts.length - 1] : "";
    const prev = parts.length > 2 ? parts[parts.length - 2] : "";
    if (/\s{3,}\.[a-z0-9]+$/.test(clean)) add(40, "high", L("নামের শেষে অনেক ফাঁকা জায়গা", "Many spaces before the extension"), L("আসল ধরন (শেষ অংশ) চোখের আড়ালে রাখতে এই কৌশল ব্যবহার হয়।", "This trick pushes the real type (the ending) out of sight."));
    if (DANGER_EXT.includes(ext) && DOC_EXT.includes(prev)) add(90, "high", L(`দ্বৈত এক্সটেনশন: .${prev}.${ext}`, `Double extension: .${prev}.${ext}`), L(`দেখতে ‘.${prev}’ ফাইলের মতো, কিন্তু আসলে এটি ‘.${ext}’ — চালানোর মতো ক্ষতিকর প্রোগ্রাম।`, `It looks like a ‘.${prev}’ file but is really ‘.${ext}’ — a harmful program that can run.`));
    else if (["apk", "xapk", "apks", "apkm"].includes(ext)) add(70, "high", L("এটি একটি অ্যান্ড্রয়েড অ্যাপ (এপিকে)", "This is an Android app (APK)"), L("প্লে স্টোরের বাইরের অ্যাপ আপনার এসএমএস ও ওটিপি পড়ে বিকাশ-ব্যাংকের টাকা চুরি করতে পারে। মেসেজ বা লিংকে পাওয়া অ্যাপ কখনো ইনস্টল করবেন না।", "Apps from outside the Play Store can read your SMS and OTPs and steal money from bKash or your bank. Never install apps received in messages or links."));
    else if (DANGER_EXT.includes(ext)) add(70, "high", L(`চালানো যায় এমন ফাইল (.${ext})`, `Executable file (.${ext})`), L("খুললেই ফোন বা কম্পিউটারে প্রোগ্রাম চলতে পারে। অচেনা উৎসের হলে খুলবেন না।", "Opening it can run a program on your phone or computer. Don't open it if the source is unknown."));
    else if (MACRO_EXT.includes(ext)) add(45, "high", L(`ম্যাক্রোসহ অফিস ফাইল (.${ext})`, `Office file with macros (.${ext})`), L("এতে লুকানো প্রোগ্রাম (ম্যাক্রো) থাকতে পারে। খুললেও ‘এনাবল কনটেন্ট’ চাপবেন না।", "It may contain hidden programs (macros). Even if you open it, don't click ‘Enable content’."));
    else if (ARCHIVE_EXT.includes(ext)) add(25, "mid", L(`সংকুচিত ফাইল (.${ext})`, `Compressed file (.${ext})`), L("ভেতরে ক্ষতিকর ফাইল লুকানো থাকতে পারে। অচেনা কেউ পাঠালে খুলবেন না।", "Harmful files can hide inside. Don't open it if a stranger sent it."));
    else if (!ext) add(10, "mid", L("ফাইলের ধরন বোঝা যাচ্ছে না", "File type unclear"), L("নামের শেষে কোনো এক্সটেনশন নেই।", "The name has no extension."));
    if (score && /(bkash|nagad|rocket|bank|update|install|setup|free|bonus|offer|wifi|mb|vpn|প্রণোদনা|বিকাশ|নগদ)/i.test(clean))
      add(15, "high", L("বিশ্বস্ত নাম বা লোভনীয় শব্দ ব্যবহার", "Trusted name or tempting word used"), L("‘বিকাশ আপডেট’, ‘ফ্রি এমবি’ ধরনের নামে ভুয়া অ্যাপ ছড়ানো হয়।", "Fake apps spread under names like ‘bKash update’ or ‘free MB’."));
    if (!score) F.push({ sev: "ok", t: L(`সাধারণ ফাইলের ধরন${ext ? " (." + ext + ")" : ""}`, `Common file type${ext ? " (." + ext + ")" : ""}`), d: L("নাম দেখে বড় ঝুঁকি দেখা যাচ্ছে না। তবে নাম বদলে ক্ষতিকর ফাইলও পাঠানো যায় — নিচে ফাইল বেছে নিয়ে ভেতরটাও পরীক্ষা করুন।", "The name shows no major risk. But harmful files can be renamed — pick the file below to check what's really inside.") });
    score = Math.min(100, score);
    return { score, lv: level(score), F, name: n, ext };
  }

  // reads only the first and last part of the file, locally
  async function scanFile(file) {
    const r = scanName(file.name);
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const tailBuf = await file.slice(Math.max(0, file.size - 131072)).arrayBuffer();
    const tail = new TextDecoder("latin1").decode(tailBuf);
    const hex = [...head].map(b => b.toString(16).padStart(2, "0")).join("");
    let real = null;
    if (hex.startsWith("4d5a")) real = { t: L("উইন্ডোজ প্রোগ্রাম (exe)", "Windows program (exe)"), bad: true };
    else if (hex.startsWith("7f454c46")) real = { t: L("লিনাক্স/অ্যান্ড্রয়েড প্রোগ্রাম", "Linux/Android program"), bad: true };
    else if (hex.startsWith("504b0304")) {
      if (tail.includes("AndroidManifest.xml") || tail.includes("classes.dex")) real = { t: L("অ্যান্ড্রয়েড অ্যাপ (এপিকে)", "Android app (APK)"), bad: true, apk: true };
      else if (tail.includes("word/")) real = { t: L("ওয়ার্ড ফাইল", "Word document"), bad: false };
      else if (tail.includes("xl/")) real = { t: L("এক্সেল ফাইল", "Excel file"), bad: false };
      else if (tail.includes("ppt/")) real = { t: L("পাওয়ারপয়েন্ট ফাইল", "PowerPoint file"), bad: false };
      else real = { t: L("জিপ (সংকুচিত) ফাইল", "ZIP (compressed) file"), bad: false, zip: true };
    }
    else if (hex.startsWith("25504446")) real = { t: L("পিডিএফ", "PDF"), bad: false };
    else if (hex.startsWith("ffd8ff")) real = { t: L("জেপিজি ছবি", "JPG image"), bad: false };
    else if (hex.startsWith("89504e47")) real = { t: L("পিএনজি ছবি", "PNG image"), bad: false };
    else if (hex.startsWith("52617221")) real = { t: L("রার (সংকুচিত) ফাইল", "RAR (compressed) file"), bad: false, zip: true };
    else if (hex.startsWith("377abcaf")) real = { t: L("৭জিপ (সংকুচিত) ফাইল", "7-Zip (compressed) file"), bad: false, zip: true };
    const add = (w, sev, t, d) => { r.score = Math.min(100, r.score + w); r.F.unshift({ sev, t, d }); };
    if (real) {
      const looksDoc = DOC_EXT.includes(r.ext) || !r.ext;
      if (real.bad && looksDoc) add(95, "high", L("ফাইলের আসল ধরন লুকানো!", "The real file type is hidden!"), L(`নাম দেখে ${r.ext ? "‘." + r.ext + "’" : "সাধারণ"} ফাইল মনে হলেও ভেতরে আসলে ${real.t}। এটি প্রায় নিশ্চিতভাবে ক্ষতিকর।`, `The name suggests ${r.ext ? "a ‘." + r.ext + "’" : "an ordinary"} file, but inside it is really a ${real.t}. It is almost certainly harmful.`));
      else if (real.apk && !["apk", "xapk", "apks", "apkm"].includes(r.ext)) add(80, "high", L("ভেতরে অ্যান্ড্রয়েড অ্যাপ লুকানো", "An Android app is hidden inside"), L("নাম বদলে অ্যাপ পাঠানো হয়েছে। ইনস্টল করবেন না।", "An app was sent under a different name. Don't install it."));
      r.F.push({ sev: real.bad ? "high" : "ok", t: L("ফাইলের ভেতরের আসল ধরন: ", "Real type inside the file: ") + real.t, d: L("ফাইলের প্রথম কয়েকটি বাইট পড়ে শনাক্ত করা হয়েছে — ফাইলটি কোথাও পাঠানো হয়নি।", "Identified by reading the file's first few bytes — the file was not sent anywhere.") });
      if (!real.bad && r.F[0] && r.F[0].sev === "ok") r.score = Math.min(r.score, 5);
    }
    r.size = file.size; r.lv = level(r.score);
    return r;
  }

  /* ---------- 3. message scanner (patterns cover Bangla and English messages) ---------- */
  const MSG_RULES = [
    { id: "code", w: 45, t: ["গোপন কোড, পিন বা পাসওয়ার্ড চাওয়া", "Asks for a secret code, PIN or password"], d: ["কোনো প্রতিষ্ঠান কখনো ওটিপি, পিন বা পাসওয়ার্ড চায় না। এটি চাওয়া মানেই প্রতারণা।", "No organisation ever asks for your OTP, PIN or password. Asking for it means fraud."],
      re: /(ওটিপি|otp|পিন|\bpin\b|পাসওয়ার্ড|password|ভেরিফিকেশন কোড|verification code|যাচাই কোড|৬ সংখ্যার|6 digit|six.digit|ছয় সংখ্যার|কোডটি|কোড টি|the code)/i },
    { id: "wrong", w: 30, t: ["‘ভুল করে টাকা চলে গেছে’ কৌশল", "‘Money sent by mistake’ trick"], d: ["আগে নিজের ব্যালেন্স দেখুন। ফেরত দিতে হলে হেল্পলাইনের মাধ্যমে দিন, সরাসরি নয়।", "Check your own balance first. If you must return it, do it through the helpline, not directly."], re: /(ভুল করে|ভুলবশত|ভুলে .*টাকা|by mistake|wrong number|ফেরত দিন|ফেরত পাঠান|return (it|the money))/i },
    { id: "pay", w: 25, t: ["আগে টাকা পাঠাতে বলা", "Asks you to pay first"], d: ["পুরস্কার, চাকরি বা ডেলিভারির জন্য আগে টাকা চাওয়া প্রতারণার সবচেয়ে সাধারণ লক্ষণ।", "Asking for money upfront for a prize, job or delivery is the most common sign of fraud."], re: /(টাকা পাঠান|টাকা দিন|send money|send tk|ফি\b|চার্জ|ট্যাক্স|রেজিস্ট্রেশন ফি|জামানত|ডেলিভারি চার্জ|processing fee|\bfee\b|\btax\b|delivery charge|cash ?in করুন)/i },
    { id: "lure", w: 20, t: ["লোভনীয় প্রলোভন", "Tempting lure"], d: ["অপ্রত্যাশিত পুরস্কার, লটারি বা ক্যাশব্যাক সাধারণত ফাঁদ।", "Unexpected prizes, lotteries or cashback are usually traps."], re: /(লটারি|পুরস্কার|জিতেছেন|বিজয়ী|অভিনন্দন|ক্যাশব্যাক|বোনাস|ফ্রি|উপহার|লাখ টাকা|lottery|prize|you (have )?won|winner|congratulations|cashback|bonus|\bfree\b|gift|reward|jackpot)/i },
    { id: "urgent", w: 15, t: ["তাড়াহুড়া বা চাপ সৃষ্টি", "Urgency or pressure"], d: ["‘এখনই না করলে…’ — চিন্তা করার সময় না দেওয়াই প্রতারকের কৌশল।", "‘Do it now or else…’ — denying you time to think is a scammer's tactic."], re: /(এখনই|জরুরি|দ্রুত|২৪ ঘণ্টা|24 hours|আজই|শেষ সুযোগ|সময় শেষ|immediately|urgent|asap|right now|within \d+ (hours|minutes)|last chance|expire)/i },
    { id: "threat", w: 20, t: ["ভয় দেখানো বা হুমকি", "Fear or threats"], d: ["অ্যাকাউন্ট বন্ধ, মামলা বা গ্রেপ্তারের ভয় দেখিয়ে কাজ করানো হয়।", "They use fear of account closure, legal cases or arrest to make you act."], re: /(বন্ধ হয়ে যাবে|বন্ধ করা হবে|ব্লক|স্থগিত|মামলা|গ্রেপ্তার|গ্রেফতার|জরিমানা|আইনি ব্যবস্থা|suspend|blocked|deactivat|arrest|legal action|warrant|\bfine\b|ছবি ফাঁস|ভিডিও ফাঁস|ভাইরাল করে দেব|leak your)/i },
    { id: "imp", w: 15, t: ["প্রতিষ্ঠানের পরিচয় দাবি", "Claims to be an organisation"], d: ["‘হেড অফিস’, ‘কাস্টমার কেয়ার’ বা ‘পুলিশ’ পরিচয় — নম্বর নকল করেও এমন বলা হয়।", "‘Head office’, ‘customer care’ or ‘police’ — scammers say this even from faked numbers."], re: /(হেড অফিস|কাস্টমার কেয়ার|কাস্টমার সার্ভিস|বিকাশ অফিস|অফিস থেকে|ব্যাংক থেকে|থানা থেকে|ম্যানেজার|অফিসার|head office|customer care|support team|admin|bkash agent|police station)/i },
    { id: "secret", w: 20, t: ["গোপন রাখতে বলা", "Asks you to keep it secret"], d: ["‘কাউকে বলবেন না’ — আপনাকে একা করে ফেলাই উদ্দেশ্য। পরিবারকে জানান।", "‘Don't tell anyone’ — the aim is to isolate you. Tell your family."], re: /(কাউকে বলবেন না|কাউকে বলো না|কাউকে বলিস না|গোপন রাখুন|গোপন রাখবেন|don'?t tell|keep (it )?secret)/i },
    { id: "job", w: 20, t: ["সহজ আয়ের প্রস্তাব", "Easy-money offer"], d: ["অল্প কাজে বেশি আয় বা ঘরে বসে আয় প্রায় সবসময়ই প্রতারণা।", "Big money for little work or ‘earn from home’ is almost always a scam."], re: /(ঘরে বসে|দৈনিক আয়|প্রতিদিন আয়|মাসে আয়|অনলাইন আয়|টাস্ক|লাইক দিন|রেফার|কমিশন|daily income|earn|work from home|part ?time job|task)/i },
    { id: "family", w: 15, t: ["আত্মীয়ের বিপদের গল্প", "‘Relative in trouble’ story"], d: ["কল কেটে পরিচিত পুরোনো নম্বরে নিজে ফোন করে নিশ্চিত হোন।", "Hang up and call their known old number yourself to confirm."], re: /(বিপদে আছি|দুর্ঘটনা|হাসপাতালে|এক্সিডেন্ট|accident|hospital|আটকে আছি|in trouble)/i },
    { id: "kyc", w: 15, t: ["তথ্য হালনাগাদের অজুহাত", "‘Update your details’ excuse"], d: ["এনআইডি, কেওয়াইসি বা ‘তথ্য আপডেট’-এর নামে তথ্য নেওয়া হয়।", "They collect data in the name of NID, KYC or ‘information update’."], re: /(এনআইডি|পরিচয়পত্র|কেওয়াইসি|\bkyc\b|তথ্য হালনাগাদ|তথ্য আপডেট|update your|verify your|অ্যাকাউন্ট যাচাই)/i },
    { id: "apk", w: 30, t: ["অ্যাপ ইনস্টল বা স্ক্রিন শেয়ার করতে বলা", "Asks you to install an app or share your screen"], d: ["অচেনা লিংকের অ্যাপ বা স্ক্রিন শেয়ার অ্যাপ দিয়ে ফোনের নিয়ন্ত্রণ নিয়ে নেওয়া হয়।", "Apps from unknown links or screen-sharing apps let them take control of your phone."], re: /(\.apk|অ্যাপ (ডাউনলোড|ইনস্টল)|install|anydesk|teamviewer|quick ?support|স্ক্রিন শেয়ার|screen share)/i },
    { id: "call", w: 5, t: ["অন্য নম্বরে যোগাযোগ করতে বলা", "Asks you to contact another number"], d: ["সমস্যা জানাতে সবসময় অফিসিয়াল হেল্পলাইনে নিজে কল করুন।", "To report a problem, always call the official helpline yourself."], re: /(0|০)(1|১)[3-9৩-৯][0-9০-৯]{8}/ },
    { id: "brand", w: 10, t: ["পরিচিত প্রতিষ্ঠানের নাম ব্যবহার", "Uses a well-known organisation's name"], d: ["বিকাশ, নগদ বা ব্যাংকের নাম দেখেই বিশ্বাস করবেন না — নিজে অফিসিয়াল অ্যাপ বা হেল্পলাইনে যাচাই করুন।", "Don't trust a message just because it says bKash, Nagad or a bank — verify in the official app or helpline yourself."], re: /(বিকাশ|নগদ|রকেট|ব্যাংক|গ্রাহক|bkash|nagad|rocket|bank|dear customer)/i }
  ];
  const tx = a => (EN() ? a[1] : a[0]);
  function scanMsg(text) {
    const t = String(text || "");
    if (!t.trim()) return null;
    const F = []; let score = 0; const hits = []; let codeHit = false;
    for (const r of MSG_RULES) {
      const m = t.match(r.re);
      if (m) { score += r.w; F.push({ sev: r.w >= 25 ? "high" : "mid", t: tx(r.t), d: tx(r.d) }); hits.push(m[0]); if (r.id === "code") codeHit = true; }
    }
    const codeAsked = codeHit && /(বলুন|বলেন|দিন|দেন|পাঠান|পাঠাও|পাঠা|জানান|শেয়ার|share|send|tell|provide|enter|দিয়ে দিন)/i.test(t);
    if (codeAsked) score = Math.max(score, 90);
    const urls = (t.match(/(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|xyz|top|click|info|bd|link|online|site|live|ly|me|io|co)(\/[^\s<>"']*)?)/gi) || []).slice(0, 5);
    const linkRes = urls.map(u => ({ u, r: inspectUrl(u) })).filter(x => x.r);
    if (urls.length) {
      score += 10;
      const worst = linkRes.reduce((a, b) => (b.r.score > (a ? a.r.score : -1) ? b : a), null);
      if (worst && worst.r.score >= 40) { score = Math.max(score, worst.r.score); F.push({ sev: "high", t: L("মেসেজের লিংকটি ঝুঁকিপূর্ণ", "The link in the message is dangerous"), d: `“${worst.u}” — ${worst.r.F[0] ? worst.r.F[0].t : ""}` }); }
      else F.push({ sev: "mid", t: L("মেসেজে লিংক আছে", "The message contains a link"), d: L("অচেনা উৎসের লিংকে চাপ দেবেন না। ‘লিংক পরীক্ষক’ দিয়ে যাচাই করুন।", "Don't tap links from unknown sources. Check it with the ‘Link checker’.") });
      hits.push(...urls);
    }
    score = Math.min(100, score);
    if (!F.length) F.push({ sev: "ok", t: L("পরিচিত প্রতারণার লক্ষণ পাওয়া যায়নি", "No known scam signs found"), d: L("তবুও সতর্ক থাকুন — নতুন ধরনের প্রতারণা সব সময় ধরা যায় না।", "Stay careful anyway — new kinds of scams can't always be detected.") });
    return { score, lv: level(score), F, hits, codeAsked, links: linkRes };
  }

  root.CT_SCAN = { inspectUrl, scanName, scanFile, scanMsg, toEnDigits };
})(typeof window !== "undefined" ? window : globalThis);
