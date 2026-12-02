(function(){
var CN="polyglot-voice-v1",FILES={"es1": ["70-v-es1-01.txt", "70-v-es1-02.txt", "70-v-es1-03.txt"], "es2": ["60-v-es2-01.txt", "60-v-es2-02.txt", "60-v-es2-03.txt", "60-v-es2-04.txt", "60-v-es2-05.txt"], "es3": ["80-v-es3-01.txt", "80-v-es3-02.txt", "80-v-es3-03.txt"], "es4": ["90-v-es4-01.txt", "90-v-es4-02.txt", "90-v-es4-03.txt", "90-v-es4-04.txt", "90-v-es4-05.txt"], "ma1": ["60-v-ma1-01.txt", "60-v-ma1-02.txt", "60-v-ma1-03.txt", "60-v-ma1-04.txt"], "ma2": ["80-v-ma2-01.txt", "80-v-ma2-02.txt", "80-v-ma2-03.txt", "80-v-ma2-04.txt"], "fr": ["18-v-fr-01.txt", "14-v-fr-02.txt", "20-v-fr-03.txt", "22-v-fr-04.txt", "23-v-fr-05.txt", "24-v-fr-06.txt"], "de": ["35-v-de-01.txt", "37-v-de-02.txt", "44-v-de-03.txt", "47-v-de-04.txt", "48-v-de-05.txt", "52-v-de-06.txt"], "ru": ["6-v-ru-01.txt", "4-v-ru-02.txt", "8-v-ru-03.txt", "10-v-ru-04.txt", "12-v-ru-05.txt", "13-v-ru-06.txt", "15-v-ru-07.txt"], "zh": ["17-v-zh-01.txt", "19-v-zh-02.txt", "21-v-zh-03.txt", "23-v-zh-04.txt", "25-v-zh-05.txt"]},SOON={},SZ={"es1": 2811613, "es2": 4755474, "es3": 2569941, "es4": 4747412, "fr": 1584041, "de": 1603903, "ru": 1912935, "zh": 1484213, "ma1": 3845549, "ma2": 3852029};
var ESP=["es1","es2","es3","es4"];
var ESPNAMES={es1:"إسباني 1",es2:"إسباني 2",es3:"إسباني 3",es4:"إسباني 4"};
var ESPVOICES={es1:"Piper · davefx (إسبانيا)",es2:"Microsoft Edge · Elvira (إسبانيا)",es3:"Piper · claude (المكسيك)",es4:"Microsoft Edge · Alvaro (إسبانيا)"};
var MA=["ma1","ma2"];
var MANAMES={ma1:"دارجة 1",ma2:"دارجة 2"};
var MAVOICES={ma1:"Microsoft Edge · Mouna (المغرب)",ma2:"Microsoft Edge · Jamal (المغرب)"};
var NAMES={es:"الإسبانية",fr:"الفرنسية",de:"الألمانية",ru:"الروسية",zh:"الصينية",tr:"التركية",ko:"الكورية",ja:"اليابانية",ma:"الدارجة المغربية"};
var FLAG={es:"🇪🇸",fr:"🇫🇷",de:"🇩🇪",ru:"🇷🇺",zh:"🇨🇳",tr:"🇹🇷",ko:"🇰🇷",ja:"🇯🇵",ma:"🇲🇦"};
var ORDER=["fr","de","ru","zh","tr","ko","ja"];
function hash(s){var x=0x811c9dc5;for(var i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,0x01000193)>>>0}return("00000000"+x.toString(16)).slice(-8)}
function url(l){return"voice-"+l+".pack"}
function mb(n){return(n/1048576).toFixed(1)+" MB"}
var mem={},audio=null,cacheOK="caches"in window;
function vpKey(l){return"pp-voice-"+l}
function isInst(l){return localStorage.getItem(vpKey(l))==="1"}
function grpVar(ids){for(var i=0;i<ids.length;i++)if(isInst(ids[i]))return ids[i];return null}
function esVar(){return grpVar(ESP)}
function packFor(id){if(id==="es")return grpVar(ESP);if(id==="ma")return grpVar(MA);return SZ[id]&&isInst(id)?id:null}
function load(l){if(mem[l])return mem[l];if(!cacheOK)return Promise.resolve(null);
mem[l]=caches.open(CN).then(function(c){return c.match(url(l))}).then(function(r){if(!r)return null;return r.arrayBuffer()}).then(function(b){if(!b)return null;var n=new DataView(b).getUint32(0,true),idx=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));return{b:b,o:4+n,i:idx}}).catch(function(){return null});
return mem[l]}
function clip(l,t){return load(l).then(function(p){if(!p)return null;var e=p.i[hash(String(t).trim())];if(!e)return null;return new Blob([new Uint8Array(p.b,p.o+e[0],e[1])],{type:"audio/mpeg"})})}
function stop(){try{speechSynthesis.cancel()}catch(e){}if(audio){try{audio.pause()}catch(e){}audio=null}}
function play(blob,rate,done){var u=URL.createObjectURL(blob),a=new Audio(u);audio=a;a.playbackRate=Math.max(.4,Math.min(1.5,rate||1));a.onended=function(){URL.revokeObjectURL(u);if(done)done()};a.onerror=function(){URL.revokeObjectURL(u);if(done)done()};var p=a.play();if(p&&p.catch)p.catch(function(){})}
var origSpeak=window.speak,origStory=window.speakStory;
if(origSpeak)window.speak=function(t,id,r){var pk=packFor(id);if(pk){var rate=r||(window.getRate?getRate():1);clip(pk,t).then(function(b){if(b){stop();play(b,rate)}else origSpeak(t,id,r)});return}origSpeak(t,id,r)};
if(origStory)window.speakStory=function(i,slow){var id=window.storyLang,st=window.STORIES&&STORIES[id]&&STORIES[id][i];var pk=st&&packFor(id);if(!pk)return origStory(i,slow);
Promise.all(st.s.map(function(s){return clip(pk,s[0])})).then(function(bs){if(bs.some(function(b){return!b}))return origStory(i,slow);stop();var k=0,rate=slow?.55:(window.getRate?getRate():1);(function nx(){if(k>=bs.length)return;play(bs[k++],rate,nx)})()})};
function row(l,flag,name,sub,btn){return '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid rgba(128,128,128,.25)"><span style="font-size:24px">'+flag+'</span><div style="flex:1"><b>'+name+'</b>'+sub+'<div id="vpBar-'+l+'" style="display:none;height:4px;background:rgba(128,128,128,.3);border-radius:3px;margin-top:5px"><div style="height:4px;width:0;background:#4f7cff;border-radius:3px"></div></div></div>'+btn+'</div>'}
function ui(){var m=document.getElementById("vpModal");if(m)m.remove();m=document.createElement("div");m.id="vpModal";m.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px";
var h='<div style="background:var(--card,#fff);color:var(--text,#111);max-width:460px;width:100%;max-height:88vh;overflow:auto;border-radius:18px;padding:18px;direction:rtl;font-family:inherit"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">🎧 حزم الصوت</b><button id="vpClose" style="border:0;background:none;font-size:22px;color:inherit;cursor:pointer">✕</button></div><p style="font-size:13px;opacity:.75;margin:8px 0 12px">نزّل حزمة اللغة مرة واحدة وتفضل على جهازك، والنطق بيشتغل منها حتى من غير نت. أي كلمة مش في الحزمة بتتنطق بصوت الجهاز.</p>';
function grp(ids,names,voices,flag,note){var gv=grpVar(ids);h+='<div style="font-size:12px;opacity:.75;padding:8px 10px;background:rgba(79,124,255,.08);border-radius:10px;margin:6px 0 2px">'+note+'</div>';
ids.forEach(function(l){var on=gv===l,locked=gv&&!on;
var sub='<div style="font-size:11px;opacity:.7">'+(on?"محملة ✓ · ":"")+voices[l]+' · '+mb(SZ[l])+'</div>';
var btn=on?'<button data-del="'+l+'" style="border:1px solid rgba(128,128,128,.5);background:none;color:inherit;border-radius:10px;padding:7px 12px;cursor:pointer">حذف</button>':locked?'<button disabled style="border:0;background:rgba(128,128,128,.25);color:inherit;border-radius:10px;padding:8px 12px;cursor:not-allowed;font-size:14px">🔒</button>':'<button data-dl="'+l+'" style="border:0;background:#4f7cff;color:#fff;border-radius:10px;padding:8px 14px;cursor:pointer">تنزيل</button>';
h+=row(l,flag,names[l],sub,btn)})}
grp(ESP,ESPNAMES,ESPVOICES,FLAG.es,"أصوات الإسباني بتختلف في النطق واللهجة: نزّل اللي صوته مريح لودنك وجرّبه في الدروس. باقي الخيارات بتتقفل 🔒 لحد ما تمسح اللي نزّلتها.");
grp(MA,MANAMES,MAVOICES,FLAG.ma,"دارجة 1 صوت ست (Mouna) ودارجة 2 صوت راجل (Jamal) من Microsoft: نزّل اللي صوته مريح لودنك. باقي الخيارات بتتقفل 🔒 لحد ما تمسح اللي نزّلتها.");
ORDER.forEach(function(l){var s=SZ[l],on=isInst(l);h+=row(l,FLAG[l],NAMES[l],s?'<div style="font-size:11px;opacity:.7">'+(on?"محملة ✓ · ":"")+"حجم الحزمة: "+mb(s)+'</div>':'<div style="font-size:11px;opacity:.7">'+(SOON[l]?"قريباً: الحزمة قيد الرفع، يُستخدم صوت الجهاز حالياً":"غير متاحة: لا يوجد صوت مجاني مسموح بإعادة توزيعه، يُستخدم صوت الجهاز")+'</div>',s?(on?'<button data-del="'+l+'" style="border:1px solid rgba(128,128,128,.5);background:none;color:inherit;border-radius:10px;padding:7px 12px;cursor:pointer">حذف</button>':'<button data-dl="'+l+'" style="border:0;background:#4f7cff;color:#fff;border-radius:10px;padding:8px 14px;cursor:pointer">تنزيل</button>'):"")});
h+='<p style="font-size:11px;opacity:.65;margin-top:10px">إسباني 2 و4 ودارجة 1 و2: أصوات Microsoft Edge العصبية (Elvira/Alvaro وMouna/Jamal المغرب). إسباني 1 و3 والألمانية (thorsten) والروسية (denis) والصينية (chaowen): Piper TTS، CC0. الفرنسية (siwis، جامعة إدنبرة): CC-BY 4.0.</p></div>';
m.innerHTML=h;document.body.appendChild(m);m.addEventListener("click",function(e){var t=e.target;if(t===m||t.id==="vpClose")return m.remove();var d=t.getAttribute&&t.getAttribute("data-dl"),x=t.getAttribute&&t.getAttribute("data-del");if(d)dl(d,t);if(x)del(x)})}
function dl(l,btn){if(!cacheOK){alert("المتصفح لا يدعم التخزين دون اتصال");return}btn.disabled=true;btn.textContent="جارٍ...";var bar=document.getElementById("vpBar-"+l);bar.style.display="block";var fill=bar.firstChild;
(function(){var parts=[],got=0,tot=SZ[l]*1.34,i=0;return(function nx(){if(i>=FILES[l].length)return atob(parts.join(""));return fetch(FILES[l][i++]).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){parts.push(t);got+=t.length;fill.style.width=Math.min(100,got/tot*100)+"%";return nx()})})()})().then(function(bin){var u=new Uint8Array(bin.length);for(var k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);return new Blob([u])}).then(function(b){return caches.open(CN).then(function(c){return c.put(url(l),new Response(b,{headers:{"Content-Type":"application/octet-stream"}}))})}).then(function(){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}localStorage.setItem(vpKey(l),"1");delete mem[l];if(window.toast)toast("تم تنزيل حزمة "+(ESPNAMES[l]||MANAMES[l]||NAMES[l]));ui()}).catch(function(){btn.disabled=false;btn.textContent="تنزيل";bar.style.display="none";if(window.toast)toast("فشل التنزيل، جرّب تاني")})}
function del(l){caches.open(CN).then(function(c){return c.delete(url(l))}).then(function(){localStorage.removeItem(vpKey(l));delete mem[l];ui()})}
function init(){var ta=document.querySelector(".top-actions");if(!ta||document.getElementById("vpBtn"))return;var b=document.createElement("button");b.className="icon-btn";b.id="vpBtn";b.title="حزم الصوت";b.textContent="🎧";b.addEventListener("click",ui);ta.insertBefore(b,ta.firstChild)}
init();window.PolyglotVoice={hash:hash,clip:clip,open:ui,isInst:isInst,esVar:esVar};
})();
