/* সাইবারতরী — on-device scanners (link, file, message).
   Everything here runs inside the visitor's browser. Nothing is fetched or sent anywhere:
   links are only read as text (never opened), files are only read locally. */
(function (root) {
  "use strict";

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
    score >= 70 ? { k: "high", t: "অত্যন্ত ঝুঁকিপূর্ণ" } :
    score >= 40 ? { k: "high", t: "উচ্চ ঝুঁকি" } :
    score >= 15 ? { k: "mid", t: "মাঝারি ঝুঁকি" } :
                  { k: "low", t: "কম ঝুঁকি" };

  /* ---------- official domains of commonly impersonated brands ---------- */
  const BRANDS = [
    { k: ["bkash"], n: "বিকাশ", d: ["bkash.com"] },
    { k: ["nagad"], n: "নগদ", d: ["nagad.com.bd"] },
    { k: ["rocket", "dbbl", "dutchbangla"], n: "রকেট / ডাচ-বাংলা ব্যাংক", d: ["dutchbanglabank.com"] },
    { k: ["upay"], n: "উপায়", d: ["upaybd.com"] },
    { k: ["facebook", "fb"], n: "ফেসবুক", d: ["facebook.com", "fb.com", "fb.me", "facebook.net", "fbcdn.net"] },
    { k: ["meta"], n: "মেটা", d: ["meta.com", "facebook.com"] },
    { k: ["messenger"], n: "মেসেঞ্জার", d: ["messenger.com", "facebook.com"] },
    { k: ["instagram", "insta"], n: "ইনস্টাগ্রাম", d: ["instagram.com"] },
    { k: ["whatsapp", "whatsap"], n: "হোয়াটসঅ্যাপ", d: ["whatsapp.com", "wa.me"] },
    { k: ["google", "gmail"], n: "গুগল", d: ["google.com", "gmail.com", "google.com.bd", "goo.gl", "youtube.com"] },
    { k: ["youtube"], n: "ইউটিউব", d: ["youtube.com", "youtu.be"] },
    { k: ["grameenphone", "mygp"], n: "গ্রামীণফোন", d: ["grameenphone.com"] },
    { k: ["robi"], n: "রবি", d: ["robi.com.bd"] },
    { k: ["banglalink"], n: "বাংলালিংক", d: ["banglalink.net"] },
    { k: ["teletalk"], n: "টেলিটক", d: ["teletalk.com.bd"] },
    { k: ["daraz"], n: "দারাজ", d: ["daraz.com.bd", "daraz.com"] },
    { k: ["sonalibank", "sonali"], n: "সোনালী ব্যাংক", d: ["sonalibank.com.bd"] },
    { k: ["bracbank"], n: "ব্র্যাক ব্যাংক", d: ["bracbank.com"] },
    { k: ["bangladeshbank"], n: "বাংলাদেশ ব্যাংক", d: ["bb.org.bd"] },
    { k: ["police"], n: "বাংলাদেশ পুলিশ", d: ["police.gov.bd"] },
    { k: ["btrc"], n: "বিটিআরসি", d: ["btrc.gov.bd"] },
    { k: ["paypal"], n: "পেপ্যাল", d: ["paypal.com"] },
    { k: ["microsoft", "outlook"], n: "মাইক্রোসফট", d: ["microsoft.com", "live.com", "outlook.com", "office.com"] }
  ];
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
    if (/\s/.test(raw.replace(/^\s+|\s+$/g, ""))) add(10, "mid", "লিংকে ফাঁকা জায়গা আছে", "আসল ওয়েব ঠিকানায় সাধারণত ফাঁকা জায়গা থাকে না।");
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : "http://" + raw;
    const scheme = withScheme.split(":")[0].toLowerCase();
    if (["javascript", "data", "vbscript", "file", "intent"].includes(scheme))
      return { score: 100, lv: level(100), F: [{ sev: "high", t: "এটি সাধারণ ওয়েব লিংক নয়", d: "এই ধরনের লিংক ফোনে কোড চালাতে বা অ্যাপ খুলতে পারে। কখনো চাপ দেবেন না।" }], host: "", reg: "" };
    // raw host text before the browser converts it (to catch look-alike letters)
    const afterScheme = withScheme.replace(/^[a-z][a-z0-9+.-]*:\/*/i, "");
    const authority = afterScheme.split(/[\/?#]/)[0];
    const rawHost = authority.includes("@") ? authority.slice(authority.lastIndexOf("@") + 1) : authority;
    let u;
    try { u = new URL(withScheme); } catch (e) { return { score: 0, lv: { k: "idle", t: "সঠিক লিংক নয়" }, F: [{ sev: "mid", t: "লিংকটি পড়া যায়নি", d: "পুরো লিংকটি কপি করে আবার পেস্ট করুন।" }], host: "", reg: "" }; }
    const host = u.hostname.replace(/\.$/, "").toLowerCase();
    const reg = registered(host);
    const full = (host + u.pathname + u.search + u.hash).toLowerCase();

    // @ trick
    if (authority.includes("@")) {
      const fake = authority.slice(0, authority.lastIndexOf("@"));
      add(60, "high", "‘@’ চিহ্নের কৌশল", `লিংকের শুরুতে “${fake}” দেখালেও আসলে এটি নিয়ে যাবে “${host}”-এ। ‘@’-এর আগের অংশ শুধু ধোঁকা।`);
    }
    // look-alike characters / punycode
    const nonAscii = [...rawHost].filter(ch => ch.charCodeAt(0) > 127);
    if (nonAscii.length) add(60, "high", "দেখতে একই রকম ভিন্ন অক্ষর", `ঠিকানায় ইংরেজি নয় এমন অক্ষর আছে (${[...new Set(nonAscii)].join(" ")})। চেনা নামের মতো দেখালেও এটি সম্পূর্ণ আলাদা ওয়েবসাইট।`);
    else if (host.split(".").some(l => l.startsWith("xn--"))) add(55, "high", "ছদ্মবেশী অক্ষরে লেখা ঠিকানা (পানিকোড)", "‘xn--’ দিয়ে শুরু ঠিকানা মানে এতে দেখতে-একই ভিন্ন ভাষার অক্ষর আছে। প্রতারকেরা এভাবে আসল নাম নকল করে।");
    // IP address
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || /^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host))
      add(45, "high", "নামের বদলে সংখ্যার ঠিকানা (আইপি)", "আসল প্রতিষ্ঠান কখনো সংখ্যা দিয়ে তৈরি ঠিকানা পাঠায় না।");
    // port
    if (u.port && !["80", "443"].includes(u.port)) add(15, "mid", "অস্বাভাবিক পোর্ট নম্বর", `ঠিকানায় “:${u.port}” আছে — সাধারণ ওয়েবসাইটে এটি থাকে না।`);
    // brands
    const labels = host.split(".");
    const tokens = host.split(/[.\-_]/);
    const regName = reg.split(".")[0];
    let officialOf = null;
    for (const b of BRANDS) {
      if (isOfficial(host, b.d)) { if (!officialOf) officialOf = b; continue; }
      const hit = b.k.some(k => k.length >= 5 ? full.includes(k) : tokens.includes(k));
      const leetHit = b.k.find(k => k.length >= 5 && !full.includes(k) && deLeet(full).includes(k));
      if (b.d.some(d => (host + ".").includes(d + ".") && !host.endsWith(d))) {
        add(60, "high", "ভুয়া সাবডোমেইন কৌশল", `ঠিকানার শুরুতে “${b.d.find(d => host.includes(d + "."))}” লেখা থাকলেও আসল ওয়েবসাইট হলো “${reg}”। ${b.n}-এর আসল ঠিকানা নয়।`);
      } else if (leetHit) {
        add(60, "high", `${b.n}-এর নামের নকল বানান`, `“${reg}” — অক্ষরের বদলে সংখ্যা বা মিল-থাকা অক্ষর দিয়ে ${b.n}-এর নাম নকল করা হয়েছে। অফিসিয়াল ঠিকানা ${b.d[0]}।`);
      } else if (hit) {
        add(45, "high", `${b.n}-এর নাম ব্যবহার করা ভুয়া ঠিকানা`, `লিংকে “${b.n}”-এর নাম আছে, কিন্তু আসল ওয়েবসাইট “${reg}” — ${b.n}-এর অফিসিয়াল ঠিকানা ${b.d[0]}।`);
      } else {
        const cand = deLeet(regName);
        const near = b.k.find(k => k.length >= 5 && cand !== k && (lev(cand, k) <= (k.length >= 8 ? 2 : 1) || cand.replace(/-/g, "") === k));
        if (near || b.k.some(k => k.length >= 5 && deLeet(regName) === k && regName !== k))
          add(55, "high", `${b.n}-এর নামের নকল বানান`, `“${reg}” দেখতে ${b.n}-এর মতো, কিন্তু বানান আলাদা। অফিসিয়াল ঠিকানা ${b.d[0]}।`);
      }
    }
    // shorteners
    if (SHORTENERS.includes(host) || SHORTENERS.includes(reg)) add(25, "mid", "ছোট করা লিংক", "আসল গন্তব্য লুকানো থাকে। অচেনা কেউ পাঠালে চাপ দেবেন না।");
    // TLD
    const tld = labels[labels.length - 1];
    if (BAD_TLD.includes(tld)) add(25, "mid", `ঝুঁকিপূর্ণ ডোমেইন শেষাংশ (.${tld})`, "এই ধরনের সস্তা ডোমেইন প্রতারণায় বেশি ব্যবহার হয়।");
    // keywords
    const kw = KEYWORDS.filter(k => new RegExp("(^|[^a-z])" + k.replace(/-/g, "\\-") + "([^a-z]|$)").test(full));
    if (kw.length) add(Math.min(30, 10 + kw.length * 6), "mid", "সন্দেহজনক শব্দ", `লিংকে আছে: ${kw.join(", ")} — প্রতারণার লিংকে এ ধরনের শব্দ বেশি থাকে।`);
    // dangerous download
    const fname = decodeURIComponent(u.pathname.split("/").pop() || "");
    if (fname.includes(".")) {
      const fr = scanName(fname);
      if (fr && fr.score >= 40) add(50, "high", "লিংকটি একটি ঝুঁকিপূর্ণ ফাইল নামায়", `ফাইলের নাম “${fname}”। ${fr.F[0].d}`);
    }
    // structure
    if (labels.length >= 5) add(10, "mid", "অনেকগুলো অংশে ভাগ করা ঠিকানা", "অতিরিক্ত লম্বা ঠিকানা দিয়ে আসল নাম আড়াল করা হতে পারে।");
    if (!reg.startsWith("xn--") && (reg.match(/-/g) || []).length >= 2) add(10, "mid", "নামে একাধিক হাইফেন (-)", "যেমন ‘secure-bkash-login’ — প্রতারণার ঠিকানায় এটি বেশি দেখা যায়।");
    if (raw.length > 120) add(5, "low", "খুব লম্বা লিংক", "");
    if (u.protocol === "http:" && /^[a-z]+:/i.test(raw)) add(10, "mid", "নিরাপদ সংযোগ নয় (http)", "তথ্য এনক্রিপ্ট হয় না। তবে মনে রাখবেন, ‘https’ বা তালা চিহ্ন থাকলেই কোনো সাইট নিরাপদ হয় না।");

    if (officialOf && !F.some(f => f.sev === "high")) {
      F.unshift({ sev: "ok", t: `${officialOf.n}-এর অফিসিয়াল ঠিকানার সাথে মেলে`, d: `মূল ঠিকানা “${reg}”। তবু লগইন করতে হলে লিংক থেকে নয়, সরাসরি অফিসিয়াল অ্যাপ থেকে ঢুকুন।` });
      score = Math.min(score, 10);
    }
    if (!F.length) F.push({ sev: "ok", t: "পরিচিত কোনো ঝুঁকির লক্ষণ পাওয়া যায়নি", d: `মূল ঠিকানা “${reg}”। তবে এই পরীক্ষা সব প্রতারণা ধরতে পারে না — অচেনা উৎসের লিংকে কখনো পাসওয়ার্ড, পিন বা কার্ডের তথ্য দেবেন না।` });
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
    if (/[‪-‮⁦-⁩‎‏]/.test(n)) add(80, "high", "নামের ভেতরে উল্টো লেখার লুকানো চিহ্ন", "ফাইলের আসল ধরন লুকাতে নামের অক্ষর উল্টো দেখানো হয়েছে — নিশ্চিত প্রতারণার কৌশল।");
    const clean = n.replace(/[‪-‮⁦-⁩‎‏]/g, "").toLowerCase();
    const parts = clean.split(".").map(p => p.trim());
    const ext = parts.length > 1 ? parts[parts.length - 1] : "";
    const prev = parts.length > 2 ? parts[parts.length - 2] : "";
    if (/\s{3,}\.[a-z0-9]+$/.test(clean)) add(40, "high", "নামের শেষে অনেক ফাঁকা জায়গা", "আসল ধরন (শেষ অংশ) চোখের আড়ালে রাখতে এই কৌশল ব্যবহার হয়।");
    if (DANGER_EXT.includes(ext) && DOC_EXT.includes(prev)) add(90, "high", `দ্বৈত এক্সটেনশন: .${prev}.${ext}`, `দেখতে ‘.${prev}’ ফাইলের মতো, কিন্তু আসলে এটি ‘.${ext}’ — চালানোর মতো ক্ষতিকর প্রোগ্রাম।`);
    else if (["apk", "xapk", "apks", "apkm"].includes(ext)) add(70, "high", "এটি একটি অ্যান্ড্রয়েড অ্যাপ (এপিকে)", "প্লে স্টোরের বাইরের অ্যাপ আপনার এসএমএস ও ওটিপি পড়ে বিকাশ-ব্যাংকের টাকা চুরি করতে পারে। মেসেজ বা লিংকে পাওয়া অ্যাপ কখনো ইনস্টল করবেন না।");
    else if (DANGER_EXT.includes(ext)) add(70, "high", `চালানো যায় এমন ফাইল (.${ext})`, "খুললেই ফোন বা কম্পিউটারে প্রোগ্রাম চলতে পারে। অচেনা উৎসের হলে খুলবেন না।");
    else if (MACRO_EXT.includes(ext)) add(45, "high", `ম্যাক্রোসহ অফিস ফাইল (.${ext})`, "এতে লুকানো প্রোগ্রাম (ম্যাক্রো) থাকতে পারে। খুললেও ‘এনাবল কনটেন্ট’ চাপবেন না।");
    else if (ARCHIVE_EXT.includes(ext)) add(25, "mid", `সংকুচিত ফাইল (.${ext})`, "ভেতরে ক্ষতিকর ফাইল লুকানো থাকতে পারে। অচেনা কেউ পাঠালে খুলবেন না।");
    else if (!ext) add(10, "mid", "ফাইলের ধরন বোঝা যাচ্ছে না", "নামের শেষে কোনো এক্সটেনশন নেই।");
    if (score && /(bkash|nagad|rocket|bank|update|install|setup|free|bonus|offer|wifi|mb|vpn|প্রণোদনা|বিকাশ|নগদ)/i.test(clean))
      add(15, "high", "বিশ্বস্ত নাম বা লোভনীয় শব্দ ব্যবহার", "‘বিকাশ আপডেট’, ‘ফ্রি এমবি’ ধরনের নামে ভুয়া অ্যাপ ছড়ানো হয়।");
    if (!score) F.push({ sev: "ok", t: `সাধারণ ফাইলের ধরন${ext ? " (." + ext + ")" : ""}`, d: "নাম দেখে বড় ঝুঁকি দেখা যাচ্ছে না। তবে নাম বদলে ক্ষতিকর ফাইলও পাঠানো যায় — নিচে ফাইল বেছে নিয়ে ভেতরটাও পরীক্ষা করুন।" });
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
    if (hex.startsWith("4d5a")) real = { t: "উইন্ডোজ প্রোগ্রাম (exe)", bad: true };
    else if (hex.startsWith("7f454c46")) real = { t: "লিনাক্স/অ্যান্ড্রয়েড প্রোগ্রাম", bad: true };
    else if (hex.startsWith("504b0304")) {
      if (tail.includes("AndroidManifest.xml") || tail.includes("classes.dex")) real = { t: "অ্যান্ড্রয়েড অ্যাপ (এপিকে)", bad: true, apk: true };
      else if (tail.includes("word/")) real = { t: "ওয়ার্ড ফাইল", bad: false };
      else if (tail.includes("xl/")) real = { t: "এক্সেল ফাইল", bad: false };
      else if (tail.includes("ppt/")) real = { t: "পাওয়ারপয়েন্ট ফাইল", bad: false };
      else real = { t: "জিপ (সংকুচিত) ফাইল", bad: false, zip: true };
    }
    else if (hex.startsWith("25504446")) real = { t: "পিডিএফ", bad: false };
    else if (hex.startsWith("ffd8ff")) real = { t: "জেপিজি ছবি", bad: false };
    else if (hex.startsWith("89504e47")) real = { t: "পিএনজি ছবি", bad: false };
    else if (hex.startsWith("52617221")) real = { t: "রার (সংকুচিত) ফাইল", bad: false, zip: true };
    else if (hex.startsWith("377abcaf")) real = { t: "৭জিপ (সংকুচিত) ফাইল", bad: false, zip: true };
    const add = (w, sev, t, d) => { r.score = Math.min(100, r.score + w); r.F.unshift({ sev, t, d }); };
    if (real) {
      const looksDoc = DOC_EXT.includes(r.ext) || !r.ext;
      if (real.bad && looksDoc) add(95, "high", "ফাইলের আসল ধরন লুকানো!", `নাম দেখে ${r.ext ? "‘." + r.ext + "’" : "সাধারণ"} ফাইল মনে হলেও ভেতরে আসলে ${real.t}। এটি প্রায় নিশ্চিতভাবে ক্ষতিকর।`);
      else if (real.apk && !["apk", "xapk", "apks", "apkm"].includes(r.ext)) add(80, "high", "ভেতরে অ্যান্ড্রয়েড অ্যাপ লুকানো", "নাম বদলে অ্যাপ পাঠানো হয়েছে। ইনস্টল করবেন না।");
      r.F.push({ sev: real.bad ? "high" : "ok", t: "ফাইলের ভেতরের আসল ধরন: " + real.t, d: "ফাইলের প্রথম কয়েকটি বাইট পড়ে শনাক্ত করা হয়েছে — ফাইলটি কোথাও পাঠানো হয়নি।" });
      if (!real.bad && r.F[0] && r.F[0].sev === "ok") r.score = Math.min(r.score, 5);
    }
    r.size = file.size; r.lv = level(r.score);
    return r;
  }

  /* ---------- 3. message scanner ---------- */
  const MSG_RULES = [
    { id: "code", w: 45, t: "গোপন কোড, পিন বা পাসওয়ার্ড চাওয়া", d: "কোনো প্রতিষ্ঠান কখনো ওটিপি, পিন বা পাসওয়ার্ড চায় না। এটি চাওয়া মানেই প্রতারণা।",
      re: /(ওটিপি|otp|পিন|\bpin\b|পাসওয়ার্ড|password|ভেরিফিকেশন কোড|verification code|যাচাই কোড|৬ সংখ্যার|6 digit|ছয় সংখ্যার|কোডটি|কোড টি|the code)/i },
    { id: "wrong", w: 30, t: "‘ভুল করে টাকা চলে গেছে’ কৌশল", d: "আগে নিজের ব্যালেন্স দেখুন। ফেরত দিতে হলে হেল্পলাইনের মাধ্যমে দিন, সরাসরি নয়।", re: /(ভুল করে|ভুলবশত|ভুলে .*টাকা|by mistake|wrong number|ফেরত দিন|ফেরত পাঠান)/i },
    { id: "pay", w: 25, t: "আগে টাকা পাঠাতে বলা", d: "পুরস্কার, চাকরি বা ডেলিভারির জন্য আগে টাকা চাওয়া প্রতারণার সবচেয়ে সাধারণ লক্ষণ।", re: /(টাকা পাঠান|টাকা দিন|send money|send tk|ফি\b|চার্জ|ট্যাক্স|রেজিস্ট্রেশন ফি|জামানত|ডেলিভারি চার্জ|processing fee|\bfee\b|cash ?in করুন)/i },
    { id: "lure", w: 20, t: "লোভনীয় প্রলোভন", d: "অপ্রত্যাশিত পুরস্কার, লটারি বা ক্যাশব্যাক সাধারণত ফাঁদ।", re: /(লটারি|পুরস্কার|জিতেছেন|বিজয়ী|অভিনন্দন|ক্যাশব্যাক|বোনাস|ফ্রি|উপহার|লাখ টাকা|lottery|prize|you (have )?won|winner|congratulations|cashback|bonus|\bfree\b|gift|reward|jackpot)/i },
    { id: "urgent", w: 15, t: "তাড়াহুড়া বা চাপ সৃষ্টি", d: "‘এখনই না করলে…’ — চিন্তা করার সময় না দেওয়াই প্রতারকের কৌশল।", re: /(এখনই|জরুরি|দ্রুত|২৪ ঘণ্টা|24 hours|আজই|শেষ সুযোগ|সময় শেষ|immediately|urgent|asap|within \d+ (hours|minutes)|last chance|expire)/i },
    { id: "threat", w: 20, t: "ভয় দেখানো বা হুমকি", d: "অ্যাকাউন্ট বন্ধ, মামলা বা গ্রেপ্তারের ভয় দেখিয়ে কাজ করানো হয়।", re: /(বন্ধ হয়ে যাবে|বন্ধ করা হবে|ব্লক|স্থগিত|মামলা|গ্রেপ্তার|গ্রেফতার|জরিমানা|আইনি ব্যবস্থা|suspend|blocked|deactivat|arrest|legal action|\bfine\b|ছবি ফাঁস|ভিডিও ফাঁস|ভাইরাল করে দেব)/i },
    { id: "imp", w: 15, t: "প্রতিষ্ঠানের পরিচয় দাবি", d: "‘হেড অফিস’, ‘কাস্টমার কেয়ার’ বা ‘পুলিশ’ পরিচয় — নম্বর নকল করেও এমন বলা হয়।", re: /(হেড অফিস|কাস্টমার কেয়ার|কাস্টমার সার্ভিস|বিকাশ অফিস|অফিস থেকে|ব্যাংক থেকে|থানা থেকে|ম্যানেজার|অফিসার|head office|customer care|support team|admin|bkash agent)/i },
    { id: "secret", w: 20, t: "গোপন রাখতে বলা", d: "‘কাউকে বলবেন না’ — আপনাকে একা করে ফেলাই উদ্দেশ্য। পরিবারকে জানান।", re: /(কাউকে বলবেন না|কাউকে বলো না|কাউকে বলিস না|গোপন রাখুন|গোপন রাখবেন|don'?t tell|keep (it )?secret)/i },
    { id: "job", w: 20, t: "সহজ আয়ের প্রস্তাব", d: "অল্প কাজে বেশি আয় বা ঘরে বসে আয় প্রায় সবসময়ই প্রতারণা।", re: /(ঘরে বসে|দৈনিক আয়|প্রতিদিন আয়|মাসে আয়|অনলাইন আয়|টাস্ক|লাইক দিন|রেফার|কমিশন|daily income|earn|work from home|part ?time job|task)/i },
    { id: "family", w: 15, t: "আত্মীয়ের বিপদের গল্প", d: "কল কেটে পরিচিত পুরোনো নম্বরে নিজে ফোন করে নিশ্চিত হোন।", re: /(বিপদে আছি|দুর্ঘটনা|হাসপাতালে|এক্সিডেন্ট|accident|hospital|আটকে আছি)/i },
    { id: "kyc", w: 15, t: "তথ্য হালনাগাদের অজুহাত", d: "এনআইডি, কেওয়াইসি বা ‘তথ্য আপডেট’-এর নামে তথ্য নেওয়া হয়।", re: /(এনআইডি|পরিচয়পত্র|কেওয়াইসি|\bkyc\b|তথ্য হালনাগাদ|তথ্য আপডেট|update your|verify your|অ্যাকাউন্ট যাচাই)/i },
    { id: "apk", w: 30, t: "অ্যাপ ইনস্টল বা স্ক্রিন শেয়ার করতে বলা", d: "অচেনা লিংকের অ্যাপ বা স্ক্রিন শেয়ার অ্যাপ দিয়ে ফোনের নিয়ন্ত্রণ নিয়ে নেওয়া হয়।", re: /(\.apk|অ্যাপ (ডাউনলোড|ইনস্টল)|install|anydesk|teamviewer|quick ?support|স্ক্রিন শেয়ার|screen share)/i },
    { id: "call", w: 5, t: "অন্য নম্বরে যোগাযোগ করতে বলা", d: "সমস্যা জানাতে সবসময় অফিসিয়াল হেল্পলাইনে নিজে কল করুন।", re: /(0|০)(1|১)[3-9৩-৯][0-9০-৯]{8}/ },
    { id: "brand", w: 10, t: "পরিচিত প্রতিষ্ঠানের নাম ব্যবহার", d: "বিকাশ, নগদ বা ব্যাংকের নাম দেখেই বিশ্বাস করবেন না — নিজে অফিসিয়াল অ্যাপ বা হেল্পলাইনে যাচাই করুন।", re: /(বিকাশ|নগদ|রকেট|ব্যাংক|গ্রাহক|bkash|nagad|rocket|bank)/i }
  ];
  function scanMsg(text) {
    const t = String(text || "");
    if (!t.trim()) return null;
    const F = []; let score = 0; const hits = [];
    for (const r of MSG_RULES) {
      const m = t.match(r.re);
      if (m) { score += r.w; F.push({ sev: r.w >= 25 ? "high" : "mid", t: r.t, d: r.d }); hits.push(m[0]); }
    }
    const codeAsked = F.some(f => f.t === MSG_RULES[0].t) && /(বলুন|বলেন|দিন|দেন|পাঠান|পাঠাও|পাঠা|জানান|শেয়ার|share|send|tell|provide|enter|দিয়ে দিন)/i.test(t);
    if (codeAsked) score = Math.max(score, 90);
    // links inside the message
    const urls = (t.match(/(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|xyz|top|click|info|bd|link|online|site|live|ly|me|io|co)(\/[^\s<>"']*)?)/gi) || []).slice(0, 5);
    const linkRes = urls.map(u => ({ u, r: inspectUrl(u) })).filter(x => x.r);
    if (urls.length) {
      score += 10;
      const worst = linkRes.reduce((a, b) => (b.r.score > (a ? a.r.score : -1) ? b : a), null);
      if (worst && worst.r.score >= 40) { score = Math.max(score, worst.r.score); F.push({ sev: "high", t: "মেসেজের লিংকটি ঝুঁকিপূর্ণ", d: `“${worst.u}” — ${worst.r.F[0] ? worst.r.F[0].t : ""}` }); }
      else F.push({ sev: "mid", t: "মেসেজে লিংক আছে", d: "অচেনা উৎসের লিংকে চাপ দেবেন না। ‘লিংক পরীক্ষক’ দিয়ে যাচাই করুন।" });
      hits.push(...urls);
    }
    score = Math.min(100, score);
    if (!F.length) F.push({ sev: "ok", t: "পরিচিত প্রতারণার লক্ষণ পাওয়া যায়নি", d: "তবুও সতর্ক থাকুন — নতুন ধরনের প্রতারণা সব সময় ধরা যায় না।" });
    return { score, lv: level(score), F, hits, codeAsked, links: linkRes };
  }

  root.CT_SCAN = { inspectUrl, scanName, scanFile, scanMsg, toEnDigits };
})(typeof window !== "undefined" ? window : globalThis);
