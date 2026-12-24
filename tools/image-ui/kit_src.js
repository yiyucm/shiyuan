/* [模块] 内容套件 */
(function(){
var C=window.__SY_CORE; if(!C) return; var S=C.S;
var api=window.__SY=window.__SY||{};
var KIT_MARK="拾源·通用正文规则";
var CONTENT_TYPES=[
  { key:"text", name:"文字", hint:"正文段落" },
  { key:"video", name:"视频", hint:"m3u8 / mp4" },
  { key:"image", name:"图片", hint:"图集 + 灯箱" }
];
var DEFAULT_CFG={
  types:["image"],
  pages:0,
  episodes:false,
  textFirstPageOnly:true,
  httpsImg:true,
  hud:true,
  sel:{ text:"", image:"", video:"", ep:"", page:"", jump:"", line:"" }
};
var SEL_KEYS=["text","image","video","ep","page","jump","line"];
var CONTENT_SEL_KEYS=["text","image","video","ep"];
var AUTO_MAX_PAGES=50;
function unwrapImageUrl(u){var s=String(u||"");var i=s.indexOf("/api/img?");if(i<0)return s;try{var v=new URLSearchParams(s.slice(i+9)).get("u");return v||s;}catch(e){return s;}}
function pickPlayIndex(links) {
  var best = 0, bestScore = 0;
  for (var i = 0; i < links.length; i++) {
    var l = links[i] || {};
    var href = String(l.href || ""), text = String(l.text || "");
    var s = 0;
    if (/\/(?:play|vodplay|player|watch|video|bofang|vod)(?:[\/._-]|$)/i.test(href)) s += 100;
    if (/[-/]\d+-\d+-\d+\.html?$/i.test(href)) s += 60;
    if (/\.(?:m3u8|mp4|m4v|webm)(?:[?#]|$)/i.test(href)) s += 90;
    if (/立即播放|在线播放|点击播放|开始播放|播放正片|观看正片|立即观看|播放|观看/i.test(text)) s += 70;
    if (/\/(?:list|category|tag|tags|type|sort|topic|special|rank|index|search)(?:[\/._-]|$)|^\/?$|^\/list\/|^#|^javascript:/i.test(href)) s -= 90;
    if (/^(?:首页|分类|全部|更多|专题|排行|标签|导航|登录|注册)/.test(text)) s -= 50;
    if (s > bestScore) { bestScore = s; best = i; }
  }
  try { links.bestScore = bestScore; } catch (e) {}
  return bestScore > 0 ? best : 0;
}
function cleanSel(v) {
  let s = String(v == null ? "" : v).trim();
  s = s.replace(/^@css:/i, "").replace(/@[a-zA-Z]+$/g, "").trim();
  s = s.replace(/[\r\n]+/g, " ").replace(/["'`]/g, "").replace(/\s+/g, " ").trim();
  if (s.length > 300) s = s.slice(0, 300);
  return s;
}
function normalizeCfg(raw) {
  const o = Object.assign({}, DEFAULT_CFG, raw || {});
  const keys = CONTENT_TYPES.map((t) => t.key);
  let types = Array.isArray(o.types) ? o.types.filter((t) => keys.includes(t)) : [];
  if (!types.length) types = ["text"];
  const n = parseInt(o.pages, 10);
  const pages = Number.isFinite(n) && n > 1 ? n : 0;
  const video = types.includes("video");
  const rawSel = o.sel && typeof o.sel === "object" ? o.sel : {};
  const sel = {};
  for (const k of SEL_KEYS) sel[k] = cleanSel(rawSel[k]);
  const rawAttr = o.attr && typeof o.attr === "object" ? o.attr : {};
  const attr2 = {};
  for (const k of ["image", "video", "ep", "jump", "line"]) {
    const v = String(rawAttr[k] || "").trim().toLowerCase();
    attr2[k] = /^[a-zA-Z][\w:-]*$/.test(v) ? v : "";
  }
  const extra = { text: [], image: [], video: [] };
  const rawExtra = Array.isArray(o.extra) ? o.extra : [];
  for (const e of rawExtra) {
    if (!e || typeof e !== "object") continue;
    const t = String(e.type || "");
    if (!extra[t]) continue;
    const sx = cleanSel(e.sel);
    if (!sx) continue;
    let ax = String(e.attr || "").trim().toLowerCase();
    if (!/^[a-zA-Z][\w:-]*$/.test(ax)) ax = "";
    extra[t].push({ sel: sx, attr: ax });
  }
  const sels = { text: [], image: [], video: [] };
  const attrs = { image: [], video: [] };
  let extraCount = 0;
  for (const k of ["text", "image", "video"]) {
    if (sel[k]) sels[k].push(sel[k]);
    if (k === "image" || k === "video") {
      if (sel[k]) attrs[k].push(attr2[k]);
    }
    for (const x of extra[k]) {
      sels[k].push(x.sel);
      if (k === "image" || k === "video") attrs[k].push(x.attr);
      extraCount++;
    }
  }
  const rawFollow = o.follow && typeof o.follow === "object" ? o.follow : {};
  const followNum = (v) => {
    const n2 = parseInt(v, 10);
    return Number.isFinite(n2) && n2 >= 1 ? Math.min(n2, 999) : 1;
  };
  const follow = { jump: followNum(rawFollow.jump), line: followNum(rawFollow.line), auto: rawFollow.auto !== false };
  const videoUrl = String(o.videoUrl || "").trim();
  return {
    types, text: types.includes("text"), image: types.includes("image"), video,
    episodes: video && !!(sel.ep || sel.line), pages,
    textFirstPageOnly: o.textFirstPageOnly !== false,
    httpsImg: o.httpsImg !== false,
    hud: o.hud !== false,
    videoUrl,
    sel, attr: attr2, follow, sels, attrs, extraCount,
    selCount: CONTENT_SEL_KEYS.filter((k) => sel[k]).length + extraCount,
    paging: !!sel.page
  };
}

/* ---------- 内嵌样式 ---------- */
var STYLE_BASE = '#rpwrap{font-size:17px;line-height:1.75;word-break:break-word}\n#rpwrap .rp-tag{text-align:center;padding:12px 0 6px;font-size:14px;color:#ff6b9d;font-weight:bold}\n#rp-end{text-align:center;padding:18px 0 26px;font-size:13px;color:#9a9a9a}';
var STYLE_IMAGE = __RP_IMAGE_CSS__;
var STYLE_VIDEO = '#rpvbox{margin:0 0 14px;background:#000}\n.rpv{margin:0 0 16px;background:#000;border-radius:6px;overflow:hidden}\n.rpv video{width:100%;display:block;background:#000}\n.rpvctl{display:flex;flex-wrap:wrap;gap:8px;padding:8px 0}\n.rpvbtn{min-height:34px;line-height:34px;padding:0 12px;background:#222;color:#fff;border-radius:17px;font-size:13px;cursor:pointer;user-select:none;-webkit-user-select:none}\n.rpvl{font-size:12px;color:#ff6b9d;word-break:break-all;padding:6px 0}\n.rpv.pinned{position:fixed;left:0;top:0;width:100%;z-index:2147482000;margin:0;border-radius:0;background:#000;box-shadow:0 2px 12px rgba(0,0,0,.6)}\n.rpv.pinned video{width:100%;height:auto;max-height:34vh;object-fit:contain;background:#000}\n.rpv.pinned .rpvl{display:none}\n.rpv.pinned .rpvctl{padding:6px 8px}';
var STYLE_EPISODE = '#rpep{display:flex;flex-wrap:wrap;gap:8px;padding:8px 0 14px}\n#rpep .ep{min-height:34px;line-height:34px;padding:0 14px;background:#262626;color:#eee;border-radius:17px;font-size:14px}\n#rpep .ep.on{background:#ff6b9d;color:#fff}';
var SCRIPT_UI = __RP_UI_SCRIPT__;

/* ---------- 生成规则用的 ES5 函数体（由 terser 压缩后 toString 内嵌） ---------- */

/* ---------- 规则内共享的 DOM/图片小工具（生成规则时按需拼入） ---------- */
function rpRoot() {
  if (DOC !== null) return DOC;
  DOC = false;
  try { if (typeof DOMParser !== 'undefined') DOC = new DOMParser().parseFromString(clean, 'text/html'); } catch (e) { DOC = false; }
  if (!DOC) { try { if (typeof Packages !== 'undefined' && Packages.org && Packages.org.jsoup) DOC = Packages.org.jsoup.Jsoup.parse(clean); } catch (e2) { DOC = false; } }
  return DOC;
}
function rpArr(x) {
  var out = [], i;
  if (!x) return out;
  try { if (typeof x.length === 'number') { for (i = 0; i < x.length; i++) out.push(x[i]); return out; } } catch (e) {}
  try { if (typeof x.size === 'function') { for (i = 0; i < x.size(); i++) out.push(x.get(i)); return out; } } catch (e2) {}
  try { var it = x.iterator(); while (it.hasNext()) out.push(it.next()); } catch (e3) {}
  return out;
}
function rpAll(node, sel) {
  if (!node || !sel) return [];
  try { if (typeof node.querySelectorAll === 'function') return rpArr(node.querySelectorAll(sel)); } catch (e) {}
  try { if (typeof node.select === 'function') return rpArr(node.select(sel)); } catch (e2) {}
  return [];
}
function rpQ(sel) { var d = rpRoot(); return d ? rpAll(d, sel) : []; }
function rpTag(n) {
  if (!n) return '';
  try { if (typeof n.tagName === 'string') return n.tagName.toLowerCase(); } catch (e) {}
  try { if (typeof n.tagName === 'function') return String(n.tagName()).toLowerCase(); } catch (e2) {}
  try { if (typeof n.nodeName === 'function') return String(n.nodeName()).toLowerCase(); } catch (e3) {}
  return '';
}
function rpAttr(n, a) {
  if (!n) return '';
  try { if (typeof n.getAttribute === 'function') return String(n.getAttribute(a) == null ? '' : n.getAttribute(a)); } catch (e) {}
  try { if (typeof n.attr === 'function') return String(n.attr(a) == null ? '' : n.attr(a)); } catch (e2) {}
  return '';
}
function rpSelf(n) {
  if (!n) return '';
  try { if (n.outerHTML != null) return String(n.outerHTML); } catch (e) {}
  try { if (typeof n.outerHtml === 'function') return String(n.outerHtml()); } catch (e2) {}
  return '';
}
function rAbs(u, base) {
  u = (u || '').trim();
  if (!u) return '';
  if (/^data:/i.test(u)) return '';
  if (/^javascript:/i.test(u)) return '';
  if (u.charAt(0) === '#') return '';
  if (u.indexOf('//') === 0) u = 'https:' + u;
  if (/^https?:\/\//i.test(u)) return u;
  var b = base || baseUrl || '';
  if (!b) return u;
  var pm = b.match(/^(https?:\/\/[^\/?#]+)/i);
  if (!pm) return u;
  var origin = pm[1];
  if (u.charAt(0) === '/') return origin + u;
  var dir = b.split('#')[0].split('?')[0];
  if (dir.charAt(dir.length - 1) !== '/') dir = dir.replace(/\/[^\/]*$/, '/');
  while (u.indexOf('./') === 0) u = u.substring(2);
  while (u.indexOf('../') === 0) {
    u = u.substring(3);
    if (dir.charAt(dir.length - 1) === '/') dir = dir.substring(0, dir.length - 1);
    var q = dir.lastIndexOf('/');
    if (q >= 0) dir = dir.substring(0, q + 1);
  }
  return dir + u;
}
function pickSrc(tag) {
  var m = tag.match(/(?:data-src|data-original|data-lazy-src|data-echo|data-real-src|data-original-src|data-img|data-image)=['"]([^'"]+)['"]/i);
  if (m) return m[1];
  m = tag.match(/\ssrcset=['"]([^'"]+)['"]/i);
  if (m) {
    var best = '', bw = -1, c = m[1].split(',');
    for (var i = 0; i < c.length; i++) {
      var p = c[i].trim().split(/\s+/);
      if (!p[0]) continue;
      var w = 0;
      if (p[1]) { var wm = p[1].match(/(\d+)([wx])/i); if (wm) w = parseInt(wm[1], 10) * (wm[2].toLowerCase() === 'x' ? 1000 : 1); }
      if (w >= bw) { bw = w; best = p[0]; }
    }
    if (best) return best;
  }
  m = tag.match(/\ssrc=['"]([^'"]+)['"]/i);
  return m ? m[1] : '';
}
function attrVal(tag, a) {
  if (!a) return '';
  var s = String(tag), i = s.indexOf(' ' + a + '=');
  if (i < 0) return '';
  var q = s.charAt(i + a.length + 2);
  if (q !== '"' && q !== "'") return '';
  var j = s.indexOf(q, i + a.length + 3);
  return j > i ? s.substring(i + a.length + 3, j) : '';
}
function isJunk(u, tag) {
  if (!u) return true;
  if (/^data:/i.test(u)) return true;
  if (/\/timg\//i.test(u)) return true;
  if (/\.(?:svg|ico)(?:[?#]|$)/i.test(u)) return true;
  if (/\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(u)) return true;
  var fname = u.split('/').pop().split(/[?#]/)[0].split('.')[0].toLowerCase();
  var bad = ['spacer', 'blank', 'pixel', 'tracking', '1x1', 'transparent', 'loading', 'placeholder', 'lazy', 'spinner', 'avatar', 'emoji', 'smilie', 'smiley', 'qrcode', 'qr', 'logo', 'icon', 'badge', 'banner', 'advert'];
  for (var i = 0; i < bad.length; i++) if (fname.indexOf(bad[i]) === 0) return true;
  var meta = String(tag || '').replace(/^<img/i, '');
  if (/(?:class|alt|id|title)=['"][^'"]*(?:icon|logo|emoji|smiley|smilie|qrcode|avatar|spinner|placeholder|banner|advert)[^'"]*['"]/i.test(meta)) return true;
  var wm = meta.match(/\swidth=['"]?(\d+)/i), hm = meta.match(/\sheight=['"]?(\d+)/i);
  return !!(wm && hm && parseInt(wm[1], 10) < 60 && parseInt(hm[1], 10) < 60);
}
function rpPageInfo(d, sel, base) {
  var out = { next: '', total: 0, current: 0 };
  if (!d || !sel) return out;
  var ns = rpAll(d, sel), links = [], seen = {};
  function add(a) {
    var h = rpAttr(a, 'href') || rpAttr(a, 'data-href') || rpAttr(a, 'data-url') || rpAttr(a, 'data-next');
    if (!h) return;
    var u = rAbs(h, base);
    if (!u) return;
    var t = String(a.textContent || (typeof a.text === 'function' ? a.text() : a.text) || '');
    var k = u + '|' + t;
    if (seen[k]) return;
    seen[k] = 1;
    links.push({ a: a, u: u });
  }
  for (var i = 0; i < ns.length; i++) {
    var n = ns[i];
    if (rpTag(n) === 'a') add(n);
    else { var aa = rpAll(n, 'a'); for (var j = 0; j < aa.length; j++) add(aa[j]); }
  }
  if (!links.length) return out;
  function txt(a) { return String(a.textContent || (typeof a.text === 'function' ? a.text() : a.text) || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
  function numUrl(u) {
    var s = String(u || '');
    var m = s.match(/[?&](?:page|paged|pageno|pg|p)=(\d{1,4})/i)
      || s.match(/(?:page|paged|pageno|pg|p)[\/=_-](\d{1,4})(?:[\/?#.]|$)/i)
      || s.match(/[\/_-](\d{1,4})(?:\.html?|[\/?#]|$)/i);
    return m ? parseInt(m[1], 10) : 0;
  }
  function numOf(x) {
    var t = txt(x.a);
    if (/^(下一页|下页|下一章|后一页|next|›|»|>|>>|上一页|上页|prev|‹|«|<|<<|首页)$/i.test(t)) return 0;
    if (/^\d{1,4}$/.test(t)) return parseInt(t, 10);
    return numUrl(x.u);
  }
  function hasNum() {
    for (var k = 0; k < links.length; k++) if (numOf(links[k]) > 0) return true;
    return false;
  }
  function parentOf(n) {
    try { if (n.parentNode) return n.parentNode; } catch (e) {}
    try { if (typeof n.parent === 'function') return n.parent(); } catch (e2) {}
    return null;
  }
  if (!hasNum() && ns.length) {
    var p = parentOf(ns[0]);
    for (var dep = 0; p && dep < 3; dep++, p = parentOf(p)) {
      var tg = rpTag(p);
      if (tg === 'body' || tg === 'html' || tg === 'main') break;
      var before = links.length;
      var aa = rpAll(p, 'a');
      for (var k = 0; k < aa.length; k++) add(aa[k]);
      if (links.length > before && hasNum()) break;
    }
  }
  var cur = numUrl(base) || 0, total = 0;
  for (i = 0; i < links.length; i++) {
    var x = links[i], v = numOf(x);
    if (v > total) total = v;
    var cls = rpAttr(x.a, 'class') + ' ' + rpAttr(x.a, 'id');
    if (v && (/(^|[\s_-])(active|current|cur|on|selected)([\s_-]|$)/i.test(cls) || rpAttr(x.a, 'aria-current'))) {
      if (!cur) cur = v;
    }
  }
  if (!cur) {
    for (i = 0; i < links.length; i++) if (numOf(links[i]) === 1) { cur = 1; break; }
    if (!cur) cur = 1;
  }
  var next = '';
  for (i = 0; i < links.length; i++) {
    var t = txt(links[i].a), rel = rpAttr(links[i].a, 'rel');
    if (links[i].u.split('#')[0] === String(base).split('#')[0]) continue;
    if (/^next$/i.test(rel) || /^(下一页|下页|下一章|后一页|next|›|»|>|>>)$/i.test(t)) { next = links[i].u; break; }
  }
  if (!next) {
    for (i = 0; i < links.length; i++) {
      if (numOf(links[i]) === cur + 1 && links[i].u.split('#')[0] !== String(base).split('#')[0]) { next = links[i].u; break; }
    }
  }
  if (!next) {
    var others = [];
    for (i = 0; i < links.length; i++) if (links[i].u.split('#')[0] !== String(base).split('#')[0]) others.push(links[i].u);
    if (others.length === 1) next = others[0];
  }
  out.next = next; out.total = total; out.current = cur;
  return out;
}
var RULE_HEAD = 'var baseUrl=String(typeof baseUrl==="string"?baseUrl:"");var clean="",DOC=null;\n';
var RULE_DOM_HELPERS = [rpArr, rpAll, rpRoot, rpQ, rpTag, rpAttr, rpSelf, rpPageInfo];
var RULE_IMG_HELPERS = [pickSrc, attrVal, isJunk, rAbs];
function ruleSrc(fn, helpers) {
  return helpers.map(String).join(';\n') + ';\n(' + String(fn) + ')';
}
var RULE_IF_RE = /\/\*@sy:if ([\w|]+)\*\/([\s\S]*?)\/\*@sy:end\*\//g;
function ruleSlim(fn, helpers, flags) {
  var src = ruleSrc(fn, helpers);
  if (!flags) return src;
  return src.replace(RULE_IF_RE, function (m, cond, body) {
    var keys = cond.split('|');
    for (var i = 0; i < keys.length; i++) if (flags[keys[i]]) return body;
    return '';
  });
}

var RULE_GENERAL = function (CFG, SEL, ATTR, FOLLOW, src, STYLE, UI, VIDEO, EPISODE, PAGER) {
  var html = String(src == null ? '' : src);
  baseUrl = String(typeof baseUrl === 'string' ? baseUrl : '');
  function rpDoClean(h) {
    return String(h).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');
  }
  function escHtml(s) {
    var A = String.fromCharCode(38);
    return String(s).replace(/&/g, A + 'amp;').replace(/</g, A + 'lt;').replace(/>/g, A + 'gt;').replace(/"/g, A + 'quot;');
  }
  /*@sy:if jump*/
  function rpTitleOf(h) {
    var m = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || h.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (!m) return '';
    var t = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    if (t.length > 60) t = t.substring(0, 60) + '…';
    return t;
  }
  /*@sy:end*/
  clean = rpDoClean(html);
  /*@sy:if jump*/
  var pageTitle = rpTitleOf(clean);
  /*@sy:end*/
  /*@sy:if text*/
  function rpKids(n) {
    if (!n) return [];
    try { if (n.childNodes && typeof n.childNodes.length === 'number') return rpArr(n.childNodes); } catch (e) {}
    try { if (typeof n.childNodes === 'function') return rpArr(n.childNodes()); } catch (e2) {}
    try { if (typeof n.children === 'function') return rpArr(n.children()); } catch (e3) {}
    return [];
  }
  function rpParent(n) {
    if (!n) return null;
    try { if (n.parentElement) return n.parentElement; } catch (e) {}
    try { if (typeof n.parent === 'function') return n.parent(); } catch (e2) {}
    return null;
  }
  function rpIsText(n) {
    try { if (typeof n.nodeType === 'number') return n.nodeType === 3 || n.nodeType === 4; } catch (e) {}
    return rpTag(n) === '#text';
  }
  function rpIsEl(n) {
    try { if (typeof n.nodeType === 'number') return n.nodeType === 1; } catch (e) {}
    var t = rpTag(n);
    return !!t && t.charAt(0) !== '#';
  }
  /*@sy:end*/
  /*@sy:if text|jump|episodes*/
  function rpTextOf(n) {
    if (!n) return '';
    try { if (typeof n.nodeValue === 'string') return n.nodeValue; } catch (e) {}
    try { if (typeof n.textContent === 'string') return n.textContent; } catch (e2) {}
    try { if (typeof n.text === 'function') return String(n.text()); } catch (e3) {}
    return '';
  }
  /*@sy:end*/
  /*@sy:if jump*/
  function playIdx(links) {
    var best = 0, bestScore = 0;
    for (var i = 0; i < links.length; i++) {
      var l = links[i] || {};
      var href = String(l.href || ''), text = String(l.text || '');
      var s = 0;
      if (/\/(?:play|vodplay|player|watch|video|bofang|vod)(?:[\/._-]|$)/i.test(href)) s += 100;
      if (/[-/]\d+-\d+-\d+\.html?$/i.test(href)) s += 60;
      if (/\.(?:m3u8|mp4|m4v|webm)(?:[?#]|$)/i.test(href)) s += 90;
      if (/立即播放|在线播放|点击播放|开始播放|播放正片|观看正片|立即观看|播放|观看/i.test(text)) s += 70;
      if (/\/(?:list|category|tag|tags|type|sort|topic|special|rank|index|search)(?:[\/._-]|$)|^\/?$|^\/list\/|^#|^javascript:/i.test(href)) s -= 90;
      if (/^(?:首页|分类|全部|更多|专题|排行|标签|导航|登录|注册)/.test(text)) s -= 50;
      if (s > bestScore) { bestScore = s; best = i; }
    }
    try { links.bestScore = bestScore; } catch (e) {}
    return bestScore > 0 ? best : 0;
  }
  /*@sy:end*/
  /*@sy:if jump*/
  /* ---------- 跳转页 ---------- */
  (function () {
    if (!SEL.jump && !SEL.line) return;
    function rpHasSel(v) {
      var arr = Array.isArray(v) ? v : [v];
      for (var zi = 0; zi < arr.length; zi++) if (arr[zi] && rpQ(arr[zi]).length) return true;
      return false;
    }
    function candidates(list) {
      var out = [], seen = {};
      for (var i = 0; i < list.length; i++) {
        var node = list[i];
        var arr = rpTag(node) === 'a' ? [node] : rpAll(node, 'a');
        for (var k = 0; k < arr.length; k++) {
          var a2 = arr[k];
          var h = rpAttr(a2, 'href') || rpAttr(a2, 'data-href');
          var t = rpTextOf(a2).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
          if (!t && !h) continue;
          var key = (h || '') + '|' + t;
          if (seen[key]) continue;
          seen[key] = 1;
          out.push({ a: a2, href: h, text: t });
        }
      }
      return out;
    }
    function pagePlayLinks() {
      var out = [], seen = {}, m;
      var idm = String(baseUrl).match(/\/(?:movie|detail|vod|show|book)\/(\d+)\.html?/i);
      var re = /href\s*=\s*['"]([^'"]*\/play\/[^'"]+)['"]/gi;
      while ((m = re.exec(String(html))) !== null && out.length < 3) {
        var u = rAbs(m[1]);
        if (!u || seen[u] || !/^https?:\/\//i.test(u)) continue;
        if (idm && u.indexOf('/' + idm[1] + '-') < 0) continue;
        seen[u] = 1;
        out.push({ a: null, href: u, text: '立即播放' });
      }
      return out;
    }
    function order(list, manual) {
      var idx;
      if (FOLLOW.auto !== false && manual <= 1) idx = playIdx(list);
      else idx = manual - 1;
      if (idx < 0 || idx >= list.length) idx = list.length - 1;
      var out = [list[idx]];
      for (var i = 0; i < list.length; i++) if (i !== idx) out.push(list[i]);
      return out;
    }
    if (typeof java === 'undefined' || !java.ajax) return;
    var list = SEL.line ? candidates(rpQ(SEL.line)) : [];
    if (!list.length && SEL.jump) list = candidates(rpQ(SEL.jump));
    var anyPlay = false;
    for (var qi = 0; qi < list.length; qi++) {
      if (/\/(?:play|vodplay|player|watch|bofang)(?:[\/._-]|$)/i.test(list[qi].href)) anyPlay = true;
    }
    if (!anyPlay) {
      var extra = pagePlayLinks();
      if (extra.length) list = extra.concat(list);
    }
    if (!list.length) return;
    var tries = order(list, SEL.line ? (FOLLOW.line || 1) : (FOLLOW.jump || 1));
    for (var ti = 0; ti < tries.length && ti < 3; ti++) {
      var a = tries[ti].a;
      var jh = a ? rAbs(rpAttr(a, ATTR.jump) || rpAttr(a, ATTR.line) || rpAttr(a, 'href') || rpAttr(a, 'data-href')) : rAbs(tries[ti].href || '');
      if (!jh || !/^https?:\/\//i.test(jh)) continue;
      try {
        var body = String(java.ajax(jh) || '');
        if (body.length < 200) continue;
        var oh = html, ob = baseUrl, oc = clean, ot = pageTitle, od = DOC;
        html = body; baseUrl = jh; clean = rpDoClean(html); DOC = null;
        var hit = rpHasSel(SEL.video) || (SEL.ep && rpQ(SEL.ep).length) || (SEL.line && rpQ(SEL.line).length) || rpHasSel(SEL.text) || rpHasSel(SEL.image);
        if (hit || ti >= tries.length - 1 || ti >= 2) {
          pageTitle = rpTitleOf(clean);
          return;
        }
        html = oh; baseUrl = ob; clean = oc; pageTitle = ot; DOC = od;
      } catch (e) {}
    }
  })();
  /*@sy:end*/
  /*@sy:if image*/
  /* ---------- 图片工具 ---------- */
  function httpsUp(u) {
    if (!u) return u;
    if (CFG.httpsImg === false) return u;
    return /^http:\/\//i.test(u) ? 'https://' + u.substring(7) : u;
  }
  /*@sy:end*/
  /*@sy:if text*/
  /* ---------- 文字 ---------- */
  var SKIP_TAG = { script: 1, style: 1, noscript: 1, iframe: 1, form: 1, button: 1, input: 1, select: 1, textarea: 1, svg: 1, canvas: 1, template: 1, video: 1, audio: 1, img: 1, picture: 1 };
  var KEEP_TAG = { a: 1, b: 1, strong: 1, em: 1, i: 1, u: 1, s: 1, mark: 1, sup: 1, sub: 1, code: 1, small: 1, span: 1, font: 1 };
  var NOISE_CLS = /(^|[\s_-])(ad|ads|advert|adverts|advertise|adsbygoogle|promo|promotion|sponsor|share|sharing|related|recommend|recommendation|comment|comments|breadcrumb|navbar|nav|menu|sidebar|footer|pager|pagination|toolbar|social|qrcode|weixin|wechat)([\s_-]|$)/i;
  function rpNoise(n) {
    var m = (rpAttr(n, 'class') + ' ' + rpAttr(n, 'id')).replace(/^\s+|\s+$/g, '');
    return !!m && NOISE_CLS.test(m);
  }
  function rpInline(n, depth) {
    if (depth > 10) return '';
    var out = '', kids = rpKids(n);
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (rpIsText(k)) { out += escHtml(rpTextOf(k)); continue; }
      if (!rpIsEl(k)) continue;
      var t = rpTag(k);
      if (t === 'br') { out += ' '; continue; }
      if (!t || SKIP_TAG[t] || rpNoise(k)) continue;
      var inner = rpInline(k, depth + 1);
      if (!inner) continue;
      if (t === 'a') {
        var h = rAbs(rpAttr(k, 'href'));
        out += h ? '<a href="' + escHtml(h) + '">' + inner + '</a>' : inner;
      } else if (KEEP_TAG[t]) out += '<' + t + '>' + inner + '</' + t + '>';
      else out += ' ' + inner + ' ';
    }
    return out;
  }
  function rpBlocksOf(box) {
    var raw = rpAll(box, 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,dd,td,figcaption');
    var own = raw.slice(0), parts = [];
    function trim(s) { return s.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
    function noisy(el) {
      var p = el, g = 0;
      while (p && g++ < 30) { if (rpNoise(p)) return true; if (p === box) break; p = rpParent(p); }
      return false;
    }
    function nested(el) {
      var p = rpParent(el), g = 0;
      while (p && g++ < 40) { if (own.indexOf(p) >= 0) return true; p = rpParent(p); }
      return false;
    }
    for (var i = 0; i < raw.length; i++) {
      var el = raw[i];
      if (nested(el) || noisy(el)) continue;
      var txt = trim(rpInline(el, 0));
      if (!txt) continue;
      if (/^h[1-6]$/.test(rpTag(el))) txt = '<b>' + txt + '</b>';
      parts.push('<p>' + txt + '</p>');
    }
    if (!parts.length) {
      var whole = trim(rpInline(box, 0));
      if (whole) parts.push('<p>' + whole + '</p>');
    }
    return parts.join('');
  }
  function pickText() {
    var sels = Array.isArray(SEL.text) ? SEL.text : [SEL.text];
    var outHtml = '', seen = {};
    for (var si = 0; si < sels.length; si++) {
      var sel = sels[si];
      if (!sel) continue;
      var box = rpQ(sel);
      if (!box.length) continue;
      for (var i = 0; i < box.length && i < 12; i++) {
        var block = rpBlocksOf(box[i]);
        if (!block) continue;
        var reP = /<p>[\s\S]*?<\/p>/g, mp;
        while ((mp = reP.exec(block)) !== null) {
          var one = mp[0], plain = one.replace(/<[^>]+>/g, '');
          if (seen[plain]) continue;
          seen[plain] = 1;
          outHtml += one;
        }
      }
    }
    return outHtml;
  }
  /*@sy:end*/
  /*@sy:if image*/
  /* ---------- 图片 ---------- */
  var imgs = [];
  if (CFG.image) (function () {
    var sels = Array.isArray(SEL.image) ? SEL.image : [SEL.image];
    var attrs = Array.isArray(ATTR.image) ? ATTR.image : [ATTR.image];
    if (!sels.length) return;
    var seen = {}, nosAll = [];
    function collect(tag, attrName) {
      var u = attrVal(tag, attrName) || pickSrc(tag);
      if (isJunk(u, tag)) return;
      u = rAbs(httpsUp(u));
      if (!u || seen[u]) return;
      seen[u] = 1;
      imgs.push(u);
    }
    for (var si = 0; si < sels.length; si++) {
      var sel = sels[si];
      if (!sel) continue;
      var nodes = rpQ(sel);
      if (!nodes.length) continue;
      var attrName = attrs[si] || '';
      var pool = [];
      for (var i = 0; i < nodes.length; i++) {
        var nd = nodes[i], tn = rpTag(nd);
        if (tn === 'img' || tn === 'source') pool.push(rpSelf(nd));
        else {
          if (attrName) { var selfTag = rpSelf(nd); if (attrVal(selfTag, attrName)) pool.push(selfTag); }
          var sub = rpAll(nd, 'img,source');
          for (var j = 0; j < sub.length; j++) pool.push(rpSelf(sub[j]));
          var ns = rpAll(nd, 'noscript');
          for (var n = 0; n < ns.length; n++) {
            var lit = String(rpSelf(ns[n])).match(/<img[^>]*>/gi) || [];
            for (var k = 0; k < lit.length; k++) nosAll.push({ tag: lit[k], attr: attrName });
          }
        }
      }
      for (var p = 0; p < pool.length; p++) collect(pool[p], attrName);
    }
    if (imgs.length < 2) for (var q = 0; q < nosAll.length; q++) collect(nosAll[q].tag, nosAll[q].attr);
    if (imgs.length > 300) imgs = imgs.slice(0, 300);
  })();
  /*@sy:end*/
  /* ---------- 视频 ---------- */
  /*@sy:if video*/
  var vids = [];
  /*@sy:end*/
  /*@sy:if videoFixed*/
  vids.push(String(CFG.videoFixed));
  /*@sy:end*/
  /*@sy:if videoDynamic*/
    (function () {
      var sels = Array.isArray(SEL.video) ? SEL.video : [SEL.video];
      var attrs = Array.isArray(ATTR.video) ? ATTR.video : [ATTR.video];
      if (!sels.length) return;
      var seen = {};
      function add(u) {
        u = rAbs(u);
        if (!u || seen[u]) return;
        if (!/\.(?:m3u8|mp4|m4v|webm|flv)(?:[?#]|$)/i.test(u)) return;
        seen[u] = 1;
        vids.push(u);
      }
      for (var si = 0; si < sels.length; si++) {
        var sel = sels[si];
        if (!sel) continue;
        var nodes = rpQ(sel);
        if (!nodes.length) continue;
        var attrName = attrs[si] || '';
        for (var i = 0; i < nodes.length; i++) {
          var nd = nodes[i], tn = rpTag(nd), own = rpSelf(nd);
          if (attrName) add(rpAttr(nd, attrName));
          if (tn === 'video' || tn === 'source' || tn === 'iframe') add(rpAttr(nd, attrName) || rpAttr(nd, 'src') || rpAttr(nd, 'data-src'));
          var vs = rpAll(nd, 'video,source,iframe');
          for (var vj = 0; vj < vs.length; vj++) add(rpAttr(vs[vj], attrName) || rpAttr(vs[vj], 'src') || rpAttr(vs[vj], 'data-src'));
          var dm = own.match(/data-(?:source-url|video-url|play-url|url)=['"]([^'"]+\.(?:m3u8|mp4)[^'"]*)['"]/i);
          if (dm) add(dm[1]);
          if (!vs.length && !dm) {
            var lm = own.match(/https?:\/\/[^'"\s]+\.(?:m3u8|mp4)[^'"\s]*/g) || [];
            for (var k = 0; k < lm.length; k++) add(lm[k]);
          }
        }
      }
    })();
    (function () {
      if (vids.length) return;
      var blocks = String(html).match(/<script[^>]*>[\s\S]*?<\/script>/gi) || [];
      var seen2 = {};
      function add2(u) {
        u = String(u || '').split('\\/').join('/');
        u = rAbs(u);
        if (!u || seen2[u]) return;
        if (!/\.(?:m3u8|mp4|m4v|webm|flv)(?:[?#]|$)/i.test(u)) return;
        seen2[u] = 1;
        vids.push(u);
      }
      for (var b = 0; b < blocks.length; b++) {
        var cm = blocks[b].match(/player_aaaa\s*=\s*(\{[\s\S]{0,2000}?\})\s*[;<]/);
        if (cm) {
          var em = cm[1].match(/"encrypt"\s*:\s*(\d+)/);
          var enc = em ? parseInt(em[1], 10) : 0;
          var um = cm[1].match(/"url"\s*:\s*"([^"]+)"/);
          if (um && enc === 0) add2(um[1]);
        }
      }
      if (!vids.length) {
        var re = /(['"])(https?:\/\/[^'"\s<>]+?\.(?:m3u8|mp4|m4v|webm))(?:\?[^'"\s<>]*)?\1/gi;
        for (var b2 = 0; b2 < blocks.length && vids.length < 5; b2++) {
          var m;
          re.lastIndex = 0;
          while ((m = re.exec(blocks[b2])) !== null) {
            add2(m[2]);
            if (vids.length >= 5) break;
          }
        }
      }
    })();
    /* 只有 iframe/播放页时，抓取 iframe 页面再解析直链 / player_aaaa */
    (function () {
      if (vids.length) return;
      if (typeof java === 'undefined' || !java.ajax) return;
      var sels = Array.isArray(SEL.video) ? SEL.video : [SEL.video];
      var attrs = Array.isArray(ATTR.video) ? ATTR.video : [ATTR.video];
      var ifs = [], seenIf = {};
      for (var si = 0; si < sels.length; si++) {
        var sel = sels[si];
        if (!sel) continue;
        var nodes = rpQ(sel);
        var attrName = attrs[si] || '';
        for (var i = 0; i < nodes.length; i++) {
          var nd = nodes[i];
          var own = rpSelf(nd);
          var tn = rpTag(nd);
          if (tn === 'iframe') {
            var su = rpAttr(nd, attrName) || rpAttr(nd, 'src') || rpAttr(nd, 'data-src');
            var au = rAbs(su);
            if (au && !seenIf[au]) { seenIf[au] = 1; ifs.push(au); }
          }
          var sub = rpAll(nd, 'iframe');
          for (var j = 0; j < sub.length; j++) {
            var su2 = rpAttr(sub[j], attrName) || rpAttr(sub[j], 'src') || rpAttr(sub[j], 'data-src');
            var au2 = rAbs(su2);
            if (au2 && !seenIf[au2]) { seenIf[au2] = 1; ifs.push(au2); }
          }
        }
      }
      for (var ii = 0; ii < ifs.length && ii < 3 && !vids.length; ii++) {
        var iu = ifs[ii];
        if (!/^https?:\/\//i.test(iu)) continue;
        var body = '';
        try { body = String(java.ajax(iu) || ''); } catch (e) { body = ''; }
        if (!body || body.length < 40) continue;
        var seen2 = {};
        function add3(u) {
          u = String(u || '').split('\\/').join('/').replace(/&amp;/g, '&');
          u = rAbs(u, iu);
          if (!u || seen2[u]) return;
          if (!/\.(?:m3u8|mp4|m4v|webm|flv)(?:[?#]|$)/i.test(u)) return;
          seen2[u] = 1;
          vids.push(u);
        }
        var cm = body.match(/player_aaaa\s*=\s*(\{[\s\S]{0,2000}?\})\s*[;<]/);
        if (cm) {
          var em = cm[1].match(/"encrypt"\s*:\s*(\d+)/);
          var enc = em ? parseInt(em[1], 10) : 0;
          var um = cm[1].match(/"url"\s*:\s*"([^"]+)"/);
          if (um) {
            var raw = um[1].replace(/\\\//g, '/');
            if (enc === 1) { try { raw = decodeURIComponent(raw); } catch (e1) {} }
            else if (enc === 2) {
              try { if (typeof atob === 'function') raw = atob(raw); } catch (e2) {}
            }
            if (enc === 0 || enc === 1 || enc === 2) add3(raw);
          }
        }
        var re = /(['"])(https?:\/\/[^'"\s<>]+?\.(?:m3u8|mp4|m4v|webm|flv))(?:\?[^'"\s<>]*)?\1/gi;
        var mm;
        while ((mm = re.exec(body)) !== null) { add3(mm[2]); if (vids.length >= 5) break; }
      }
    })();
  /*@sy:end*/
  /* ---------- 选集 ---------- */
  /*@sy:if episodes*/
  var eps = [];
  if (CFG.episodes) (function () {
    var seen = {};
    function scan(nodes) {
      var anchors = [];
      for (var xi = 0; xi < nodes.length; xi++) {
        var nd = nodes[xi];
        if (rpTag(nd) === 'a') { anchors.push(nd); continue; }
        var inner = rpAll(nd, 'a');
        for (var xj = 0; xj < inner.length; xj++) anchors.push(inner[xj]);
      }
      for (var i = 0; i < anchors.length && eps.length < 200; i++) {
        var A = anchors[i];
        var href = rAbs(rpAttr(A, ATTR.ep) || rpAttr(A, ATTR.line) || rpAttr(A, 'href') || rpAttr(A, 'data-href'));
        if (!href || seen[href]) continue;
        var label = rpTextOf(A).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
        if (!label) label = rpSelf(A).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
        if (!label || label.length > 40) continue;
        seen[href] = 1;
        var direct = /\.(?:m3u8|mp4|m4v|webm)(?:[?#]|$)/i.test(href);
        eps.push({ u: href, t: label, d: direct ? 1 : 0 });
      }
    }
    if (SEL.line) scan(rpQ(SEL.line));
    if (!eps.length && SEL.ep) scan(rpQ(SEL.ep));
  })();
  /*@sy:end*/
  /* ---------- 下一页：按已选翻页区自动识别下一页和总页数 ---------- */
  /*@sy:if image|paging*/
  var pInfo = rpPageInfo(rpRoot(), SEL.page, baseUrl);
  /*@sy:end*/
  /*@sy:if paging*/
  var nextUrl = pInfo.next || '';
  /*@sy:end*/
  /* ---------- 组装 ---------- */
  var out = '';
  if (STYLE) out = '<style>' + STYLE + '</style>';
  out = '<div id="rpwrap">' + out;
  /*@sy:if video*/
  if (CFG.video && vids.length) {
    var vs = '<div id="rpvbox"><div class="rpv" data-v="' + escHtml(vids[0] || '') + '">';
    vs += '<video id="rpv" controls muted preload="metadata" playsinline webkit-playsinline></video>';
    vs += '<div class="rpvctl"><span class="rpvbtn" data-act="b60">-1分钟</span><span class="rpvbtn" data-act="f60">+1分钟</span><span class="rpvbtn" data-act="pin">置顶</span><span class="rpvbtn" data-act="fs">全屏</span></div>';
    if (vids.length > 1) {
      vs += '<select id="rpvsel" style="width:100%;margin:0 0 8px;min-height:34px;padding:6px 10px;background:#262626;color:#eee;border:1px solid #444;border-radius:8px;font-size:13px">';
      for (var vi = 0; vi < vids.length; vi++) vs += '<option value="' + escHtml(vids[vi]) + '">视频 ' + (vi + 1) + '：' + escHtml(vids[vi]) + '</option>';
      vs += '</select><div class="rpvl">▶ 已提取 ' + vids.length + ' 个视频，默认播放第 1 个：' + (vids[0] || '') + '</div></div>';
    } else {
      vs += '<div class="rpvl">▶ 视频：' + (vids[0] || '') + '</div></div>';
    }
    out += vs + '</div>';
  }
  /*@sy:end*/
  /*@sy:if episodes*/
  if (CFG.episodes && eps.length) {
    var es = '<div id="rpep">';
    for (var ei = 0; ei < eps.length; ei++) {
      es += '<span class="ep' + (ei === 0 ? ' on' : '') + '" data-u="' + eps[ei].u + '" data-d="' + eps[ei].d + '" data-t="' + escHtml(eps[ei].t) + '">' + escHtml(eps[ei].t) + '</span>';
    }
    out += es + '</div>';
  }
  /*@sy:end*/
  /*@sy:if text*/
  if (CFG.text) {
    var txtHtml = pickText();
    if (txtHtml) out += '<div id="rptxt">' + txtHtml + '</div>';
  }
  /*@sy:end*/
  /*@sy:if image*/
  if (CFG.image) {
    var imgHtml = '';
    for (var gi = 0; gi < imgs.length; gi++) imgHtml += '<img src="' + escHtml(imgs[gi]) + '"' + (gi < 8 ? '' : ' loading="lazy"') + '>';
    if (imgHtml) out += '<div id="rpimg"><div class="rp-tag">' + imgs.length + '/' + (pInfo.current || 1) + '/' + (pInfo.total || (SEL.page ? 0 : 1)) + '</div>' + imgHtml + '</div>';
  }
  /*@sy:end*/
  if (out.indexOf('id="rptxt"') < 0 && out.indexOf('id="rpimg"') < 0 && out.indexOf('id="rpvbox"') < 0 && out.indexOf('id="rpep"') < 0) {
    out += '<div class="rp-tag">没有取到内容 · 回拾源点选要提取的区域</div>';
  }
  /*@sy:if paging*/
  if (SEL.page) out += '<div id="rpnext" data-next="' + escHtml(nextUrl) + '" data-pages="' + (pInfo.total || 0) + '"></div>';
  /*@sy:end*/
  out += VIDEO + EPISODE + PAGER + UI;
  out += '</div>';
  result = out;
  return out;
};

var RULE_IMAGE = function (CFG, SEL, ATTR, PAGE, src, STYLE, UI, PAGER) {
  var imgs = [], pageTitle = '', nextUrl = '';
  var html = String(src == null ? '' : src);
  baseUrl = String(typeof baseUrl === 'string' ? baseUrl : '');
  function rpEsc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var seen = {};
  function add(u, tag) {
    if (!u || isJunk(u, tag)) return;
    if (CFG.httpsImg !== false && /^http:\/\//i.test(u)) u = 'https://' + u.substring(7);
    u = rAbs(u);
    if (!u || seen[u]) return;
    seen[u] = 1;
    imgs.push(u);
  }
  clean = String(html).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');
  var tm = clean.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || clean.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (tm) {
    pageTitle = tm[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    if (pageTitle.length > 60) pageTitle = pageTitle.substring(0, 60) + '…';
  }
  var sels = Array.isArray(SEL) ? SEL : [SEL];
  var attrs = Array.isArray(ATTR) ? ATTR : [ATTR];
  for (var si = 0; si < sels.length; si++) {
    var sel = sels[si];
    if (!sel) continue;
    var nodes = rpAll(rpRoot(), sel);
    var attrName = attrs[si] || '';
    for (var ni = 0; ni < nodes.length; ni++) {
      var nd = nodes[ni], tn = rpTag(nd);
      if (tn === 'img' || tn === 'source') { var tg = rpSelf(nd); add(attrVal(tg, attrName) || pickSrc(tg), tg); continue; }
      if (attrName) { var st = rpSelf(nd), av = attrVal(st, attrName); if (av) add(av, st); }
      var sub = rpAll(nd, 'img,source');
      for (var sj = 0; sj < sub.length; sj++) { var st2 = rpSelf(sub[sj]); add(attrVal(st2, attrName) || pickSrc(st2), st2); }
    }
  }
  if (imgs.length > 300) imgs = imgs.slice(0, 300);
  var pInfo = { next: '', total: 0 };
  if (CFG.paging && PAGE) pInfo = rpPageInfo(rpRoot(), PAGE, baseUrl);
  nextUrl = pInfo.next || '';
  var out = '', imgHtml = '';
  for (var gi = 0; gi < imgs.length; gi++) imgHtml += '<img src="' + rpEsc(imgs[gi]) + '"' + (gi < 8 ? '' : ' loading="lazy"') + '>';
  if (imgHtml) {
    out = '<style>' + STYLE + '</style><div id="rpimg"><div class="rp-tag">' + imgs.length + '/' + (pInfo.current || 1) + '/' + (pInfo.total || (PAGE ? 0 : 1)) + '</div>' + imgHtml + '</div>';
    if (CFG.paging) out += '<div id="rpnext" data-next="' + rpEsc(nextUrl) + '" data-pages="' + (pInfo.total || 0) + '"></div>' + PAGER;
    out += UI;
  } else {
    out = '<div class="rp-tag">没有取到内容 · 回拾源点选要提取的区域</div>';
  }
  if (out) out = '<div id="rpwrap">' + out + '</div>';
  result = out;
  return out;
};

var RULE_FAST = function (CFG, ATTR, RE, PARENT, src, STYLE, UI) {
  var html = String(src == null ? '' : src);
  baseUrl = String(typeof baseUrl === 'string' ? baseUrl : '');
  var out = '', seen = {}, imgCount = 0;
  function add(u, t) {
    if (isJunk(u, t)) return;
    if (CFG.httpsImg !== false && /^http:\/\//i.test(u)) u = 'https://' + u.substring(7);
    u = rAbs(u);
    if (!u || seen[u]) return;
    seen[u] = 1;
    out += '<img src="' + String(u).replace(/"/g, '&quot;') + '"' + (imgCount < 8 ? '' : ' loading="lazy"') + '>';
    imgCount++;
  }
  var m, reTarget = new RegExp(RE, 'gi');
  if (PARENT) {
    var reParent = new RegExp(PARENT, 'gi');
    while ((m = reParent.exec(html))) {
      var chunk = html.slice(m.index + m[0].length, m.index + m[0].length + 20000);
      reTarget.lastIndex = 0;
      var a = reTarget.exec(chunk);
      if (a) add(a[1], a[0]);
    }
  } else {
    while ((m = reTarget.exec(html))) add(attrVal(m[0], ATTR) || pickSrc(m[0]), m[0]);
  }
  if (out) out = '<div id="rpwrap">' + '<style>' + STYLE + '</style><div id="rpimg">' + out + '</div>' + UI + '</div>';
  result = out;
  return out;
};

var VIDEO_BODY = function () {
  var CDN = [
    'https://cdn.bootcdn.net/ajax/libs/hls.js/1.5.7/hls.min.js',
    'https://cdn.staticfile.net/hls.js/1.5.7/hls.min.js',
    'https://cdn.jsdelivr.net/npm/hls.js@1.5.7/dist/hls.min.js',
    'https://unpkg.com/hls.js@1.5.7/dist/hls.min.js'
  ];
  var waiters = [], trying = false, ready = false, hlsInst = null;
  function flush() {
    var q = waiters; waiters = [];
    for (var k = 0; k < q.length; k++) { try { q[k](); } catch (e) {} }
  }
  function withHls(fn) {
    if (ready) { fn(); return; }
    waiters.push(fn);
    if (trying) return;
    trying = true;
    (function next(i) {
      if (i >= CDN.length) { trying = false; flush(); return; }
      var s = document.createElement('script');
      s.src = CDN[i];
      s.onload = function () { ready = true; trying = false; flush(); };
      s.onerror = function () { next(i + 1); };
      document.head.appendChild(s);
    })(0);
  }
  function attach(v, u) {
    if (!v || !u) return;
    if (hlsInst) { try { hlsInst.destroy(); } catch (e) {} hlsInst = null; }
    var native = v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl');
    if (!/\.m3u8(?:[?#]|$)/i.test(u) || native) {
      v.src = u;
      try { v.load(); } catch (e0) {}
      return;
    }
    withHls(function () {
      if (window.Hls && window.Hls.isSupported()) {
        hlsInst = new window.Hls();
        hlsInst.loadSource(u);
        hlsInst.attachMedia(v);
      } else {
        v.src = u;
        try { v.load(); } catch (e1) {}
      }
      try { v.play(); } catch (e2) {}
    });
  }
  function setPin(box, on) {
    if (!box) return;
    if (on) {
      if (!box.__rpSp) {
        var sp = document.createElement('div');
        sp.className = 'rpvsp';
        sp.style.height = (box.offsetHeight || 240) + 'px';
        box.parentNode.insertBefore(sp, box);
        box.__rpSp = sp;
      }
      box.classList.add('pinned');
    } else {
      box.classList.remove('pinned');
      if (box.__rpSp) { try { box.__rpSp.parentNode.removeChild(box.__rpSp); } catch (e0) {} box.__rpSp = null; }
    }
    var btn = box.querySelector('[data-act="pin"]');
    if (btn) btn.textContent = on ? '取消置顶' : '置顶';
  }
  function isNativeFs(v) {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || (v && v.webkitDisplayingFullscreen));
  }
  function toggleFs(box) {
    var v = box ? box.querySelector('video') : null;
    if (!v) return;
    if (isNativeFs(v)) {
      try {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        else if (v.webkitExitFullscreen) v.webkitExitFullscreen();
      } catch (e0) {}
      return;
    }
    try {
      if (v.requestFullscreen) v.requestFullscreen();
      else if (v.webkitRequestFullscreen) v.webkitRequestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    } catch (e1) {}
  }
  var boxes = document.querySelectorAll('.rpv');
  for (var i = 0; i < boxes.length; i++) {
    var bv = boxes[i].querySelector('video');
    var bu = boxes[i].getAttribute('data-v') || '';
    if (bv && bu) attach(bv, bu);
  }
  function play(u) {
    var v = document.getElementById('rpv');
    if (!v) return;
    attach(v, u);
    try { v.play(); } catch (e3) {}
    var box = v.closest ? v.closest('.rpv') : (v.parentNode || null);
    var lab = box ? box.querySelector('.rpvl') : null;
    if (lab) lab.textContent = '▶ ' + u;
    var sel = document.getElementById('rpvsel');
    if (sel) {
      for (var si = 0; si < sel.options.length; si++) {
        if (sel.options[si].value === u) { sel.selectedIndex = si; break; }
      }
    }
  }
  window.__rpPlay = play;
  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== document && !(t.getAttribute && t.getAttribute('data-act'))) t = t.parentNode;
    if (!t || t === document) return;
    var act = t.getAttribute('data-act');
    var v = document.getElementById('rpv');
    if (!v) return;
    var box = v.closest ? v.closest('.rpv') : (v.parentNode || null);
    if (act === 'pin') { if (box) setPin(box, !box.classList.contains('pinned')); return; }
    if (act === 'fs') { if (box) toggleFs(box); return; }
    if (act !== 'b60' && act !== 'f60') return;
    var delta = act === 'b60' ? -60 : 60;
    var nt = v.currentTime + delta;
    if (nt < 0) nt = 0;
    if (isFinite(v.duration) && nt > v.duration) nt = v.duration;
    try { v.currentTime = nt; } catch (e4) {}
  });

  var vsel = document.getElementById('rpvsel');
  if (vsel) {
    vsel.addEventListener('change', function () {
      if (window.__rpPlay) window.__rpPlay(vsel.value);
    });
  }
};

var EPISODE_BODY = function () {
  var bar = document.getElementById('rpep');
  if (!bar) return;
  function parse(h) {
    var m = h.match(/https?:\/\/[^'"\\\s]+\.(?:m3u8|mp4)[^'"\\\s]*/i);
    return m ? m[0] : '';
  }
  function pick(el) {
    var u = el.getAttribute('data-u') || '';
    var direct = el.getAttribute('data-d') === '1';
    var buttons = bar.querySelectorAll('.ep');
    for (var i = 0; i < buttons.length; i++) buttons[i].className = 'ep';
    el.className = 'ep on';
    if (direct) { if (window.__rpPlay) window.__rpPlay(u); return; }
    el.textContent = el.getAttribute('data-t') + '…';
    fetch(u).then(function (r) { return r.text(); }).then(function (h) {
      var m = parse(h);
      el.textContent = el.getAttribute('data-t');
      if (m && window.__rpPlay) window.__rpPlay(m);
    }).catch(function () { el.textContent = el.getAttribute('data-t'); });
  }
  bar.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== bar && !(t.className && String(t.className).indexOf('ep') > -1)) t = t.parentNode;
    if (t && t !== bar) pick(t);
  });
};


function P_ABS(u, base) {
  if (!(u = String(u || '').trim()) || /^data:/i.test(u) || /^javascript:/i.test(u) || u.charAt(0) === '#') return '';
  if (u.indexOf('//') === 0) u = 'https:' + u;
  if (/^https?:\/\//i.test(u)) return u;
  var e = base || '';
  if (!e) return u;
  var a = e.match(/^(https?:\/\/[^\/?#]+)/i);
  if (!a) return u;
  if (u.charAt(0) === '/') return a[1] + u;
  var d = e.split('#')[0].split('?')[0];
  if (d.charAt(d.length - 1) !== '/') d = d.replace(/\/[^\/]*$/, '/');
  while (u.indexOf('./') === 0) u = u.substring(2);
  while (u.indexOf('../') === 0) {
    u = u.substring(3);
    if (d.charAt(d.length - 1) === '/') d = d.substring(0, d.length - 1);
    var q = d.lastIndexOf('/');
    if (q >= 0) d = d.substring(0, q + 1);
  }
  return d + u;
}
function P_JUNK(u) {
  if (!u || /^data:/i.test(u) || /\/timg\//i.test(u)) return true;
  if (/\.(?:svg|ico)(?:[?#]|$)/i.test(u)) return true;
  if (/\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(u)) return true;
  var f = String(u).split('/').pop().split(/[?#]/)[0].split('.')[0].toLowerCase();
  var bad = ['spacer', 'blank', 'pixel', 'tracking', '1x1', 'transparent', 'loading', 'placeholder', 'lazy', 'spinner', 'avatar', 'emoji', 'smilie', 'smiley', 'qrcode', 'qr', 'logo', 'icon', 'badge', 'banner', 'advert'];
  for (var i = 0; i < bad.length; i++) if (f.indexOf(bad[i]) === 0) return true;
  return false;
}
function P_PXSRC(el, attrName) {
  var u = (attrName && el.getAttribute(attrName)) || el.getAttribute('data-src') || el.getAttribute('data-original') || el.getAttribute('data-lazy-src') || el.getAttribute('data-echo') || el.getAttribute('data-real-src') || el.getAttribute('data-original-src') || el.getAttribute('data-img') || el.getAttribute('data-image') || '';
  if (u) return u;
  var ss = el.getAttribute('srcset') || el.getAttribute('data-srcset') || '';
  if (ss) {
    var cs = ss.split(','), best = '', bw = -1;
    for (var i = 0; i < cs.length; i++) {
      var p = cs[i].replace(/^\s+|\s+$/g, '').split(/\s+/);
      if (!p[0]) continue;
      var w = 0, m = p[1] ? p[1].match(/(\d+)([wx])/i) : null;
      if (m) w = parseInt(m[1], 10) * (m[2].toLowerCase() === 'x' ? 1000 : 1);
      if (w >= bw) { bw = w; best = p[0]; }
    }
    if (best) return best;
  }
  return el.getAttribute('src') || '';
}
function P_HREFOF(el) {
  var h = (el.getAttribute && (el.getAttribute('href') || el.getAttribute('data-href') || el.getAttribute('data-url') || el.getAttribute('data-next'))) || '';
  if (!h || h === '#' || /^javascript:/i.test(h)) return '';
  return h;
}
function P_PAGEINFO(d, sel, base) {
  var out = { next: '', total: 0, current: 0 };
  if (!sel) return out;
  var ns;
  try { ns = d.querySelectorAll(sel); } catch (e) { return out; }
  var links = [], seen = {};
  function add(a) {
    var h = P_HREFOF(a);
    if (!h) return;
    var u = P_ABS(h, base);
    if (!u) return;
    var k = u + '|' + String(a.textContent || '');
    if (seen[k]) return;
    seen[k] = 1;
    links.push({ a: a, u: u });
  }
  for (var i = 0; i < ns.length; i++) {
    var n = ns[i];
    if (/^A$/i.test(n.tagName || '')) add(n);
    else if (n.querySelectorAll) {
      var aa = n.querySelectorAll('a');
      for (var j = 0; j < aa.length; j++) add(aa[j]);
    }
  }
  if (!links.length) return out;
  function txt(a) { return String(a.textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
  function numUrl(u) {
    var s = String(u || '');
    var m = s.match(/[?&](?:page|paged|pageno|pg|p)=(\d{1,4})/i)
      || s.match(/(?:page|paged|pageno|pg|p)[\/=_-](\d{1,4})(?:[\/?#.]|$)/i)
      || s.match(/[\/_-](\d{1,4})(?:\.html?|[\/?#]|$)/i);
    return m ? parseInt(m[1], 10) : 0;
  }
  function numOf(x) {
    var t = txt(x.a);
    if (/^(下一页|下页|下一章|后一页|next|›|»|>|>>|上一页|上页|prev|‹|«|<|<<|首页)$/i.test(t)) return 0;
    if (/^\d{1,4}$/.test(t)) return parseInt(t, 10);
    return numUrl(x.u);
  }
  function hasNum() {
    for (var k = 0; k < links.length; k++) if (numOf(links[k]) > 0) return true;
    return false;
  }
  if (!hasNum() && ns.length) {
    var p = ns[0].parentNode;
    for (var dep = 0; p && dep < 3; dep++, p = p.parentNode) {
      var tg = String(p.tagName || '').toUpperCase();
      if (tg === 'BODY' || tg === 'HTML' || tg === 'MAIN') break;
      var before = links.length;
      var aa = p.querySelectorAll ? p.querySelectorAll('a') : [];
      for (var k = 0; k < aa.length; k++) add(aa[k]);
      if (links.length > before && hasNum()) break;
    }
  }
  var cur = numUrl(base) || 0, total = 0;
  for (i = 0; i < links.length; i++) {
    var x = links[i], v = numOf(x);
    if (v > total) total = v;
    var cls = (x.a.className || '') + ' ' + (x.a.id || '');
    if (v && (/(^|[\s_-])(active|current|cur|on|selected)([\s_-]|$)/i.test(cls) || x.a.getAttribute('aria-current'))) {
      if (!cur) cur = v;
    }
  }
  if (!cur) {
    for (i = 0; i < links.length; i++) if (numOf(links[i]) === 1) { cur = 1; break; }
    if (!cur) cur = 1;
  }
  var next = '';
  for (i = 0; i < links.length; i++) {
    var t = txt(links[i].a), rel = String(links[i].a.getAttribute('rel') || '');
    if (links[i].u.split('#')[0] === String(base).split('#')[0]) continue;
    if (/^next$/i.test(rel) || /^(下一页|下页|下一章|后一页|next|›|»|>|>>)$/i.test(t)) { next = links[i].u; break; }
  }
  if (!next) {
    for (i = 0; i < links.length; i++) {
      if (numOf(links[i]) === cur + 1 && links[i].u.split('#')[0] !== String(base).split('#')[0]) { next = links[i].u; break; }
    }
  }
  if (!next) {
    var others = [];
    for (i = 0; i < links.length; i++) if (links[i].u.split('#')[0] !== String(base).split('#')[0]) others.push(links[i].u);
    if (others.length === 1) next = others[0];
  }
  out.next = next; out.total = total; out.current = cur;
  return out;
}
function P_CURRENTPAGE(box) {
  var ms = box.querySelectorAll('.rp-page');
  var vh = window.innerHeight || document.documentElement.clientHeight || 0;
  var cur = 1;
  for (var i = 0; i < ms.length; i++) {
    var r = ms[i].getBoundingClientRect();
    if (r.top <= vh * 0.6) {
      var p = parseInt(ms[i].getAttribute('data-rp-page'), 10);
      if (!p || p <= cur) continue;
      cur = p;
    }
  }
  return cur;
}
function P_END() {
  var w = document.getElementById('rpwrap') || document.body;
  if (!w || document.getElementById('rp-end')) return;
  var d = document.createElement('div');
  d.id = 'rp-end';
  d.className = 'rp-end';
  d.textContent = '全部加载完毕';
  w.appendChild(d);
}
var PAGER_HELPERS = [P_ABS, P_JUNK, P_PXSRC, P_HREFOF, P_PAGEINFO, P_CURRENTPAGE, P_END];

var PAGER_BODY = function (CFG, SEL, ATTR) {
  var ld = document.getElementById('rpnext');
  if (!ld) return;
  if (!CFG.max) CFG.max = 50;
  var nx = ld.getAttribute('data-next') || '';
  var info0 = P_PAGEINFO(document, SEL.page, location.href);
  if (!nx) nx = info0.next || '';
  if (info0.total) ld.setAttribute('data-pages', String(info0.total));
  var pn = 2, ing = false, curBase = '';
  var seen = {}, went = {}, io = null;
  var imgMode = !!CFG.image;
  if (nx) went[nx] = 1;
  (function () {
    var els = document.querySelectorAll('#rpimg img');
    for (var i = 0; i < els.length; i++) {
      seen[els[i].getAttribute('src') || ''] = 1;
      if (imgMode) els[i].setAttribute('data-rp-page', '1');
    }
  })();
  if (!nx) { ld.textContent = ''; P_END(); return; }
  if (imgMode) {
    var box0 = document.getElementById('rpimg');
    if (box0) {
      var mk0 = document.createElement('div');
      mk0.className = 'rp-page';
      mk0.setAttribute('data-rp-page', '1');
      mk0.style.height = '1px';
      box0.insertBefore(mk0, box0.firstChild);
    }
  }
  var SKIP = { script: 1, style: 1, noscript: 1, iframe: 1, form: 1, button: 1, input: 1, select: 1, textarea: 1, svg: 1, canvas: 1, template: 1, video: 1, audio: 1, img: 1, picture: 1 };
  var KEEP = { a: 1, b: 1, strong: 1, em: 1, i: 1, u: 1, s: 1, mark: 1, sup: 1, sub: 1, code: 1, small: 1, span: 1, font: 1 };
  var NOISE = /(^|[\s_-])(ad|ads|advert|adverts|advertise|adsbygoogle|promo|promotion|sponsor|share|sharing|related|recommend|recommendation|comment|comments|breadcrumb|navbar|nav|menu|sidebar|footer|pager|pagination|toolbar|social|qrcode|weixin|wechat)([\s_-]|$)/i;
  function attr(el, a) { return (el && el.getAttribute && el.getAttribute(a)) || ''; }
  function isNoise(el) {
    var m = (attr(el, 'class') + ' ' + attr(el, 'id')).replace(/^\s+|\s+$/g, '');
    return !!m && NOISE.test(m);
  }
  function esc(s) {
    var A = String.fromCharCode(38);
    return String(s).replace(/&/g, A + 'amp;').replace(/</g, A + 'lt;').replace(/>/g, A + 'gt;').replace(/"/g, A + 'quot;');
  }
  function inline(node, depth) {
    if (depth > 10) return '';
    var out = '';
    for (var n = node.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 || n.nodeType === 4) { out += esc(n.nodeValue); continue; }
      if (n.nodeType !== 1) continue;
      var t = String(n.tagName || '').toLowerCase();
      if (t === 'br') { out += ' '; continue; }
      if (!t || SKIP[t] || isNoise(n)) continue;
      var inner = inline(n, depth + 1);
      if (!inner) continue;
      if (t === 'a') {
        var h = P_ABS(attr(n, 'href'), curBase);
        out += h ? '<a href="' + esc(h) + '">' + inner + '</a>' : inner;
      } else if (KEEP[t]) out += '<' + t + '>' + inner + '</' + t + '>';
      else out += ' ' + inner + ' ';
    }
    return out;
  }
  function blocks(box) {
    var raw = box.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,dd,td,figcaption');
    var own = [], i;
    for (i = 0; i < raw.length; i++) own.push(raw[i]);
    var parts = [];
    function trim(x) { return x.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
    function noisy(el) {
      var p = el, g = 0;
      while (p && g++ < 30) { if (isNoise(p)) return true; if (p === box) break; p = p.parentNode; }
      return false;
    }
    function nested(el) {
      var p = el.parentNode, g = 0;
      while (p && g++ < 40) { if (own.indexOf(p) >= 0) return true; p = p.parentNode; }
      return false;
    }
    for (i = 0; i < own.length; i++) {
      var el = own[i];
      if (nested(el) || noisy(el)) continue;
      if (/^h[1-6]$/i.test(el.tagName || '')) continue;
      var txt = trim(inline(el, 0));
      if (!txt) continue;
      parts.push(txt);
    }
    if (!parts.length) {
      var whole = trim(inline(box, 0));
      if (whole) parts.push(whole);
    }
    return parts;
  }
  function existing(doc) {
    var set = {}, tb = doc.getElementById('rptxt');
    if (!tb) return set;
    var ps = tb.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var tx = String(ps[i].textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
      if (tx) set[tx] = 1;
    }
    return set;
  }
  function pxText(d, skip) {
    var sels = Array.isArray(SEL.text) ? SEL.text : [SEL.text];
    var out = '', seenLocal = {};
    for (var si = 0; si < sels.length; si++) {
      var sel = sels[si];
      if (!sel) continue;
      var boxes = d.querySelectorAll(sel);
      for (var i = 0; i < boxes.length && i < 12; i++) {
        var arr = blocks(boxes[i]);
        for (var j = 0; j < arr.length; j++) {
          var plain = arr[j].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
          if ((skip && skip[plain]) || seenLocal[plain]) continue;
          seenLocal[plain] = 1;
          out += '<p>' + arr[j] + '</p>';
        }
      }
    }
    return out;
  }
  function pxImgs(d) {
    var sels = Array.isArray(SEL.image) ? SEL.image : [SEL.image];
    var attrs = Array.isArray(ATTR) ? ATTR : [ATTR];
    var urls = [];
    for (var si = 0; si < sels.length; si++) {
      var sel = sels[si];
      if (!sel) continue;
      var attrName = attrs[si] || '';
      var nodes = d.querySelectorAll(sel), pool = [], i, j;
      for (i = 0; i < nodes.length; i++) {
        var nd = nodes[i];
        if (nd.tagName && /^(IMG|SOURCE)$/i.test(nd.tagName)) { pool.push(nd); continue; }
        if (attrName && attr(nd, attrName)) pool.push(nd);
        var sub = nd.querySelectorAll('img,source');
        for (j = 0; j < sub.length; j++) pool.push(sub[j]);
        var ns = nd.querySelectorAll('noscript');
        for (j = 0; j < ns.length; j++) {
          var lit = String(ns[j].textContent || '');
          if (lit.indexOf('<img') < 0) continue;
          var nd2 = new DOMParser().parseFromString(lit, 'text/html');
          var im2 = nd2.querySelectorAll('img');
          for (var k = 0; k < im2.length; k++) pool.push(im2[k]);
        }
      }
      for (i = 0; i < pool.length; i++) {
        var el = pool[i];
        var cid = attr(el, 'class') + ' ' + attr(el, 'id');
        if (NOISE.test(cid)) continue;
        if (/(^|[\s_-])(logo|icon|avatar|qrcode|banner|advert|emoji|sprit)([\s_-]|$)/i.test(cid + ' ' + attr(el, 'alt'))) continue;
        var u = P_PXSRC(el, attrName);
        if (!u || P_JUNK(u)) continue;
        u = P_ABS(u, curBase);
        if (!u || seen[u]) continue;
        seen[u] = 1;
        urls.push(u);
      }
    }
    return urls;
  }
  function imagesReady() {
    var ims = document.querySelectorAll('#rpimg img');
    for (var i = 0; i < ims.length; i++) if (!(ims[i].__rpLoaded || ims[i].complete)) return false;
    return true;
  }
  function nearBottom() {
    try {
      var r = ld.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      return r.top <= vh + 200;
    } catch (e) { return false; }
  }
  function ensureAhead() {
    if (!nx || ing || window.__rpPause) return;
    var cur = P_CURRENTPAGE(document);
    var target = Math.min(CFG.max || 50, cur + 1);
    if (pn - 1 >= target) return;
    fetchNext().then(function () { if (nx && !ing) setTimeout(ensureAhead, 60); });
  }
  function maybeFetch() {
    if (!nx || ing) return;
    if (imgMode) { ensureAhead(); return; }
    if (!imagesReady()) return;
    if (!nearBottom()) return;
    fetchNext();
  }
  function watchImgs() {
    var ims = document.querySelectorAll('#rpimg img');
    for (var i = 0; i < ims.length; i++) {
      var im = ims[i];
      if (im.__rpWatch) continue;
      im.__rpWatch = 1;
      im.addEventListener('load', maybeFetch);
      im.addEventListener('error', maybeFetch);
    }
  }
  function append(h, base) {
    curBase = base;
    var d = new DOMParser().parseFromString(h, 'text/html');
    var info = P_PAGEINFO(d, SEL.page, base);
    var nk = info.next, i;
    if (info.total) ld.setAttribute('data-pages', String(info.total));
    if (nk && went[nk]) nk = '';
    var txt = CFG.text ? pxText(d, existing(document)) : '';
    var ims = CFG.image ? pxImgs(d) : [];
    if (txt) {
      var tb = document.getElementById('rptxt');
      if (!tb) {
        tb = document.createElement('div');
        tb.id = 'rptxt';
        var wrap = document.getElementById('rpwrap');
        if (wrap) wrap.insertBefore(tb, ld); else tb = null;
      }
      if (tb) tb.insertAdjacentHTML('beforeend', '<div class="rp-tag">第 ' + pn + ' 页</div>' + txt);
    }
    if (ims.length) {
      var box = document.getElementById('rpimg');
      if (box) {
        if (imgMode) {
          var mk = document.createElement('div');
          mk.className = 'rp-page';
          mk.setAttribute('data-rp-page', String(pn));
          mk.style.height = '1px';
          box.appendChild(mk);
        }
        var tag = document.createElement('div');
        tag.className = 'rp-tag';
        var tp = parseInt(ld.getAttribute('data-pages'), 10) || 0;
        tag.textContent = ims.length + '/' + pn + '/' + tp;
        box.appendChild(tag);
        for (i = 0; i < ims.length; i++) {
          var im = document.createElement('img');
          im.setAttribute('loading', 'lazy');
          im.src = ims[i];
          if (imgMode) im.setAttribute('data-rp-page', String(pn));
          box.appendChild(im);
        }
      }
    }
    nx = nk;
    if (nx) went[nx] = 1;
    pn++;
    if (pn > CFG.max) nx = '';
    ld.setAttribute('data-next', nx || '');
    if (!nx) { ld.textContent = ''; P_END(); }
    watchImgs();
    if (nx && io) {
      try { io.unobserve(ld); io.observe(ld); } catch (e) {}
    }
    if (nx) setTimeout(function () { maybeFetch(); }, 300);
  }
  function fetchNext() {
    if (!nx || ing) return Promise.resolve();
    ing = true;
    var cur = nx;
    return fetch(cur).then(function (r) { return r.text(); })
      .then(function (h) { ing = false; append(h, cur); })
      .catch(function () { ing = false; nx = ''; ld.textContent = ''; });
  }
  ld.addEventListener('click', fetchNext);
  if (imgMode) window.__rpPager = { resume: ensureAhead };
  if (window.IntersectionObserver) {
    io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) maybeFetch();
    }, { rootMargin: '200px' });
    io.observe(ld);
  } else {
    ld.textContent = '下拉加载下一页';
  }
  watchImgs();
  if (imgMode) {
    var scrollT = 0;
    function onScroll() {
      if (scrollT) return;
      scrollT = setTimeout(function () { scrollT = 0; ensureAhead(); }, 60);
    }
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    setTimeout(function () { ensureAhead(); }, 300);
  } else {
    setTimeout(function () { maybeFetch(); }, 300);
  }
};

var PAGER_IMAGE_BODY = function (CFG, SEL, ATTR, PAGE) {
  var ld = document.getElementById('rpnext');
  if (!ld) return;
  if (!CFG.max) CFG.max = 50;
  var nx = ld.getAttribute('data-next') || '';
  var info0 = P_PAGEINFO(document, PAGE, location.href);
  if (!nx) nx = info0.next || '';
  if (info0.total) ld.setAttribute('data-pages', String(info0.total));
  if (!nx) { ld.textContent = ''; P_END(); return; }
  var pn = 2, ing = false, seen = {}, went = {}, curBase = '', scrollT = 0;
  var box = document.getElementById('rpimg');
  if (!box) return;
  var els = box.querySelectorAll('img');
  for (var i = 0; i < els.length; i++) {
    seen[els[i].getAttribute('src') || ''] = 1;
    els[i].setAttribute('data-rp-page', '1');
  }
  var mk = document.createElement('div');
  mk.className = 'rp-page';
  mk.setAttribute('data-rp-page', '1');
  mk.style.height = '1px';
  box.insertBefore(mk, box.firstChild);
  went[nx] = 1;
  function pxImgs(d) {
    var sels = Array.isArray(SEL) ? SEL : [SEL];
    var attrs = Array.isArray(ATTR) ? ATTR : [ATTR];
    var urls = [];
    for (var si = 0; si < sels.length; si++) {
      var sel = sels[si];
      if (!sel) continue;
      var attrName = attrs[si] || '';
      var nodes;
      try { nodes = d.querySelectorAll(sel); } catch (e) { continue; }
      var pool = [], j, k;
      for (var ni = 0; ni < nodes.length; ni++) {
        var nd = nodes[ni], tn = String(nd.tagName || '').toLowerCase();
        if (tn === 'img' || tn === 'source') { pool.push(nd); continue; }
        if (attrName && nd.getAttribute(attrName)) pool.push(nd);
        var sub = nd.querySelectorAll('img,source');
        for (j = 0; j < sub.length; j++) pool.push(sub[j]);
      }
      for (k = 0; k < pool.length; k++) {
        var el = pool[k];
        var u = P_PXSRC(el, attrName);
        if (!u || P_JUNK(u)) continue;
        u = P_ABS(u, curBase);
        if (!u || seen[u]) continue;
        seen[u] = 1;
        urls.push(u);
      }
    }
    return urls;
  }
  function watchImgs() {
    var ims = box.querySelectorAll('img');
    for (var i = 0; i < ims.length; i++) {
      var im = ims[i];
      if (im.__rpW) continue;
      im.__rpW = 1;
      im.addEventListener('load', ensureAhead);
      im.addEventListener('error', ensureAhead);
    }
  }
  function ensureAhead() {
    if (!nx || ing || window.__rpPause) return;
    var cur = P_CURRENTPAGE(box);
    var target = Math.min(CFG.max || 50, cur + 1);
    if (pn - 1 >= target) return;
    fetchNext().then(function () { if (nx && !ing) setTimeout(ensureAhead, 60); });
  }
  function fetchNext() {
    if (!nx || ing || window.__rpPause) return Promise.resolve();
    ing = true;
    var cur = nx;
    return fetch(cur).then(function (r) { return r.text(); }).then(function (h) {
      ing = false;
      curBase = cur;
      var d = null;
      try { if (typeof DOMParser !== 'undefined') d = new DOMParser().parseFromString(h, 'text/html'); } catch (e) {}
      var b = d ? pxImgs(d) : [];
      var info = d ? P_PAGEINFO(d, PAGE, cur) : { next: '', total: 0 };
      var nk = info.next || '';
      if (info.total) ld.setAttribute('data-pages', String(info.total));
      if (nk && went[nk]) nk = '';
      if (b.length) {
        var mk = document.createElement('div');
        mk.className = 'rp-page';
        mk.setAttribute('data-rp-page', String(pn));
        mk.style.height = '1px';
        box.appendChild(mk);
        var tag = document.createElement('div');
        tag.className = 'rp-tag';
        var tp = parseInt(ld.getAttribute('data-pages'), 10) || 0;
        tag.textContent = b.length + '/' + pn + '/' + tp;
        box.appendChild(tag);
        for (var k = 0; k < b.length; k++) {
          var im = document.createElement('img');
          im.setAttribute('loading', 'lazy');
          im.src = b[k];
          im.setAttribute('data-rp-page', String(pn));
          box.appendChild(im);
        }
      }
      nx = nk;
      if (nx) went[nx] = 1;
      pn++;
      if (pn > CFG.max) nx = '';
      ld.setAttribute('data-next', nx || '');
      if (!nx) { ld.textContent = ''; P_END(); }
      watchImgs();
      if (nx) setTimeout(ensureAhead, 300);
    }).catch(function () { ing = false; nx = ''; ld.textContent = ''; });
  }
  function onScroll() {
    if (scrollT) return;
    scrollT = setTimeout(function () { scrollT = 0; ensureAhead(); }, 60);
  }
  ld.addEventListener('click', fetchNext);
  window.__rpPager = { resume: ensureAhead };
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onScroll);
  watchImgs();
  setTimeout(ensureAhead, 300);
};

/* ---------- 规则生成 ---------- */
function pagerScript(c, singlePage) {
  var max = (singlePage ? 0 : c.pages) || AUTO_MAX_PAGES;
  var cfg = { image: c.image, text: c.text && (!c.textFirstPageOnly || !(c.image || c.video)), max: max };
  var sel = { text: c.sels.text, image: c.sels.image, page: c.sel.page || '' };
  var attr = c.attrs.image;
  return '<script>var CFG=' + JSON.stringify(cfg) + ';var SEL=' + JSON.stringify(sel) + ';var ATTR=' + JSON.stringify(attr) + ';' + PAGER_HELPERS.map(String).join(';\n') + ';\n(' + String(PAGER_BODY) + ')(CFG,SEL,ATTR);</script>';
}
function imagePagerScript(c, singlePage) {
  var max = (singlePage ? 0 : c.pages) || AUTO_MAX_PAGES;
  return '<script>var CFG=' + JSON.stringify({ max: max }) + ';var SEL=' + JSON.stringify(c.sels.image) + ';var ATTR=' + JSON.stringify(c.attrs.image) + ';var PAGE=' + JSON.stringify(c.sel.page || '') + ';' + PAGER_HELPERS.map(String).join(';\n') + ';\n(' + String(PAGER_IMAGE_BODY) + ')(CFG,SEL,ATTR,PAGE);</script>';
}
var VIDEO_SCRIPT = '<script>(' + String(VIDEO_BODY) + ')();</script>';
var EPISODE_SCRIPT = '<script>(' + String(EPISODE_BODY) + ')();</script>';
function styleFor(c) {
  var styles = [];
  if (c.text || c.image || c.video || c.episodes) styles.push(STYLE_BASE);
  if (c.image) styles.push(STYLE_IMAGE);
  if (c.video) styles.push(STYLE_VIDEO);
  if (c.episodes) styles.push(STYLE_EPISODE);
  return styles.join('\n');
}
function fastImageSpec(sel, attr) {
  var raw = String(sel || '').trim();
  var a = String(attr || '').trim();
  if (a && !/^[A-Za-z][\w:-]*$/.test(a)) return null;
  var m = /^([A-Za-z][\w-]*)((?:\.[A-Za-z_][\w-]*)+)\s*>\s*([A-Za-z][\w-]*)((?:\.[A-Za-z_][\w-]*)*)$/.exec(raw);
  if (m) {
    if (!a) return null;
    return { kind: 'parent', parentTag: m[1], parentClasses: m[2].slice(1).split('.'), targetTag: m[3], targetClasses: m[4] ? m[4].slice(1).split('.') : [], attr: a };
  }
  var t = /^([A-Za-z][\w-]*)((?:\.[A-Za-z_][\w-]*)+)$/.exec(raw);
  if (t) return { kind: 'target', targetTag: t[1], targetClasses: t[2].slice(1).split('.'), attr: a };
  return null;
}
function uiScript(c) {
  var s = SCRIPT_UI;
  var flag = 'window.__rpHud=' + (c.hud === false ? 'false' : 'true') + ';';
  return s.replace('<script>', '<script>' + flag);
}
function buildFastImageRule(c, fs) {
  var escRe = function (v) { return String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var look = function (classes) { return classes.map(function (x) { return '(?=[^"\']*\\b' + escRe(x) + '\\b)'; }).join(''); };
  var targetLook = fs.targetClasses.length ? '\\bclass\\s*=\\s*["\']' + look(fs.targetClasses) + '[^"\']*["\'][^>]*' : '';
  var parentRe = fs.kind === 'parent' ? '<' + fs.parentTag + '\\b[^>]*\\bclass\\s*=\\s*["\']' + look(fs.parentClasses) + '[^"\']*["\'][^>]*>' : '';
  var targetRe = fs.kind === 'target'
    ? '<' + fs.targetTag + '\\b[^>]*' + targetLook + '[^>]*>'
    : '<' + fs.targetTag + '\\b[^>]*' + targetLook + '\\b' + fs.attr + '\\s*=\\s*["\']([^"\']+)["\'][^>]*>';
  var args = ['CFG', JSON.stringify(fs.attr), JSON.stringify(targetRe), JSON.stringify(parentRe), 'src', JSON.stringify(STYLE_IMAGE), JSON.stringify(uiScript(c))];
  return '<js>\nvar SY_MARK=' + JSON.stringify(KIT_MARK) + ';\nvar CFG=' + JSON.stringify({ httpsImg: c.httpsImg }) + ';\nvar SEL=' + JSON.stringify(c.sels.image[0] || '') + ';\n' + RULE_HEAD + ruleSrc(RULE_FAST, RULE_IMG_HELPERS) + '(' + args.join(',') + ');\n</js>\n';
}
function buildLeanImageRule(c, paging, singlePage) {
  var selImage = c.sels.image.length > 1 ? c.sels.image : (c.sels.image[0] || c.sel.image || '');
  var attrImage = c.sels.image.length > 1 ? c.attrs.image : (c.attrs.image[0] || c.attr.image || '');
  var pager = paging ? imagePagerScript(c, singlePage) : '';
  var cfg = JSON.stringify({ httpsImg: c.httpsImg, paging: paging ? 1 : 0 });
  var args = ['CFG', 'SEL', 'ATTR', 'PAGE', 'src', JSON.stringify(STYLE_IMAGE), JSON.stringify(uiScript(c)), JSON.stringify(pager)];
  return '<js>\nvar SY_MARK=' + JSON.stringify(KIT_MARK) + ';\nvar CFG=' + cfg + ';\nvar SEL=' + JSON.stringify(selImage) + ';\nvar ATTR=' + JSON.stringify(attrImage) + ';\nvar PAGE=' + JSON.stringify(c.sel.page || '') + ';\n' + RULE_HEAD + ruleSrc(RULE_IMAGE, RULE_DOM_HELPERS.concat(RULE_IMG_HELPERS)) + '(' + args.join(',') + ');\n</js>\n';
}
function buildGeneralRule(c) {
  var pickText = !!(c.text && c.sels.text.length);
  var pickImage = !!(c.image && c.sels.image.length);
  var videoOn = !!(c.video && (c.sels.video.length || c.videoUrl));
  var pickEp = !!(c.episodes && (c.sel.ep || c.sel.line));
  var paging = !!(c.paging && c.sel.page);
  var jumpOn = !!(c.sel.jump || c.sel.line);
  var flags = {
    text: pickText,
    image: pickImage,
    video: videoOn,
    videoFixed: !!(videoOn && c.videoUrl),
    videoDynamic: !!(videoOn && !c.videoUrl),
    episodes: pickEp,
    jump: jumpOn,
    paging: paging
  };
  var needDom = !!(pickText || pickImage || flags.videoDynamic || pickEp || jumpOn || paging);
  var helpers = [];
  if (needDom) helpers.push(rpArr, rpAll, rpRoot, rpQ, rpTag, rpAttr);
  if (pickImage || flags.videoDynamic || pickEp) helpers.push(rpSelf);
  if (pickImage || paging) helpers.push(rpPageInfo);
  if (needDom) helpers.push(rAbs);
  if (pickImage) helpers.push(pickSrc, attrVal, isJunk);
  var singlePage = singlePagerLink(c.sel.page);
  var selText = c.sels.text.length > 1 ? c.sels.text : (c.sels.text[0] || c.sel.text || '');
  var selImage = c.sels.image.length > 1 ? c.sels.image : (c.sels.image[0] || c.sel.image || '');
  var selVideo = c.sels.video.length > 1 ? c.sels.video : (c.sels.video[0] || c.sel.video || '');
  var attrImage = c.sels.image.length > 1 ? c.attrs.image : (c.attrs.image[0] || c.attr.image || '');
  var attrVideo = c.sels.video.length > 1 ? c.attrs.video : (c.attrs.video[0] || c.attr.video || '');
  var cfg = { text: c.text, image: c.image, video: videoOn, episodes: c.episodes, pages: c.pages, textFirstPageOnly: c.textFirstPageOnly, httpsImg: c.httpsImg, videoFixed: c.videoUrl || '' };
  var sel = { text: selText, image: selImage, video: selVideo, ep: c.sel.ep, page: c.sel.page, jump: c.sel.jump, line: c.sel.line };
  var attr = { image: attrImage, video: attrVideo, ep: c.attr.ep, jump: c.attr.jump, line: c.attr.line };
  var args = ['CFG', 'SEL', 'ATTR', 'FOLLOW', 'src', JSON.stringify(styleFor(c)), JSON.stringify(pickImage ? uiScript(c) : ''), JSON.stringify(videoOn ? VIDEO_SCRIPT : ''), JSON.stringify(pickEp ? EPISODE_SCRIPT : ''), JSON.stringify(paging ? pagerScript(c, singlePage) : '')];
  return '<js>\nvar SY_MARK=' + JSON.stringify(KIT_MARK) + ';\nvar CFG=' + JSON.stringify(cfg) + ';\nvar SEL=' + JSON.stringify(sel) + ';\nvar ATTR=' + JSON.stringify(attr) + ';\nvar FOLLOW=' + JSON.stringify(c.follow) + ';\n' + RULE_HEAD + ruleSlim(RULE_GENERAL, helpers, flags) + '(' + args.join(',') + ');\n</js>\n';
}
function singlePagerLink(sel) {
  if (!sel || !S.root || !S.root.querySelectorAll) return false;
  try {
    var nodes = S.root.querySelectorAll(sel);
    if (nodes.length !== 1) return false;
    var n = nodes[0];
    if (String(n.tagName || '').toUpperCase() === 'A') return true;
    if (n.querySelectorAll) return n.querySelectorAll('a').length === 1;
  } catch (e) {}
  return false;
}
function buildContentRule(raw) {
  var c = normalizeCfg(raw);
  var singlePage = singlePagerLink(c.sel.page);
  var pickText = !!(c.text && c.sels.text.length);
  var pickImage = !!(c.image && c.sels.image.length);
  var videoOn = !!(c.video && (c.sels.video.length || c.videoUrl));
  var pickEp = !!(c.episodes && (c.sel.ep || c.sel.line));
  var paging = !!c.paging;
  if (pickImage && !pickText && !videoOn && !pickEp && !c.sel.jump && !c.sel.line) {
    if (!paging && c.sels.image.length === 1) {
      var fs = fastImageSpec(c.sels.image[0], c.attrs.image[0]);
      if (fs) return buildFastImageRule(c, fs);
    }
    return buildLeanImageRule(c, paging, singlePage);
  }
  return buildGeneralRule(c);
}

/* ---------- 点选统计 ---------- */
var IMG_ATTRS = ["data-src", "data-original", "data-lazy-src", "data-echo", "data-real-src", "data-original-src", "data-img", "data-image"];
var JUNK_NAME = ["spacer", "blank", "pixel", "tracking", "1x1", "transparent", "loading", "placeholder", "lazy", "spinner", "avatar", "emoji", "smilie", "smiley", "qrcode", "qr", "logo", "icon", "badge", "banner", "advert"];
var VIDEO_RE = /\.(?:m3u8|mp4|flv|webm)(?:[?#]|$)/i;
var BARE_VIDEO_RE = /https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4|flv|webm)[^\s"'<>\\]*/gi;
var attr = (el, n) => el && el.getAttribute ? String(el.getAttribute(n) || "").trim() : "";
var tagOf = (el) => String(el && el.tagName || "").toLowerCase();
var cleanText = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
function absUrl(u, base) {
  const s = String(u == null ? "" : u).trim();
  if (!s) return "";
  try { return new URL(s, base || void 0).href; } catch { return s; }
}
function isJunkUrl(u) {
  if (!u) return true;
  if (/^data:/i.test(u)) return true;
  if (/\/timg\//i.test(u)) return true;
  if (/\.(?:svg|ico)(?:[?#]|$)/i.test(u)) return true;
  if (/\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(u)) return true;
  const fname = u.split("/").pop().split(/[?#]/)[0].split(".")[0].toLowerCase();
  return JUNK_NAME.some((b) => fname.indexOf(b) === 0);
}
var AD_SEG = /(^|[\s_-])(ad|ads|advert|adverts|advertise|banner|promo|sponsor)([\s_-]|$)/i;
function isJunkImg(el) {
  const meta = [attr(el, "class"), attr(el, "alt"), attr(el, "id"), attr(el, "title")].join(" ");
  if (/icon|logo|emoji|smiley|smilie|qrcode|avatar|spinner|placeholder|banner|advert/i.test(meta)) return true;
  if (AD_SEG.test(meta)) return true;
  let up = el.parentElement;
  for (let i = 0; i < 2 && up; i++, up = up.parentElement) {
    const pm = [attr(up, "class"), attr(up, "id")].join(" ");
    if (/logo|site-icon|favicon|avatar|qrcode/i.test(pm)) return true;
    if (AD_SEG.test(pm)) return true;
  }
  const w = parseInt(attr(el, "width"), 10);
  const h = parseInt(attr(el, "height"), 10);
  return !!(w && h && w < 60 && h < 60);
}
function imgSrcOf(el, base) {
  for (const a of IMG_ATTRS) {
    const v = attr(el, a);
    if (v) return absUrl(unwrapImageUrl(v), base);
  }
  const ss = attr(el, "srcset");
  if (ss) {
    let best = "", bw = -1;
    for (const part of ss.split(",")) {
      const p = part.trim().split(/\s+/);
      if (!p[0]) continue;
      let w = 0;
      if (p[1]) { const m = p[1].match(/(\d+)([wx])/i); if (m) w = parseInt(m[1], 10) * (m[2].toLowerCase() === "x" ? 1e3 : 1); }
      if (w >= bw) { bw = w; best = p[0]; }
    }
    if (best) return absUrl(best, base);
  }
  const src = attr(el, "src");
  return src ? absUrl(src, base) : "";
}
function domPath(el, root) {
  const out = [];
  let n = el;
  while (n && n !== root && n.nodeType === 1 && out.length < 4) {
    const tag = tagOf(n);
    const id = attr(n, "id");
    if (id) out.unshift(tag + "#" + id);
    else {
      const cls = attr(n, "class").split(/\s+/).filter(Boolean).slice(0, 2);
      out.unshift(cls.length ? tag + "." + cls.join(".") : tag);
    }
    n = n.parentElement;
  }
  return out.join(" > ");
}
var shortName = (u) => {
  const s = String(u).split("?")[0].split("#")[0];
  const parts = s.split("/").filter(Boolean);
  let f = parts.pop() || s;
  if (/^\d+$/.test(f) && parts.length) f = parts[parts.length - 1] + "/" + f;
  return f.length > 40 ? f.slice(0, 40) + "…" : f;
};
function probeSelection(root, sub, sel, baseUrl, opts = {}) {
  const out = { ok: false, error: "", nodes: 0, count: 0, unit: "", filled: null, items: [], more: 0, path: "", sample: "", note: "", extra: "" };
  if (!root || !sel) return out;
  let list;
  try { list = Array.from(root.querySelectorAll(sel)); } catch (e) { out.error = "选择器语法不对：" + e.message; return out; }
  out.ok = true;
  out.nodes = list.length;
  if (!list.length) { out.note = "没命中任何元素"; return out; }
  out.path = domPath(list[0], root);
  const push = (arr, seen, u) => { if (u && !seen.has(u)) { seen.add(u); arr.push(u); } };
  if (sub === "text") {
    const paras = [];
    let filled = 0, chars = 0;
    for (const node of list) {
      const ps = node.querySelectorAll ? Array.from(node.querySelectorAll("p")) : [];
      const pool = ps.length ? ps : [node];
      for (const p of pool) {
        const t = cleanText(p.textContent);
        paras.push(t);
        if (t) { filled++; chars += t.length; }
      }
    }
    out.count = paras.length;
    out.unit = "段";
    out.filled = filled;
    out.extra = `${chars} 字`;
    out.items = paras.filter(Boolean).slice(0, 400).map((t) => ({ text: t }));
    out.more = Math.max(0, filled - 400);
    out.sample = filled ? `「${paras.find(Boolean).slice(0, 46)}${paras.find(Boolean).length > 46 ? "…" : ""}」` : "";
    const tags = [...new Set(list.map((n) => String(n.tagName || "").toLowerCase()))];
    const hasMedia = list.some((n) => n.querySelector && n.querySelector("img, picture, video, iframe"));
    if (tags.length && tags.every((t) => /^h[1-6]$/.test(t))) out.warn = `命中的是标题（${tags.join("/")}），正文在它下面那块容器里 —— 点正文所在的一大块，别点标题`;
    else if (chars < 40 && !hasMedia && list.length <= 2) out.warn = `只取到 ${chars} 字，这块里也没有图 —— 正文可能包在上一层容器里`;
    if (!paras.length) out.note = "容器里没有段落";
    else if (!filled) out.note = `有 ${paras.length} 个段落但都是空的（多半是图片段落）`;
    return out;
  }
  if (sub === "image") {
    const urls = [], seen = new Set();
    let firstEl = null;
    for (const node of list) {
      const imgs = [];
      if (tagOf(node) === "img" || tagOf(node) === "source") imgs.push(node);
      if (node.querySelectorAll) imgs.push(...Array.from(node.querySelectorAll("img, source")));
      for (const im of imgs) {
        if (isJunkImg(im)) continue;
        const u = imgSrcOf(im, baseUrl);
        if (!u || isJunkUrl(u) || seen.has(u)) continue;
        seen.add(u);
        urls.push(u);
        if (!firstEl) firstEl = im;
      }
    }
    out.count = urls.length;
    out.unit = "张图";
    if (firstEl) out.path = domPath(firstEl, root);
    out.items = urls.slice(0, 400).map((u) => ({ text: shortName(u), url: u }));
    out.more = Math.max(0, urls.length - 400);
    out.sample = urls.length ? shortName(urls[0]) : "";
    if (!urls.length) out.note = "命中的元素里没有可用图片（可能被占位图规则过滤了）";
    return out;
  }
  if (sub === "video") {
    const urls = [], seen = new Set();
    for (const node of list) {
      const vs = [];
      if (["video", "source", "iframe"].includes(tagOf(node))) vs.push(node);
      const SRC_SEL = "video, source, iframe, [data-video-url], [data-source-url], [data-play-url], [data-url], [data-video]";
      if (node.querySelectorAll) vs.push(...Array.from(node.querySelectorAll(SRC_SEL)));
      for (const v of vs) {
        const raw2 = attr(v, "src") || attr(v, "data-src");
        if (raw2 && !/^about:blank$/i.test(raw2)) { push(urls, seen, absUrl(raw2, baseUrl)); continue; }
        const dv = attr(v, "data-video-url") || attr(v, "data-source-url") || attr(v, "data-play-url") || attr(v, "data-url") || attr(v, "data-video");
        const tag = tagOf(v);
        if (dv && (VIDEO_RE.test(dv) || tag === "video" || tag === "source" || tag === "iframe")) push(urls, seen, absUrl(dv, baseUrl));
      }
      for (const a of ["data-source-url", "data-video-url", "data-play-url", "data-url"]) {
        const u = attr(node, a);
        if (u && VIDEO_RE.test(u)) push(urls, seen, absUrl(u, baseUrl));
      }
      const raw = String(node.innerHTML || "");
      for (const m of raw.match(BARE_VIDEO_RE) || []) push(urls, seen, m);
    }
    out.count = urls.length;
    out.unit = "个视频";
    out.items = urls.slice(0, 400).map((u) => ({ text: shortName(u), url: u }));
    out.more = Math.max(0, urls.length - 400);
    out.sample = urls.length ? shortName(urls[0]) : "";
    if (!urls.length && Array.isArray(opts.scriptVideos) && opts.scriptVideos.length) {
      const sv = opts.scriptVideos;
      out.count = sv.length;
      out.scriptVideos = sv.length;
      out.items = sv.slice(0, 400).map((u) => ({ text: shortName(u), url: u }));
      out.more = Math.max(0, sv.length - 400);
      out.sample = shortName(sv[0]);
      out.note = "";
      out.warn = `快照里看不到视频地址（播放器靠脚本现场搭，脚本已剥）—— 页面脚本里发现 ${sv.length} 个视频地址，生成的规则会自动提取，放心生成`;
    }
    if (!urls.length && !out.scriptVideos) out.note = "没找到 m3u8 / mp4 地址";
    return out;
  }
  if (sub === "ep") {
    const links = [], seen = new Set();
    for (const node of list) {
      const as = tagOf(node) === "a" ? [node] : node.querySelectorAll ? Array.from(node.querySelectorAll("a")) : [];
      for (const a of as) {
        const href = attr(a, "href") || attr(a, "data-href");
        const t = cleanText(a.textContent);
        if (!t && !href) continue;
        const key = (href || "") + "|" + t;
        if (seen.has(key)) continue;
        seen.add(key);
        links.push({ text: t || shortName(href), url: href ? absUrl(href, baseUrl) : "", label: t });
      }
    }
    out.count = links.length;
    out.unit = "条选集";
    out.items = links.slice(0, 400);
    out.more = Math.max(0, links.length - 400);
    out.sample = links.length ? links.slice(0, 3).map((l) => l.label).filter(Boolean).join("、") : "";
    if (!links.length) out.note = "这块里没有 <a> 链接 —— 选集要点「剧集列表那一排」（含第01集 / 第02集链接的容器），别点播放器框（里面通常只有脚本和 iframe）";
    return out;
  }
  if (sub === "jump" || sub === "line") {
    const links = [], seen = new Set();
    for (const node of list) {
      const as = tagOf(node) === "a" ? [node] : node.querySelectorAll ? Array.from(node.querySelectorAll("a")) : [];
      for (const a of as) {
        const href = attr(a, "href") || attr(a, "data-href");
        const t = cleanText(a.textContent);
        if (!t && !href) continue;
        const key = (href || "") + "|" + t;
        if (seen.has(key)) continue;
        seen.add(key);
        links.push({ text: t || shortName(href), url: href ? absUrl(href, baseUrl) : "", label: t });
      }
    }
    const manual = parseInt(opts.follow, 10) || 1;
    const auto = opts.auto !== false;
    const scoreLinks = links.map((l) => ({ href: l.url, text: l.label || l.text }));
    const autoIdx = pickPlayIndex(scoreLinks);
    const autoOn = auto && manual <= 1;
    const idx = autoOn ? autoIdx : manual - 1;
    const noPlayLink = !!links.length && (scoreLinks.bestScore || 0) <= 0;
    out.noPlayLink = noPlayLink;
    const fi = Math.min(Math.max(1, idx + 1), Math.max(1, links.length));
    out.follow = links.length ? fi : 0;
    out.autoPicked = !!(autoOn && links.length && autoIdx > 0);
    out.count = links.length;
    out.unit = sub === "jump" ? "个跳转候选" : "条线路链接";
    out.items = links.slice(0, 400);
    out.more = Math.max(0, links.length - 400);
    out.sample = links.length ? (sub === "jump" ? out.autoPicked ? `自动挑第 ${fi} 条 → ` : noPlayLink ? "没认出播放页 · " : `跟第 ${fi} 条 → ` : "") + (links[fi - 1].label || shortName(links[fi - 1].url)) : "";
    if (noPlayLink) out.warn = "这一页里没有「播放页」链接，命中的都是分类 / 导航 —— 跳转页要在内容详情页上点选（例如 movie/405272.html），首页或分类页上只能点到导航。点下面的「打开一个详情页」按钮换页再点。";
    if (!links.length) out.note = "命中的元素里没有链接";
    return out;
  }
  if (sub === "page") {
    const cands = [];
    const add = (node) => {
      if (!node) return;
      const href = attr(node, "href") || attr(node, "data-href") || attr(node, "data-url") || attr(node, "data-next");
      const t = cleanText(node.textContent) || attr(node, "title") || attr(node, "aria-label");
      const isJs = /^javascript:/i.test(href);
      const oddProto = !!href && /^[a-z][a-z0-9+.-]*:/i.test(href) && !/^https?:/i.test(href);
      cands.push({ text: t || shortName(href), url: href && !isJs && !oddProto ? absUrl(href, baseUrl) : "", label: t, js: isJs });
    };
    let fromContainer = 0;
    for (const node of list) {
      const tag = String(node.tagName || "").toLowerCase();
      const own = attr(node, "href") || attr(node, "data-href") || attr(node, "data-url") || attr(node, "data-next");
      if (tag === "a" || own) { add(node); continue; }
      const inner = node.querySelectorAll ? Array.from(node.querySelectorAll("a")) : [];
      if (inner.length) fromContainer++;
      for (const a of inner) {
        if (cands.length >= 60) break;
        add(a);
      }
    }
    const hit = cands.find((x) => x.url);
    out.count = cands.filter((x) => x.url).length;
    out.unit = "个翻页链接";
    out.items = cands.slice(0, 400);
    out.more = Math.max(0, cands.length - 400);
    out.sample = hit ? (hit.label ? `「${hit.label}」→ ` : "") + shortName(hit.url) : "";
    if (fromContainer) out.extra = "标签容器";
    if (!cands.length) out.note = "没命中元素";
    else if (!hit) out.note = "都取不到链接（纯 JS 按钮，无法按地址翻页）";
    else if (cands.length > 1) out.note = "翻页只认「单个链接」或「容器里唯一的链接」，请点选下一页那一个 <a>";
    return out;
  }
  out.note = "未知分类：" + sub;
  return out;
}
function syParse(v) {
  if (v && typeof v === "object") return v;
  var s = v == null ? "" : String(v);
  if (!s.trim()) return {};
  try { return JSON.parse(s); } catch (e) { return {}; }
}
api.buildContent = function (cfgJson) {
  var cfg = syParse(cfgJson);
  try { return String(buildContentRule(cfg) || ""); } catch (e) {
    try { if (window.console && console.error) console.error("[__SY] buildContent failed", e); } catch (e2) {}
    return "";
  }
};
api.probeKit = function (sub, sel, followJson) {
  var follow = syParse(followJson);
  try {
    var st = probeSelection(S.root, String(sub || ""), String(sel || ""), S.baseUrl, { scriptVideos: S.scriptVideos, follow: follow, auto: true });
    return JSON.stringify(st);
  } catch (e) {
    return JSON.stringify({ ok: false, error: String(e && e.message || e), nodes: 0, count: 0, items: [], note: "" });
  }
};
api.probeKitBatch = function (itemsJson, followJson) {
  var items = syParse(itemsJson);
  if (!Array.isArray(items)) items = [];
  var follow = syParse(followJson);
  var results = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i] || {};
    var key = String(it.key || "");
    try {
      var st = probeSelection(S.root, String(it.type || ""), String(it.sel || ""), S.baseUrl, { scriptVideos: S.scriptVideos, follow: follow, auto: true });
      results.push({ key: key, probe: st });
    } catch (e) {
      results.push({ key: key, probe: { ok: false, error: String(e && e.message || e) } });
    }
  }
  return JSON.stringify({ ok: true, results: results });
};
api.findPager = function () {
  return JSON.stringify({ ok: false, nextUrl: "", label: "", pages: 0, prev: "", path: "", links: 0 });
};
api.selfCheckPage = function (html, baseUrl, cfgJson, pageSel, iframeJson) {
  var oldRoot = S.root, oldBase = S.baseUrl;
  try {
    var doc = new DOMParser().parseFromString(String(html == null ? '' : html), 'text/html');
    S.root = doc.body;
    S.baseUrl = String(baseUrl || S.baseUrl || '');
    var p = pageSel ? rpPageInfo(S.root, String(pageSel), S.baseUrl) : { next: '', total: 0, current: 0 };
    var rule = String(buildContentRule(syParse(cfgJson)) || '');
    var code = rule.replace(/^<js>\s*/i, '').replace(/<\/js>\s*$/i, '');
    var outHtml = '';
    try {
      var imap = syParse(iframeJson);
      var javaStub = { ajax: function (u) { var k = String(u || ''); return imap && imap[k] ? String(imap[k]) : ''; } };
      var fn = new Function('src', 'baseUrl', 'java', code + '\n;return typeof result !== "undefined" ? result : "";');
      outHtml = String(fn(String(html == null ? '' : html), S.baseUrl, javaStub) || '');
    } catch (e2) {
      return JSON.stringify({ ok: false, error: String(e2 && e2.message || e2) });
    }
    var d2 = new DOMParser().parseFromString(outHtml, 'text/html');
    var txtEl = d2.getElementById('rptxt');
    var txt = txtEl ? String(txtEl.textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '') : '';
    var tagEl = d2.querySelector('.rp-tag');
    return JSON.stringify({
      ok: true,
      images: d2.querySelectorAll('#rpimg img').length,
      textLen: txt.length,
      textSample: txt.slice(0, 60),
      videos: d2.querySelectorAll('#rpvbox video').length,
      episodes: d2.querySelectorAll('#rpep .ep').length,
      tag: tagEl ? String(tagEl.textContent || '') : '',
      next: p.next || '',
      total: p.total || 0,
      current: p.current || 0,
      contentLen: outHtml.length
    });
  } catch (e) {
    return JSON.stringify({ ok: false, error: String(e && e.message || e) });
  } finally {
    S.root = oldRoot;
    S.baseUrl = oldBase;
  }
};
})();
