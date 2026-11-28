/* libs1.js — open-source library integrations (November 2026 round).
   pinyin-pro (MIT, https://github.com/zh-lx/pinyin-pro) — Chinese pinyin converter, lazy-loaded ES module (pinyinpro.esm.js).
   wanakana (MIT, https://wanakana.com) — live romaji→kana conversion for Japanese writing practice (wanakana.js).
   ipa-dict (MIT, https://github.com/open-dict-data/ipa-dict) — IPA transcriptions of the lesson vocabulary (ipa-data.js).
   Tatoeba (CC BY 2.0 FR, https://tatoeba.org) — real example sentences with Arabic translations (tatoeba-data.js). */
(function () {
  "use strict";
  var qs = function (s) { return document.querySelector(s); };
  // data files declare const at script top level, which is global across scripts but not on window
  var getIPA = function () { return typeof IPA_DATA !== "undefined" ? IPA_DATA : null; };
  var getTAT = function () { return typeof TATOEBA !== "undefined" ? TATOEBA : null; };
  // escape a string for embedding inside a single-quoted JS argument in a double-quoted HTML attribute
  var esc = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  };

  var toolTab = "py";      // py | kana | ipa
  var pyTone = "mark";     // mark | num
  var kanaMode = "hira";   // hira | kata
  var ipaLang = "es";
  var tatLang = "es";
  var drillI = 0;

  var KANA_DRILL = [
    ["arigatou", "ありがとう", "شكراً"],
    ["konnichiha", "こんにちは", "مرحباً"],
    ["ohayou", "おはよう", "صباح الخير"],
    ["sensei", "せんせい", "معلم"],
    ["gakkou", "がっこう", "مدرسة"],
    ["tabemasu", "たべます", "آكل"],
    ["nomimasu", "のみます", "أشرب"],
    ["sayounara", "さようなら", "إلى اللقاء"]
  ];

  function creditsHTML() {
    return '<div class="note" style="margin-top:18px">مكتبات وبيانات مفتوحة المصدر مستخدمة هنا: ' +
      '<b>pinyin-pro</b> و<b>wanakana</b> و<b>ipa-dict</b> برخصة MIT · ' +
      'الجمل الحقيقية من مشروع <b>Tatoeba</b> برخصة CC BY 2.0 FR ' +
      '(<a href="https://tatoeba.org" target="_blank" rel="noopener" style="color:inherit">tatoeba.org</a>).</div>';
  }

  /* ---------- navigation injection ---------- */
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

  /* ---------- pinyin converter ---------- */
  var ppMod = null;
  window.pyConvert = async function () {
    var inp = qs("#pyIn"), out = qs("#pyOut");
    var t = (inp.value || "").trim();
    if (!t) { out.innerHTML = ""; return; }
    if (!/[\u4e00-\u9fff]/.test(t)) { out.innerHTML = '<div class="note">اكتب نصاً بالأحرف الصينية.</div>'; return; }
    if (!ppMod) {
      out.innerHTML = '<div class="note">جاري تحميل مكتبة البينيين (أول مرة فقط)...</div>';
      try { ppMod = await import("./pinyinpro.esm.js?v=34"); }
      catch (e) { out.innerHTML = '<div class="note">تعذّر تحميل المكتبة. جرّب مرة أخرى وأنت متصل بالإنترنت.</div>'; return; }
    }
    var opts = pyTone === "num" ? { toneType: "num" } : { toneType: "symbol" };
    var py = ppMod.pinyin(t, opts);
    out.innerHTML = '<div class="quiz-box" style="margin-top:14px"><div class="card-foot"><span>البينيين</span>' +
      '<button class="icon-btn sm" title="اسمع النص" onclick="speak(\'' + esc(t) + '\',\'zh\')">🔊</button></div>' +
      '<div class="foreign" dir="ltr" style="font-size:22px;margin-top:10px">' + py + '</div>' +
      '<p class="subtext" dir="auto" style="margin-top:8px">' + t.replace(/</g, "&lt;") + '</p></div>';
  };

  function pinyinTab() {
    return '<div class="quiz-box"><b>🇨🇳 محوّل البينيين</b>' +
      '<p class="subtext" style="margin:10px 0">اكتب أو الصق أي نص صيني وتحصل فوراً على البينيين الصحيح بالنغمات — من مكتبة pinyin-pro، تعمل داخل المتصفح.</p>' +
      '<textarea id="pyIn" class="field write-area" dir="ltr" rows="3" placeholder="你叫什么名字？"></textarea>' +
      '<div class="tabs" style="margin-top:10px">' +
      '<button class="tab ' + (pyTone === "mark" ? "active" : "") + '" onclick="pyTone=\'mark\';toolsPage()">علامات النغمة (nǐ hǎo)</button>' +
      '<button class="tab ' + (pyTone === "num" ? "active" : "") + '" onclick="pyTone=\'num\';toolsPage()">أرقام النغمة (ni3 hao3)</button></div>' +
      '<div class="center-actions" style="margin-top:6px"><button class="btn" onclick="pyConvert()">حوّل إلى بينيين</button></div>' +
      '<div id="pyOut"></div></div>';
  }
  /* ---------- kana typing practice ---------- */
  window.kanaInput = function (el) {
    if (!window.wanakana) return;
    var v = el.value;
    el.value = kanaMode === "kata" ? window.wanakana.toKatakana(v, { IMEMode: true }) : window.wanakana.toKana(v, { IMEMode: true });
  };
  window.kanaCheck = function () {
    var el = qs("#kanaIn"), fb = qs("#kanaFb");
    var ans = (el.value || "").trim();
    var d = KANA_DRILL[drillI];
    if (window.wanakana) ans = window.wanakana.toHiragana(ans);
    if (ans === d[1]) {
      fb.innerHTML = '<div class="feedback" style="color:#25ac7a">أحسنت! صحيحة 🎉</div>';
      drillI = (drillI + 1) % KANA_DRILL.length;
      setTimeout(function () { toolsPage(); var i = qs("#kanaIn"); if (i) i.focus(); }, 900);
    } else {
      fb.innerHTML = '<div class="feedback" style="color:#db7474">ليست صحيحة بعد — تلميح: اكتب «' + d[0] + '» كما هي بالروماجي وستتحول تلقائياً.</div>';
    }
  };
  function kanaTab() {
    var d = KANA_DRILL[drillI];
    return '<div class="quiz-box"><b>🇯🇵 تدريب الكتابة بالكانا</b>' +
      '<p class="subtext" style="margin:10px 0">اكتب بالروماجي في الحقل وستتحول كتابتك إلى كانا مباشرة أثناء الكتابة — من مكتبة wanakana.</p>' +
      '<div class="tabs">' +
      '<button class="tab ' + (kanaMode === "hira" ? "active" : "") + '" onclick="kanaMode=\'hira\';toolsPage()">هيراغانا</button>' +
      '<button class="tab ' + (kanaMode === "kata" ? "active" : "") + '" onclick="kanaMode=\'kata\';toolsPage()">كاتاكانا</button></div>' +
      '<input id="kanaTry" class="field" dir="ltr" placeholder="جرّب: اكتب konnichiha" autocomplete="off" oninput="kanaInput(this)">' +
      '<div class="section-head" style="margin-top:20px"><h3>تدرّب: اكتب الكلمة بالكانا</h3><small>سؤال ' + (drillI + 1) + ' من ' + KANA_DRILL.length + '</small></div>' +
      '<div class="question">كيف تكتب «' + d[2] + '» باليابانية؟</div>' +
      '<p class="subtext">بالروماجي: <span dir="ltr">' + d[0] + '</span> — اسمعها: <button class="icon-btn sm" onclick="speak(\'' + d[1] + '\',\'ja\')">🔊</button></p>' +
      '<div class="chat-input" style="margin-top:10px"><input id="kanaIn" dir="ltr" placeholder="اكتب هنا وستتحول إلى كانا..." autocomplete="off" oninput="kanaInput(this)" onkeydown="if(event.key===\'Enter\')kanaCheck()">' +
      '<button class="btn" onclick="kanaCheck()">تحقق</button></div><div id="kanaFb" style="margin-top:8px"></div></div>';
  }

  /* ---------- IPA lookup ---------- */
  window.ipaLookup = function () {
    var el = qs("#ipaIn"), out = qs("#ipaOut");
    var w = (el.value || "").trim();
    if (!w) { out.innerHTML = ""; return; }
    var dict = (getIPA() && getIPA()[ipaLang]) || {};
    var ipa = dict[w];
    if (!ipa) {
      var lw = w.toLowerCase();
      for (var k in dict) { if (k.toLowerCase() === lw) { ipa = dict[k]; w = k; break; } }
    }
    if (ipa) {
      out.innerHTML = '<div class="quiz-box" style="margin-top:12px"><div class="card-foot"><span>النطق IPA</span>' +
        '<button class="icon-btn sm" onclick="speak(\'' + esc(w) + '\',\'' + ipaLang + '\')">🔊</button></div>' +
        '<div class="foreign" dir="ltr" style="font-size:22px;margin-top:10px">' + ipa + '</div>' +
        '<p class="subtext" dir="auto" style="margin-top:8px">' + w.replace(/</g, "&lt;") + '</p></div>';
    } else {
      out.innerHTML = '<div class="note" style="margin-top:12px">الكلمة غير موجودة في قاموس المفردات المدمج — القاموس يغطي كلمات دروس الموقع (' + Object.keys(dict).length + ' كلمة لهذه اللغة). اختر كلمة من القائمة بالأسفل.</div>';
    }
  };
  window.ipaSetLang = function (l) { ipaLang = l; toolsPage(); };
  function ipaTab() {
    var dict = (getIPA() && getIPA()[ipaLang]) || {};
    var names = { es: "الإسبانية", fr: "الفرنسية", de: "الألمانية" };
    var chips = Object.keys(dict).map(function (w) {
      return '<div class="abc-card"><div class="card-foot"><span class="abc-letter" dir="auto">' + w.replace(/</g, "&lt;") + '</span>' +
        '<button class="icon-btn sm" onclick="speak(\'' + esc(w) + '\',\'' + ipaLang + '\')">🔊</button></div>' +
        '<small dir="ltr" style="display:block;margin-top:6px">' + dict[w] + '</small></div>';
    }).join("");
    return '<div class="quiz-box"><b>🔤 النطق الدقيق (IPA) لمفردات الدروس</b>' +
      '<p class="subtext" style="margin:10px 0">رموز النطق الصوتي الدولية لكلمات الموقع، من بيانات ipa-dict المفتوحة. مفيد لمن يريد النطق الدقيق بعيداً عن التخمين.</p>' +
      '<div class="tabs">' + ["es", "fr", "de"].map(function (l) {
        return '<button class="tab ' + (ipaLang === l ? "active" : "") + '" onclick="ipaSetLang(\'' + l + '\')">' + names[l] + '</button>';
      }).join("") + '</div>' +
      '<div class="chat-input"><input id="ipaIn" dir="auto" placeholder="ابحث عن كلمة ' + names[ipaLang] + ' من الدروس..." autocomplete="off" onkeydown="if(event.key===\'Enter\')ipaLookup()">' +
      '<button class="btn" onclick="ipaLookup()">ابحث</button></div><div id="ipaOut"></div></div>' +
      '<div class="section-head" style="margin-top:20px"><h3>مفردات الدروس (' + Object.keys(dict).length + ' كلمة)</h3><small>اضغط 🔊 للسماع</small></div>' +
      '<div class="abc-grid">' + chips + '</div>';
  }

  window.toolsPage = function () {
    title("أدوات النطق");
    var tabs = '<div class="tabs">' +
      '<button class="tab ' + (toolTab === "py" ? "active" : "") + '" onclick="toolTabGo(\'py\')">🇨🇳 محوّل البينيين</button>' +
      '<button class="tab ' + (toolTab === "kana" ? "active" : "") + '" onclick="toolTabGo(\'kana\')">🇯🇵 الكتابة بالكانا</button>' +
      '<button class="tab ' + (toolTab === "ipa" ? "active" : "") + '" onclick="toolTabGo(\'ipa\')">🔤 النطق IPA</button></div>';
    var body = toolTab === "py" ? pinyinTab() : toolTab === "kana" ? kanaTab() : ipaTab();
    qs("#content").innerHTML = '<p class="page-intro">أدوات احترافية مفتوحة المصدر تعمل داخل متصفحك: بينيين صيني دقيق، كتابة يابانية بالكانا، ورموز النطق الدولية لمفردات الدروس.</p>' +
      tabs + body + creditsHTML();
  };
  window.toolTabGo = function (t) { toolTab = t; toolsPage(); };

  /* ---------- Tatoeba real sentences ---------- */
  window.tatSetLang = function (l) { tatLang = l; tatoebaPage(); };
  window.tatoebaPage = function () {
    title("جمل حقيقية");
    var list = (getTAT() && getTAT()[tatLang]) || [];
    var tabs = '<div class="tabs">' + LANGS.map(function (l) {
      return '<button class="tab ' + (tatLang === l.id ? "active" : "") + '" onclick="tatSetLang(\'' + l.id + '\')">' + l.flag + ' ' + l.name + '</button>';
    }).join("") + '</div>';
    var cards = list.map(function (s) {
      return '<div class="lesson"><div style="flex:1;min-width:0"><b dir="auto" style="font-size:13px">' + s.s.replace(/</g, "&lt;") + '</b>' +
        '<small dir="auto" style="display:block;margin-top:4px;font-size:11px">' + s.a.replace(/</g, "&lt;") + '</small></div>' +
        '<button class="icon-btn sm" title="اسمع الجملة" onclick="speak(\'' + esc(s.s) + '\',\'' + tatLang + '\')">🔊</button>' +
        '<a class="icon-btn sm" title="الجملة على Tatoeba" href="https://tatoeba.org/en/sentences/show/' + s.id + '" target="_blank" rel="noopener" style="text-decoration:none">🔗</a></div>';
    }).join("");
    qs("#content").innerHTML = '<p class="page-intro">جمل حقيقية كتبها متحدثون أصليون وترجمها متطوعو مشروع Tatoeba إلى العربية — للقراءة والاستماع والتقليد.</p>' +
      tabs + '<div class="lesson-list">' + cards + '</div>' + creditsHTML();
  };

  /* ---------- boot ---------- */
  function boot() {
    addNav("🧰", "أدوات النطق", window.toolsPage);
    addNav("🌐", "جمل حقيقية", window.tatoebaPage);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
