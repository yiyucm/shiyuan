/* [模块] 内容套件 */
(function(){
var C=window.__SY_CORE; if(!C) return; var S=C.S;
var api=window.__SY=window.__SY||{};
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
      if (s > bestScore) {
        bestScore = s;
        best = i;
      }
    }
    try {
      links.bestScore = bestScore;
    } catch (e) {
    }
    return bestScore > 0 ? best : 0;
  }

  var KIT_MARK = "\u62FE\u6E90\xB7\u901A\u7528\u6B63\u6587\u89C4\u5219";
  var CONTENT_TYPES = [
    { key: "text", name: "\u6587\u5B57", hint: "\u6B63\u6587\u6BB5\u843D" },
    { key: "image", name: "\u56FE\u7247", hint: "\u56FE\u96C6 + \u706F\u7BB1" },
    { key: "video", name: "\u89C6\u9891", hint: "m3u8 / mp4" }
  ];
  var NEXT_WORDS = [
    "\u4E0B\u4E00\u9875",
    "\u4E0B\u4E00\u9801",
    "\u4E0B\u4E00\u5F20",
    "\u4E0B\u4E00\u5F35",
    "\u4E0B\u4E00\u56FE",
    "\u4E0B\u4E00\u5716",
    "\u4E0B\u4E00\u7AE0",
    "\u4E0B\u7AE0",
    "\u4E0B\u4E00\u8282",
    "\u4E0B\u4E00\u7BC0",
    "\u4E0B\u4E00\u56DE",
    "\u4E0B\u4E00\u8BDD",
    "\u4E0B\u4E00\u8A71",
    "\u540E\u4E00\u9875",
    "\u5F8C\u4E00\u9801",
    "\u4E0B\u9875",
    "\u4E0B\u9801",
    "next page",
    "nextpage",
    "next",
    "more",
    "\u7EE7\u7EED\u9605\u8BFB",
    "\u7E7C\u7E8C\u95B1\u8B80",
    "\u203A",
    "\xBB",
    "\u2192",
    "\u27F6",
    "\u23F5",
    "\u276F"
  ];
  var PREV_WORDS = [
    "\u4E0A\u4E00\u9875",
    "\u4E0A\u4E00\u9801",
    "\u4E0A\u4E00\u5F20",
    "\u4E0A\u4E00\u5F35",
    "\u4E0A\u4E00\u56FE",
    "\u4E0A\u4E00\u5716",
    "\u4E0A\u4E00\u7AE0",
    "\u4E0A\u7AE0",
    "\u4E0A\u4E00\u8282",
    "\u4E0A\u4E00\u7BC0",
    "\u4E0A\u4E00\u56DE",
    "\u4E0A\u4E00\u7BC7",
    "\u524D\u4E00\u9875",
    "\u524D\u4E00\u9801",
    "\u4E0A\u9875",
    "\u4E0A\u9801",
    "prev page",
    "prevpage",
    "previous",
    "prev",
    "\u2039",
    "\xAB",
    "\u2190",
    "\u27F5",
    "\u23F4",
    "\u276E"
  ];
  var DEFAULT_CFG = {
    types: ["text", "image"],
    pages: 0,
    episodes: false,
    textFirstPageOnly: true,
    httpsImg: true,
    sel: { text: "", image: "", video: "", ep: "", page: "", jump: "", line: "" }
  };
  var SEL_KEYS = ["text", "image", "video", "ep", "page", "jump", "line"];
  var CONTENT_SEL_KEYS = ["text", "image", "video", "ep"];
  var AUTO_MAX_PAGES = 50;
  function pickPager(e,t,a,r){var n=/(^|[\s_-])(nav|navbar|navigation|menu|menubar|header|footer|sidebar|breadcrumb|topbar|toolbar|masthead|social|share|copyright)([\s_-]|$)/i,i=/(^|[\s_-])(page|pages|pager|paging|pagination|paginate|pagenav|pagenavi|pagenum|pagebar|page-bar|pagelist|page-list|fenye|turn|next|prev|previous)([\s_-]|$)/i,g=e||[],s=String(null==t?"":t).split("#")[0],l=0,p=s.match(/(?:page|paged|pageno|pg|p)[\/=_-](\d{1,4})(?:[\/?#.]|$)/i)||s.match(/[\/_-](\d{1,4})(?:\.html?|[\/?#]|$)/i);function o(e,t){if(!e)return!1;for(var a=0;a<t.length;a++){var r=String(null==t[a]?"":t[a]).toLowerCase();if(r){if(e===r)return!0;if(!(e.length>14))if(/^[a-z0-9]+$/.test(r)){if(new RegExp("(^|[^a-z0-9])"+r+"([^a-z0-9]|$)").test(e))return!0}else if(e.indexOf(r)>=0)return!0}}return!1}p&&(l=parseInt(p[1],10));for(var u,f=null,v=0,h="",d="",c=[],m=0,x=0;x<g.length;x++){var $=g[x]||{},b=String(null==$.h?"":$.h);if(b&&"#"!==b&&!/^(javascript|mailto|tel|data):/i.test(b)&&b.split("#")[0]!==s){var S=String(null==$.t?"":$.t).replace(/\s+/g," ").replace(/^\s+|\s+$/g,""),_=(u=S,String(null==u?"":u).replace(/\s+/g,"").toLowerCase()),O=String(null==$.m?"":$.m),w=String(null==$.r?"":$.r).toLowerCase(),z=n.test(O),C=i.test(O),L=/^\d{1,4}$/.test(_)?parseInt(_,10):0;if(L&&C&&L>=2&&L<=999&&c.indexOf(L)<0&&c.push(L),!L&&C&&/尾页|末页|末頁|尾頁|last/i.test(S)&&/(\d{1,4})\/?$/.test(b)){var y=/(\d{1,4})\/?$/.exec(b);y&&+y[1]>m&&(m=+y[1])}if(w.indexOf("prev")>=0||o(_,r)&&!o(_,a))!d&&S&&S.length<=14&&(d=S);else{var I=0;w.indexOf("next")>=0&&(I+=100),o(_,a)&&(I+=90),C&&(I+=55),z&&!C&&w.indexOf("next")<0&&(I-=140),L&&(l&&L===l+1?I+=80:I-=l&&L<l?100:l&&L>l+1?25:20),S||(I-=25),S.length>24&&!C&&(I-=45),I>v&&(v=I,f=$,h=S)}}}for(var j=!!f&&v>=50,k=0,E=0;E<c.length;E++)c[E]>k&&(k=c[E]);return m>k&&(k=m),{u:j?String(f.h):"",t:j?h:"",pages:k>=2?k:0,prev:d,score:v}}
  var PICK_SRC = pickPager.toString().replace(/^function\s+pickPager/, "function rpPickPager");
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
    const follow = {
      jump: followNum(rawFollow.jump),
      line: followNum(rawFollow.line),
      auto: rawFollow.auto !== false
    };
    return {
      types,
      text: types.includes("text"),
      image: types.includes("image"),
      video,
      episodes: video ? !!o.episodes : false,
      pages,
      textFirstPageOnly: o.textFirstPageOnly !== false,
      httpsImg: o.httpsImg !== false,
      sel,
      attr: attr2,
      follow,
      sels,
      attrs,
      extraCount,
      selCount: CONTENT_SEL_KEYS.filter((k) => sel[k]).length + extraCount,
      paging: !!(sel.page || pages > 0)
    };
  }
  function describeCfg(raw) {
    const c = normalizeCfg(raw);
    const bits = [c.types.map((t) => CONTENT_TYPES.find((x) => x.key === t).name).join("+")];
    if (c.sel.page) bits.push(c.pages ? `\u81EA\u52A8\u7FFB\u9875 ${c.pages} \u9875` : "\u81EA\u52A8\u7FFB\u9875");
    else if (c.pages) bits.push(`\u7FFB\u9875 ${c.pages} \u9875`);
    else bits.push("\u4E0D\u5206\u9875");
    if (c.video) bits.push(c.episodes ? "\u6709\u9009\u96C6" : "\u65E0\u9009\u96C6");
    if (c.sel.jump) {
      bits.push(c.follow.auto ? "\u8DF3\u8F6C\u9875\xB7\u81EA\u52A8\u6311\u64AD\u653E\u9875" : `\u8DF3\u8F6C\u9875\u8DDF\u7B2C ${c.follow.jump} \u6761`);
    }
    if (c.sel.line) {
      bits.push(c.follow.auto ? "\u9009\u7EBF\u8DEF\xB7\u81EA\u52A8\u6311\u64AD\u653E\u9875" : `\u9009\u7EBF\u8DEF\uFF08\u8DF3\u8F6C\u8D70\u7B2C ${c.follow.line} \u6761\uFF09`);
    }
    const attrBits = ["image", "video", "ep", "jump", "line"].filter((k) => c.attr[k] && c.sel[k]).map((k) => k + "@" + c.attr[k]);
    if (attrBits.length) bits.push("\u624B\u9009\u5C5E\u6027 " + attrBits.join("/"));
    if (c.text && (c.image || c.video)) bits.push(c.textFirstPageOnly ? "\u6587\u5B57\u53EA\u53D6\u9996\u9875" : "\u6587\u5B57\u968F\u9875\u8FFD\u52A0");
    if (c.extraCount) bits.push(`\u9644\u52A0\u89C4\u5219 ${c.extraCount} \u6761`);
    if (c.selCount) bits.push(`\u624B\u9009 ${c.selCount} \u9879`);
    return bits.join(" \xB7 ");
  }
  var isKitRule = (s) => typeof s === "string" && /^\s*<js>/i.test(s) && s.includes(KIT_MARK);
  var NOISE_SRC = "(^|[\\s_-])(ad|ads|advert|adverts|advertise|adsbygoogle|promo|promotion|sponsor|share|sharing|related|recommend|recommendation|comment|comments|breadcrumb|navbar|nav|menu|sidebar|footer|pager|pagination|toolbar|social|qrcode|weixin|wechat)([\\s_-]|$)";
  var MOD_ABS = `/* ---------- [\u6A21\u5757\xB7\u516C\u7528] URL \u7EDD\u5BF9\u5316 ---------- */
function absUrl(u) {
  u = (u || '').trim();
  if (!u) return '';
  if (/^data:/i.test(u)) return '';
  if (/^javascript:/i.test(u)) return '';
  if (u.charAt(0) === '#') return '';
  if (u.indexOf('//') === 0) u = 'https:' + u;
  if (/^https?:\\/\\//i.test(u)) return u;
  if (!baseUrl) return u;
  var pm = baseUrl.match(/^(https?:\\/\\/[^\\/?#]+)/i);
  if (!pm) return u;
  var origin = pm[1];
  if (u.charAt(0) === '/') return origin + u;
  var dir = baseUrl.split('#')[0].split('?')[0];
  if (dir.charAt(dir.length - 1) !== '/') dir = dir.replace(/\\/[^\\/]*$/, '/');
  while (u.indexOf('./') === 0) u = u.substring(2);
  while (u.indexOf('../') === 0) {
    u = u.substring(3);
    if (dir.charAt(dir.length - 1) === '/') dir = dir.substring(0, dir.length - 1);
    var q = dir.lastIndexOf('/');
    if (q >= 0) dir = dir.substring(0, q + 1);
  }
  return dir + u;
}`;
  var MOD_CLEAN = `/* ---------- [\u6A21\u5757\xB7\u516C\u7528] \u53BB\u811A\u672C/\u6837\u5F0F/\u6CE8\u91CA\uFF0C\u53D6\u6807\u9898 ---------- */
/* \u51FD\u6570\u5316\uFF1A\u8DF3\u8F6C\u9875\u6A21\u5757\u8DDF\u5230\u65B0\u9875\u540E\u8981\u5BF9\u65B0 HTML \u91CD\u8DD1\u4E00\u904D */
function rpDoClean(h) {
  return String(h)
    .replace(/<script[\\s\\S]*?<\\/script>/gi, ' ')
    .replace(/<style[\\s\\S]*?<\\/style>/gi, ' ')
    .replace(/<!--[\\s\\S]*?-->/g, ' ')
    .replace(/<noscript[\\s\\S]*?<\\/noscript>/gi, ' ');
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function rpTitleOf(h) {
  var m = h.match(/<h1[^>]*>([\\s\\S]*?)<\\/h1>/i) || h.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);
  if (!m) return '';
  var t = m[1].replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
  if (t.length > 60) t = t.substring(0, 60) + '\u2026';
  return t;
}

var clean = rpDoClean(html);
var pageTitle = rpTitleOf(clean);`;
  var MOD_IMG_UTIL = `/* ---------- [\u6A21\u5757\xB7\u56FE\u7247] \u61D2\u52A0\u8F7D\u53D6\u56FE + \u5783\u573E\u56FE\u8FC7\u6EE4 ---------- */
function pickSrc(tag) {
  var m = tag.match(/(?:data-src|data-original|data-lazy-src|data-echo|data-real-src|data-original-src|data-img|data-image)=['"]([^'"]+)['"]/i);
  if (m) return m[1];
  m = tag.match(/\\ssrcset=['"]([^'"]+)['"]/i);
  if (m) {
    var best = '', bw = -1;
    var c = m[1].split(',');
    for (var i = 0; i < c.length; i++) {
      var p = c[i].trim().split(/\\s+/);
      if (!p[0]) continue;
      var w = 0;
      if (p[1]) {
        var wm = p[1].match(/(\\d+)([wx])/i);
        if (wm) w = parseInt(wm[1], 10) * (wm[2].toLowerCase() === 'x' ? 1000 : 1);
      }
      if (w >= bw) { bw = w; best = p[0]; }
    }
    if (best) return best;
  }
  m = tag.match(/\\ssrc=['"]([^'"]+)['"]/i);
  return m ? m[1] : '';
}

/* \u624B\u9009\u5C5E\u6027\uFF08\u5BA1\u6838\u9875\u300C\u5C5E\u6027\u300D\u65B9\u5F0F\u6307\u5B9A\uFF09\uFF1A\u6309\u540D\u5B57\u76F4\u63A5\u4ECE\u5E8F\u5217\u5316\u6807\u7B7E\u91CC\u62A0\u503C\uFF0C\u4F18\u5148\u4E8E\u901A\u7528\u61D2\u52A0\u8F7D\u8BC6\u522B */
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
  if (/\\/timg\\//i.test(u)) return true;
  if (/\\.(?:svg|ico)(?:[?#]|$)/i.test(u)) return true;
  if (/\\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(u)) return true;
  var fname = u.split('/').pop().split(/[?#]/)[0].split('.')[0].toLowerCase();
  var bad = ['spacer', 'blank', 'pixel', 'tracking', '1x1', 'transparent', 'loading', 'placeholder', 'lazy',
    'spinner', 'avatar', 'emoji', 'smilie', 'smiley', 'qrcode', 'qr', 'logo', 'icon', 'badge', 'banner', 'advert'];
  for (var i = 0; i < bad.length; i++) if (fname.indexOf(bad[i]) === 0) return true;
  var meta = tag.replace(/^<img/i, '');
  if (/(?:class|alt|id|title)=['"][^'"]*(?:icon|logo|emoji|smiley|smilie|qrcode|avatar|spinner|placeholder|banner|advert)[^'"]*['"]/i.test(meta)) return true;
  var wm = meta.match(/\\swidth=['"]?(\\d+)/i);
  var hm = meta.match(/\\sheight=['"]?(\\d+)/i);
  if (wm && hm && parseInt(wm[1], 10) < 60 && parseInt(hm[1], 10) < 60) return true;
  return false;
}

/* App\uFF08Android 9+\uFF09\u9ED8\u8BA4\u62E6\u660E\u6587\u8BF7\u6C42\uFF1Ahttp \u56FE\u7247\u4F1A\u6574\u6279\u4E0D\u663E\u793A\uFF0C\u80FD\u5347 https \u5C31\u5347 */
function httpsUp(u) {
  if (!u) return u;
  if (CFG.httpsImg === false) return u;
  return /^http:\\/\\//i.test(u) ? 'https://' + u.substring(7) : u;
}`;
  var MOD_DOM = `/* ---------- [\u6A21\u5757\xB7\u516C\u7528\u624B\u9009] \u53EA\u6309\u7F51\u9875\u4E0A\u70B9\u51FA\u6765\u7684\u9009\u62E9\u5668\u53D6\u5143\u7D20 ---------- */
/* App \u7684 JS \u5F15\u64CE\u91CC\u6CA1\u6709 DOMParser\uFF0C\u9000\u56DE Jsoup\uFF08\u9605\u8BFB\u91CC\u81EA\u5E26\uFF09\uFF0C\u4E24\u8FB9\u7EDF\u4E00\u6210\u540C\u4E00\u5957\u53D6\u503C\u51FD\u6570 */
var DOC = null;
function rpRoot() {
  if (DOC !== null) return DOC;
  DOC = false;
  try {
    if (typeof DOMParser !== 'undefined') DOC = new DOMParser().parseFromString(clean, 'text/html');
  } catch (e) { DOC = false; }
  if (!DOC) {
    try {
      if (typeof Packages !== 'undefined' && Packages.org && Packages.org.jsoup) {
        DOC = Packages.org.jsoup.Jsoup.parse(clean);
      }
    } catch (e2) { DOC = false; }
  }
  return DOC;
}
/* \u6570\u7EC4 / Java List \u90FD\u644A\u5E73\u6210\u666E\u901A\u6570\u7EC4 */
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
function rpTextOf(n) {
  if (!n) return '';
  try { if (typeof n.nodeValue === 'string') return n.nodeValue; } catch (e) {}
  try { if (typeof n.textContent === 'string') return n.textContent; } catch (e2) {}
  try { if (typeof n.text === 'function') return String(n.text()); } catch (e3) {}
  return '';
}`;
  var MOD_JUMP = `/* ---------- [\u6A21\u5757\xB7\u8DF3\u8F6C\u9875] \u5148\u8DDF\u4E00\u6B21\u94FE\u63A5\u5230\u771F\u6B63\u7684\u5185\u5BB9\u9875\uFF0C\u518D\u63D0\u53D6 ---------- */
/* \u52A8\u6F2B/\u5F71\u89C6\u7AD9\u5E38\u89C1\uFF1A\u6761\u76EE\u94FE\u63A5\u662F\u8BE6\u60C5\u9875\uFF0C\u89C6\u9891\u5728\u53E6\u4E00\u5C42\u64AD\u653E\u9875\u91CC\u3002\u70B9\u9009\u300C\u8DF3\u8F6C\u9875\u300D\u7684
   \u94FE\u63A5\u540E\uFF0C\u89C4\u5219\u5148\u8DDF\u8FC7\u53BB\uFF08App \u7AEF java.ajax \u53D6\u9759\u6001 HTML\uFF09\uFF0C\u540E\u9762\u6240\u6709\u63D0\u53D6\u6A21\u5757\u90FD\u5728
   \u65B0\u9875\u9762\u4E0A\u8DD1\u3002\u9ED8\u8BA4\u81EA\u52A8\u8BA4\u300C\u6700\u50CF\u64AD\u653E\u9875\u300D\u7684\u94FE\u63A5 \u2014\u2014 \u5206\u7C7B / \u9762\u5305\u5C51\u5E38\u6392\u5728\u300C\u7ACB\u5373\u64AD\u653E\u300D
   \u524D\u9762\uFF0C\u56FA\u5B9A\u8DDF\u7B2C 1 \u6761\u4F1A\u8DF3\u5230\u5206\u7C7B\u9875\uFF0C\u7ED3\u679C\u5C31\u662F\u300C\u6CA1\u6709\u53D6\u5230\u5185\u5BB9\u300D\u3002 */
var jumped = false;
(function () {
  if (!SEL.jump && !SEL.line) return;
  function rpHasSel(v) {
    var arr = Array.isArray(v) ? v : [v];
    for (var zi = 0; zi < arr.length; zi++) if (arr[zi] && rpQ(arr[zi]).length) return true;
    return false;
  }
  /* \u5019\u9009\u94FE\u63A5\u4E0E\u547D\u4E2D\u660E\u7EC6\u540C\u4E00\u5957\u6536\u6CD5\uFF1A\u8282\u70B9\u987A\u5E8F + \u53BB\u91CD\uFF08\u5730\u5740|\u6587\u6848\uFF09 */
  function candidates(list) {
    var out = [], seen = {};
    for (var i = 0; i < list.length; i++) {
      var node = list[i];
      var arr = rpTag(node) === 'a' ? [node] : rpAll(node, 'a');
      for (var k = 0; k < arr.length; k++) {
        var a2 = arr[k];
        var h = rpAttr(a2, 'href') || rpAttr(a2, 'data-href');
        var t = rpTextOf(a2).replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
        if (!t && !h) continue;
        var key = (h || '') + '|' + t;
        if (seen[key]) continue;
        seen[key] = 1;
        out.push({ a: a2, href: h, text: t });
      }
    }
    return out;
  }
  /* \u515C\u5E95\uFF1A\u5019\u9009\u91CC\u4E00\u6761\u64AD\u653E\u9875\u90FD\u6CA1\u6709\u65F6\uFF0C\u76F4\u63A5\u4ECE\u6574\u9875 HTML \u6293\u64AD\u653E\u94FE\u63A5\u3002
     \u5DE5\u5177\u91CC\u5E38\u628A\u300C\u8DF3\u8F6C\u9875\u300D\u70B9\u5728\u9996\u9875 / \u5206\u7C7B\u9875\u4E0A\uFF0C\u70B9\u5230\u7684\u53EA\u662F\u300C\u52A8\u6F2B / \u6050\u6016\u7247\u300D\u5BFC\u822A\uFF1B
     \u4F46 App \u7AEF\u62FF\u5230\u7684\u662F\u771F\u6B63\u7684\u5185\u5BB9\u8BE6\u60C5\u9875\uFF0C\u91CC\u9762\u5FC5\u6709 /play/405272-0-0.html\u3002
     \u4F18\u5148\u8DDF\u4E0E\u5F53\u524D\u8BE6\u60C5\u9875\u540C ID \u7684\u90A3\u6761\uFF0C\u514D\u5F97\u6293\u5230\u4FA7\u680F\u63A8\u8350\u5267\u7684\u64AD\u653E\u9875\u3002 */
  function pagePlayLinks() {
    var out = [], seen = {}, m;
    var idm = String(baseUrl).match(/\\/(?:movie|detail|vod|show|book)\\/(\\d+)\\.html?/i);
    var re = /href\\s*=\\s*['"]([^'"]*\\/play\\/[^'"]+)['"]/gi;
    while ((m = re.exec(String(html))) !== null && out.length < 3) {
      var u = absUrl(m[1]);
      if (!u || seen[u] || !/^https?:\\/\\//i.test(u)) continue;
      if (idm && u.indexOf('/' + idm[1] + '-') < 0) continue;
      seen[u] = 1;
      out.push({ a: null, href: u, text: '\u7ACB\u5373\u64AD\u653E' });
    }
    return out;
  }
  /* \u6392\u5E8F\uFF1A\u9ED8\u8BA4\u81EA\u52A8\u6311\u6700\u50CF\u64AD\u653E\u9875\u7684\u90A3\u6761\uFF1B\u624B\u9009\u4E86\u5E8F\u53F7\u5C31\u6309\u5E8F\u53F7\u4F18\u5148\u3002
     \u5176\u4F59\u5019\u9009\u6392\u5728\u540E\u9762 \u2014\u2014 \u7B2C\u4E00\u4E2A\u8DF3\u9519\u4E86\uFF08\u65B0\u9875\u9762\u91CC\u70B9\u9009\u7684\u533A\u57DF\u4E00\u4E2A\u90FD\u6CA1\u547D\u4E2D\uFF09\u5C31\u63A5\u7740\u8BD5\u3002 */
  function order(list, manual) {
    var idx;
    if (FOLLOW.auto !== false && manual <= 1 && typeof pickPlayIndex === 'function') idx = pickPlayIndex(list);
    else idx = manual - 1;
    if (idx < 0 || idx >= list.length) idx = list.length - 1;
    var out = [list[idx]];
    for (var i = 0; i < list.length; i++) if (i !== idx) out.push(list[i]);
    return out;
  }
  /* App \u7684 Rhino \u5F15\u64CE\u7528 java.ajax \u53D6\u9875\uFF1B\u6CA1\u6709 java\uFF08\u672C\u5730\u9884\u89C8 / \u6D4B\u8BD5\u73AF\u5883\uFF09\u5C31\u7559\u5728\u539F\u9875 */
  if (typeof java === 'undefined' || !java.ajax) return;
  var list = SEL.line ? candidates(rpQ(SEL.line)) : [];
  if (!list.length && SEL.jump) list = candidates(rpQ(SEL.jump));
  /* \u5019\u9009\u5168\u662F\u5BFC\u822A\u94FE\u63A5\uFF08\u6CA1\u6709 /play/ \u4E4B\u7C7B\uFF09\u65F6\uFF0C\u4ECE\u6574\u9875 HTML \u8865\u4E0A\u771F\u6B63\u7684\u64AD\u653E\u94FE\u63A5\uFF0C
     \u6392\u5728\u6700\u524D\u9762\uFF1B\u8FD9\u6837\u5373\u4FBF\u70B9\u9009\u8303\u56F4\u4E0D\u7406\u60F3\uFF0CApp \u7AEF\u4E5F\u4E0D\u4F1A\u8DF3\u5230\u5206\u7C7B\u9875\u3002 */
  var anyPlay = false;
  for (var qi = 0; qi < list.length; qi++) {
    if (/\\/(?:play|vodplay|player|watch|bofang)(?:[\\/._-]|$)/i.test(list[qi].href)) anyPlay = true;
  }
  if (!anyPlay) {
    var extra = pagePlayLinks();
    if (extra.length) list = extra.concat(list);
  }
  if (!list.length) return;
  var tries = order(list, SEL.line ? (FOLLOW.line || 1) : (FOLLOW.jump || 1));
  for (var ti = 0; ti < tries.length && ti < 3; ti++) {
    var a = tries[ti].a;
    /* \u624B\u9009\u5C5E\u6027\u4F18\u5148\uFF08\u5BA1\u6838\u9875\u300C\u5C5E\u6027\u300D\u65B9\u5F0F\u6307\u5B9A\u7684 data-url \u4E4B\u7C7B\uFF09\uFF0C\u53D6\u4E0D\u5230\u518D\u8D70\u5E38\u89C4\u515C\u5E95\uFF1B
       pagePlayLinks \u8865\u8FDB\u6765\u7684\u5019\u9009\u6CA1\u6709 DOM \u8282\u70B9\uFF0C\u76F4\u63A5\u7528\u5B83\u7684\u7EDD\u5BF9\u5730\u5740 */
    var jh = a ? absUrl(rpAttr(a, ATTR.jump) || rpAttr(a, ATTR.line) || rpAttr(a, 'href') || rpAttr(a, 'data-href'))
      : absUrl(tries[ti].href || '');
    if (!jh || !/^https?:\\/\\//i.test(jh)) continue;
    try {
      var body = String(java.ajax(jh) || '');
      if (body.length < 200) continue;                   /* \u7A7A\u58F3 / \u62A5\u9519\u9875\uFF1A\u4E0D\u8986\u76D6\u539F\u9875 */
      var oh = html, ob = baseUrl, oc = clean, ot = pageTitle, od = DOC;
      html = body; baseUrl = jh; clean = rpDoClean(html); DOC = null;
      var hit = rpHasSel(SEL.video) || (SEL.ep && rpQ(SEL.ep).length)
        || (SEL.line && rpQ(SEL.line).length) || rpHasSel(SEL.text)
        || rpHasSel(SEL.image);
      if (hit || ti >= tries.length - 1 || ti >= 2) {
        jumped = true; pageTitle = rpTitleOf(clean);    /* rpRoot \u7F13\u5B58\u5DF2\u91CD\u5EFA\uFF0C\u540E\u7EED\u6A21\u5757\u89E3\u6790\u65B0\u9875 */
        return;
      }
      /* \u8DF3\u9519\u9875\uFF1A\u8FD8\u539F\u73B0\u573A\uFF0C\u8BD5\u4E0B\u4E00\u4E2A\u5019\u9009\uFF08\u6700\u591A 3 \u4E2A\uFF09 */
      html = oh; baseUrl = ob; clean = oc; pageTitle = ot; DOC = od;
    } catch (e) {}
  }
})();`;
  var MOD_TEXT = `/* ---------- [\u6A21\u5757\xB7\u6587\u5B57] \u53EA\u53D6\u70B9\u9009\u7684\u5BB9\u5668\uFF0C\u6309\u6BB5\u843D\u8F93\u51FA ---------- */
var SKIP_TAG = { script: 1, style: 1, noscript: 1, iframe: 1, form: 1, button: 1, input: 1, select: 1, textarea: 1, svg: 1, canvas: 1, template: 1, video: 1, audio: 1, img: 1, picture: 1 };
var KEEP_TAG = { a: 1, b: 1, strong: 1, em: 1, i: 1, u: 1, s: 1, mark: 1, sup: 1, sub: 1, code: 1, small: 1, span: 1, font: 1 };
/* \u5BB9\u5668\u91CC\u5939\u7740\u7684\u5E7F\u544A\u4F4D / \u5206\u4EAB\u6761 / \u76F8\u5173\u63A8\u8350 / \u8BC4\u8BBA\uFF0C\u6309 class\xB7id \u6BB5\u540D\u5254\u6389\uFF0C\u4E0D\u52A8\u6B63\u6587 */
var NOISE_CLS = new RegExp(${JSON.stringify(NOISE_SRC)}, 'i');
function rpNoise(n) {
  var m = (rpAttr(n, 'class') + ' ' + rpAttr(n, 'id')).replace(/^\\s+|\\s+$/g, '');
  return !!m && NOISE_CLS.test(m);
}
/* \u6BB5\u843D\u91CC\u7684\u5185\u8054\u683C\u5F0F\u4FDD\u7559\uFF08a/b/em\u2026\uFF09\uFF0C\u5176\u4F59\u6807\u7B7E\u548C\u5C5E\u6027\u4E00\u5F8B\u62C6\u6389\uFF0C\u53EA\u7559\u5B57 */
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
      var h = absUrl(rpAttr(k, 'href'));
      out += h ? '<a href="' + escHtml(h) + '">' + inner + '</a>' : inner;
    } else if (KEEP_TAG[t]) out += '<' + t + '>' + inner + '</' + t + '>';
    else out += ' ' + inner + ' ';
  }
  return out;
}
function rpBlocksOf(box) {
  var raw = rpAll(box, 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,dd,td,figcaption');
  var own = raw.slice(0);
  var parts = [];
  function trim(s) { return s.replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, ''); }
  function noisy(el) {
    var p = el, g = 0;
    while (p && g++ < 30) {
      if (rpNoise(p)) return true;
      if (p === box) break;
      p = rpParent(p);
    }
    return false;
  }
  /* li > p \u8FD9\u79CD\u5D4C\u5957\u53EA\u7559\u5916\u5C42\uFF0C\u514D\u5F97\u540C\u4E00\u53E5\u8BDD\u8F93\u51FA\u4E24\u904D */
  function nested(el) {
    var p = rpParent(el), g = 0;
    while (p && g++ < 40) {
      if (own.indexOf(p) >= 0) return true;
      p = rpParent(p);
    }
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
      var reP = /<p>[\\s\\S]*?<\\/p>/g, mp;
      while ((mp = reP.exec(block)) !== null) {
        var one = mp[0], plain = one.replace(/<[^>]+>/g, '');
        if (seen[plain]) continue;
        seen[plain] = 1;
        outHtml += one;
      }
    }
  }
  return outHtml;
}`;
  var MOD_IMAGE = `/* ---------- [\u6A21\u5757\xB7\u56FE\u7247] \u53EA\u6536\u70B9\u9009\u8303\u56F4\u5185\u7684\u56FE\uFF0C\u4E0D\u62FF\u6574\u9875\u51D1\u6570 ---------- */
var imgs = [];
(function () {
  var sels = Array.isArray(SEL.image) ? SEL.image : [SEL.image];
  var attrs = Array.isArray(ATTR.image) ? ATTR.image : [ATTR.image];
  if (!sels.length) return;
  var seen = {}, nosAll = [];
  function collect(tag, attrName) {
    var u = attrVal(tag, attrName) || pickSrc(tag);
    if (isJunk(u, tag)) return;
    u = absUrl(httpsUp(u));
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
        if (attrName) {
          var selfTag = rpSelf(nd);
          if (attrVal(selfTag, attrName)) pool.push(selfTag);
        }
        var sub = rpAll(nd, 'img,source');
        for (var j = 0; j < sub.length; j++) pool.push(rpSelf(sub[j]));
        var ns = rpAll(nd, 'noscript');
        for (var n = 0; n < ns.length; n++) {
          var lit = String(rpSelf(ns[n])).match(/<img[^>]*>/gi) || [];
          for (var k = 0; k < lit.length; k++) nosAll.push({tag: lit[k], attr: attrName});
        }
      }
    }
    for (var p = 0; p < pool.length; p++) collect(pool[p], attrName);
  }
  if (imgs.length < 2) for (var q = 0; q < nosAll.length; q++) collect(nosAll[q].tag, nosAll[q].attr);
  if (imgs.length > 300) imgs = imgs.slice(0, 300);
})();`;
  var MOD_IMAGE_LEAN_MIN = "var imgs=[],pageTitle=\"\",nextUrl=\"\";function rpEsc(t){return String(null==t?\"\":t).replace(/&/g,\"&amp;\").replace(/</g,\"&lt;\").replace(/>/g,\"&gt;\").replace(/\"/g,\"&quot;\")}!function(){var t=null;function r(){if(null!==t)return t;t=!1;try{\"undefined\"!=typeof DOMParser&&(t=(new DOMParser).parseFromString(f,\"text/html\"))}catch(t){}if(!t)try{\"undefined\"!=typeof Packages&&Packages.org&&Packages.org.jsoup&&(t=Packages.org.jsoup.Jsoup.parse(f))}catch(t){}return t}function e(t){var r,e=[];if(!t)return e;try{if(\"number\"==typeof t.length){for(r=0;r<t.length;r++)e.push(t[r]);return e}}catch(t){}try{if(\"function\"==typeof t.size){for(r=0;r<t.size();r++)e.push(t.get(r));return e}}catch(t){}try{for(var i=t.iterator();i.hasNext();)e.push(i.next())}catch(t){}return e}function i(t,r){if(!t||!r)return[];try{if(\"function\"==typeof t.querySelectorAll)return e(t.querySelectorAll(r))}catch(t){}try{if(\"function\"==typeof t.select)return e(t.select(r))}catch(t){}return[]}function a(t){if(!t)return\"\";try{if(\"string\"==typeof t.tagName)return t.tagName.toLowerCase()}catch(t){}try{if(\"function\"==typeof t.tagName)return String(t.tagName()).toLowerCase()}catch(t){}return\"\"}function n(t){if(!t)return\"\";try{if(null!=t.outerHTML)return String(t.outerHTML)}catch(t){}try{if(\"function\"==typeof t.outerHtml)return String(t.outerHtml())}catch(t){}return\"\"}function s(t){var r=t.match(/(?:data-src|data-original|data-lazy-src|data-echo|data-real-src|data-original-src|data-img|data-image)=['\"]([^'\"]+)['\"]/i);if(r)return r[1];if(r=t.match(/\\ssrcset=['\"]([^'\"]+)['\"]/i)){for(var e=\"\",i=-1,a=r[1].split(\",\"),n=0;n<a.length;n++){var s=a[n].trim().split(/\\s+/);if(s[0]){var c=0;if(s[1]){var l=s[1].match(/(\\d+)([wx])/i);l&&(c=parseInt(l[1],10)*(\"x\"===l[2].toLowerCase()?1e3:1))}c>=i&&(i=c,e=s[0])}}if(e)return e}return(r=t.match(/\\ssrc=['\"]([^'\"]+)['\"]/i))?r[1]:\"\"}function c(t,r){if(!r)return\"\";var e=String(t),i=e.indexOf(\" \"+r+\"=\");if(i<0)return\"\";var a=e.charAt(i+r.length+2);if('\"'!==a&&\"'\"!==a)return\"\";var n=e.indexOf(a,i+r.length+3);return n>i?e.substring(i+r.length+3,n):\"\"}var l={};function g(t,r){(function(t,r){if(!t||/^data:/i.test(t)||/\\/timg\\//i.test(t))return!0;if(/\\.(?:svg|ico)(?:[?#]|$)/i.test(t))return!0;if(/\\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(t))return!0;for(var e=t.split(\"/\").pop().split(/[?#]/)[0].split(\".\")[0].toLowerCase(),i=[\"spacer\",\"blank\",\"pixel\",\"tracking\",\"1x1\",\"transparent\",\"loading\",\"placeholder\",\"lazy\",\"spinner\",\"avatar\",\"emoji\",\"smilie\",\"smiley\",\"qrcode\",\"qr\",\"logo\",\"icon\",\"badge\",\"banner\",\"advert\"],a=0;a<i.length;a++)if(0===e.indexOf(i[a]))return!0;var n=r.replace(/^<img/i,\"\");if(/(?:class|alt|id|title)=['\"][^'\"]*(?:icon|logo|emoji|smiley|smilie|qrcode|avatar|spinner|placeholder|banner|advert)[^'\"]*['\"]/i.test(n))return!0;var s=n.match(/\\swidth=['\"]?(\\d+)/i),c=n.match(/\\sheight=['\"]?(\\d+)/i);return!!(s&&c&&parseInt(s[1],10)<60&&parseInt(c[1],10)<60)})(t,r)||(!1!==CFG.httpsImg&&/^http:\\/\\//i.test(t)&&(t=\"https://\"+t.substring(7)),(t=function(t,r){if(!(t=String(t||\"\").trim())||/^data:/i.test(t)||/^javascript:/i.test(t)||\"#\"===t.charAt(0))return\"\";if(0===t.indexOf(\"//\")&&(t=\"https:\"+t),/^https?:\\/\\//i.test(t))return t;var e=baseUrl;if(!e)return t;var i=e.match(/^(https?:\\/\\/[^\\/?#]+)/i);if(!i)return t;if(\"/\"===t.charAt(0))return i[1]+t;var a=e.split(\"#\")[0].split(\"?\")[0];for(\"/\"!==a.charAt(a.length-1)&&(a=a.replace(/\\/[^\\/]*$/,\"/\"));0===t.indexOf(\"./\");)t=t.substring(2);for(;0===t.indexOf(\"../\");){t=t.substring(3),\"/\"===a.charAt(a.length-1)&&(a=a.substring(0,a.length-1));var n=a.lastIndexOf(\"/\");n>=0&&(a=a.substring(0,n+1))}return a+t}(t))&&!l[t]&&(l[t]=1,imgs.push(t)))}var f=String(html).replace(/<script[\\s\\S]*?<\\/script>/gi,\" \").replace(/<style[\\s\\S]*?<\\/style>/gi,\" \").replace(/<!--[\\s\\S]*?-->/g,\" \").replace(/<noscript[\\s\\S]*?<\\/noscript>/gi,\" \"),o=f.match(/<h1[^>]*>([\\s\\S]*?)<\\/h1>/i)||f.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);o&&(pageTitle=o[1].replace(/<[^>]+>/g,\"\").replace(/\\s+/g,\" \").replace(/^\\s+|\\s+$/g,\"\")).length>60&&(pageTitle=pageTitle.substring(0,60)+\"…\");for(var u=Array.isArray(SEL)?SEL:[SEL],p=Array.isArray(ATTR)?ATTR:[ATTR],h=0;h<u.length;h++){var m=u[h],v=p[h]||\"\";if(m)for(var d=i(r(),m),y=0;y<d.length;y++){var S=d[y],x=a(S);if(\"img\"===x||\"source\"===x){var b=n(S);g(c(b,v)||s(b),b)}else{if(v){var A=n(S),T=c(A,v);T&&g(T,A)}for(var w=i(S,\"img,source\"),L=0;L<w.length;L++){var O=n(w[L]);g(c(O,v)||s(O),O)}}}}if(imgs.length<2)for(var j=String(html).match(/<script[^>]*>[\\s\\S]*?<\\/script>/gi)||[],k=/(['\"])(https?:\\/\\/[^'\"\\s<>]+?\\.(?:jpe?g|png|webp|gif|bmp))(?:[^'\"\\s<>]*)?\\1/gi,q=0;q<j.length;q++){var I,P=[];for(k.lastIndex=0;null!==(I=k.exec(j[q]));)P.push(I[2]);if(!(P.length<2))for(var C=0;C<P.length;C++)g(P[C],\"\")}imgs.length>300&&(imgs=imgs.slice(0,300))}();";
  var MOD_IMAGE_LEAN_NEXT_MIN = "var imgs=[],pageTitle=\"\",nextUrl=\"\";function rpEsc(t){return String(null==t?\"\":t).replace(/&/g,\"&amp;\").replace(/</g,\"&lt;\").replace(/>/g,\"&gt;\").replace(/\"/g,\"&quot;\")}!function(){var t=null;function r(){if(null!==t)return t;t=!1;try{\"undefined\"!=typeof DOMParser&&(t=(new DOMParser).parseFromString(o,\"text/html\"))}catch(t){}if(!t)try{\"undefined\"!=typeof Packages&&Packages.org&&Packages.org.jsoup&&(t=Packages.org.jsoup.Jsoup.parse(o))}catch(t){}return t}function e(t){var r,e=[];if(!t)return e;try{if(\"number\"==typeof t.length){for(r=0;r<t.length;r++)e.push(t[r]);return e}}catch(t){}try{if(\"function\"==typeof t.size){for(r=0;r<t.size();r++)e.push(t.get(r));return e}}catch(t){}try{for(var a=t.iterator();a.hasNext();)e.push(a.next())}catch(t){}return e}function a(t,r){if(!t||!r)return[];try{if(\"function\"==typeof t.querySelectorAll)return e(t.querySelectorAll(r))}catch(t){}try{if(\"function\"==typeof t.select)return e(t.select(r))}catch(t){}return[]}function n(t){if(!t)return\"\";try{if(\"string\"==typeof t.tagName)return t.tagName.toLowerCase()}catch(t){}try{if(\"function\"==typeof t.tagName)return String(t.tagName()).toLowerCase()}catch(t){}return\"\"}function i(t,r){if(!t)return\"\";try{if(\"function\"==typeof t.getAttribute)return String(null==t.getAttribute(r)?\"\":t.getAttribute(r))}catch(t){}try{if(\"function\"==typeof t.attr)return String(null==t.attr(r)?\"\":t.attr(r))}catch(t){}return\"\"}function s(t){if(!t)return\"\";try{if(null!=t.outerHTML)return String(t.outerHTML)}catch(t){}try{if(\"function\"==typeof t.outerHtml)return String(t.outerHtml())}catch(t){}return\"\"}function l(t,r){if(!(t=String(t||\"\").trim())||/^data:/i.test(t)||/^javascript:/i.test(t)||\"#\"===t.charAt(0))return\"\";if(0===t.indexOf(\"//\")&&(t=\"https:\"+t),/^https?:\\/\\//i.test(t))return t;var e=r||baseUrl;if(!e)return t;var a=e.match(/^(https?:\\/\\/[^\\/?#]+)/i);if(!a)return t;if(\"/\"===t.charAt(0))return a[1]+t;var n=e.split(\"#\")[0].split(\"?\")[0];for(\"/\"!==n.charAt(n.length-1)&&(n=n.replace(/\\/[^\\/]*$/,\"/\"));0===t.indexOf(\"./\");)t=t.substring(2);for(;0===t.indexOf(\"../\");){t=t.substring(3),\"/\"===n.charAt(n.length-1)&&(n=n.substring(0,n.length-1));var i=n.lastIndexOf(\"/\");i>=0&&(n=n.substring(0,i+1))}return n+t}function g(t){var r=t.match(/(?:data-src|data-original|data-lazy-src|data-echo|data-real-src|data-original-src|data-img|data-image)=['\"]([^'\"]+)['\"]/i);if(r)return r[1];if(r=t.match(/\\ssrcset=['\"]([^'\"]+)['\"]/i)){for(var e=\"\",a=-1,n=r[1].split(\",\"),i=0;i<n.length;i++){var s=n[i].trim().split(/\\s+/);if(s[0]){var l=0;if(s[1]){var g=s[1].match(/(\\d+)([wx])/i);g&&(l=parseInt(g[1],10)*(\"x\"===g[2].toLowerCase()?1e3:1))}l>=a&&(a=l,e=s[0])}}if(e)return e}return(r=t.match(/\\ssrc=['\"]([^'\"]+)['\"]/i))?r[1]:\"\"}function c(t,r){if(!r)return\"\";var e=String(t),a=e.indexOf(\" \"+r+\"=\");if(a<0)return\"\";var n=e.charAt(a+r.length+2);if('\"'!==n&&\"'\"!==n)return\"\";var i=e.indexOf(n,a+r.length+3);return i>a?e.substring(a+r.length+3,i):\"\"}var f={};function u(t,r){(function(t,r){if(!t||/^data:/i.test(t)||/\\/timg\\//i.test(t))return!0;if(/\\.(?:svg|ico)(?:[?#]|$)/i.test(t))return!0;if(/\\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(t))return!0;for(var e=t.split(\"/\").pop().split(/[?#]/)[0].split(\".\")[0].toLowerCase(),a=[\"spacer\",\"blank\",\"pixel\",\"tracking\",\"1x1\",\"transparent\",\"loading\",\"placeholder\",\"lazy\",\"spinner\",\"avatar\",\"emoji\",\"smilie\",\"smiley\",\"qrcode\",\"qr\",\"logo\",\"icon\",\"badge\",\"banner\",\"advert\"],n=0;n<a.length;n++)if(0===e.indexOf(a[n]))return!0;var i=r.replace(/^<img/i,\"\");if(/(?:class|alt|id|title)=['\"][^'\"]*(?:icon|logo|emoji|smiley|smilie|qrcode|avatar|spinner|placeholder|banner|advert)[^'\"]*['\"]/i.test(i))return!0;var s=i.match(/\\swidth=['\"]?(\\d+)/i),l=i.match(/\\sheight=['\"]?(\\d+)/i);return!!(s&&l&&parseInt(s[1],10)<60&&parseInt(l[1],10)<60)})(t,r)||(!1!==CFG.httpsImg&&/^http:\\/\\//i.test(t)&&(t=\"https://\"+t.substring(7)),(t=l(t))&&!f[t]&&(f[t]=1,imgs.push(t)))}var o=String(html).replace(/<script[\\s\\S]*?<\\/script>/gi,\" \").replace(/<style[\\s\\S]*?<\\/style>/gi,\" \").replace(/<!--[\\s\\S]*?-->/g,\" \").replace(/<noscript[\\s\\S]*?<\\/noscript>/gi,\" \"),p=o.match(/<h1[^>]*>([\\s\\S]*?)<\\/h1>/i)||o.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);p&&(pageTitle=p[1].replace(/<[^>]+>/g,\"\").replace(/\\s+/g,\" \").replace(/^\\s+|\\s+$/g,\"\")).length>60&&(pageTitle=pageTitle.substring(0,60)+\"…\");for(var h=Array.isArray(SEL)?SEL:[SEL],m=Array.isArray(ATTR)?ATTR:[ATTR],v=0;v<h.length;v++){var d=h[v],y=m[v]||\"\";if(d)for(var S=a(r(),d),b=0;b<S.length;b++){var x=S[b],A=n(x);if(\"img\"===A||\"source\"===A){var T=s(x);u(c(T,y)||g(T),T)}else{if(y){var $=s(x),w=c($,y);w&&u(w,$)}for(var L=a(x,\"img,source\"),O=0;O<L.length;O++){var j=s(L[O]);u(c(j,y)||g(j),j)}}}}if(imgs.length<2)for(var I=String(html).match(/<script[^>]*>[\\s\\S]*?<\\/script>/gi)||[],_=/(['\"])(https?:\\/\\/[^'\"\\s<>]+?\\.(?:jpe?g|png|webp|gif|bmp))(?:[^'\"\\s<>]*)?\\1/gi,C=0;C<I.length;C++){var P,k=[];for(_.lastIndex=0;null!==(P=_.exec(I[C]));)k.push(P[2]);if(!(k.length<2))for(var q=0;q<k.length;q++)u(k[q],\"\")}nextUrl=function(t,r,e){var s,g,c=e?a(t,e):[],f=[];if(c.length)for(s=0;s<c.length;s++){\"a\"===n(c[s])&&f.push(c[s]);var u=a(c[s],\"a\");for(g=0;g<u.length;g++)f.push(u[g])}function o(t){if(!t)return\"\";try{if(\"string\"==typeof t.textContent)return t.textContent}catch(t){}try{if(\"function\"==typeof t.text)return String(t.text())}catch(t){}return\"\"}function p(t){for(var r=\"\",e=t,a=0;e&&a++<4;){r+=\" \"+i(e,\"class\")+\" \"+i(e,\"id\");try{e=e.parentElement||(\"function\"==typeof e.parent?e.parent():null)}catch(t){e=null}}return r}f.length||(f=a(t,\"a\"));var h=1,m=String(r).match(/(?:page|paged|pageno|pg|p)[\\/=_-](\\d{1,4})(?:[\\/?#.]|$)/i)||String(r).match(/[\\/_-](\\d{1,4})(?:\\.html?|[\\/?#]|$)/i);m&&(h=parseInt(m[1],10));var v=\"\",d=0;for(s=0;s<f.length&&s<400;s++){var y=f[s],S=l(i(y,\"href\")||i(y,\"data-href\")||i(y,\"data-url\"),r);if(S){var b=String(r).split(\"#\")[0],x=S.split(\"#\")[0];if(x!==b){var A=o(y)||i(y,\"title\")||i(y,\"aria-label\")||\"\",T=p(y),$=0;/^next$/i.test(i(y,\"rel\"))&&($+=100),/下一页|下页|下一章|后一页|next|older|more/i.test(A)&&($+=80),/上一页|上页|上一章|前一页|prev|previous/i.test(A)&&($-=80);var w=x.match(/(?:page|paged|pageno|pg|p)[\\/=_-](\\d{1,4})(?:[\\/?#.]|$)/i)||x.match(/[\\/_-](\\d{1,4})(?:\\.html?|[\\/?#]|$)/i);if(w){var L=parseInt(w[1],10);L===h+1?$+=100:L<=h&&($-=50)}A===String(h+1)&&($+=80),/(^|[\\s_-])(next|page|pages|pager|paging|pagination|pagenav|pagenavi|pagenum|pagebar|page-list|fenye)([\\s_-]|$)/i.test(T)&&($+=50),/(^|[\\s_-])(nav|navbar|navigation|menu|menubar|header|footer|sidebar|breadcrumb|topbar|toolbar|social|share)([\\s_-]|$)/i.test(T)&&($-=60),e&&c.length&&($+=20),$>d&&(d=$,v=S)}}}if(!v&&c.length){var O=\"\",j=0;for(s=0;s<f.length;s++){var I=l(i(f[s],\"href\")||i(f[s],\"data-href\")||i(f[s],\"data-url\"),r);I&&I.split(\"#\")[0]!==String(r).split(\"#\")[0]&&(O=I,j++)}1===j&&(v=O)}return v}(r(),baseUrl,PAGE),imgs.length>300&&(imgs=imgs.slice(0,300))}();";
  var MOD_SCRIPT_IMG = `/* ---------- [\u6A21\u5757\xB7\u56FE\u7247] \u811A\u672C\u515C\u5E95\uFF1A\u56FE\u96C6\u7AD9\u628A\u6574\u518C\u56FE\u585E\u5728 JS \u6570\u7EC4\u91CC ---------- */
/* \u9759\u6001 HTML \u91CC\u53EA\u6709\u4E00\u5F20\u5360\u4F4D\u56FE\u3001\u5176\u4F59\u9760\u811A\u672C\u6362\u9875\u7684\u7AD9\u70B9\uFF08\u56FE\u96C6\u7AD9\u5E38\u89C1\u505A\u6CD5\uFF09\uFF0C
   \u70B9\u9009\u8303\u56F4\u6700\u591A\u53EA\u80FD\u62FF\u5230 1 \u5F20\u3002\u8FD9\u91CC\u4ECE\u811A\u672C\u5757\u91CC\u628A\u300C\u4E00\u6574\u4E32\u56FE\u7247\u5730\u5740\u300D\u635E\u51FA\u6765\u3002
   \u53EA\u5728\u70B9\u9009\u8303\u56F4\u6CA1\u62FF\u5230\u591A\u5F20\u65F6\u624D\u542F\u7528\uFF0C\u4E0D\u62A2\u70B9\u9009\u7684\u7ED3\u679C\u3002 */
(function () {
  if (!SEL.image || (Array.isArray(SEL.image) && !SEL.image.length)) return;
  if (imgs.length >= 2) return;
  var blocks = String(html).match(/<script[^>]*>[\\s\\S]*?<\\/script>/gi) || [];
  var found = [], seen = {};
  var re = /(['"])(https?:\\/\\/[^'"\\s<>]+?\\.(?:jpe?g|png|webp|gif|bmp))(?:\\?[^'"\\s<>]*)?\\1/gi;
  for (var b = 0; b < blocks.length; b++) {
    var one = [], m;
    re.lastIndex = 0;
    while ((m = re.exec(blocks[b])) !== null) one.push(m[2]);
    if (one.length < 2) continue;          /* \u5355\u5F20\u7684\u662F\u5E7F\u544A\u4F4D / \u5206\u4EAB\u56FE\uFF0C\u4E0D\u7B97\u56FE\u96C6 */
    for (var i = 0; i < one.length; i++) {
      var u = absUrl(httpsUp(one[i]));
      if (!u || seen[u] || isJunk(u, '')) continue;
      seen[u] = 1;
      found.push(u);
    }
  }
  if (found.length >= 2) imgs = found.slice(0, 300);
})();`;
  var MOD_VIDEO = `/* ---------- [\u6A21\u5757\xB7\u89C6\u9891] \u53EA\u6536\u70B9\u9009\u8303\u56F4\u5185\u7684 m3u8 / mp4 ---------- */
var vids = [];
var hasHls = false;
(function () {
  var sels = Array.isArray(SEL.video) ? SEL.video : [SEL.video];
  var attrs = Array.isArray(ATTR.video) ? ATTR.video : [ATTR.video];
  if (!sels.length) return;
  var seen = {};
  function add(u) {
    u = absUrl(u);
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
      var dm = own.match(/data-(?:source-url|video-url|play-url|url)=['"]([^'"]+\\.(?:m3u8|mp4)[^'"]*)['"]/i);
      if (dm) add(dm[1]);
      if (!vs.length && !dm) {
        var lm = own.match(/https?:\\/\\/[^'"\\\s]+\\.(?:m3u8|mp4)[^'"\\\s]*/g) || [];
        for (var k = 0; k < lm.length; k++) add(lm[k]);
      }
    }
  }
  for (var h = 0; h < vids.length; h++) if (/\\.m3u8(?:[?#]|$)/i.test(vids[h])) hasHls = true;
})();`;
  var MOD_SCRIPT_VIDEO = `/* ---------- [\u6A21\u5757\xB7\u89C6\u9891] \u811A\u672C\u515C\u5E95\uFF1A\u89C6\u9891\u5730\u5740\u5728\u64AD\u653E\u5668\u914D\u7F6E\u811A\u672C\u91CC ---------- */
/* \u9759\u6001 HTML \u6CA1\u6709 <video> \u6807\u7B7E\u3001\u64AD\u653E\u5668\u7531\u811A\u672C\u73B0\u573A\u642D\u7684\u7AD9\uFF08\u64AD\u653E\u5668\u7531\u811A\u672C\u73B0\u573A\u642D\u5EFA\uFF09\uFF0C
   \u89C6\u9891\u5730\u5740\u5199\u5728\u5185\u8054\u811A\u672C\u7684\u914D\u7F6E\u5BF9\u8C61\u91CC\uFF08var player_aaaa={"url":"...m3u8",...}\uFF09\u3002
   \u53EA\u5728\u70B9\u9009\u8303\u56F4\u4E00\u6761\u90FD\u6CA1\u63D0\u5230\u65F6\u542F\u7528\uFF0C\u4E0D\u62A2\u70B9\u9009\u7684\u7ED3\u679C\u3002 */
(function () {
  if (vids.length) return;
  var blocks = String(html).match(/<script[^>]*>[\\s\\S]*?<\\/script>/gi) || [];
  var seen2 = {};
  function add2(u) {
    u = String(u || '').split('\\\\/').join('/');       /* JSON \u91CC\u7684 \\/ \u8FD8\u539F\u6210 / */
    u = absUrl(u);
    if (!u || seen2[u]) return;
    if (!/\\.(?:m3u8|mp4|m4v|webm|flv)(?:[?#]|$)/i.test(u)) return;
    seen2[u] = 1;
    vids.push(u);
  }
  for (var b = 0; b < blocks.length; b++) {
    /* \u64AD\u653E\u5668\u914D\u7F6E\uFF1Aencrypt=0 \u65F6 url \u662F\u660E\u6587\u5730\u5740 */
    var cm = blocks[b].match(/player_aaaa\\s*=\\s*(\\{[\\s\\S]{0,2000}?\\})\\s*[;<]/);
    if (cm) {
      var em = cm[1].match(/"encrypt"\\s*:\\s*(\\d+)/);
      var enc = em ? parseInt(em[1], 10) : 0;
      var um = cm[1].match(/"url"\\s*:\\s*"([^"]+)"/);
      if (um && enc === 0) add2(um[1]);
    }
  }
  if (!vids.length) {
    /* \u6CDB\u515C\u5E95\uFF1A\u811A\u672C\u91CC\u7684\u88F8 m3u8 / mp4 \u94FE\uFF08\u6700\u591A\u8BA4 5 \u6761\uFF0C\u9632\u5E7F\u544A\u811A\u672C\u6DF7\u5165\uFF09 */
    var re = /(['"])(https?:\\/\\/[^'"\\s<>]+?\\.(?:m3u8|mp4|m4v|webm))(?:\\?[^'"\\s<>]*)?\\1/gi;
    for (var b2 = 0; b2 < blocks.length && vids.length < 5; b2++) {
      var m;
      re.lastIndex = 0;
      while ((m = re.exec(blocks[b2])) !== null) {
        add2(m[2]);
        if (vids.length >= 5) break;
      }
    }
  }
  for (var h = 0; h < vids.length; h++) if (/\\.m3u8(?:[?#]|$)/i.test(vids[h])) hasHls = true;
})();`;
  var MOD_EPISODE = `/* ---------- [\u6A21\u5757\xB7\u9009\u96C6] \u53EA\u626B\u70B9\u9009\u8303\u56F4\u5185\u7684\u5267\u96C6\u94FE\u63A5 ---------- */
var eps = [];
(function () {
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
      var href = absUrl(rpAttr(A, ATTR.ep) || rpAttr(A, ATTR.line) || rpAttr(A, 'href') || rpAttr(A, 'data-href'));
      if (!href || seen[href]) continue;
      var label = rpTextOf(A).replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
      if (!label) label = rpSelf(A).replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
      if (!label || label.length > 40) continue;
      seen[href] = 1;
      var direct = /\\.(?:m3u8|mp4|m4v|webm)(?:[?#]|$)/i.test(href);
      eps.push({ u: href, t: label, d: direct ? 1 : 0 });
    }
  }
  /* \u9009\u4E86\u300C\u9009\u62E9\u7EBF\u8DEF\u300D\uFF1A\u5148\u53EA\u626B\u8FD9\u6761\u7EBF\u8DEF\uFF08\u9632\u591A\u7EBF\u8DEF\u5267\u96C6\u91CD\u590D\uFF09\u3002\u4F46\u7EBF\u8DEF\u5143\u7D20\u5E38\u5E38\u53EA\u662F
     \u300C\u6362\u7EBF\u8DEF\u300D\u6309\u94AE\uFF08href=javascript:;\uFF09\uFF0C\u6216\u8005\u8DF3\u8F6C\u540E\u64AD\u653E\u9875\u7ED3\u6784\u53D8\u4E86\u6839\u672C\u6CA1\u547D\u4E2D \u2014\u2014
     \u8FD9\u4E24\u79CD\u60C5\u51B5\u90FD\u9000\u56DE\u70B9\u9009\u7684\u9009\u96C6\u8303\u56F4\uFF0C\u522B\u8BA9\u4E00\u4E2A\u7A7A\u8303\u56F4\u628A\u9009\u96C6\u5168\u5E9F\u6389\u3002 */
  if (SEL.line) scan(rpQ(SEL.line));
  if (!eps.length && SEL.ep) scan(rpQ(SEL.ep));
})();`;
  var MOD_PAGER = `/* ---------- [\u6A21\u5757\xB7\u5206\u9875] \u4E0B\u4E00\u9875\u63A2\u6D4B\uFF08\u6BCF\u4E00\u9875\u73B0\u8BA4\uFF0C\u4E0D\u6309\u9009\u62E9\u5668\u53BB\u70B9\uFF09 ---------- */
var NEXT_WORDS = ${JSON.stringify(NEXT_WORDS)};
var PREV_WORDS = ${JSON.stringify(PREV_WORDS)};
${PICK_SRC}
/* \u5019\u9009\u94FE\u63A5\u5E26\u4E0A\u300C\u81EA\u5DF1 + \u7956\u5148\u300D\u7684 class/id\uFF0C\u6253\u5206\u65F6\u7528\u6765\u5224\u5BFC\u822A\u533A / \u9875\u7801\u533A */
function rpMeta(n) {
  var s = '', p = n, g = 0;
  while (p && g++ < 6) {
    s += ' ' + rpAttr(p, 'class') + ' ' + rpAttr(p, 'id');
    p = rpParent(p);
  }
  return s;
}
/* \u70B9\u4E86\u300C\u7FFB\u9875\u533A\u300D\u5C31\u53EA\u5728\u8FD9\u4E00\u5757\u91CC\u627E\u4E0B\u4E00\u9875\uFF08\u7F29\u5C0F\u8303\u56F4\uFF0C\u907F\u514D\u5BFC\u822A\u83DC\u5355\u6DF7\u8FDB\u6765\uFF09\uFF1B
   \u8FD9\u4E00\u5757\u91CC\u6CA1\u6709\u94FE\u63A5\u65F6\u7167\u6837\u9000\u56DE\u6574\u9875\u626B \u2014\u2014 \u8303\u56F4\u4E0D\u662F\u786C\u89C4\u5219 */
function rpPagerLinks(d) {
  var all = rpAll(d, 'a'), i, j;
  if (!SEL.page) return all;
  var scope = rpAll(d, SEL.page), inside = [];
  for (i = 0; i < scope.length; i++) {
    if (rpTag(scope[i]) === 'a') inside.push(scope[i]);
    var kids = rpAll(scope[i], 'a');
    for (j = 0; j < kids.length; j++) inside.push(kids[j]);
  }
  return inside.length ? inside : all;
}
var nextUrl = '';
(function () {
  var d = rpRoot();
  if (!d) return;
  var as = rpPagerLinks(d), cands = [];
  for (var i = 0; i < as.length && cands.length < 400; i++) {
    var a = as[i];
    cands.push({
      t: rpTextOf(a) || rpAttr(a, 'title') || rpAttr(a, 'aria-label'),
      h: absUrl(rpAttr(a, 'href') || rpAttr(a, 'data-href') || rpAttr(a, 'data-url')),
      r: rpAttr(a, 'rel'),
      m: rpMeta(a)
    });
  }
  /* \u8BA4\u4E0D\u51FA\u6765\u5C31\u7A7A\u7740\uFF1A\u4E0D\u62FF <head> \u7684 rel=next \u515C\u5E95 \u2014\u2014 \u535A\u5BA2\u6587\u7AE0\u7684 rel=next \u6307\u7684\u662F
     \u53E6\u4E00\u7BC7\u6587\u7AE0\uFF0C\u8DDF\u7740\u5B83\u7FFB\u4F1A\u628A\u522B\u4EBA\u7684\u6B63\u6587\u62FC\u8FDB\u6765 */
  nextUrl = rpPickPager(cands, baseUrl, NEXT_WORDS, PREV_WORDS).u || '';
  if (!nextUrl && SEL.page) {
    var pgs = rpQ(SEL.page), oneA = null;
    if (pgs.length === 1) {
      if (rpTag(pgs[0]) === 'a') oneA = pgs[0];
      else {
        var aa = rpAll(pgs[0], 'a');
        if (aa.length === 1) oneA = aa[0];
      }
    }
    if (oneA) nextUrl = absUrl(rpAttr(oneA, 'href') || rpAttr(oneA, 'data-href') || rpAttr(oneA, 'data-url'));
    if (nextUrl && nextUrl.split('#')[0] === String(baseUrl).split('#')[0]) nextUrl = '';
  }
})();`;
  var STYLE_BASE = `#rpwrap{font-size:17px;line-height:1.75;word-break:break-word}
#rpwrap .rp-tag{text-align:center;padding:12px 0 6px;font-size:14px;color:#ff6b9d;font-weight:bold}`;
  var STYLE_IMAGE = `@keyframes rp-spin{to{transform:rotate(360deg)}}#rpimg img{width:100%;display:block;background:#111;cursor:pointer;margin:0 0 2px}#rpzoom{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483000;background:#000;display:none;align-items:center;justify-content:center;overflow:hidden;touch-action:none}#rpzoom.on{display:flex}#rpzoomimg{max-width:100%;max-height:100%;transform-origin:center center;touch-action:none;user-select:none}#rp-ball-wrap{position:fixed;right:16px;bottom:24px;z-index:2147482000}#rp-ball{position:relative;width:44px;height:44px;border-radius:50%;background:rgba(30,30,30,.86);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;touch-action:manipulation}.rp-arrow{font-size:21px;line-height:1;font-weight:700}#rp-panel,.rp-spin{position:absolute;box-sizing:border-box;display:none}.rp-spin{left:6px;top:6px;width:32px;height:32px;border-radius:50%;border:2px solid transparent;border-top-color:#fff;border-right-color:#fff;border-bottom-color:#fff;animation:rp-spin .9s linear infinite}#rp-ball.loading .rp-spin,#rp-panel.expanded #rp-detail,#rp-panel.on{display:block}#rp-panel{right:0;bottom:52px;width:9.5em;padding:6px 8px;background:rgba(30,30,30,.94);color:#fff;border-radius:8px;font-size:12px;line-height:1.5;text-align:left}#rp-panel.expanded{width:18em;max-height:50vh;overflow:auto}#rp-stat,.rp-row{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.rp-row{margin-top:2px}#rp-detail,#rp-miss{font-size:12px;display:none}#rp-detail{margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,255,255,.22);white-space:normal}#rp-detail .rp-sep{height:1px;background:rgba(255,255,255,.15);margin:4px 0}#rp-miss{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:90%;max-width:340px;max-height:60vh;overflow:auto;box-sizing:border-box;padding:10px 12px;background:rgba(25,25,25,.97);color:#fff;border-radius:10px;line-height:1.5;text-align:left;z-index:2147482100}#rp-miss.on{display:block}.rp-miss-head{display:flex;justify-content:space-between;align-items:center;font-weight:700;margin-bottom:4px}#rp-miss-close{padding:2px 8px;cursor:pointer;font-weight:400}.rp-miss-item{padding:5px 0;border-top:1px solid rgba(255,255,255,.15);cursor:pointer;word-break:break-all}.rp-miss-item small{display:block;color:#aaa;font-size:11px}`;
  var STYLE_VIDEO = `#rpvbox{margin:0 0 14px}
.rpv{margin:0 0 16px;background:#000;border-radius:6px;overflow:hidden}
.rpv video{width:100%;display:block;background:#000}
.rpvl{font-size:12px;color:#ff6b9d;word-break:break-all;padding:6px 0}`;
  var STYLE_EPISODE = `#rpep{display:flex;flex-wrap:wrap;gap:8px;padding:8px 0 14px}
#rpep .ep{min-height:34px;line-height:34px;padding:0 14px;background:#262626;color:#eee;border-radius:17px;font-size:14px}
#rpep .ep.on{background:#ff6b9d;color:#fff}`;
  var SCRIPT_IMAGE_UI = `<script>!function(){var e=document.getElementById("rpimg");if(e){var t=document.getElementById("rpzoom");t||((t=document.createElement("div")).id="rpzoom",t.innerHTML='<img id="rpzoomimg" alt="">',document.body.appendChild(t));var n=document.getElementById("rpzoomimg"),i=0,r=1,a=0,c=0,o=0,l=1,s=!1,d=!1,u=0,p=0,v=0,m=0,h=0,f=0,g=0,w=null,y=0,L="";e.addEventListener("click",(function(e){var r=e.target;r&&"IMG"===String(r.tagName||"").toUpperCase()&&function(e){var r=H().indexOf(e);if(!(r<0)){i=r,n.src=e.currentSrc||e.src,z(),t.classList.add("on");try{L=document.body.style.overflow,document.body.style.overflow="hidden"}catch(e){}F()}}(r)}),!0),t.addEventListener("touchstart",(function(e){2===e.touches.length?(s=!0,d=!0,o=V(e.touches),l=r,O(),e.cancelable&&e.preventDefault()):1===e.touches.length&&(s=!1,d=!1,u=v=e.touches[0].clientX,p=m=e.touches[0].clientY)}),{passive:!1}),t.addEventListener("touchmove",(function(e){if(2===e.touches.length){s=!0,d=!0;var t=V(e.touches);o>0&&((r=Math.max(1,Math.min(5,l*t/o)))<=1.01&&(a=0,c=0),B()),e.cancelable&&e.preventDefault()}else if(1===e.touches.length){var n=e.touches[0];(Math.abs(n.clientX-u)>8||Math.abs(n.clientY-p)>8)&&(d=!0),r>1&&(a+=n.clientX-v,c+=n.clientY-m,B()),v=n.clientX,m=n.clientY,e.cancelable&&e.preventDefault()}}),{passive:!1}),t.addEventListener("touchend",(function(e){if(y=Date.now(),s)e.touches.length||(s=!1);else if(!(e.touches.length>0))if(d)d=!1;else{var t=e.changedTouches&&e.changedTouches[0];t&&(W(t.clientX,t.clientY),e.cancelable&&e.preventDefault())}}),{passive:!1}),t.addEventListener("touchcancel",(function(){s=!1,d=!1,O()})),t.addEventListener("click",(function(e){Date.now()-y<700||W(e.clientX,e.clientY)}));var _=document.createElement("div");_.id="rp-ball-wrap";var E=document.createElement("div");E.id="rp-ball",E.title="单击菜单，双击回到顶部",E.innerHTML='<span class="rp-arrow">↑</span><span class="rp-spin"></span>';var b=document.createElement("div");b.id="rp-panel";var T=document.createElement("div");T.id="rp-stat";var x=document.createElement("div");x.id="rp-miss-btn",x.className="rp-row",x.textContent="只看未加载/失败";var C=document.createElement("div");C.id="rp-pause",C.className="rp-row",C.textContent="暂停预加载";var M=document.createElement("div");M.id="rp-detail",b.appendChild(T),b.appendChild(x),b.appendChild(C),b.appendChild(M),_.appendChild(b),_.appendChild(E),document.body.appendChild(_);var P=document.createElement("div");P.id="rp-miss",P.innerHTML='<div class="rp-miss-head"><span>未加载/失败图片</span><span id="rp-miss-close">✕</span></div><div id="rp-miss-list"></div>',document.body.appendChild(P);var A=document.getElementById("rp-miss-list"),S=0,I=0,k=0,q=0,D=0;T.addEventListener("click",(function(e){e.stopPropagation(),b.classList.contains("expanded")?b.classList.remove("expanded"):(b.classList.add("expanded"),Q())})),x.addEventListener("click",(function(e){e.stopPropagation(),b.classList.remove("on"),P.classList.add("on"),R()})),document.getElementById("rp-miss-close").addEventListener("click",(function(){P.classList.remove("on")})),A.addEventListener("click",(function(e){for(var t=e.target;t&&t!==A&&(!t.getAttribute||null==t.getAttribute("data-hud-i"));)t=t.parentNode;if(t&&t!==A){var n=parseInt(t.getAttribute("data-hud-i"),10),i=U()[n];if(i)if(P.classList.remove("on"),i.failed)i.im.__rpFail=0,i.im.src=i.im.src,j();else try{i.im.scrollIntoView({block:"center",behavior:"smooth"})}catch(e){try{i.im.scrollIntoView()}catch(e){}}}})),window.__rpPager?(C.textContent=window.__rpPause?"继续预加载":"暂停预加载",C.addEventListener("click",(function(e){if(e.stopPropagation(),window.__rpPause=!window.__rpPause,C.textContent=window.__rpPause?"继续预加载":"暂停预加载",!window.__rpPause&&window.__rpPager&&window.__rpPager.resume)try{window.__rpPager.resume()}catch(e){}}))):C.style.display="none";var X=0,Y=null;E.addEventListener("click",(function(t){t.stopPropagation();var n=Date.now();if(n-X<300)return Y&&(clearTimeout(Y),Y=null),X=0,Z(),void function(){try{window.scrollTo(0,0)}catch(e){}try{document.documentElement.scrollTop=0,document.body&&(document.body.scrollTop=0)}catch(e){}for(var t=e;t&&t!==document.body;){if(t.scrollTop)try{t.scrollTop=0}catch(e){}t=t.parentElement}}();X=n,Y&&clearTimeout(Y),Y=setTimeout((function(){Y=null,b.classList.contains("on")?Z():(b.classList.add("on"),j())}),320)})),window.MutationObserver?new MutationObserver(j).observe(e,{childList:!0,subtree:!0}):setInterval(j,800),j()}function H(){return Array.prototype.slice.call(e.querySelectorAll("img"))}function B(){n.style.transform="translate("+a+"px,"+c+"px) scale("+r+")"}function z(){r=1,a=0,c=0,B()}function F(){if(!window.__rpPause)for(var e=H(),t=-1;t<=1;t+=2){var n=e[i+t];n&&((new Image).src=n.currentSrc||n.src)}}function N(e){var t=H();t.length&&(i=(e+t.length)%t.length,n.src=t[i].currentSrc||t[i].src,z(),F())}function O(){w&&(clearTimeout(w),w=null),h=0}function W(e,n){var o=Date.now();if(o-h<300&&Math.abs(e-f)<40&&Math.abs(n-g)<40)return O(),void(r>1?z():(r=2,a=0,c=0,B()));h=o,f=e,g=n,w&&clearTimeout(w),w=setTimeout((function(){w=null;var n=window.innerWidth||document.documentElement.clientWidth||1;e<n/3?N(i-1):e>2*n/3?N(i+1):function(){t.classList.remove("on");try{document.body.style.overflow=L}catch(e){}z()}()}),320)}function V(e){var t=e[0],n=e[1],i=t.clientX-n.clientX,r=t.clientY-n.clientY;return Math.sqrt(i*i+r*r)}function G(e){return e.complete&&(e.__rpFail||0===e.naturalWidth)}function U(){for(var t=e.querySelectorAll("img"),n=[],i=0;i<t.length;i++){var r=t[i];r.complete&&!G(r)||n.push({im:r,failed:G(r)})}return n}function j(){var t,n=e.querySelectorAll("img");for(S=n.length,q=0,D=0,t=0;t<n.length;t++){var i=n[t];i.__rpHud||(i.__rpHud=1,i.addEventListener("load",J),i.addEventListener("error",K)),i.complete?G(i)&&D++:q++}(I=S-q-D)<0&&(I=0);var r=e.querySelectorAll(".rp-page");k=r.length||(S?1:0),T.textContent=I+"/"+S+"图·"+k+"页",q>0?E.classList.add("loading"):E.classList.remove("loading"),b.classList.contains("expanded")&&Q(),P.classList.contains("on")&&R()}function J(){this.__rpFail=0,j()}function K(){this.__rpFail=1,j()}function Q(){var t="<div>已加载: "+I+" 张</div><div>总图片: "+S+" 张</div><div>页数: "+k+" 页</div><div>未加载: "+q+" 张</div><div>失败: "+D+" 张</div>",n=e.querySelectorAll(".rp-page");if(n.length){t+='<div class="rp-sep"></div>';for(var i=0;i<n.length;i++){for(var r=parseInt(n[i].getAttribute("data-rp-page"),10)||i+1,a=e.querySelectorAll('img[data-rp-page="'+r+'"]'),c=0,o=0,l=0;l<a.length;l++)a[l].complete&&(G(a[l])?o++:c++);t+="<div>第 "+r+" 页 "+c+"/"+a.length+(o?" 失败"+o:"")+"</div>"}}M.innerHTML=t}function R(){var t=U(),n="";t.length||(n='<div class="rp-miss-item">没有未加载或失败的图片</div>');for(var i,r=e.querySelectorAll("img"),a=0;a<t.length;a++){var c=t[a].im,o=t[a].failed?"加载失败":"加载中";n+='<div class="rp-miss-item" data-hud-i="'+a+'"><div>第 '+(Array.prototype.indexOf.call(r,c)+1)+" 张 · "+o+"</div><small>"+(i=c.currentSrc||c.src,String(null==i?"":i).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")+"</small></div>")}A.innerHTML=n}function Z(){b.classList.remove("on"),b.classList.remove("expanded"),P.classList.remove("on")}}();</script>`;
  var SCRIPT_VIDEO = `<script>
/* \u89C6\u9891\u64AD\u653E\u5F15\u64CE\uFF08\u81EA\u5305\u542B\uFF09\uFF1A
 * 1. mp4 / webview \u539F\u751F\u652F\u6301 HLS \u2192 \u76F4\u63A5 src
 * 2. m3u8 \u2192 \u52A8\u6001\u52A0\u8F7D hls.js\uFF0C\u591A CDN \u4F9D\u6B21\u56DE\u9000\uFF08bootcdn \u2192 staticfile \u2192 jsdelivr \u2192 unpkg\uFF09
 * 3. \u5168\u90E8 CDN \u5931\u8D25 \u2192 \u9000\u56DE\u539F\u751F src \u78B0\u8FD0\u6C14 */
(function () {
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
    if (!/\\.m3u8(?:[?#]|$)/i.test(u) || native) {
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
    /* \u540C\u6B65\u663E\u793A\uFF1A\u66F4\u65B0\u300C\u5F53\u524D\u64AD\u653E\u94FE\u63A5\u300D\u6587\u6848 + \u9009\u62E9\u5217\u8868\u9AD8\u4EAE\uFF08\u9009\u96C6 / \u5207\u6362\u89C6\u9891\u90FD\u8D70\u8FD9\u91CC\uFF09 */
    var box = v.closest ? v.closest('.rpv') : (v.parentNode || null);
    var lab = box ? box.querySelector('.rpvl') : null;
    if (lab) lab.textContent = '\u25B6 ' + u;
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
    var delta = act === 'b60' ? -60 : 60;   /* \u52A0\u51CF\u4E00\u5206\u949F */
    var nt = v.currentTime + delta;
    if (nt < 0) nt = 0;
    if (isFinite(v.duration) && nt > v.duration) nt = v.duration;
    try { v.currentTime = nt; } catch (e4) {}
  });
  /* \u64AD\u653E\u5668\u4E0B\u65B9\u9009\u62E9\u5217\u8868\uFF1A\u5207\u6362\u89C6\u9891\u6E90 */
  var vsel = document.getElementById('rpvsel');
  if (vsel) {
    vsel.addEventListener('change', function () {
      if (window.__rpPlay) window.__rpPlay(vsel.value);
    });
  }
})();
<\/script>`;
  var SCRIPT_EPISODE = `<script>
(function () {
  var bar = document.getElementById('rpep');
  if (!bar) return;
  function parse(h) {
    var m = h.match(/https?:\\/\\/[^'"\\\\\\s]+\\.(?:m3u8|mp4)[^'"\\\\\\s]*/i);
    return m ? m[0] : '';
  }
  function pick(el) {
    var u = el.getAttribute('data-u') || '';
    var direct = el.getAttribute('data-d') === '1';
    var buttons = bar.querySelectorAll('.ep');
    for (var i = 0; i < buttons.length; i++) buttons[i].className = 'ep';
    el.className = 'ep on';
    if (direct) { if (window.__rpPlay) window.__rpPlay(u); return; }
    el.textContent = el.getAttribute('data-t') + '\u2026';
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
})();
<\/script>`;
  var SCRIPT_PAGER = (cfg) => `<script>
(function () {
  var CFG = { image: ${cfg.image}, text: ${cfg.text && !cfg.textFirstPageOnly}, max: ${cfg.pages || 0} };
  var SEL = { text: ${JSON.stringify(Array.isArray(cfg.selText) ? cfg.selText : (cfg.selText ? [cfg.selText] : []))}, image: ${JSON.stringify(Array.isArray(cfg.selImage) ? cfg.selImage : (cfg.selImage ? [cfg.selImage] : []))}, page: ${JSON.stringify(cfg.selPage || "")} };
  var ATTR = ${JSON.stringify(Array.isArray(cfg.attrImage) ? cfg.attrImage : (cfg.attrImage ? [cfg.attrImage] : []))};
  var NEXT_WORDS = ${JSON.stringify(NEXT_WORDS)};
  var PREV_WORDS = ${JSON.stringify(PREV_WORDS)};
${PICK_SRC}
  var ld = document.getElementById('rpnext');
  if (!ld) return;
  if (!CFG.max) CFG.max = ${AUTO_MAX_PAGES};   /* \u6CA1\u8BC6\u522B\u51FA\u9875\u6570\u65F6\u7684\u9632\u8DD1\u98DE\u4E0A\u9650 */
  var nx = ld.getAttribute('data-next') || '';
  var pn = 2, ing = false, curBase = '';
  var seen = {}, went = {}, io = null;
  var imgMode = !!CFG.image;
  if (nx) went[nx] = 1;                       /* \u7B2C\u4E00\u9875\u7684\u5730\u5740\u8BB0\u4E0B\u6765\uFF0C\u4E0D\u8BB8\u518D\u56DE\u53BB */
  (function () {
    var els = document.querySelectorAll('#rpimg img');
    for (var i = 0; i < els.length; i++) {
      seen[els[i].getAttribute('src')] = 1;
      if (imgMode) els[i].setAttribute('data-rp-page', '1');
    }
  })();
  if (!nx) { ld.textContent = ''; return; }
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

  function abs(u, base) {
    if (!u) return '';
    u = u.trim();
    if (!u || u.indexOf('data:') === 0 || u.indexOf('javascript:') === 0 || u.charAt(0) === '#') return '';
    if (u.indexOf('//') === 0) u = 'https:' + u;
    if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) return u;
    var p = base.indexOf('://');
    if (p < 0) return u;
    var s = base.indexOf('/', p + 3), origin = s < 0 ? base : base.substring(0, s);
    if (u.charAt(0) === '/') return origin + u;
    var dir = base.split('#')[0].split('?')[0];
    if (dir.charAt(dir.length - 1) !== '/') { var ls = dir.lastIndexOf('/'); dir = ls < 0 ? dir + '/' : dir.substring(0, ls + 1); }
    while (u.indexOf('./') === 0) u = u.substring(2);
    while (u.indexOf('../') === 0) {
      u = u.substring(3);
      if (dir.charAt(dir.length - 1) === '/') dir = dir.substring(0, dir.length - 1);
      var q = dir.lastIndexOf('/');
      if (q >= 0) dir = dir.substring(0, q + 1);
    }
    return dir + u;
  }
  function junk(u) {
    var l = u.toLowerCase();
    if (l.indexOf('/timg/') > -1) return true;
    if (l.indexOf('.svg') > -1 || l.indexOf('.ico') > -1) return true;
    var f = l.split('/').pop().split(/[?#]/)[0].split('.')[0];
    var bad = ['spacer', 'blank', 'pixel', 'tracking', '1x1', 'transparent', 'loading', 'placeholder', 'lazy',
      'spinner', 'avatar', 'emoji', 'smilie', 'smiley', 'qrcode', 'qr', 'logo', 'icon', 'badge', 'banner', 'advert'];
    for (var i = 0; i < bad.length; i++) if (f.indexOf(bad[i]) === 0) return true;
    return false;
  }
  function pxSrc(el, attrName) {
    var u = (attrName && el.getAttribute(attrName)) || el.getAttribute('data-src') || el.getAttribute('data-original') || el.getAttribute('data-lazy-src')
      || el.getAttribute('data-echo') || el.getAttribute('data-real-src') || el.getAttribute('data-img') || '';
    if (u) return u;
    var ss = el.getAttribute('srcset') || el.getAttribute('data-srcset') || '';
    if (ss) {
      var cs = ss.split(','), best = '', bw = -1;
      for (var i = 0; i < cs.length; i++) {
        var p = cs[i].replace(/^\\s+|\\s+$/g, '').split(/\\s+/);
        if (!p[0]) continue;
        var w = 0, m = p[1] ? p[1].match(/(\\d+)([wx])/i) : null;
        if (m) w = parseInt(m[1], 10) * (m[2].toLowerCase() === 'x' ? 1000 : 1);
        if (w >= bw) { bw = w; best = p[0]; }
      }
      if (best) return best;
    }
    return el.getAttribute('src') || '';
  }

  /* ---- \u6B63\u6587\uFF1A\u8DDF\u9996\u9875\u540C\u4E00\u5957 \u2014\u2014 \u53EA\u5728\u70B9\u9009\u7684\u5BB9\u5668\u91CC\u6309\u5757\u8F93\u51FA\u5E72\u51C0\u6BB5\u843D ---- */
  var SKIP = { script: 1, style: 1, noscript: 1, iframe: 1, form: 1, button: 1, input: 1, select: 1, textarea: 1, svg: 1, canvas: 1, template: 1, video: 1, audio: 1, img: 1, picture: 1 };
  var KEEP = { a: 1, b: 1, strong: 1, em: 1, i: 1, u: 1, s: 1, mark: 1, sup: 1, sub: 1, code: 1, small: 1, span: 1, font: 1 };
  var NOISE = new RegExp(${JSON.stringify(NOISE_SRC)}, 'i');
  function attr(el, a) { return (el && el.getAttribute && el.getAttribute(a)) || ''; }
  function isNoise(el) {
    var m = (attr(el, 'class') + ' ' + attr(el, 'id')).replace(/^\\s+|\\s+$/g, '');
    return !!m && NOISE.test(m);
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
        var h = abs(attr(n, 'href'), curBase);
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
    function trim(x) { return x.replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, ''); }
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
      /* \u6807\u9898\u53EA\u5728\u9996\u9875\u51FA\u73B0\u4E00\u6B21\uFF0C\u7FFB\u9875\u7684 h1-h6 \u4E0D\u91CD\u590D\u8FFD\u52A0\uFF08\u540C\u4E00\u7BC7\u6587\u7AE0\u6807\u9898\u4F1A\u91CD\u590D\uFF09 */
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
  /* \u9996\u9875\u5DF2\u6709\u7684\u6BB5\u843D\uFF0C\u7FFB\u9875\u65F6\u4E0D\u518D\u91CD\u590D\u585E\u4E00\u904D\uFF08\u5206\u9875\u5730\u5740\u6CA1\u53D8 / \u7AD9\u65B9\u56DE\u73AF\u65F6\u4F1A\u81EA\u6551\uFF09 */
  function existing(doc) {
    var set = {}, tb = doc.getElementById('rptxt');
    if (!tb) return set;
    var ps = tb.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var tx = String(ps[i].textContent || '').replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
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
          var plain = arr[j].replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').replace(/^\\s+|\\s+$/g, '');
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
        if (/(^|[\\s_-])(logo|icon|avatar|qrcode|banner|advert|emoji|sprit)([\\s_-]|$)/i.test(cid + ' ' + attr(el, 'alt'))) continue;
        var u = pxSrc(el, attrName);
        if (!u || junk(u)) continue;
        u = abs(u, curBase);
        if (!u || seen[u]) continue;
        seen[u] = 1;
        urls.push(u);
      }
    }
    return urls;
  }
  /* \u5019\u9009\u94FE\u63A5\u5E26\u4E0A\u300C\u81EA\u5DF1 + \u7956\u5148\u300D\u7684 class/id\uFF0C\u8DDF\u9996\u9875\u540C\u4E00\u5957\u5224\u5BFC\u822A\u533A / \u9875\u7801\u533A */
  function metaOf(el) {
    var s = '', p = el, g = 0;
    while (p && g++ < 6) {
      s += ' ' + attr(p, 'class') + ' ' + attr(p, 'id');
      p = p.parentNode;
    }
    return s;
  }
  function hrefOf(el) {
    var h = attr(el, 'href') || attr(el, 'data-href') || attr(el, 'data-url') || attr(el, 'data-next');
    if (!h || h === '#' || h.indexOf('javascript:') === 0) return '';
    return h;
  }
  function imagesReady() {
    var imgs = document.querySelectorAll('#rpimg img');
    for (var i = 0; i < imgs.length; i++) if (!imgs[i].complete) return false;
    return true;
  }
  function nearBottom() {
    try {
      var r = ld.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      return r.top <= vh + 200;
    } catch (e) { return false; }
  }
  function pageImagesReady(p) {
    var ims = document.querySelectorAll('#rpimg img[data-rp-page="' + p + '"]');
    for (var i = 0; i < ims.length; i++) if (!ims[i].complete) return false;
    return true;
  }
  function currentPage() {
    var ms = document.querySelectorAll('#rpimg .rp-page');
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var cur = 1;
    for (var i = 0; i < ms.length; i++) {
      var r = ms[i].getBoundingClientRect();
      if (r.top <= vh * 0.6) {
        var p = parseInt(ms[i].getAttribute('data-rp-page'), 10);
        if (!p || p <= cur) continue;
        if (!pageImagesReady(p - 1)) break;
        cur = p;
      }
    }
    return cur;
  }
  function ensureAhead() {
    if (!nx || ing || window.__rpPause) return;
    var cur = currentPage();
    var target = Math.min(CFG.max || ${AUTO_MAX_PAGES}, cur + 1);
    if (pn - 1 >= target) return;
    fetchNext().then(function () {
      if (nx && !ing) setTimeout(ensureAhead, 60);
    });
  }
  function maybeFetch() {
    if (!nx || ing) return;
    if (imgMode) { ensureAhead(); return; }
    if (!imagesReady()) return;
    if (!nearBottom()) return;
    fetchNext();
  }
  function watchImgs() {
    var imgs = document.querySelectorAll('#rpimg img');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (im.__rpWatch) continue;
      im.__rpWatch = 1;
      if (!im.complete) {
        im.addEventListener('load', maybeFetch);
        im.addEventListener('error', maybeFetch);
      }
    }
  }
  function append(h, base) {
    curBase = base;
    var d = new DOMParser().parseFromString(h, 'text/html');
    var nk = '', i;
    /* \u4E0B\u4E00\u9875\uFF1A\u770B\u521A\u6293\u5230\u7684\u8FD9\u4E00\u9875\u81EA\u5DF1\u7684\u94FE\u63A5 \u2014\u2014 \u4E0D\u8BA4\u9996\u9875\u90A3\u4E2A\u9009\u62E9\u5668\uFF0C
       \u56E0\u4E3A\u7FFB\u5230\u7B2C 2 \u9875\u540E\u9875\u7801\u533A\u5E38\u5E38\u6362\u7ED3\u6784\uFF0C\u786C\u8BA4\u9009\u62E9\u5668\u53EA\u4F1A\u8BA4\u9519\u6216\u8BA4\u4E0D\u5230 */
    var as = d.querySelectorAll('a'), cands = [], pool = as;
    /* \u70B9\u8FC7\u300C\u7FFB\u9875\u533A\u300D\uFF1A\u4F18\u5148\u53EA\u5728\u8FD9\u4E00\u5757\u91CC\u627E\uFF1B\u8FD9\u5757\u6CA1\u94FE\u63A5\u5C31\u9000\u56DE\u6574\u9875\uFF0C\u8303\u56F4\u4E0D\u662F\u786C\u89C4\u5219 */
    if (SEL.page) {
      var sc = [], tmp = [], i2, j2;
      try { sc = d.querySelectorAll(SEL.page); } catch (e) { sc = []; }
      for (i2 = 0; i2 < sc.length; i2++) {
        var tg = String(sc[i2].tagName || '').toLowerCase();
        if (tg === 'a') tmp.push(sc[i2]);
        var k2 = sc[i2].querySelectorAll ? sc[i2].querySelectorAll('a') : [];
        for (j2 = 0; j2 < k2.length; j2++) tmp.push(k2[j2]);
      }
      if (tmp.length) pool = tmp;
    }
    for (i = 0; i < pool.length && cands.length < 400; i++) {
      var a0 = pool[i];
      var hh = hrefOf(a0);
      if (!hh) continue;
      cands.push({
        t: String(a0.textContent || '') || attr(a0, 'title') || attr(a0, 'aria-label'),
        h: abs(hh, base), r: attr(a0, 'rel'), m: metaOf(a0)
      });
    }
    nk = rpPickPager(cands, base, NEXT_WORDS, PREV_WORDS).u || '';
    if (!nk && SEL.page) {
      try {
        var pgs = d.querySelectorAll(SEL.page), oneA = null;
        if (pgs.length === 1) {
          if (/^A$/i.test(pgs[0].tagName || '')) oneA = pgs[0];
          else {
            var aa = pgs[0].querySelectorAll('a');
            if (aa.length === 1) oneA = aa[0];
          }
        }
        if (oneA) {
          var oh = hrefOf(oneA);
          if (oh) nk = abs(oh, base);
          if (nk && nk.split('#')[0] === String(base).split('#')[0]) nk = '';
        }
      } catch (e) {}
    }
    if (nk && went[nk]) nk = '';                 /* \u6307\u56DE\u7FFB\u8FC7\u7684\u9875 = \u5230\u5E95\u4E86 */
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
      if (tb) tb.insertAdjacentHTML('beforeend', '<div class="rp-tag">\u7B2C ' + pn + ' \u9875</div>' + txt);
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
        tag.textContent = '\u7B2C ' + pn + ' \u9875 \xB7 ' + ims.length + ' \u5F20';
        box.appendChild(tag);
        for (i = 0; i < ims.length; i++) {
          var im = document.createElement('img');
          im.setAttribute('loading', 'lazy');
          im.setAttribute('decoding', 'async');
          if (imgMode) im.setAttribute('data-rp-page', String(pn));
          im.src = ims[i];
          box.appendChild(im);
        }
      }
    }
    nx = nk;
    if (nx) went[nx] = 1;
    pn++;
    if (pn > CFG.max) nx = '';
    if (nx) ld.setAttribute('data-next', nx);
    if (!nx) ld.textContent = '';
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
    ld.textContent = '\u4E0B\u62C9\u52A0\u8F7D\u4E0B\u4E00\u9875';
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
})();
<\/script>`;
  var SCRIPT_IMAGE_PAGER_MIN = "!function(){var t={max:0},e=\"__RPSEL__\",r=\"__RPATTR__\",n=\"__RPPAGE__\",a=document.getElementById(\"rpnext\");if(a){t.max||(t.max=50);var i=a.getAttribute(\"data-next\")||\"\";if(i){var o=2,u=!1,s={},c={},f=document.getElementById(\"rpimg\");if(f){!function(){var t,e=f.querySelectorAll(\"img\");for(t=0;t<e.length;t++)s[e[t].getAttribute(\"src\")]=1,e[t].setAttribute(\"data-rp-page\",\"1\");var r=document.createElement(\"div\");r.className=\"rp-page\",r.setAttribute(\"data-rp-page\",\"1\"),r.style.height=\"1px\",f.insertBefore(r,f.firstChild)}(),i&&(c[i]=1),a.addEventListener(\"click\",b),window.__rpPager={resume:_};var l=0;window.addEventListener(\"scroll\",w,!0),window.addEventListener(\"resize\",w),S(),setTimeout(_,300)}}else a.textContent=\"\"}function g(t){var e,r=[];if(!t)return r;try{if(\"number\"==typeof t.length){for(e=0;e<t.length;e++)r.push(t[e]);return r}}catch(t){}try{if(\"function\"==typeof t.size){for(e=0;e<t.size();e++)r.push(t.get(e));return r}}catch(t){}try{for(var n=t.iterator();n.hasNext();)r.push(n.next())}catch(t){}return r}function p(t,e){if(!t||!e)return[];try{if(\"function\"==typeof t.querySelectorAll)return g(t.querySelectorAll(e))}catch(t){}try{if(\"function\"==typeof t.select)return g(t.select(e))}catch(t){}return[]}function h(t){if(!t)return\"\";try{if(\"string\"==typeof t.tagName)return t.tagName.toLowerCase()}catch(t){}try{if(\"function\"==typeof t.tagName)return String(t.tagName()).toLowerCase()}catch(t){}return\"\"}function d(t,e){if(!t)return\"\";try{if(\"function\"==typeof t.getAttribute)return String(null==t.getAttribute(e)?\"\":t.getAttribute(e))}catch(t){}try{if(\"function\"==typeof t.attr)return String(null==t.attr(e)?\"\":t.attr(e))}catch(t){}return\"\"}function m(t){if(!t)return\"\";try{if(null!=t.outerHTML)return String(t.outerHTML)}catch(t){}try{if(\"function\"==typeof t.outerHtml)return String(t.outerHtml())}catch(t){}return\"\"}function v(t,e){if(!(t=String(t||\"\").trim())||/^data:/i.test(t)||/^javascript:/i.test(t)||\"#\"===t.charAt(0))return\"\";if(0===t.indexOf(\"//\")&&(t=\"https:\"+t),/^https?:\\/\\//i.test(t))return t;if(!(e=e||\"\"))return t;var r=e.match(/^(https?:\\/\\/[^\\/?#]+)/i);if(!r)return t;if(\"/\"===t.charAt(0))return r[1]+t;var n=e.split(\"#\")[0].split(\"?\")[0];for(\"/\"!==n.charAt(n.length-1)&&(n=n.replace(/\\/[^\\/]*$/,\"/\"));0===t.indexOf(\"./\");)t=t.substring(2);for(;0===t.indexOf(\"../\");){t=t.substring(3),\"/\"===n.charAt(n.length-1)&&(n=n.substring(0,n.length-1));var a=n.lastIndexOf(\"/\");a>=0&&(n=n.substring(0,a+1))}return n+t}function y(t){var e=t.match(/(?:data-src|data-original|data-lazy-src|data-echo|data-real-src|data-original-src|data-img|data-image)=['\"]([^'\"]+)['\"]/i);if(e)return e[1];if(e=t.match(/\\ssrcset=['\"]([^'\"]+)['\"]/i)){for(var r=\"\",n=-1,a=e[1].split(\",\"),i=0;i<a.length;i++){var o=a[i].trim().split(/\\s+/);if(o[0]){var u=0;if(o[1]){var s=o[1].match(/(\\d+)([wx])/i);s&&(u=parseInt(s[1],10)*(\"x\"===s[2].toLowerCase()?1e3:1))}u>=n&&(n=u,r=o[0])}}if(r)return r}return(e=t.match(/\\ssrc=['\"]([^'\"]+)['\"]/i))?e[1]:\"\"}function x(t,e){if(!e)return\"\";var r=String(t),n=r.indexOf(\" \"+e+\"=\");if(n<0)return\"\";var a=r.charAt(n+e.length+2);if('\"'!==a&&\"'\"!==a)return\"\";var i=r.indexOf(a,n+e.length+3);return i>n?r.substring(n+e.length+3,i):\"\"}function b(){if(!i||u||window.__rpPause)return Promise.resolve();u=!0;var l=i;return fetch(l).then((function(t){return t.text()})).then((function(g){u=!1,function(u,l){var g=function(t){var e=null;try{\"undefined\"!=typeof DOMParser&&(e=(new DOMParser).parseFromString(t,\"text/html\"))}catch(t){}if(!e)try{\"undefined\"!=typeof Packages&&Packages.org&&Packages.org.jsoup&&(e=Packages.org.jsoup.Jsoup.parse(t))}catch(t){}return e}(u),b=function(t,n){if(!t)return[];var a=[],i=Array.isArray(e)?e:[e],o=Array.isArray(r)?r:[r],u={};function c(t,e){(function(t,e){if(!t||/^data:/i.test(t)||/\\/timg\\//i.test(t))return!0;if(/\\.(?:svg|ico)(?:[?#]|$)/i.test(t))return!0;if(/\\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(t))return!0;for(var r=t.split(\"/\").pop().split(/[?#]/)[0].split(\".\")[0].toLowerCase(),n=[\"spacer\",\"blank\",\"pixel\",\"tracking\",\"1x1\",\"transparent\",\"loading\",\"placeholder\",\"lazy\",\"spinner\",\"avatar\",\"emoji\",\"smilie\",\"smiley\",\"qrcode\",\"qr\",\"logo\",\"icon\",\"badge\",\"banner\",\"advert\"],a=0;a<n.length;a++)if(0===r.indexOf(n[a]))return!0;var i=e.replace(/^<img/i,\"\");if(/(?:class|alt|id|title)=['\"][^'\"]*(?:icon|logo|emoji|smiley|smilie|qrcode|avatar|spinner|placeholder|banner|advert)[^'\"]*['\"]/i.test(i))return!0;var o=i.match(/\\swidth=['\"]?(\\d+)/i),u=i.match(/\\sheight=['\"]?(\\d+)/i);return!!(o&&u&&parseInt(o[1],10)<60&&parseInt(u[1],10)<60)})(t,e)||!(t=v(t,n))||s[t]||u[t]||(u[t]=1,a.push(t))}for(var f=0;f<i.length;f++){var l=i[f],g=o[f]||\"\";if(l)for(var d=p(t,l),b=0;b<d.length;b++){var A=d[b],_=h(A);if(\"img\"===_||\"source\"===_){var S=m(A);c(x(S,g)||y(S),S)}else{if(g){var w=m(A),C=x(w,g);C&&c(C,w)}for(var E=p(A,\"img,source\"),P=0;P<E.length;P++){var L=m(E[P]);c(x(L,g)||y(L),L)}}}}return a}(g,l),A=g?function(t,e,r){var n,a,i=r?p(t,r):[],o=[];if(i.length)for(n=0;n<i.length;n++){\"a\"===h(i[n])&&o.push(i[n]);var u=p(i[n],\"a\");for(a=0;a<u.length;a++)o.push(u[a])}function s(t){if(!t)return\"\";try{if(\"string\"==typeof t.textContent)return t.textContent}catch(t){}try{if(\"function\"==typeof t.text)return String(t.text())}catch(t){}return\"\"}function c(t){for(var e=\"\",r=t,n=0;r&&n++<4;){e+=\" \"+d(r,\"class\")+\" \"+d(r,\"id\");try{r=r.parentElement||(\"function\"==typeof r.parent?r.parent():null)}catch(t){r=null}}return e}o.length||(o=p(t,\"a\"));var f=1,l=String(e).match(/(?:page|paged|pageno|pg|p)[\\/=_-](\\d{1,4})(?:[\\/?#.]|$)/i)||String(e).match(/[\\/_-](\\d{1,4})(?:\\.html?|[\\/?#]|$)/i);l&&(f=parseInt(l[1],10));var g=\"\",m=0;for(n=0;n<o.length&&n<400;n++){var y=o[n],x=v(d(y,\"href\")||d(y,\"data-href\")||d(y,\"data-url\"),e);if(x){var b=String(e).split(\"#\")[0],A=x.split(\"#\")[0];if(A!==b){var _=s(y)||d(y,\"title\")||d(y,\"aria-label\")||\"\",S=c(y),w=0;/^next$/i.test(d(y,\"rel\"))&&(w+=100),/下一页|下页|下一章|后一页|next|older|more/i.test(_)&&(w+=80),/上一页|上页|上一章|前一页|prev|previous/i.test(_)&&(w-=80);var C=A.match(/(?:page|paged|pageno|pg|p)[\\/=_-](\\d{1,4})(?:[\\/?#.]|$)/i)||A.match(/[\\/_-](\\d{1,4})(?:\\.html?|[\\/?#]|$)/i);if(C){var E=parseInt(C[1],10);E===f+1?w+=100:E<=f&&(w-=50)}_===String(f+1)&&(w+=80),/(^|[\\s_-])(next|page|pages|pager|paging|pagination|pagenav|pagenavi|pagenum|pagebar|page-list|fenye)([\\s_-]|$)/i.test(S)&&(w+=50),/(^|[\\s_-])(nav|navbar|navigation|menu|menubar|header|footer|sidebar|breadcrumb|topbar|toolbar|social|share)([\\s_-]|$)/i.test(S)&&(w-=60),r&&i.length&&(w+=20),w>m&&(m=w,g=x)}}}if(!g&&i.length){var P=\"\",L=0;for(n=0;n<o.length;n++){var $=v(d(o[n],\"href\")||d(o[n],\"data-href\")||d(o[n],\"data-url\"),e);$&&$.split(\"#\")[0]!==String(e).split(\"#\")[0]&&(P=$,L++)}1===L&&(g=P)}return g}(g,l,n):\"\";if(A&&c[A]&&(A=\"\"),b.length){var w=document.createElement(\"div\");w.className=\"rp-page\",w.setAttribute(\"data-rp-page\",String(o)),w.style.height=\"1px\",f.appendChild(w);var C=document.createElement(\"div\");C.className=\"rp-tag\",C.textContent=\"第 \"+o+\" 页 · \"+b.length+\" 张\",f.appendChild(C);for(var E=0;E<b.length;E++){var P=document.createElement(\"img\");P.setAttribute(\"loading\",\"lazy\"),P.setAttribute(\"decoding\",\"async\"),P.setAttribute(\"data-rp-page\",String(o)),P.src=b[E],f.appendChild(P)}}(i=A)&&(c[i]=1),++o>t.max&&(i=\"\"),i&&a.setAttribute(\"data-next\",i),i||(a.textContent=\"\"),S(),i&&setTimeout(_,300)}(g,l)})).catch((function(){u=!1,i=\"\",a.textContent=\"\"}))}function A(t){for(var e=f.querySelectorAll('img[data-rp-page=\"'+t+'\"]'),r=0;r<e.length;r++)if(!e[r].complete)return!1;return!0}function _(){if(i&&!u&&!window.__rpPause){var e=function(){for(var t=f.querySelectorAll(\".rp-page\"),e=window.innerHeight||document.documentElement.clientHeight||0,r=1,n=0;n<t.length;n++)if(t[n].getBoundingClientRect().top<=.6*e){var a=parseInt(t[n].getAttribute(\"data-rp-page\"),10);if(!a||a<=r)continue;if(!A(a-1))break;r=a}return r}(),r=Math.min(t.max,e+1);o-1>=r||b().then((function(){i&&!u&&setTimeout(_,60)}))}}function S(){for(var t=f.querySelectorAll(\"img\"),e=0;e<t.length;e++){var r=t[e];r.__rpW||(r.__rpW=1,r.addEventListener(\"load\",_),r.addEventListener(\"error\",_))}}function w(){l||(l=setTimeout((function(){l=0,_()}),60))}}();";
  var SCRIPT_IMAGE_PAGER = (cfg) => {
    var max = cfg.pages || 0;
    if (!max) max = AUTO_MAX_PAGES;
    var s = SCRIPT_IMAGE_PAGER_MIN;
    s = s.replace('max:0}', 'max:' + max + '}');
    s = s.replace('"__RPSEL__"', function () { return JSON.stringify(cfg.selImage); });
    s = s.replace('"__RPATTR__"', function () { return JSON.stringify(cfg.attrImage); });
    s = s.replace('"__RPPAGE__"', function () { return JSON.stringify(cfg.selPage || ""); });
    return '<script>' + s + '<\/script>';
  };
  function galleryBlock() {
    return `var imgHtml = '';
for (var gi = 0; gi < imgs.length; gi++) {
  imgHtml += '<img loading="lazy" decoding="async" src="' + imgs[gi] + '">';
}
if (imgHtml) out += '<div id="rpimg">' + (pageTitle ? '<div class="rp-tag">' + escHtml(pageTitle) + ' \xB7 \u5171 ' + imgs.length + ' \u5F20\u56FE</div>' : '') + imgHtml + '</div>';`;
  }
  function videoBlock() {
    return `if (vids.length) {
  var vs = '';
  vs += '<div id="rpvbox">';
  /* \u53EA\u5F00\u4E00\u4E2A\u64AD\u653E\u5668\uFF1B\u591A\u4E2A\u89C6\u9891\u94FE\u63A5\u65F6\uFF0C\u5728\u64AD\u653E\u5668\u4E0B\u65B9\u52A0\u9009\u62E9\u5217\u8868\u6846\uFF0C\u9ED8\u8BA4\u64AD\u7B2C\u4E00\u4E2A */
  vs += '<div class="rpv" data-v="' + escHtml(vids[0] || '') + '">';
  vs += '<video id="rpv" controls muted preload="metadata" playsinline webkit-playsinline></video>';
  vs += '<div style="display:flex;gap:8px;padding:8px 0">';
  vs += '<span data-act="b60" style="min-height:34px;line-height:34px;padding:0 12px;background:#222;color:#fff;border-radius:17px;font-size:13px">-1\u5206\u949F</span>';
  vs += '<span data-act="f60" style="min-height:34px;line-height:34px;padding:0 12px;background:#222;color:#fff;border-radius:17px;font-size:13px">+1\u5206\u949F</span>';
  vs += '</div>';
  if (vids.length > 1) {
    vs += '<select id="rpvsel" style="width:100%;margin:0 0 8px;min-height:34px;padding:6px 10px;background:#262626;color:#eee;border:1px solid #444;border-radius:8px;font-size:13px">';
    for (var vi = 0; vi < vids.length; vi++) {
      vs += '<option value="' + escHtml(vids[vi]) + '">\u89C6\u9891 ' + (vi + 1) + '\uFF1A' + escHtml(vids[vi]) + '</option>';
    }
    vs += '</select>';
    vs += '<div class="rpvl">\u25B6 \u5DF2\u63D0\u53D6 ' + vids.length + ' \u4E2A\u89C6\u9891\uFF0C\u9ED8\u8BA4\u64AD\u653E\u7B2C 1 \u4E2A\uFF1A' + (vids[0] || '') + '</div></div>';
  } else {
    vs += '<div class="rpvl">\u25B6 \u89C6\u9891\uFF1A' + (vids[0] || '') + '</div></div>';
  }
  vs += '</div>';
  out += vs;
}
`;
  }
  function episodeBlock() {
    return `if (eps.length) {
  var es = '<div id="rpep">';
  for (var ei = 0; ei < eps.length; ei++) {
    es += '<span class="ep' + (ei === 0 ? ' on' : '') + '" data-u="' + eps[ei].u + '" data-d="' + eps[ei].d + '" data-t="' + escHtml(eps[ei].t) + '">' + escHtml(eps[ei].t) + '</span>';
  }
  es += '</div>';
  out += es;
}`;
  }
  function cleanMod(code) {
    return String(code || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\n/gm, '');
  }
  function mod(name, code) {
    return '/* [模块] ' + name + ' */\n' + cleanMod(code);
  }
  function fastImageSpec(sel, attr) {
    const raw = String(sel || '').trim();
    const a = String(attr || '').trim();
    if (a && !/^[A-Za-z][\w:-]*$/.test(a)) return null;
    const m = /^([A-Za-z][\w-]*)((?:\.[A-Za-z_][\w-]*)+)\s*>\s*([A-Za-z][\w-]*)((?:\.[A-Za-z_][\w-]*)*)$/.exec(raw);
    if (m) {
      if (!a) return null;
      return {
        kind: 'parent',
        parentTag: m[1],
        parentClasses: m[2].slice(1).split('.'),
        targetTag: m[3],
        targetClasses: m[4] ? m[4].slice(1).split('.') : [],
        attr: a
      };
    }
    const t = /^([A-Za-z][\w-]*)((?:\.[A-Za-z_][\w-]*)+)$/.exec(raw);
    if (t) {
      return {
        kind: 'target',
        targetTag: t[1],
        targetClasses: t[2].slice(1).split('.'),
        attr: a
      };
    }
    return null;
  }
  function buildFastImageRule(c, fs) {
    const escRe = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const look = (classes) => classes.map((x) => '(?=[^"\']*\\b' + escRe(x) + '\\b)').join('');
    const targetLook = fs.targetClasses.length ? '\\bclass\\s*=\\s*["\']' + look(fs.targetClasses) + '[^"\']*["\'][^>]*' : '';
    const parentRe = fs.kind === 'parent'
      ? '<' + fs.parentTag + '\\b[^>]*\\bclass\\s*=\\s*["\']' + look(fs.parentClasses) + '[^"\']*["\'][^>]*>'
      : '';
    const targetRe = fs.kind === 'target'
      ? '<' + fs.targetTag + '\\b[^>]*' + targetLook + '[^>]*>'
      : '<' + fs.targetTag + '\\b[^>]*' + targetLook + '\\b' + fs.attr + '\\s*=\\s*["\']([^"\']+)["\'][^>]*>';
    const styleEsc = STYLE_IMAGE.replace(/\r?\n/g, '\\n').replace(/'/g, "\\'");
    const imageUi = JSON.stringify(cleanScript(SCRIPT_IMAGE_UI));
    const config = mod('配置 · 拾源·通用正文规则', `var CFG = { httpsImg: ${c.httpsImg} };
var SEL = ${JSON.stringify(c.sels.image[0] || '')};
var html = String(src == null ? '' : src);
var baseUrl = String(typeof baseUrl === 'string' ? baseUrl : '');
var seen = {};`);
    let image;
    if (fs.kind === 'target') {
      image = mod('图片快速提取', `var out = '';
var reTarget = /${targetRe}/gi;
function attrVal(t, a) {
  if (!a) return '';
  var s = String(t), i = s.indexOf(' ' + a + '=');
  if (i < 0) return '';
  var q = s.charAt(i + a.length + 2);
  if (q !== '"' && q !== "'") return '';
  var j = s.indexOf(q, i + a.length + 3);
  return j > i ? s.substring(i + a.length + 3, j) : '';
}
function pickSrc(t) {
  var m = t.match(/(?:data-src|data-original|data-lazy-src|data-echo|data-real-src|data-original-src|data-img|data-image)=['"]([^'"]+)['"]/i);
  if (m) return m[1];
  m = t.match(/\\ssrcset=['"]([^'"]+)['"]/i);
  if (m) {
    var best = '', bw = -1, c = m[1].split(',');
    for (var i = 0; i < c.length; i++) {
      var p = c[i].trim().split(/\\s+/);
      if (!p[0]) continue;
      var w = 0;
      if (p[1]) { var wm = p[1].match(/(\\d+)([wx])/i); if (wm) w = parseInt(wm[1], 10) * (wm[2].toLowerCase() === 'x' ? 1000 : 1); }
      if (w >= bw) { bw = w; best = p[0]; }
    }
    if (best) return best;
  }
  m = t.match(/\\ssrc=['"]([^'"]+)['"]/i);
  return m ? m[1] : '';
}
function junk(u, t) {
  if (!u || /^data:/i.test(u) || /\\/timg\\//i.test(u)) return true;
  if (/\\.(?:svg|ico)(?:[?#]|$)/i.test(u)) return true;
  if (/\\.(?:js|css|html?|xml|json|woff2?|ttf|eot)(?:[?#]|$)/i.test(u)) return true;
  var f = u.split('/').pop().split(/[?#]/)[0].split('.')[0].toLowerCase();
  var bad = ['spacer','blank','pixel','tracking','1x1','transparent','loading','placeholder','lazy','spinner','avatar','emoji','smilie','smiley','qrcode','qr','logo','icon','badge','banner','advert'];
  for (var i = 0; i < bad.length; i++) if (f.indexOf(bad[i]) === 0) return true;
  var meta = t.replace(/^<img/i, '');
  if (/(?:class|alt|id|title)=['"][^'"]*(?:icon|logo|emoji|smiley|smilie|qrcode|avatar|spinner|placeholder|banner|advert)[^'"]*['"]/i.test(meta)) return true;
  var wm = meta.match(/\\swidth=['"]?(\\d+)/i), hm = meta.match(/\\sheight=['"]?(\\d+)/i);
  return !!(wm && hm && parseInt(wm[1], 10) < 60 && parseInt(hm[1], 10) < 60);
}
function abs(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (/^https?:\\/\\//i.test(u)) return u;
  if (u.indexOf('//') === 0) return 'https:' + u;
  var o = baseUrl.match(/^(https?:\\/\\/[^\\/?#]+)/i);
  if (u.charAt(0) === '/' && o) return o[1] + u;
  try { return new URL(u, baseUrl).href; } catch (e) { return u; }
}
function add(u, t) {
  if (junk(u, t)) return;
  if (CFG.httpsImg !== false && /^http:\\/\\//i.test(u)) u = 'https://' + u.substring(7);
  u = abs(u);
  if (!u || seen[u]) return;
  seen[u] = 1;
  out += '<img loading="lazy" decoding="async" src="' + u.replace(/"/g, '&quot;') + '">';
}
var m;
while ((m = reTarget.exec(html))) {
  var tagText = m[0];
  add(attrVal(tagText, ${JSON.stringify(fs.attr)}) || pickSrc(tagText), tagText);
}
if (out) out = '<style>${styleEsc}</style><div id="rpimg">' + out + '</div>' + ${imageUi};`);
    } else {
      image = mod('图片快速提取', `var out = '';
var reParent = /${parentRe}/gi;
var reTarget = /${targetRe}/i;
function abs(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (/^https?:\\/\\//i.test(u)) return u;
  if (u.indexOf('//') === 0) return 'https:' + u;
  var o = baseUrl.match(/^(https?:\\/\\/[^\\/?#]+)/i);
  if (u.charAt(0) === '/' && o) return o[1] + u;
  try { return new URL(u, baseUrl).href; } catch (e) { return u; }
}
function add(u) {
  if (!u) return;
  if (CFG.httpsImg !== false && /^http:\\/\\//i.test(u)) u = 'https://' + u.substring(7);
  u = abs(u);
  if (!u || seen[u]) return;
  seen[u] = 1;
  out += '<img loading="lazy" decoding="async" src="' + u.replace(/"/g, '&quot;') + '">';
}
var m;
while ((m = reParent.exec(html))) {
  var chunk = html.slice(m.index + m[0].length, m.index + m[0].length + 20000);
  var a = reTarget.exec(chunk);
  if (a) add(a[1]);
}
if (out) out = '<style>${styleEsc}</style><div id="rpimg">' + out + '</div>' + ${imageUi};`);
    }
    const assembly = mod('组装', `result = out;
out;`);
    return `<js>
${config}

${image}

${assembly}
</js>
`;
  }
  function buildLeanImageRule(c, paging, singlePage) {
    const selImage = c.sels.image.length > 1 ? c.sels.image : (c.sels.image[0] || c.sel.image || "");
    const attrImage = c.sels.image.length > 1 ? c.attrs.image : (c.attrs.image[0] || c.attr.image || "");
    const styleEsc = STYLE_IMAGE.replace(/\r?\n/g, '\\n').replace(/'/g, "\\'");
    const imageUi = JSON.stringify(cleanScript(SCRIPT_IMAGE_UI));
    const config = mod('配置', `var CFG = { httpsImg: ${c.httpsImg}, paging: ${paging ? 1 : 0} };
var SEL = ${JSON.stringify(selImage)};
var ATTR = ${JSON.stringify(attrImage)};
var PAGE = ${JSON.stringify(c.sel.page || "")};
var html = String(src == null ? '' : src);
var baseUrl = String(typeof baseUrl === 'string' ? baseUrl : '');`);
    const extract = mod('图片', paging ? MOD_IMAGE_LEAN_NEXT_MIN : MOD_IMAGE_LEAN_MIN);
    let pager = '';
    if (paging) {
      const script = cleanScript(SCRIPT_IMAGE_PAGER({
        pages: singlePage ? 0 : c.pages,
        selImage: c.sels.image,
        attrImage: c.attrs.image,
        selPage: c.sel.page
      }));
      pager = `\nout += '<div id="rpnext" data-next="' + rpEsc(nextUrl) + '"></div>';\nout += ${JSON.stringify(script)};`;
    }
    const assembly = mod('组装', `var out = '';
var imgHtml = '';
for (var gi = 0; gi < imgs.length; gi++) {
  imgHtml += '<img loading="lazy" decoding="async" src="' + rpEsc(imgs[gi]) + '">';
}
if (imgHtml) {
  out = '<style>${styleEsc}</style><div id="rpimg">' + (pageTitle ? '<div class="rp-tag">' + rpEsc(pageTitle) + ' · 共 ' + imgs.length + ' 张图</div>' : '') + imgHtml + '</div>';${pager}
  out += ${imageUi};
} else {
  out = '<div class="rp-tag">没有取到内容 · 回拾源点选要提取的区域</div>';
}
result = out;
out;`);
    return `<js>
${config}

${extract}

${assembly}
</js>
`;
  }
  function singlePagerLink(sel) {
    if (!sel || !S.root || !S.root.querySelectorAll) return false;
    try {
      var nodes = S.root.querySelectorAll(sel);
      if (nodes.length !== 1) return false;
      var n = nodes[0];
      if (String(n.tagName || "").toUpperCase() === "A") return true;
      if (n.querySelectorAll) return n.querySelectorAll("a").length === 1;
    } catch (e) {}
    return false;
  }
  function buildContentRule(raw) {
    const c = normalizeCfg(raw);
    const singlePage = singlePagerLink(c.sel.page);
    const pickText = !!(c.text && c.sels.text.length);
    const pickImage = !!(c.image && c.sels.image.length);
    const videoOn = !!c.video;
    const pickEp = !!(c.episodes && (c.sel.ep || c.sel.line));
    const paging = !!c.paging;
    if (pickImage && !pickText && !videoOn && !pickEp && !c.sel.jump && !c.sel.line) {
      if (!paging && c.sels.image.length === 1) {
        const fs = fastImageSpec(c.sels.image[0], c.attrs.image[0]);
        if (fs) return buildFastImageRule(c, fs);
      }
      return buildLeanImageRule(c, paging, singlePage);
    }
    const anyContent = pickText || pickImage || videoOn || pickEp || paging;
    const parts = [];
    const selText = c.sels.text.length > 1 ? c.sels.text : (c.sels.text[0] || c.sel.text || "");
    const selImage = c.sels.image.length > 1 ? c.sels.image : (c.sels.image[0] || c.sel.image || "");
    const selVideo = c.sels.video.length > 1 ? c.sels.video : (c.sels.video[0] || c.sel.video || "");
    const attrImage = c.sels.image.length > 1 ? c.attrs.image : (c.attrs.image[0] || c.attr.image || "");
    const attrVideo = c.sels.video.length > 1 ? c.attrs.video : (c.attrs.video[0] || c.attr.video || "");
    parts.push(mod('配置 · 拾源·通用正文规则', `var CFG = { text: ${c.text}, image: ${c.image}, video: ${c.video}, episodes: ${c.episodes}, pages: ${c.pages}, max: ${c.pages || AUTO_MAX_PAGES}, textFirstPageOnly: ${c.textFirstPageOnly}, httpsImg: ${c.httpsImg} };
var SEL = ${JSON.stringify({ text: selText, image: selImage, video: selVideo, ep: c.sel.ep, page: c.sel.page, jump: c.sel.jump, line: c.sel.line })};
var ATTR = ${JSON.stringify({ image: attrImage, video: attrVideo, ep: c.attr.ep, jump: c.attr.jump, line: c.attr.line })};
var FOLLOW = ${JSON.stringify({ jump: c.follow.jump, line: c.follow.line, auto: c.follow.auto })};
var html = String(src == null ? '' : src);
var baseUrl = String(typeof baseUrl === 'string' ? baseUrl : '');`));
    if (anyContent) parts.push(mod('URL 绝对化', MOD_ABS));
    parts.push(mod('清理 HTML', MOD_CLEAN));
    if (pickText || pickImage || videoOn || pickEp || paging || c.sel.jump || c.sel.line) parts.push(mod('DOM 选择', MOD_DOM));
    if (c.sel.jump || c.sel.line) {
      parts.push(mod('播放页识别', String(pickPlayIndex)));
      parts.push(mod('跳转页', MOD_JUMP));
    }
    if (pickImage) parts.push(mod('图片工具', MOD_IMG_UTIL));
    if (pickText) parts.push(mod('文字', MOD_TEXT));
    if (pickImage) {
      parts.push(mod('图片', MOD_IMAGE));
      parts.push(mod('脚本图片', MOD_SCRIPT_IMG));
    }
    if (videoOn) {
      parts.push(mod('视频', MOD_VIDEO));
      parts.push(mod('脚本视频', MOD_SCRIPT_VIDEO));
    }
    if (pickEp) parts.push(mod('选集', MOD_EPISODE));
    if (paging) parts.push(mod('分页', MOD_PAGER));
    const styles = [];
    if (pickText || pickImage || videoOn || pickEp) styles.push(STYLE_BASE);
    if (pickImage) styles.push(STYLE_IMAGE);
    if (videoOn) styles.push(STYLE_VIDEO);
    if (pickEp) styles.push(STYLE_EPISODE);
    const styleCss = styles.join('\n').replace(/\r?\n/g, '\\n').replace(/'/g, "\\'");
    const out = [];
    out.push('/* [模块] 组装 */');
    out.push(styleCss ? "var out = '<style>" + styleCss + "</style>';" : "var out = '';");
    out.push("out = '<div id=\"rpwrap\">' + out;");
    if (videoOn) out.push(videoBlock());
    if (pickEp) out.push(episodeBlock());
    if (pickText) out.push(`var txtHtml = pickText();
if (txtHtml) out += '<div id="rptxt">' + txtHtml + '</div>';`);
    if (pickImage) out.push(galleryBlock());
    out.push(`if (out.indexOf('id="rptxt"') < 0 && out.indexOf('id="rpimg"') < 0
  && out.indexOf('id="rpvbox"') < 0 && out.indexOf('id="rpep"') < 0) {
  out += '<div class="rp-tag">没有取到内容 · 回拾源点选要提取的区域</div>';
}`);
    if (paging) out.push(`out += '<div id="rpnext" data-next="' + nextUrl + '"></div>';`);
    out.push("out += '</div>';");
    if (videoOn) out.push(`out += ${JSON.stringify(cleanScript(SCRIPT_VIDEO))};`);
    if (pickEp) out.push(`out += ${JSON.stringify(cleanScript(SCRIPT_EPISODE))};`);
    if (paging) {
      out.push(`out += ${JSON.stringify(cleanScript(SCRIPT_PAGER({
        image: pickImage,
        text: pickText && !c.textFirstPageOnly,
        pages: singlePage ? 0 : c.pages,
        selText: c.sels.text,
        selImage: c.sels.image,
        selPage: c.sel.page,
        attrImage: c.attrs.image
      })))};`);
    }
    if (pickImage) out.push(`out += ${JSON.stringify(cleanScript(SCRIPT_IMAGE_UI))};`);
    out.push('result = out;\nout;');
    parts.push(mod('组装', out.join('\n')));
    return `<js>
${parts.join('\n\n')}
</js>
`;
  }
  function cleanScript(s) {
    return String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  }
  var IMG_ATTRS = [
    "data-src",
    "data-original",
    "data-lazy-src",
    "data-echo",
    "data-real-src",
    "data-original-src",
    "data-img",
    "data-image"
  ];
  var JUNK_NAME = [
    "spacer",
    "blank",
    "pixel",
    "tracking",
    "1x1",
    "transparent",
    "loading",
    "placeholder",
    "lazy",
    "spinner",
    "avatar",
    "emoji",
    "smilie",
    "smiley",
    "qrcode",
    "qr",
    "logo",
    "icon",
    "badge",
    "banner",
    "advert"
  ];
  var VIDEO_RE = /\.(?:m3u8|mp4|flv|webm)(?:[?#]|$)/i;
  var BARE_VIDEO_RE = /https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4|flv|webm)[^\s"'<>\\]*/gi;
  var attr = (el, n) => el && el.getAttribute ? String(el.getAttribute(n) || "").trim() : "";
  var tagOf = (el) => String(el && el.tagName || "").toLowerCase();
  var cleanText = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  function absUrl(u, base) {
    const s = String(u == null ? "" : u).trim();
    if (!s) return "";
    try {
      return new URL(s, base || void 0).href;
    } catch {
      return s;
    }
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
      let best = "";
      let bw = -1;
      for (const part of ss.split(",")) {
        const p = part.trim().split(/\s+/);
        if (!p[0]) continue;
        let w = 0;
        if (p[1]) {
          const m = p[1].match(/(\d+)([wx])/i);
          if (m) w = parseInt(m[1], 10) * (m[2].toLowerCase() === "x" ? 1e3 : 1);
        }
        if (w >= bw) {
          bw = w;
          best = p[0];
        }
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
  var isNextText = (t) => {
    const s = cleanText(t).toLowerCase();
    if (!s) return false;
    if (PREV_WORDS.some((w) => s.includes(w.toLowerCase()))) return false;
    return NEXT_WORDS.some((w) => s.includes(w.toLowerCase()));
  };
  var shortName = (u) => {
    const s = String(u).split("?")[0].split("#")[0];
    const parts = s.split("/").filter(Boolean);
    let f = parts.pop() || s;
    if (/^\d+$/.test(f) && parts.length) f = parts[parts.length - 1] + "/" + f;
    return f.length > 40 ? f.slice(0, 40) + "\u2026" : f;
  };
  function probeSelection(root, sub, sel, baseUrl, opts = {}) {
    const out = {
      ok: false,
      error: "",
      nodes: 0,
      count: 0,
      unit: "",
      filled: null,
      items: [],
      more: 0,
      path: "",
      sample: "",
      note: "",
      extra: ""
    };
    if (!root || !sel) return out;
    const scriptList = () => {
      if (Array.isArray(opts.scriptImgs) && opts.scriptImgs.length) return opts.scriptImgs;
      if (opts.noScriptScan) return [];
      return scriptImages(root);
    };
    let list;
    try {
      list = Array.from(root.querySelectorAll(sel));
    } catch (e) {
      out.error = "\u9009\u62E9\u5668\u8BED\u6CD5\u4E0D\u5BF9\uFF1A" + e.message;
      return out;
    }
    out.ok = true;
    out.nodes = list.length;
    if (!list.length) {
      out.note = "\u6CA1\u547D\u4E2D\u4EFB\u4F55\u5143\u7D20";
      return out;
    }
    out.path = domPath(list[0], root);
    const push = (arr, seen, u) => {
      if (u && !seen.has(u)) {
        seen.add(u);
        arr.push(u);
      }
    };
    if (sub === "text") {
      const paras = [];
      let filled = 0;
      let chars = 0;
      for (const node of list) {
        const ps = node.querySelectorAll ? Array.from(node.querySelectorAll("p")) : [];
        const pool = ps.length ? ps : [node];
        for (const p of pool) {
          const t = cleanText(p.textContent);
          paras.push(t);
          if (t) {
            filled++;
            chars += t.length;
          }
        }
      }
      out.count = paras.length;
      out.unit = "\u6BB5";
      out.filled = filled;
      out.extra = `${chars} \u5B57`;
      out.items = paras.filter(Boolean).slice(0, 400).map((t) => ({ text: t }));
      out.more = Math.max(0, filled - 400);
      out.sample = filled ? `\u300C${paras.find(Boolean).slice(0, 46)}${paras.find(Boolean).length > 46 ? "\u2026" : ""}\u300D` : "";
      const tags = [...new Set(list.map((n) => String(n.tagName || "").toLowerCase()))];
      const hasMedia = list.some((n) => n.querySelector && n.querySelector("img, picture, video, iframe"));
      if (tags.length && tags.every((t) => /^h[1-6]$/.test(t))) {
        out.warn = `\u547D\u4E2D\u7684\u662F\u6807\u9898\uFF08${tags.join("/")}\uFF09\uFF0C\u6B63\u6587\u5728\u5B83\u4E0B\u9762\u90A3\u5757\u5BB9\u5668\u91CC \u2014\u2014 \u70B9\u6B63\u6587\u6240\u5728\u7684\u4E00\u5927\u5757\uFF0C\u522B\u70B9\u6807\u9898`;
      } else if (chars < 40 && !hasMedia && list.length <= 2) {
        out.warn = `\u53EA\u53D6\u5230 ${chars} \u5B57\uFF0C\u8FD9\u5757\u91CC\u4E5F\u6CA1\u6709\u56FE \u2014\u2014 \u6B63\u6587\u53EF\u80FD\u5305\u5728\u4E0A\u4E00\u5C42\u5BB9\u5668\u91CC`;
      }
      if (!paras.length) out.note = "\u5BB9\u5668\u91CC\u6CA1\u6709\u6BB5\u843D";
      else if (!filled) out.note = `\u6709 ${paras.length} \u4E2A\u6BB5\u843D\u4F46\u90FD\u662F\u7A7A\u7684\uFF08\u591A\u534A\u662F\u56FE\u7247\u6BB5\u843D\uFF09`;
      return out;
    }
    if (sub === "image") {
      const urls = [];
      const seen = new Set();
      let firstEl = null;
      for (const node of list) {
        const imgs = [];
        if (tagOf(node) === "img" || tagOf(node) === "source") imgs.push(node);
        if (node.querySelectorAll) imgs.push(...Array.from(node.querySelectorAll("img, source")));
        for (const im of imgs) {
          if (isJunkImg(im)) continue;
          const u = imgSrcOf(im, baseUrl);
          if (!u || isJunkUrl(u)) continue;
          if (seen.has(u)) continue;
          seen.add(u);
          urls.push(u);
          if (!firstEl) firstEl = im;
        }
      }
      out.count = urls.length;
      out.unit = "\u5F20\u56FE";
      if (firstEl) out.path = domPath(firstEl, root);
      out.items = urls.slice(0, 400).map((u) => ({ text: shortName(u), url: u }));
      out.more = Math.max(0, urls.length - 400);
      out.sample = urls.length ? shortName(urls[0]) : "";
      if (urls.length < 2) {
        const si = scriptList();
        if (si.length >= 2) {
          out.scriptImgs = si.length;
          out.items = si.slice(0, 400).map((u) => ({ text: shortName(u), url: u }));
          out.more = Math.max(0, si.length - 400);
          out.sample = shortName(si[0]);
          out.warn = `\u8FD9\u4E00\u9875\u53EA\u6709 ${urls.length} \u5F20\u56FE\u5728 DOM \u91CC\uFF0C\u811A\u672C\u91CC\u8FD8\u538B\u7740 ${si.length} \u5F20\uFF08\u56FE\u96C6\uFF09\u2014\u2014 \u751F\u6210\u89C4\u5219\u65F6\u4F1A\u81EA\u52A8\u7528\u811A\u672C\u91CC\u8FD9 ${si.length} \u5F20`;
        }
      }
      if (!urls.length && !out.scriptImgs) out.note = "\u547D\u4E2D\u7684\u5143\u7D20\u91CC\u6CA1\u6709\u53EF\u7528\u56FE\u7247\uFF08\u53EF\u80FD\u88AB\u5360\u4F4D\u56FE\u89C4\u5219\u8FC7\u6EE4\u4E86\uFF09";
      return out;
    }
    if (sub === "video") {
      const urls = [];
      const seen = new Set();
      for (const node of list) {
        const vs = [];
        if (["video", "source", "iframe"].includes(tagOf(node))) vs.push(node);
        const SRC_SEL = "video, source, iframe, [data-video-url], [data-source-url], [data-play-url], [data-url], [data-video]";
        if (node.querySelectorAll) vs.push(...Array.from(node.querySelectorAll(SRC_SEL)));
        for (const v of vs) {
          const raw2 = attr(v, "src") || attr(v, "data-src");
          if (raw2 && !/^about:blank$/i.test(raw2)) {
            push(urls, seen, absUrl(raw2, baseUrl));
            continue;
          }
          const dv = attr(v, "data-video-url") || attr(v, "data-source-url") || attr(v, "data-play-url") || attr(v, "data-url") || attr(v, "data-video");
          const tag = tagOf(v);
          if (dv && (VIDEO_RE.test(dv) || tag === "video" || tag === "source" || tag === "iframe")) {
            push(urls, seen, absUrl(dv, baseUrl));
          }
        }
        for (const a of ["data-source-url", "data-video-url", "data-play-url", "data-url"]) {
          const u = attr(node, a);
          if (u && VIDEO_RE.test(u)) push(urls, seen, absUrl(u, baseUrl));
        }
        const raw = String(node.innerHTML || "");
        for (const m of raw.match(BARE_VIDEO_RE) || []) push(urls, seen, m);
      }
      out.count = urls.length;
      out.unit = "\u4E2A\u89C6\u9891";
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
        out.warn = `\u5FEB\u7167\u91CC\u770B\u4E0D\u5230\u89C6\u9891\u5730\u5740\uFF08\u64AD\u653E\u5668\u9760\u811A\u672C\u73B0\u573A\u642D\uFF0C\u811A\u672C\u5DF2\u5265\uFF09\u2014\u2014 \u9875\u9762\u811A\u672C\u91CC\u53D1\u73B0 ${sv.length} \u4E2A\u89C6\u9891\u5730\u5740\uFF0C\u751F\u6210\u7684\u89C4\u5219\u4F1A\u81EA\u52A8\u63D0\u53D6\uFF0C\u653E\u5FC3\u751F\u6210`;
      }
      if (!urls.length && !out.scriptVideos) out.note = "\u6CA1\u627E\u5230 m3u8 / mp4 \u5730\u5740";
      return out;
    }
    if (sub === "ep") {
      const links = [];
      const seen = new Set();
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
      out.unit = "\u6761\u9009\u96C6";
      out.items = links.slice(0, 400);
      out.more = Math.max(0, links.length - 400);
      out.sample = links.length ? links.slice(0, 3).map((l) => l.label).filter(Boolean).join("\u3001") : "";
      if (!links.length) out.note = "\u8FD9\u5757\u91CC\u6CA1\u6709 <a> \u94FE\u63A5 \u2014\u2014 \u9009\u96C6\u8981\u70B9\u300C\u5267\u96C6\u5217\u8868\u90A3\u4E00\u6392\u300D\uFF08\u542B\u7B2C01\u96C6 / \u7B2C02\u96C6\u94FE\u63A5\u7684\u5BB9\u5668\uFF09\uFF0C\u522B\u70B9\u64AD\u653E\u5668\u6846\uFF08\u91CC\u9762\u901A\u5E38\u53EA\u6709\u811A\u672C\u548C iframe\uFF09";
      return out;
    }
    if (sub === "jump" || sub === "line") {
      const links = [];
      const seen = new Set();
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
      out.unit = sub === "jump" ? "\u4E2A\u8DF3\u8F6C\u5019\u9009" : "\u6761\u7EBF\u8DEF\u94FE\u63A5";
      out.items = links.slice(0, 400);
      out.more = Math.max(0, links.length - 400);
      out.sample = links.length ? (sub === "jump" ? out.autoPicked ? `\u81EA\u52A8\u6311\u7B2C ${fi} \u6761 \u2192 ` : noPlayLink ? "\u6CA1\u8BA4\u51FA\u64AD\u653E\u9875 \xB7 " : `\u8DDF\u7B2C ${fi} \u6761 \u2192 ` : "") + (links[fi - 1].label || shortName(links[fi - 1].url)) : "";
      if (noPlayLink) {
        out.warn = "\u8FD9\u4E00\u9875\u91CC\u6CA1\u6709\u300C\u64AD\u653E\u9875\u300D\u94FE\u63A5\uFF0C\u547D\u4E2D\u7684\u90FD\u662F\u5206\u7C7B / \u5BFC\u822A \u2014\u2014 \u8DF3\u8F6C\u9875\u8981\u5728\u5185\u5BB9\u8BE6\u60C5\u9875\u4E0A\u70B9\u9009\uFF08\u4F8B\u5982 movie/405272.html\uFF09\uFF0C\u9996\u9875\u6216\u5206\u7C7B\u9875\u4E0A\u53EA\u80FD\u70B9\u5230\u5BFC\u822A\u3002\u70B9\u4E0B\u9762\u7684\u300C\u6253\u5F00\u4E00\u4E2A\u8BE6\u60C5\u9875\u300D\u6309\u94AE\u6362\u9875\u518D\u70B9\u3002";
      }
      if (!links.length) out.note = "\u547D\u4E2D\u7684\u5143\u7D20\u91CC\u6CA1\u6709\u94FE\u63A5";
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
        cands.push({
          text: t || shortName(href),
          url: href && !isJs && !oddProto ? absUrl(href, baseUrl) : "",
          label: t,
          js: isJs
        });
      };
      let fromContainer = 0;
      for (const node of list) {
        const tag = String(node.tagName || "").toLowerCase();
        const own = attr(node, "href") || attr(node, "data-href") || attr(node, "data-url") || attr(node, "data-next");
        if (tag === "a" || own) {
          add(node);
          continue;
        }
        const inner = node.querySelectorAll ? Array.from(node.querySelectorAll("a")) : [];
        if (inner.length) fromContainer++;
        for (const a of inner) {
          if (cands.length >= 60) break;
          add(a);
        }
      }
      const hit = cands.find((x) => x.url && isNextText(x.label)) || cands.find((x) => x.url);
      out.count = cands.filter((x) => x.url).length;
      out.unit = "\u4E2A\u7FFB\u9875\u94FE\u63A5";
      out.items = cands.slice(0, 400);
      out.more = Math.max(0, cands.length - 400);
      out.sample = hit ? (hit.label ? `\u300C${hit.label}\u300D\u2192 ` : "") + shortName(hit.url) : "";
      if (fromContainer) out.extra = "\u6807\u7B7E\u5BB9\u5668";
      const si = hit ? [] : scriptList();
      if (!cands.length && si.length < 2) {
        out.note = "\u6CA1\u547D\u4E2D\u5143\u7D20";
      } else if (!hit) {
        if (si.length >= 2) {
          out.jsPaging = true;
          out.scriptImgs = si.length;
          out.unit = "";
          out.items = si.slice(0, 400).map((u) => ({ text: shortName(u), url: u }));
          out.more = Math.max(0, si.length - 400);
          out.sample = shortName(si[0]);
          out.note = `\u7FFB\u9875\u662F\u811A\u672C\u5207\u56FE\u3001\u8FD9\u5757\u91CC\u6CA1\u6709\u771F\u5B9E\u94FE\u63A5\uFF1A\u53EF\u4EE5\u7167\u5E38\u8BB0\u4E0B\u5B83\u5F53\u67E5\u627E\u8303\u56F4\uFF0C\u4F46\u7FFB\u4E0D\u51FA\u4E0B\u4E00\u9875 \u2014\u2014 ${si.length} \u5F20\u56FE\u5168\u5728\u9875\u9762\u811A\u672C\u91CC\uFF0C\u56FE\u7247\u70B9\u4E00\u5F20\u5C31\u4F1A\u6536\u5168`;
        } else {
          out.note = "\u90FD\u53D6\u4E0D\u5230\u94FE\u63A5\uFF08\u7EAF JS \u6309\u94AE\uFF0C\u65E0\u6CD5\u6309\u5730\u5740\u7FFB\u9875\uFF09";
        }
      } else if (!hit.label || !isNextText(hit.label)) out.note = "\u6CA1\u8BA4\u51FA\u300C\u4E0B\u4E00\u9875\u300D\uFF0C\u6309\u7B2C\u4E00\u4E2A\u94FE\u63A5\u7FFB\uFF08\u5EFA\u8BAE\u70B9\u6574\u6392\u9875\u7801\u5BB9\u5668\uFF09";
      return out;
    }
    out.note = "\u672A\u77E5\u5206\u7C7B\uFF1A" + sub;
    return out;
  }
  function metaOf(el, depth = 6) {
    let out = "";
    let p = el;
    for (let i = 0; i < depth && p; i++, p = p.parentElement) {
      out += ` ${attr(p, "class")} ${attr(p, "id")}`;
    }
    return out;
  }
  function findPagerOnPage(root, baseUrl, scopeSel) {
    const out = { ok: false, nextUrl: "", label: "", pages: 0, prev: "", path: "", links: 0 };
    if (!root || !root.querySelectorAll) return out;
    let nodes = Array.from(root.querySelectorAll("a"));
    if (scopeSel) {
      const scopes = Array.from(root.querySelectorAll(scopeSel));
      const scoped = [], seenA = new Set();
      const addA = (a) => { if (a && !seenA.has(a)) { seenA.add(a); scoped.push(a); } };
      for (const sc of scopes) {
        if (String(sc.tagName || "").toLowerCase() === "a") addA(sc);
        if (sc.querySelectorAll) for (const a of sc.querySelectorAll("a")) addA(a);
      }
      if (scoped.length) nodes = scoped;
    }
    nodes = nodes.slice(0, 400);
    const cands = [];
    const els = [];
    for (const a of nodes) {
      const h = absUrl(attr(a, "href") || attr(a, "data-href") || attr(a, "data-url"), baseUrl);
      if (!h) continue;
      cands.push({
        t: cleanText(a.textContent) || attr(a, "title") || attr(a, "aria-label"),
        h,
        r: attr(a, "rel"),
        m: metaOf(a)
      });
      els.push(a);
    }
    out.links = cands.length;
    const got = pickPager(cands, baseUrl, NEXT_WORDS, PREV_WORDS);
    out.nextUrl = got.u;
    out.label = got.t;
    out.pages = got.pages;
    out.prev = got.prev;
    out.ok = !!got.u;
    if (got.u) {
      const i = cands.findIndex((c) => c.h === got.u);
      if (i >= 0 && els[i]) out.path = domPath(els[i].parentElement || els[i], root);
    }
    return out;
  }
  function probeSummary(st) {
    if (!st || !st.ok) return st && st.error ? st.error : "\u672A\u7EDF\u8BA1";
    if (!st.nodes) return "\u6CA1\u547D\u4E2D\u4EFB\u4F55\u5143\u7D20";
    const bits = [`\u547D\u4E2D ${st.nodes} \u5904`];
    if (st.count || st.unit) bits.push(`${st.count} ${st.unit}`.trim());
    if (st.scriptImgs) bits.push(`\u811A\u672C\u53E6\u6709 ${st.scriptImgs} \u5F20`);
    if (st.scriptVideos) bits.push(`\u811A\u672C\u91CC ${st.scriptVideos} \u4E2A\u89C6\u9891\u5730\u5740`);
    if (st.filled != null && st.count && st.filled !== st.count) bits.push(`${st.filled} \u6BB5\u6709\u6587\u5B57`);
    if (st.extra) bits.push(st.extra);
    if (st.sample) bits.push(st.sample);
    if (!st.count && st.note) bits.push(st.note);
    return bits.join(" \xB7 ");
  }
  function scriptImages(root) {
    const out = [];
    const seen = new Set();
    let scripts = [];
    try {
      scripts = root && root.querySelectorAll ? Array.from(root.querySelectorAll("script")) : [];
    } catch {
      scripts = [];
    }
    const re = /(['"])(https?:\/\/[^'"\s<>]+?\.(?:jpe?g|png|webp|gif|bmp))(?:\?[^'"\s<>]*)?\1/gi;
    for (const s of scripts) {
      const text = String(s && s.textContent || "");
      if (!text) continue;
      const one = [];
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(text)) !== null) one.push(m[2]);
      if (one.length < 2) continue;
      for (const u of one) {
        if (isJunkUrl(u) || seen.has(u)) continue;
        seen.add(u);
        out.push(u);
      }
    }
    return out;
  }
function syParse(v){
  if(v&&typeof v==="object") return v;
  var s=v==null?"":String(v);
  if(!s.trim()) return {};
  try{ return JSON.parse(s); }catch(e){ return {}; }
}
api.buildContent=function(cfgJson){
  var cfg=syParse(cfgJson);
  try{ return String(buildContentRule(cfg)||""); }catch(e){
    try{ if(window.console&&console.error) console.error("[__SY] buildContent failed",e); }catch(e2){}
    return "";
  }
};
api.probeKit=function(sub,sel,followJson){
  var follow=syParse(followJson);
  try{
    var st=probeSelection(S.root,String(sub||""),String(sel||""),S.baseUrl,{scriptImgs:S.scriptImgs,scriptVideos:S.scriptVideos,follow:follow,auto:true});
    return JSON.stringify(st);
  }catch(e){
    return JSON.stringify({ok:false,error:String(e&&e.message||e),nodes:0,count:0,items:[],note:""});
  }
};
api.findPager=function(sel){
  try{ return JSON.stringify(findPagerOnPage(S.root,S.baseUrl,String(sel||""))); }catch(e){
    return JSON.stringify({ok:false,nextUrl:"",label:"",pages:0,prev:"",path:"",links:0});
  }
};
})();
