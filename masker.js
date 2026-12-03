/* সাইবারতরী — screenshot privacy masker.
   The picture is opened and edited only inside the browser (canvas). It is never uploaded.
   Saving creates a fresh PNG, so hidden photo data (location, phone model) is removed too. */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  let cv, ctx, base = null, hist = [], mode = "pixel", drag = null, orig = null, fileName = "screenshot";
  const toastMsg = m => (window.ctToast ? window.ctToast(m) : alert(m));

  function init() {
    cv = $("#mkCanvas"); if (!cv) return;
    ctx = cv.getContext("2d", { willReadFrequently: true });
    $("#mkFile").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; if (f) load(f); e.target.value = ""; });
    $("#mkModes").addEventListener("click", e => { const b = e.target.closest("[data-mk]"); if (!b) return; mode = b.dataset.mk; document.querySelectorAll("#mkModes [data-mk]").forEach(x => x.classList.toggle("on", x === b)); });
    $("#mkUndo").onclick = () => { if (hist.length > 1) { hist.pop(); base = hist[hist.length - 1]; ctx.putImageData(base, 0, 0); } };
    $("#mkReset").onclick = () => { if (orig) { ctx.putImageData(orig, 0, 0); base = orig; hist = [orig]; } };
    $("#mkSave").onclick = save;
    $("#mkShare").onclick = share;
    $("#mkNew").onclick = () => $("#mkFile").click();
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", () => { drag = null; if (base) ctx.putImageData(base, 0, 0); });
  }

  function load(file) {
    if (!/^image\//.test(file.type)) { toastMsg("শুধু ছবি (স্ক্রিনশট) বেছে নিন"); return; }
    fileName = (file.name || "screenshot").replace(/\.[^.]+$/, "");
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const max = 2400, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      orig = base = ctx.getImageData(0, 0, cv.width, cv.height); hist = [base];
      $("#mkTools").hidden = false; $("#mkPick").hidden = true;
      cv.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    img.onerror = () => { URL.revokeObjectURL(url); toastMsg("ছবিটি খোলা যায়নি"); };
    img.src = url;
  }

  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
  function down(e) { if (!base) return; cv.setPointerCapture(e.pointerId); drag = { a: pt(e), b: pt(e) }; e.preventDefault(); }
  function move(e) {
    if (!drag) return; drag.b = pt(e);
    ctx.putImageData(base, 0, 0);
    const r = rect();
    ctx.save(); ctx.fillStyle = "rgba(214,54,43,.18)"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.lineWidth = Math.max(2, cv.width / 300); ctx.setLineDash([10, 6]); ctx.strokeStyle = "#d6362b"; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.restore();
  }
  function up() {
    if (!drag) return; const r = rect(); drag = null;
    ctx.putImageData(base, 0, 0);
    if (r.w < 6 || r.h < 6) return;
    apply(r);
    base = ctx.getImageData(0, 0, cv.width, cv.height);
    hist.push(base); if (hist.length > 20) hist.splice(1, 1);
  }
  function rect() {
    const x = Math.max(0, Math.min(drag.a.x, drag.b.x)), y = Math.max(0, Math.min(drag.a.y, drag.b.y));
    const x2 = Math.min(cv.width, Math.max(drag.a.x, drag.b.x)), y2 = Math.min(cv.height, Math.max(drag.a.y, drag.b.y));
    return { x: Math.round(x), y: Math.round(y), w: Math.round(x2 - x), h: Math.round(y2 - y) };
  }
  function pixelate(r, blk) {
    const t = document.createElement("canvas"); t.width = Math.max(1, Math.ceil(r.w / blk)); t.height = Math.max(1, Math.ceil(r.h / blk));
    const tc = t.getContext("2d"); tc.imageSmoothingEnabled = true; tc.drawImage(cv, r.x, r.y, r.w, r.h, 0, 0, t.width, t.height);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(t, 0, 0, t.width, t.height, r.x, r.y, r.w, r.h); ctx.restore();
  }
  function apply(r) {
    const blk = Math.max(10, Math.round(Math.max(cv.width, cv.height) / 55));
    if (mode === "black") { ctx.fillStyle = "#000"; ctx.fillRect(r.x, r.y, r.w, r.h); return; }
    if (mode === "pixel") { pixelate(r, blk); return; }
    // blur: pixelate first (so the text cannot be recovered), then soften
    pixelate(r, Math.round(blk * 0.7));
    if ("filter" in ctx) {
      const t = document.createElement("canvas"); t.width = cv.width; t.height = cv.height; t.getContext("2d").drawImage(cv, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); ctx.filter = `blur(${blk}px)`; ctx.drawImage(t, 0, 0); ctx.restore();
    }
  }
  const blob = () => new Promise(ok => cv.toBlob(ok, "image/png"));
  async function save() {
    if (!base) return;
    const b = await blob(), a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = fileName.replace(/[^\w\-]+/g, "_") + "-masked.png";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toastMsg("ঢাকা ছবিটি ডাউনলোড হয়েছে");
  }
  async function share() {
    if (!base) return;
    try {
      const f = new File([await blob()], "screenshot.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });
      else { toastMsg("এই ফোনে সরাসরি শেয়ার হয় না — ‘ডাউনলোড করুন’ চাপুন"); }
    } catch (e) { /* user closed the share sheet */ }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
