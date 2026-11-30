/* libs2.js — most-frequent-words decks (November 2026 round).
   FrequencyWords (MIT, https://github.com/hermitdave/FrequencyWords) — top 1000 words per
   language from the 2018 OpenSubtitles word-frequency lists (fw-data.js).
   Arabic glosses for all 1000 words per language are hand-written (Instinct, Nov 2026)
   and ship in fw-ar-full.js, lazy-loaded when this page opens. */
(function () {
  "use strict";
  var qs = function (s) { return document.querySelector(s); };

  var FW_ORDER = ["es", "fr", "de", "ru", "zh", "ko", "ja", "tr"];
  var fwLang = "es";
  var fwSize = 100;
  var fwOnlyAr = true;
  var fwQuery = "";
  var fwShown = 60;
  var fwCache = {};
  var fwArLoading = false;

  /* fw-ar-full.js (~160KB, 8000 glosses) is loaded lazily the first time the words
     page opens, so the initial page load stays light on phones. The service worker
     caches it (?v=39) after the first fetch, so later visits work offline. */
  function ensureFwAr(done) {
    if (window.FW_AR_FULL === true) { done(); return; }
    if (fwArLoading) { setTimeout(function () { ensureFwAr(done); }, 150); return; }
    fwArLoading = true;
    var s = document.createElement("script");
    s.src = "fw-ar-full.js?v=39";
    s.onload = function () { done(); };
    s.onerror = function () { window.FW_AR_FULL = true; done(); };
    document.head.appendChild(s);
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function langOf(id) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].id === id) return LANGS[i];
    return LANGS[0];
  }
  function fwData(id) {
    if (fwCache[id]) return fwCache[id];
    var raw = (typeof FW_RAW !== "undefined" && FW_RAW[id]) || "";
    var out = [];
    if (raw) {
      var parts = raw.split(" ");
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], k = p.lastIndexOf(":");
        if (k < 1) continue;
        out.push({ w: p.slice(0, k), c: +p.slice(k + 1), r: out.length + 1 });
      }
    }
    fwCache[id] = out;
    return out;
  }
  function arOf2(id, w) {
    var g = (typeof FW_AR !== "undefined" && FW_AR[id]) || null;
    return (g && g[w]) || "";
  }
  function knownSet(id) {
    if (!db.fwKnown) db.fwKnown = {};
    if (!Array.isArray(db.fwKnown[id])) db.fwKnown[id] = [];
    return db.fwKnown[id];
  }
  function isKnown(id, w) { return knownSet(id).indexOf(w) > -1; }

  function deck() {
    var all = fwData(fwLang).slice(0, fwSize);
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var it = all[i];
      it.ar = arOf2(fwLang, it.w);
      if (fwOnlyAr && !it.ar && !fwQuery) continue;
      if (fwQuery) {
        var q = fwQuery.toLowerCase();
        if (it.w.toLowerCase().indexOf(q) < 0 && (it.ar || "").toLowerCase().indexOf(q) < 0) continue;
      }
      out.push(it);
    }
    return out;
  }

  function cardHTML(it) {
    var known = isKnown(fwLang, it.w);
    return '<div class="fw-card' + (known ? " fw-known" : "") + '" data-w="' + esc(it.w) + '">' +
      '<div class="fw-rank">#' + it.r + '</div>' +
      '<div class="fw-main"><b class="fw-word" dir="auto">' + esc(it.w) + '</b>' +
      (it.ar ? '<small class="fw-ar" dir="rtl">' + esc(it.ar) + '</small>' : '<small class="fw-ar fw-noar">بدون ترجمة بعد</small>') +
      '</div>' +
      '<div class="fw-btns">' +
      '<button class="icon-btn sm fw-spk" title="اسمع الكلمة" data-spk="' + esc(it.w) + '">🔊</button>' +
      '<button class="icon-btn sm fw-ok' + (known ? " on" : "") + '" title="أعرفها" data-ok="' + esc(it.w) + '">' + (known ? "✓" : "＋") + '</button>' +
      '</div></div>';
  }

  function listHTML() {
    var items = deck();
    var shown = items.slice(0, fwShown);
    var kn = knownSet(fwLang).filter(function (w) {
      for (var i = 0; i < items.length; i++) if (items[i].w === w) return true;
      return false;
    }).length;
    var pctv = items.length ? Math.round(kn / items.length * 100) : 0;
    var head = '<div class="fw-prog"><div class="fw-prog-txt"><span>أتقنت ' + kn + ' من ' + items.length + ' كلمة</span><span>' + pctv + '%</span></div>' +
      '<div class="fw-bar"><i style="width:' + pctv + '%"></i></div></div>';
    if (window.FW_AR_FULL !== true) head += '<div class="note" style="margin:6px 0 10px">جارٍ تحميل الترجمات الكاملة…</div>';
    if (!items.length) {
      return head + '<div class="note" style="margin-top:14px">لا توجد كلمات مطابقة. جرّب إيقاف «المترجمة فقط» أو مسح البحث.</div>';
    }
    var more = items.length > fwShown ? '<div class="center-actions" style="margin-top:14px"><button class="btn ghost" id="fwMore">اعرض ' + Math.min(60, items.length - fwShown) + ' كلمة أخرى (' + (items.length - fwShown) + ' متبقية)</button></div>' : '';
    return head + '<div class="fw-grid">' + shown.map(cardHTML).join("") + '</div>' + more;
  }

  function renderList() {
    var host = qs("#fwList");
    if (host) host.innerHTML = listHTML();
  }

  window.fwSetLang = function (l) { fwLang = l; fwQuery = ""; fwShown = 60; window.fwPage(); };
  window.fwSetSize = function (n) { fwSize = +n; fwQuery = ""; fwShown = 60; window.fwPage(); };
  window.fwToggleAr = function () { fwOnlyAr = !fwOnlyAr; fwShown = 60; window.fwPage(); };

  window.fwPage = function () {
    title("أهم ١٠٠٠ كلمة");
    var tabs = '<div class="tabs fw-tabs">' + FW_ORDER.map(function (id) {
      var l = langOf(id);
      return '<button class="tab ' + (fwLang === id ? "active" : "") + '" onclick="fwSetLang(\'' + id + '\')">' + l.flag + ' ' + l.name + '</button>';
    }).join("") + '</div>';
    var sizes = [100, 300, 500, 1000].map(function (n) {
      return '<button class="tab ' + (fwSize === n ? "active" : "") + '" onclick="fwSetSize(' + n + ')">' + n + '</button>';
    }).join("");
    var total = fwData(fwLang).length;
    qs("#content").innerHTML = '<p class="page-intro">الكلمات الأكثر استخداماً في كل لغة، مرتبة حسب تكرارها في الحوارات اليومية — قائمة FrequencyWords مفتوحة المصدر. علّم الكلمات التي تعرفها لمتابعة تقدمك، واسمع نطق أي كلمة بضغطة.</p>' +
      tabs +
      '<div class="panel" style="padding:14px">' +
      '<div class="fw-controls">' +
      '<div class="fw-ctl"><small>حجم القائمة</small><div class="tabs" style="margin:0">' + sizes + '</div></div>' +
      '<div class="fw-ctl"><small>الترجمة</small><div class="tabs" style="margin:0"><button class="tab ' + (fwOnlyAr ? "active" : "") + '" onclick="fwToggleAr()">' + (fwOnlyAr ? "المترجمة فقط ✓" : "كل الكلمات") + '</button></div></div>' +
      '</div>' +
      '<div class="chat-input" style="margin-top:12px"><input id="fwSearch" class="field" dir="auto" placeholder="ابحث عن كلمة أو معنى..." autocomplete="off" value="' + esc(fwQuery) + '"><button class="btn" id="fwClear">مسح</button></div>' +
      '</div>' +
      '<div id="fwList" style="margin-top:14px">' + listHTML() + '</div>' +
      '<div class="note" style="margin-top:18px">المصدر: <b>FrequencyWords</b> برخصة MIT (<a href="https://github.com/hermitdave/FrequencyWords" target="_blank" rel="noopener" style="color:inherit">github.com/hermitdave/FrequencyWords</a>) — قوائم تكرار الكلمات المبنية على ترجمات OpenSubtitles (2018). القائمة المتاحة ' + total + ' كلمة لهذه اللغة. الترجمة العربية مكتوبة يدوياً لجميع الكلمات في القائمة. الدارجة المغربية غير متوفرة في هذه المكتبة، لذلك لا توجد قائمة لها.</div>';

    ensureFwAr(function () { if (qs("#fwList")) renderList(); });

    var inp = qs("#fwSearch");
    if (inp) inp.addEventListener("input", function () { fwQuery = inp.value.trim(); fwShown = 60; renderList(); });
    var clr = qs("#fwClear");
    if (clr) clr.addEventListener("click", function () { fwQuery = ""; if (inp) inp.value = ""; fwShown = 60; renderList(); });

    var host = qs("#fwList");
    if (host) host.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var spk = t.closest("[data-spk]");
      if (spk) { speak(spk.getAttribute("data-spk"), fwLang); return; }
      var ok = t.closest("[data-ok]");
      if (ok) {
        var w = ok.getAttribute("data-ok");
        var list = knownSet(fwLang);
        var i = list.indexOf(w);
        if (i > -1) list.splice(i, 1); else { list.push(w); db.points += 1; }
        if (typeof save === "function") save();
        renderList();
        return;
      }
      var more = t.closest("#fwMore");
      if (more) { fwShown += 60; renderList(); }
    });
  };

  /* ---------- styles ---------- */
  function injectCSS() {
    if (qs("#fwStyle")) return;
    var css = '' +
      '.fw-tabs{flex-wrap:wrap}' +
      '.fw-controls{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end}' +
      '.fw-ctl{display:flex;flex-direction:column;gap:6px}' +
      '.fw-ctl>small{color:var(--muted,#8b93a7);font-size:12px}' +
      '.fw-prog{margin:4px 0 12px}' +
      '.fw-prog-txt{display:flex;justify-content:space-between;font-size:12px;color:var(--muted,#8b93a7);margin-bottom:6px}' +
      '.fw-bar{height:8px;border-radius:99px;background:rgba(128,128,128,.22);overflow:hidden}' +
      '.fw-bar>i{display:block;height:100%;background:linear-gradient(90deg,#e5a13b,#f0c368);border-radius:99px;transition:width .3s}' +
      '.fw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:10px}' +
      '.fw-card{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid rgba(128,128,128,.22);border-radius:14px;background:rgba(128,128,128,.06);min-width:0}' +
      '.fw-card.fw-known{border-color:rgba(37,172,122,.55);background:rgba(37,172,122,.10)}' +
      '.fw-rank{font-size:11px;color:var(--muted,#8b93a7);min-width:34px}' +
      '.fw-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
      '.fw-word{font-size:17px;line-height:1.35;word-break:break-word;overflow-wrap:anywhere}' +
      '.fw-ar{font-size:12px;color:var(--muted,#8b93a7);line-height:1.4;overflow-wrap:anywhere}' +
      '.fw-noar{opacity:.55;font-style:italic}' +
      '.fw-btns{display:flex;gap:6px}' +
      '.fw-ok.on{background:#25ac7a;color:#fff;border-color:#25ac7a}' +
      '.pgs-overlay{position:fixed;inset:0;background:rgba(8,12,24,.55);z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl}' +
      '.pgs-panel{width:100%;max-width:420px;max-height:86vh;overflow:auto;background:var(--card,#fff);color:inherit;border-radius:18px;padding:16px;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:inherit}' +
      'body.dark .pgs-panel{background:#141d33;color:#e9edf7}' +
      '.pgs-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}' +
      '.pgs-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid rgba(128,128,128,.22)}' +
      '.pgs-row b{display:block;font-size:14px}.pgs-row small{display:block;font-size:11.5px;opacity:.72;margin-top:3px;line-height:1.5}' +
      '.pgs-note{margin-top:12px;font-size:11.5px;opacity:.7;text-align:center}' +
      '@media(max-width:520px){.fw-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.fw-word{font-size:15px}}';
    var st = document.createElement("style");
    st.id = "fwStyle";
    st.textContent = css;
    document.head.appendChild(st);
  }


  /* ---------- settings panel ---------- */
  function buildTag() { return (typeof window.PG_BUILD !== "undefined" && window.PG_BUILD) ? window.PG_BUILD : "—"; }
  function closeSettings() {
    var el = qs("#pgSettings");
    if (el) el.remove();
    document.removeEventListener("keydown", escClose);
  }
  function escClose(e) { if (e && e.key === "Escape") closeSettings(); }
  function settingsHTML() {
    var dark = document.body.classList.contains("dark");
    var slow = localStorage.getItem("polyglot-rate") === "slow";
    return '<div class="pgs-head"><b>⚙ الإعدادات</b><button class="icon-btn sm" id="pgsClose" title="إغلاق">✕</button></div>' +
      '<div class="pgs-row"><div><b>الوضع الليلي</b><small>ألوان داكنة مريحة للعين</small></div><button class="btn ' + (dark ? "" : "ghost") + '" id="pgsTheme">' + (dark ? "مفعّل 🌙" : "متوقف ☀️") + '</button></div>' +
      '<div class="pgs-row"><div><b>سرعة النطق</b><small>سرعة قراءة الكلمات والجمل</small></div><button class="btn ' + (slow ? "ghost" : "") + '" id="pgsRate">' + (slow ? "بطيء 🐢" : "عادي 🔊") + '</button></div>' +
      '<div class="pgs-row"><div><b>تثبيت التطبيق</b><small>أندرويد: قائمة ⋮ ← تثبيت التطبيق · آيفون: مشاركة ← إضافة إلى الشاشة الرئيسية</small></div></div>' +
      '<div class="pgs-row"><div><b>التحديثات</b><small>نسخة الموقع: ' + buildTag() + '</small></div><button class="btn ghost" id="pgsUpdate">🔄 تحقق من التحديث</button></div>' +
      '<div class="pgs-note">تقدمك وإعداداتك محفوظة على جهازك فقط.</div>';
  }
  function openSettings() {
    closeSettings();
    var o = document.createElement("div");
    o.id = "pgSettings";
    o.className = "pgs-overlay";
    o.innerHTML = '<div class="pgs-panel" role="dialog" aria-label="الإعدادات">' + settingsHTML() + '</div>';
    document.body.appendChild(o);
    document.addEventListener("keydown", escClose);
    o.addEventListener("click", function (e) {
      var t = e.target;
      if (t === o) { closeSettings(); return; }
      if (!t || !t.id) return;
      var panel = qs(".pgs-panel");
      if (t.id === "pgsClose") { closeSettings(); return; }
      if (t.id === "pgsTheme") { var tb = qs("#themeBtn"); if (tb) tb.click(); if (panel) panel.innerHTML = settingsHTML(); return; }
      if (t.id === "pgsRate") { var rb = qs("#rateBtn"); if (rb) rb.click(); if (panel) panel.innerHTML = settingsHTML(); return; }
      if (t.id === "pgsUpdate") {
        t.disabled = true; t.textContent = "جارٍ التحقق...";
        if (typeof window.pgCheckUpdate !== "function") { t.disabled = false; t.textContent = "🔄 تحقق من التحديث"; if (typeof toast === "function") toast("تعذّر التحقق من التحديث"); return; }
        window.pgCheckUpdate().then(function (r) {
          t.disabled = false; t.textContent = "🔄 تحقق من التحديث";
          if (typeof toast === "function") toast(r === true ? "يوجد تحديث جديد — اضغط زر التحديث في الأسفل" : r === false ? "أنت على أحدث إصدار ✅" : "تعذّر التحقق — تأكد من الاتصال");
        });
      }
    });
  }
  window.pgOpenSettings = openSettings;

  /* ---------- navigation ---------- */
  function activate(btn) {
    document.querySelectorAll(".nav").forEach(function (n) { n.classList.remove("active"); });
    btn.classList.add("active");
    var sb = qs("#sidebar"), bd = qs("#backdrop");
    if (sb) sb.classList.remove("open");
    if (bd) bd.classList.remove("show");
    document.body.classList.remove("menu-open");
  }
  function addNav(icon, label, handler) {
    var nav = qs("aside nav");
    if (!nav) return null;
    var b = document.createElement("button");
    b.className = "nav";
    b.innerHTML = "<i>" + icon + "</i> " + label;
    b.addEventListener("click", function () { activate(b); handler(); });
    nav.appendChild(b);
    return b;
  }
  function boot() {
    injectCSS();
    if (typeof window.fwPage === "function") addNav("🔥", "أهم ١٠٠٠ كلمة", window.fwPage);
    var sb = qs("#settingsBtn");
    if (sb) {
      var clone = sb.cloneNode(true);
      sb.parentNode.replaceChild(clone, sb);
      clone.addEventListener("click", function (e) { e.preventDefault(); openSettings(); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();


/* ---------- feedback widget (FormSubmit, no backend) ---------- */
(function () {
  "use strict";
  // Locked on 2026-11-30 at his request: the form is off, and his Gmail is no longer in the code.
  // To activate: set FEEDBACK_ON to true, put the FormSubmit endpoint back in ENDPOINT
  // (https://formsubmit.co/ajax/<address>), then bump ?v= in index.html and the SW version in sw.js.
  var FEEDBACK_ON = false;
  var ENDPOINT = "";
  var SITE = "Polyglot Academy";
  function css(t) { var s = document.createElement("style"); s.textContent = t; document.head.appendChild(s); }
  css(
    ".fb-launch{position:fixed;left:14px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9000;" +
    "border:0;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;color:#fff;" +
    "padding:10px 14px;border-radius:999px;background:linear-gradient(135deg,#6d5df6,#8b5cf6);" +
    "box-shadow:0 6px 18px rgba(109,93,246,.45);display:flex;align-items:center;gap:6px}" +
    ".fb-launch:active{transform:scale(.96)}" +
    ".fb-ov{position:fixed;inset:0;background:rgba(5,8,20,.66);z-index:9500;display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".fb-card{background:#131a2e;border:1px solid #2a3352;border-radius:16px;width:100%;max-width:420px;padding:20px;direction:rtl;color:#e8ecf8;font-family:inherit}" +
    ".fb-card h3{margin:0 0 4px;font-size:17px}" +
    ".fb-card p{margin:0 0 14px;font-size:13px;color:#9aa4c7;line-height:1.6}" +
    ".fb-card input,.fb-card textarea{width:100%;box-sizing:border-box;background:#0d1322;border:1px solid #2a3352;border-radius:10px;" +
    "color:#e8ecf8;padding:10px 12px;font-size:14px;font-family:inherit;margin-bottom:10px;resize:vertical}" +
    ".fb-card input:focus,.fb-card textarea:focus{outline:none;border-color:#6d5df6}" +
    ".fb-row{display:flex;gap:10px;align-items:center}" +
    ".fb-send{flex:1;border:0;cursor:pointer;font-family:inherit;font-size:14px;font-weight:700;color:#fff;" +
    "padding:11px;border-radius:10px;background:linear-gradient(135deg,#6d5df6,#8b5cf6)}" +
    ".fb-send:disabled{opacity:.55;cursor:default}" +
    ".fb-x{border:1px solid #2a3352;background:transparent;color:#9aa4c7;border-radius:10px;padding:11px 14px;cursor:pointer;font-family:inherit}" +
    ".fb-status{font-size:13px;min-height:18px;margin:6px 0 0;text-align:center}" +
    ".fb-ok{color:#4ade80}.fb-err{color:#f87171}" +
    ".fb-honey{position:absolute;left:-9999px;top:-9999px;opacity:0;height:0;overflow:hidden}"
  );
  function build() {
    if (!FEEDBACK_ON || !ENDPOINT) return; // locked: no button, nothing sent anywhere
    if (document.getElementById("fb-launch")) return;
    var btn = document.createElement("button");
    btn.id = "fb-launch"; btn.className = "fb-launch"; btn.type = "button";
    btn.innerHTML = "💡 رأي أو فكرة";
    btn.addEventListener("click", open);
    document.body.appendChild(btn);
  }
  function open() {
    if (document.getElementById("fb-ov")) return;
    var ov = document.createElement("div");
    ov.id = "fb-ov"; ov.className = "fb-ov";
    ov.innerHTML =
      '<div class="fb-card" role="dialog" aria-label="إرسال رأي أو فكرة">' +
      "<h3>رأيك يهمّنا 💡</h3>" +
      "<p>اكتب اقتراحاً أو فكرة جديدة أو مشكلة لاحظتها، وستصلنا مباشرة.</p>" +
      '<input id="fb-name" type="text" maxlength="60" placeholder="اسمك (اختياري)">' +
      '<input id="fb-mail" type="email" maxlength="80" placeholder="بريدك إن أردت رداً (اختياري)">' +
      '<textarea id="fb-msg" rows="4" maxlength="2000" placeholder="رسالتك…"></textarea>' +
      '<input id="fb-honey" class="fb-honey" type="text" name="_honey" tabindex="-1" autocomplete="off">' +
      '<div class="fb-row"><button id="fb-send" class="fb-send" type="button">إرسال</button>' +
      '<button id="fb-x" class="fb-x" type="button">إغلاق</button></div>' +
      '<div id="fb-status" class="fb-status"></div></div>';
    document.body.appendChild(ov);
    function close() { ov.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector("#fb-x").addEventListener("click", close);
    ov.querySelector("#fb-send").addEventListener("click", function () { send(ov, close); });
    var m = ov.querySelector("#fb-msg"); if (m && m.focus) m.focus();
  }
  function send(ov, close) {
    if (!FEEDBACK_ON || !ENDPOINT) return; // locked
    var status = ov.querySelector("#fb-status");
    var msg = ov.querySelector("#fb-msg").value.trim();
    if (msg.length < 3) { status.className = "fb-status fb-err"; status.textContent = "اكتب رسالة أولاً 🙂"; return; }
    var last = +(localStorage.getItem("fb-last") || 0);
    if (Date.now() - last < 60000) { status.className = "fb-status fb-err"; status.textContent = "أرسلت للتو، انتظر دقيقة من فضلك."; return; }
    var sendBtn = ov.querySelector("#fb-send");
    sendBtn.disabled = true; status.className = "fb-status"; status.textContent = "جارٍ الإرسال…";
    var payload = {
      _subject: "💡 رأي/فكرة — " + SITE,
      _template: "table",
      _captcha: "false",
      "الاسم": ov.querySelector("#fb-name").value.trim() || "بدون اسم",
      "الرسالة": msg,
      "الصفحة": (location.hash || location.pathname) + " | build " + (window.PG_BUILD || "?"),
      "_honey": ov.querySelector("#fb-honey").value
    };
    var mail = ov.querySelector("#fb-mail").value.trim();
    if (mail) { payload["البريد"] = mail; payload._replyto = mail; }
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json().catch(function () { return {}; });
    }).then(function () {
      localStorage.setItem("fb-last", String(Date.now()));
      status.className = "fb-status fb-ok"; status.textContent = "شكراً! وصلتنا رسالتك 🙏";
      setTimeout(close, 2200);
    }).catch(function () {
      sendBtn.disabled = false;
      status.className = "fb-status fb-err"; status.textContent = "تعذّر الإرسال، تحقق من الاتصال وجرّب مجدداً.";
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
