(function(){
var C=window.__SY_CORE; if(!C||!C.autoApi) return;
var A=C.autoApi;
var S=A.S, B=A.B;
var qsa=A.qsa, absolutize2=A.absolutize2, containsNode=A.containsNode, currentListRule=A.currentListRule;
var isDynamic=A.isDynamic, kitSub=A.kitSub, normalizeMethod=A.normalizeMethod, ruleElements=A.ruleElements;
var seg=A.seg, specFor=A.specFor, stableClasses=A.stableClasses, syGetPickInfo=A.syGetPickInfo;
var syJson=A.syJson, syMarkTarget=A.syMarkTarget, uniquePath=A.uniquePath;
var unwrapImageUrl=A.unwrapImageUrl, validateFieldRule=A.validateFieldRule;
var SY_STYLE_ID=A.SY_STYLE_ID, PLACEHOLDER_RE=A.PLACEHOLDER_RE;
  /* ===== 自动候选（离线 DOM 启发式） ===== */
  var AC_LIST_KEYS = {
    ruleArticles: 1,
    "ruleSearch.bookList": 1,
    "ruleExplore.bookList": 1,
    "ruleToc.chapterList": 1
  };
  var AC_HARD_NAV = /(^|[\s_-])(nav|navbar|navigation|menu|menubar|sub-menu|header|footer|sidebar|side|breadcrumb|topbar|toolbar|masthead|social|share|login|register|copyright|pagination|pager|paging|paginate|pagenav|pagenavi|pagebar|page-bar|pagelist|page-list|fenye|turn)([\s_-]|$)/i;
  var AC_WEAK_BAD = /(^|[\s_-])(recommend|recommendation|related|guess|hot|rank|ranking|popular|toplist|top-list|widget|aside|comment|comments|review|reviews|pinglun)([\s_-]|$)/i;
  var AC_AD = /(^|[\s_-])(ad|ads|advert|advertisement|banner|promo|sponsor)([\s_-]|$)|modown-ad/i;
  var AC_POS_LIST = /(list|grid|posts?|articles?|books?|booklist|book-list|catalog|catalogue|chapters?|chapterlist|mulu|dir|directory|episodes?|episode|items?|cards?|movies?|videos?|novels?|results?|feed|stream|collection|entries|datalist|books-row|content_bos|onefourbox)/i;
  var AC_BAD_REGION = /(^|[\s_-])(nav|navbar|navigation|menu|menubar|sub-menu|footer|sidebar|breadcrumb|topbar|toolbar|masthead|social|share|copyright|login|register|comment|comments|review|reviews|pinglun|advert|advertisement|banner|promo|sponsor|recommend|recommendation|related|guess|hot|rank|ranking|popular|pagination|pager|paging|pagebar|fenye|turn|modal|popup|overlay|vip|tips|error|alert|taglist|first_taglist|linklist|downloads?)([\s_-]|$)|modown-ad/i;
  var AC_DETAIL_RE = /\/(?:book|books|novel|novels|article|articles|post|posts|archives|chapter|chapters|read|video|videos|movie|movies|comic|comics|manga|detail|info|story|stories|show|play|watch|vod|content)\b|\/(?:\d{2,}\.html?|[a-z0-9_-]+_\d+\.html?|\d{4}\/\d{1,2}\/\d+)/i;
  var AC_BAD_HREF = /^(?:javascript:|#|mailto:|tel:)|^\/?$|\/(?:category|categories|tag|tags|sort|sortselect|search|login|register|user|users|about|contact|privacy|top|rank|ranking|bookcase|shuku|shelf|history|index)(?:\/|\.|$)/i;
  var AC_NAV_TEXT = /^(首页|分类|排行|书架|书库|登录|注册|搜索|更多|返回|上一页|上一章|上一节|目录|全部|全部分类|标签|专题|排行榜|我的|个人中心|设置|退出|充值|下载|客户端|APP|关于|联系我们|帮助)$/i;
  var AC_PAGER_META = /(pagination|pager|paging|paginate|page-nav|page_nav|pagenav|pagenavi|pagenum|pagebar|page-bar|pagelist|page-list|fenye|turn|pages|chapter|bottem|bottom|page-box|pager-box)/i;
  var AC_NEXT_TEXT = /(下一页|下页|下頁|下一章|下章|下一节|下一節|下一话|下一話|下一回|下一张|下一張|下一篇|后一页|後一頁|next\s*page|nextpage|\bnext\b|›|»|→|⟶|➜|❯)/i;
  var AC_PREV_TEXT = /(上一页|上一頁|上页|上頁|上一章|上章|上一节|上一節|上一话|上一話|上一回|前页|前頁|prev(?:ious)?\s*page|prevpage|\bprev\b|previous|‹|«|←|⟵|❮)/i;
  var AC_IMG_ATTRS = ["data-src", "data-original", "data-lazy-src", "data-srcset", "srcset", "src"];
  var AC_TITLE_BLACK = /^(简介|目录|书评|评论|热门精选|关注推送最新|更多章节|全部章节|搜索|分类|首页|排行|书架|正文|最新章节|相关推荐|猜你喜欢|更多|返回|开始阅读|立即阅读|上一章|下一章|下载本书|加入书架|收藏|分享)$/;
  var acLastAuto = { key: "", kind: "", mode: "", items: [] };
  var acListCache = { root: null, lists: null, time: 0 };

  function acTag(el) { return String(el && el.tagName || "").toLowerCase(); }
  function acText(el) { return String(el && el.textContent || "").replace(/\s+/g, " ").trim(); }
  function acBase() { return S.baseUrl || S.url || (typeof location !== "undefined" ? location.href : ""); }
  function acAbs(u) { return absolutize2(String(u || "").trim(), acBase()); }
  function acMode() { return S.mode || (B.pending && B.pending.mode) || "rss"; }
  function acMetaText(el, depth) {
    var s = "", p = el, n = 0;
    while (p && p.nodeType === 1 && n <= (depth == null ? 3 : depth)) {
      try { s += " " + (p.getAttribute("class") || "") + " " + (p.id || ""); } catch (e) {}
      p = p.parentElement;
      n++;
    }
    return s.toLowerCase();
  }
  function acOwnMeta(el) {
    var s = "";
    try { s = String(el && el.getAttribute ? el.getAttribute("class") || "" : "") + " " + String(el && el.id || ""); } catch (e) {}
    return s.toLowerCase();
  }
  function acSkipTag(el) {
    return /^(script|style|noscript|head|meta|link|title|svg|canvas|template)$/i.test(acTag(el));
  }
  function acQsa(root, sel) { try { return qsa(root, sel); } catch (e) { return []; } }
  function acContains(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    try { return typeof a.contains === "function" ? a.contains(b) : containsNode(a, b); } catch (e) { return false; }
  }
  function acMatches(el, sel) {
    try { return !!(el && el.nodeType === 1 && typeof el.matches === "function" && el.matches(sel)); } catch (e) { return false; }
  }
  function acUses(sel) {
    var s = String(sel || "");
    return /[#.\[>+~,]/.test(s);
  }
  function acSegWithNth(el, withNth) {
    if (!el || el.nodeType !== 1) return "";
    var tag = acTag(el);
    var s = seg(el);
    if (!withNth) return s;
    var parent = el.parentElement;
    if (parent) {
      var same = Array.from(parent.children).filter(function (n) { return n.tagName === el.tagName; });
      if (same.length > 1) {
        if (/^[a-z][\w-]*(#[\w-]+)?$/i.test(s) && s.indexOf("#") >= 0) return s;
        return tag + ":nth-of-type(" + (same.indexOf(el) + 1) + ")";
      }
    }
    return s;
  }

  function acElementSelectors(root, el) {
    var out = [], seen = {};
    function add(sel, kind) {
      if (!sel || seen[sel]) return;
      seen[sel] = 1;
      var nodes = acQsa(root, sel);
      if (!nodes.length) return;
      var first = nodes[0] === el;
      var unique = nodes.length === 1 && first;
      if (!first && !unique) return;
      if (!nodes.some(function (n) { return n === el; })) return;
      var cost = sel.length + (unique ? 0 : 40) + (first ? 0 : 60) + (isDynamic(sel) ? 30 : 0) - (kind === "id" ? 15 : kind === "cls" ? 8 : 0);
      out.push({ sel: sel, unique: unique, first: first, n: nodes.length, cost: cost });
    }
    var tag = acTag(el);
    var id = String(el.id || "");
    if (id && /^[a-zA-Z][\w-]*$/.test(id)) add("#" + id, "id");
    var cls = stableClasses(el);
    var combos = [];
    if (cls.length) {
      combos.push(tag + "." + cls[0]);
      if (cls.length > 1) combos.push(tag + "." + cls.slice(0, 2).join("."));
      if (cls.length > 2) combos.push(tag + "." + cls.slice(0, 3).join("."));
      combos.push("." + cls[0]);
      if (cls.length > 1) combos.push("." + cls.slice(0, 2).join("."));
    }
    combos.forEach(function (c) { add(c, "cls"); });
    var chain = [];
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== root && chain.length < 7) {
      chain.unshift(cur);
      cur = cur.parentElement;
    }
    for (var i = 0; i < chain.length; i++) {
      var part = chain.slice(i);
      var base = [];
      for (var j = 0; j < part.length; j++) base.push(seg(part[j]));
      add(base.join(" > "), "path");
      if (part.length) {
        var leaf = part[part.length - 1];
        var nth = acSegWithNth(leaf, true);
        if (nth !== base[base.length - 1]) {
          var parts2 = base.slice(0, -1);
          parts2.push(nth);
          add(parts2.join(" > "), "path");
        }
      }
    }
    try {
      var u = uniquePath(root, el, root);
      if (u) add(u, "path");
    } catch (e) {}
    out.sort(function (a, b) { return a.cost - b.cost; });
    return out;
  }
  function acChoosePageSelector(root, el) {
    if (!el || el.nodeType !== 1) return "";
    var cs = acElementSelectors(root, el);
    if (!cs.length) return "";
    var uniq = cs.filter(function (c) { return c.unique; });
    if (uniq.length) return uniq[0].sel;
    var first = cs.filter(function (c) { return c.first; });
    if (first.length) return first[0].sel;
    return cs[0].sel;
  }
  function acGroupSelector(root, parent, nodes, childSeg, global) {
    var n = nodes.length, best = "";
    var nodeSet = new Set(nodes);
    function check(sel) {
      var got = acQsa(root, sel);
      if (got.length !== n) return false;
      for (var i = 0; i < got.length; i++) if (!nodeSet.has(got[i])) return false;
      return true;
    }
    if (global) {
      if (check(childSeg)) return childSeg;
    }
    if (parent && parent !== root) {
      var ps = acElementSelectors(root, parent).map(function (x) { return x.sel; });
      for (var i = 0; i < ps.length; i++) {
        var sel = ps[i] + " > " + childSeg;
        if (check(sel)) {
          if (!best || sel.length < best.length) best = sel;
        }
      }
    }
    if (!best && check(childSeg)) best = childSeg;
    if (!best) {
      if (global) return check(childSeg) ? childSeg : "";
      if (parent) {
        var more = acQsa(root, childSeg);
        if (more.length === n && more.every(function (x) { return nodeSet.has(x); })) return childSeg;
      }
    }
    return best;
  }

  function acSharedChildSeg(nodes) {
    if (!nodes || !nodes.length) return "";
    var tag = acTag(nodes[0]);
    var firstCls = stableClasses(nodes[0]);
    var shared = firstCls.filter(function (c) {
      return nodes.every(function (n) { return stableClasses(n).indexOf(c) >= 0; });
    }).slice(0, 4);
    return tag + (shared.length ? "." + shared.join(".") : "");
  }
  function acItemInfo(node) {
    var tag = acTag(node);
    var href = "";
    var a = null;
    if (tag === "a") {
      href = node.getAttribute("href") || node.getAttribute("data-href") || node.getAttribute("data-url") || "";
      a = node;
    } else {
      a = node.querySelector("a[href],a[data-href],a[data-url]");
      if (a) href = a.getAttribute("href") || a.getAttribute("data-href") || a.getAttribute("data-url") || "";
    }
    var img = tag === "img" ? node : node.querySelector("img");
    var lazy = img || node.querySelector("[data-src],[data-original],[data-lazy-src],[data-srcset]");
    if (!lazy && (node.getAttribute && (node.getAttribute("data-src") || node.getAttribute("data-original")))) lazy = node;
    var heading = /^h[1-6]$/.test(tag) ? node : node.querySelector("h1,h2,h3,h4,h5,h6,[class*='title'],[class*='name']");
    var text = acText(node);
    var titleText = heading ? acText(heading) : (a ? acText(a) : text);
    if (titleText.length > 160) titleText = titleText.slice(0, 160);
    return { href: href, hasLink: !!href && !/^(?:javascript:|#|mailto:|tel:)/i.test(href), hasImg: !!lazy, titleText: titleText, text: text };
  }
  function acListMetrics(nodes, parent, global) {
    var n = nodes.length;
    var sampleN = Math.min(n, 60);
    var linkCount = 0, detailCount = 0, badLink = 0, imgCount = 0, titleCount = 0, textSum = 0;
    var uniqueHrefs = new Set(), uniqueTitles = new Set();
    var firstTitle = "", firstHref = "";
    for (var i = 0; i < sampleN; i++) {
      var info = acItemInfo(nodes[i]);
      if (info.hasLink) {
        linkCount++;
        if (!firstHref) firstHref = info.href;
        if (AC_BAD_HREF.test(info.href)) badLink++;
        else {
          if (AC_DETAIL_RE.test(info.href)) detailCount++;
          uniqueHrefs.add(info.href);
        }
      }
      if (info.hasImg) imgCount++;
      if (info.titleText && info.titleText.length >= 2) {
        titleCount++;
        if (!firstTitle) firstTitle = info.titleText;
        uniqueTitles.add(info.titleText);
      }
      textSum += info.text.length;
    }
    var covLink = sampleN ? linkCount / sampleN : 0;
    var covImg = sampleN ? imgCount / sampleN : 0;
    var covTitle = sampleN ? titleCount / sampleN : 0;
    var avgText = sampleN ? textSum / sampleN : 0;
    var meta = acMetaText(parent || nodes[0], 4);
    var itemMeta = acMetaText(nodes[0], 0);
    var allMeta = meta + " " + itemMeta;
    var hard = AC_HARD_NAV.test(allMeta);
    var weak = AC_WEAK_BAD.test(allMeta);
    var ad = AC_AD.test(allMeta);
    var pos = AC_POS_LIST.test(allMeta);
    var score = 0;
    score += Math.min(30, Math.log(n + 1) / Math.LN2 * 5);
    score += covLink * 25 + covImg * 15 + covTitle * 15;
    score += Math.min(10, avgText / 10);
    score += (linkCount ? detailCount / linkCount : 0) * 15;
    if (n >= 5) score += 5;
    if (pos) score += 12;
    if (/(?:^|[\s_-])(item|card|post|book|chapter|episode)(?:[\s_-]|$)/i.test(itemMeta)) score += 4;
    if (hard) score -= 90;
    if (weak) score -= 25;
    if (ad) score -= 70;
    if (linkCount && badLink / linkCount > 0.5) score -= 35;
    if (avgText < 2 && covImg < 0.5) score -= 20;
    if (covLink < 0.25 && covImg < 0.4) score -= 40;
    if (firstTitle && AC_NAV_TEXT.test(firstTitle)) score -= 30;
    if (avgText < 6 && covTitle > 0.8 && covLink > 0.8) score -= 10;
    var reason = "命中 " + n + " 项 · 链接 " + Math.round(covLink * 100) + "% · 图片 " + Math.round(covImg * 100) + "% · 标题 " + Math.round(covTitle * 100) + "%";
    if (pos) reason += " · 列表语义";
    if (hard) reason += " · 导航区";
    if (weak) reason += " · 推荐/弱区";
    if (ad) reason += " · 广告区";
    return {
      score: score, n: n, covLink: covLink, covImg: covImg, covTitle: covTitle, avgText: avgText,
      uniqueHrefs: uniqueHrefs.size, uniqueTitles: uniqueTitles.size,
      first: firstTitle || firstHref || "", reason: reason, hard: hard, weak: weak, ad: ad
    };
  }
  function acRawListGroups(root) {
    var groups = [];
    var all = acQsa(root, "*");
    for (var i = 0; i < all.length; i++) {
      var parent = all[i];
      if (!parent.children || !parent.children.length) continue;
      if (/^(html|head|body|script|style|svg|select|form)$/i.test(acTag(parent))) {
        if (acTag(parent) !== "body") continue;
      }
      var buckets = new Map();
      for (var j = 0; j < parent.children.length; j++) {
        var ch = parent.children[j];
        if (acSkipTag(ch)) continue;
        var cls = stableClasses(ch).slice(0, 4).sort();
        var key = acTag(ch) + "|" + cls.join(".");
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(ch);
      }
      buckets.forEach(function (nodes) {
        if (nodes.length >= 2) groups.push({ parent: parent, nodes: nodes, global: false });
      });
    }
    var gmap = new Map();
    for (var k = 0; k < all.length; k++) {
      var el = all[k];
      if (acSkipTag(el)) continue;
      var c2 = stableClasses(el);
      if (!c2.length) continue;
      var key2 = acTag(el) + "|" + c2.slice(0, 4).sort().join(".");
      if (!gmap.has(key2)) gmap.set(key2, []);
      gmap.get(key2).push(el);
    }
    gmap.forEach(function (nodes) {
      if (nodes.length >= 2) groups.push({ parent: null, nodes: nodes, global: true });
    });
    return groups;
  }
  function acRankedLists(root) {
    var raw = acRawListGroups(root);
    var scored = [];
    for (var i = 0; i < raw.length; i++) {
      var g = raw[i];
      var m = acListMetrics(g.nodes, g.parent, g.global);
      if (m.covLink < 0.25 && m.covImg < 0.4) continue;
      scored.push({ group: g, metrics: m, score: m.score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    var out = [];
    var seenSel = {};
    for (var j = 0; j < scored.length && out.length < 30; j++) {
      var ent = scored[j];
      var childSeg = acSharedChildSeg(ent.group.nodes);
      if (!childSeg) continue;
      var sel = acGroupSelector(root, ent.group.parent, ent.group.nodes, childSeg, ent.group.global);
      if (!sel || seenSel[sel]) continue;
      var actual = acQsa(root, sel);
      if (actual.length < 2) continue;
      var sameIdx = -1;
      for (var oi = 0; oi < out.length; oi++) {
        if (out[oi].nodes.length === actual.length) {
          var eq = true;
          for (var oi2 = 0; oi2 < actual.length; oi2++) if (out[oi].nodes[oi2] !== actual[oi2]) { eq = false; break; }
          if (eq) { sameIdx = oi; break; }
        }
      }
      if (sameIdx >= 0) {
        if (sel.length < out[sameIdx].selector.length) {
          out[sameIdx].selector = sel;
          out[sameIdx].rule = "@css:" + sel;
        }
        continue;
      }
      seenSel[sel] = 1;
      var m2 = acListMetrics(actual, ent.group.parent, ent.group.global);
      var firstImg = "";
      try {
        var im0 = acFirstImageUrl(actual[0]);
        firstImg = im0 || "";
      } catch (e) {}
      out.push({
        selector: sel, nodes: actual, parent: ent.group.parent, global: ent.group.global,
        score: m2.score, metrics: m2, firstImg: firstImg,
        reason: m2.reason, rule: "@css:" + sel
      });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }
  function acGetLists(root) {
    var now = Date.now ? Date.now() : new Date().getTime();
    if (acListCache.root === root && acListCache.lists && now - acListCache.time < 800) return acListCache.lists;
    var lists = acRankedLists(root);
    acListCache = { root: root, lists: lists, time: now };
    return lists;
  }

  function acFirstImageUrl(node) {
    if (!node) return "";
    var imgs = [];
    if (acTag(node) === "img") imgs.push(node);
    var found = node.querySelector ? node.querySelectorAll("img,[data-src],[data-original],[data-lazy-src],[data-srcset]") : [];
    for (var i = 0; i < found.length; i++) imgs.push(found[i]);
    for (var j = 0; j < imgs.length; j++) {
      var el = imgs[j];
      var tag = acTag(el);
      if (tag !== "img" && tag !== "source" && !el.getAttribute("data-src") && !el.getAttribute("data-original") && !el.getAttribute("data-lazy-src") && !el.getAttribute("data-srcset")) continue;
      var meta = acMetaText(el, 3);
      if (/icon|logo|avatar|qrcode|emoji|smile|spinner|placeholder|1x1|pixel|banner|advert/i.test(meta)) continue;
      for (var a = 0; a < AC_IMG_ATTRS.length; a++) {
        var u = el.getAttribute(AC_IMG_ATTRS[a]);
        if (u && !PLACEHOLDER_RE.test(u)) {
          if (AC_IMG_ATTRS[a] === "srcset" || AC_IMG_ATTRS[a] === "data-srcset") u = String(u).split(",")[0].trim().split(/\s+/)[0];
          return acAbs(unwrapImageUrl(u));
        }
      }
    }
    return "";
  }

  function acFieldRole(key, kind) {
    key = String(key || "");
    if (AC_LIST_KEYS[key]) return "list";
    if (/^kit\./.test(key)) return "kit:" + kitSub(key);
    if (key === "ruleTitle") return "title";
    if (key === "ruleAuthor") return "author";
    if (key === "ruleKind") return "kind";
    if (key === "ruleWordCount") return "wordCount";
    if (key === "ruleLastChapter") return "lastChapter";
    if (key === "rulePubDate") return "date";
    if (key === "ruleDescription") return "desc";
    if (key === "ruleImage") return "image";
    if (key === "ruleLink") return "link";
    if (key === "ruleNextPage" || key === "ruleNextArticles") return "next";
    if (key === "ruleContent.content") return "content";
    if (key === "ruleContent.nextContentUrl") return "nextContent";
    if (key === "ruleToc.nextTocUrl") return "nextToc";
    if (key === "ruleToc.chapterName") return "chapterName";
    if (key === "ruleToc.chapterUrl") return "chapterUrl";
    if (key === "ruleBookInfo.name") return "title";
    if (key === "ruleBookInfo.author") return "author";
    if (key === "ruleBookInfo.kind") return "kind";
    if (key === "ruleBookInfo.intro") return "desc";
    if (key === "ruleBookInfo.coverUrl") return "image";
    if (key === "ruleBookInfo.tocUrl") return "tocUrl";
    var m = /^(ruleSearch|ruleExplore)\.(.+)$/.exec(key);
    if (m) {
      var sub = m[2];
      if (sub === "name") return "title";
      if (sub === "coverUrl") return "image";
      if (sub === "bookUrl") return "link";
      if (sub === "intro") return "desc";
      return sub;
    }
    var k = String(kind || "").toLowerCase();
    if (k === "list") return "list";
    if (k === "title" || k === "name" || k === "bookname") return "title";
    if (k === "author" || k === "writer") return "author";
    if (k === "kind" || k === "category" || k === "tag") return "kind";
    if (k === "wordcount" || k === "word") return "wordCount";
    if (k === "lastchapter" || k === "latestchapter") return "lastChapter";
    if (k === "date" || k === "pubdate" || k === "time") return "date";
    if (k === "desc" || k === "intro" || k === "description") return "desc";
    if (k === "image" || k === "cover" || k === "coverurl" || k === "img") return "image";
    if (k === "link" || k === "url" || k === "bookurl") return "link";
    if (k === "next" || k === "nextpage") return "next";
    if (k === "content" || k === "html" || k === "text") return "content";
    if (k === "chaptername") return "chapterName";
    if (k === "chapterurl") return "chapterUrl";
    return "";
  }
  function acPreFilter(el, role, isPage) {
    var tag = acTag(el);
    if (acSkipTag(el)) return false;
    if (role === "image") {
      if (tag === "img" || tag === "source") return true;
      return !!(el.getAttribute && (el.getAttribute("data-src") || el.getAttribute("data-original") || el.getAttribute("data-lazy-src") || el.getAttribute("data-srcset")));
    }
    if (role === "link" || role === "tocUrl" || role === "chapterUrl" || role === "next" || role === "nextContent" || role === "nextToc") {
      return tag === "a" && !!(el.getAttribute("href") || el.getAttribute("data-href") || el.getAttribute("data-url"));
    }
    var meta = acMetaText(el, 2);
    var text = acText(el);
    if (role === "title" || role === "chapterName" || role === "lastChapter") {
      if (/^h[1-6]$/.test(tag) || tag === "a" || tag === "strong" || tag === "b") return true;
      if (/title|name|chapter|book|last|new|subject|head|comic/i.test(meta)) return true;
      if (!isPage) return text.length >= 1 && text.length <= 140 && el.children.length <= 2;
      return false;
    }
    if (role === "author" || role === "kind" || role === "wordCount" || role === "date") {
      if (!text || text.length > 160) return false;
      if (role === "author" && (/作者|作\s*者|著者|author|writer/i.test(text) || /author|writer|zuozhe|\baut\b/i.test(meta))) return true;
      if (role === "kind" && (/类别|类型|分类|题材|标签|genre|category|kind|type/i.test(text) || /kind|category|\bcat\b|tag|type|genre/i.test(meta))) return true;
      if (role === "wordCount" && (/字数|总字数|word|count/i.test(text) || /word|count|size|num/i.test(meta))) return true;
      if (role === "date" && (tag === "time" || (el.hasAttribute && el.hasAttribute("datetime")) || /\d{4}[-/年.]\d{1,2}[-/月.]\d{1,2}/.test(text) || /time|date|update|pub|riqi|creat|publish/i.test(meta))) return true;
      if (!isPage) return (tag === "p" || tag === "span" || tag === "div" || tag === "em" || tag === "i") && text.length <= 80 && el.children.length <= 2;
      return false;
    }
    if (role === "desc") {
      if (text.length < 12) return false;
      if (AC_BAD_REGION.test(meta)) return false;
      if (/(^|[\s_-])(header|controls|meta|info|toolbar|bar)([\s_-]|$)/i.test(acOwnMeta(el))) return false;
      if (el.querySelector && el.querySelector("h1,h2,h3,h4") && !/desc|intro|excerpt|summary|book_desc|jj_con|bookintro/i.test(meta)) return false;
      return /^(p|div|section|article|dd|td|blockquote)$/.test(tag);
    }
    return true;
  }
  function acCollectElements(item, role, isPage) {
    var out = [], max = isPage ? 700 : 350;
    function add(el) {
      if (!el || el.nodeType !== 1 || out.length >= max) return;
      if (el.id === SY_STYLE_ID || el.id === "__sy_style") return;
      if (acPreFilter(el, role, isPage)) out.push(el);
    }
    if (!isPage && item && item.nodeType === 1) add(item);
    var base = isPage ? item : item;
    if (!base || !base.querySelectorAll) return out;
    var all = [];
    try { all = Array.from(base.querySelectorAll("*")); } catch (e) { all = []; }
    for (var i = 0; i < all.length && out.length < max; i++) {
      if (out.length >= max) break;
      add(all[i]);
    }
    return out;
  }
  function acRelSelector(item, el) {
    if (!item || !el) return "";
    if (el === item) return seg(item);
    var chain = [], cur = el;
    while (cur && cur !== item && cur.nodeType === 1 && chain.length < 12) {
      chain.unshift(cur);
      cur = cur.parentElement;
    }
    if (!chain.length) return "";
    var best = "", bestScore = -1e9;
    for (var i = 0; i < chain.length; i++) {
      var part = chain.slice(i);
      var base = part.map(function (n) { return seg(n); });
      var sel = base.join(" > ");
      var leaf = part[part.length - 1];
      var variants = [sel];
      var nth = acSegWithNth(leaf, true);
      if (nth !== base[base.length - 1]) {
        var p2 = base.slice(0, -1);
        p2.push(nth);
        variants.push(p2.join(" > "));
      }
      for (var v = 0; v < variants.length; v++) {
        var cand = variants[v];
        var nodes = acQsa(item, cand);
        if (!nodes.length) continue;
        var idx = -1;
        for (var z = 0; z < nodes.length; z++) if (nodes[z] === el) { idx = z; break; }
        if (idx < 0) continue;
        var score = (nodes.length === 1 ? 100 : (idx === 0 ? 40 : -100)) - cand.length + (chain.length - i) * 2;
        if (score > bestScore) { bestScore = score; best = cand; }
      }
    }
    return best;
  }
  function acNodesIn(item, sel, preferSelf) {
    if (!sel || !item) return [];
    var nodes = acQsa(item, sel);
    if (preferSelf && acMatches(item, sel)) return [item];
    if (!nodes.length && acMatches(item, sel)) return [item];
    return nodes;
  }
  function acSampleItems(items, max) {
    if (!items || !items.length) return [];
    if (items.length <= max) return items.slice();
    var out = [], seen = new Set();
    for (var i = 0; i < max; i++) {
      var idx = Math.floor(i * (items.length - 1) / (max - 1));
      if (!seen.has(idx)) { seen.add(idx); out.push(items[idx]); }
    }
    return out;
  }
  function acOwnText(node) {
    var arr = [];
    var kids = node.childNodes || [];
    for (var i = 0; i < kids.length; i++) if (kids[i].nodeType === 3) arr.push(String(kids[i].nodeValue || ""));
    return arr.join("").replace(/\s+/g, " ").trim();
  }
  function acOwnTextGood(node, full) {
    var own = acOwnText(node);
    if (!own) return "";
    if (own === full) return "";
    if (own.length < 1) return "";
    var extra = full.length - own.length;
    if (extra > 12) return "";
    if (own.length < full.length * 0.4) return "";
    return own;
  }
  function acNodeValue(node, role, method, attr) {
    if (!node || node.nodeType !== 1) return "";
    if (role === "image") {
      var raw = node.getAttribute(attr) || "";
      if (!raw) return "";
      if (attr === "srcset" || attr === "data-srcset") raw = String(raw).split(",")[0].trim().split(/\s+/)[0];
      return acAbs(unwrapImageUrl(raw));
    }
    if (role === "link" || role === "tocUrl" || role === "chapterUrl" || role === "next" || role === "nextContent" || role === "nextToc") {
      var href = node.getAttribute("href") || node.getAttribute("data-href") || node.getAttribute("data-url") || "";
      if (!href || /^(?:javascript:|#)/i.test(href)) return "";
      return acAbs(href);
    }
    if (role === "date" && attr === "datetime") return String(node.getAttribute("datetime") || "").trim();
    if (method === "text" && String(attr).toLowerCase() === "owntext") return acOwnText(node);
    return acText(node);
  }
  function acValueText(text) {
    return String(text == null ? "" : text).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }
  function acLinkText(el) {
    var t = 0;
    try {
      var as = el.querySelectorAll("a");
      for (var i = 0; i < as.length; i++) t += acText(as[i]).length;
    } catch (e) {}
    return t;
  }
  function acEvalSelector(sel, entry, role, method, attr, items, pageScope, root) {
    var hits = 0, non = 0, totalNodes = 0, linkRatioSum = 0, first = "", firstText = "", firstRaw = "";
    var unique = new Set(), values = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var nodes = pageScope ? acQsa(root, sel) : acNodesIn(item, sel, entry.self);
      if (!nodes.length) continue;
      hits++;
      totalNodes += nodes.length;
      var node = nodes[0];
      var val = acNodeValue(node, role, method, attr);
      if (val) {
        non++;
        values.push(val);
        if (!first) { first = val; firstRaw = node.getAttribute ? (node.getAttribute(attr) || node.textContent || "") : ""; }
        unique.add(val);
      }
      if (!firstText) {
        firstText = acText(node).slice(0, 160);
        var txtLen = acText(node).length;
        linkRatioSum += txtLen ? acLinkText(node) / txtLen : 0;
      }
    }
    var avgMatches = hits ? totalNodes / hits : 0;
    var cov = items.length ? non / items.length : 0;
    return {
      sel: sel, hits: hits, nonEmpty: non, coverage: cov, values: values,
      uniqueRatio: values.length ? unique.size / values.length : 0,
      first: first, firstRaw: firstRaw, firstText: firstText, avgMatches: avgMatches,
      linkRatio: hits ? linkRatioSum / hits : 0,
      rule: "", method: method, attr: attr
    };
  }
  function acRoleScore(role, entry, el, m) {
    var isPage = !!(entry && entry.pageScope);
    var tag = acTag(el);
    var meta = acMetaText(el, 4);
    var first = m.first || "";
    var text = m.firstText || "";
    var score = m.coverage * 45 + (m.nonEmpty >= 1 ? 5 : 0) + Math.min(10, Math.log(m.nonEmpty + 1) / Math.LN2 * 3);
    if (m.avgMatches > 1.2) score -= (m.avgMatches - 1) * 8;
    if (AC_BAD_REGION.test(meta)) score -= 45;
    if (role === "title" || role === "chapterName") {
      if (/^h[1-6]$/.test(tag)) score += 18;
      else if (tag === "a") score += 6;
      if (/title|name|bookname|subject|head|comic/i.test(meta)) score += 20;
      if (el.querySelector && el.querySelector("h1,h2,h3,h4,h5,h6,[class*='title'],[class*='name']")) score -= 18;
      if (/desc|intro|excerpt|summary|abstract|comment|review|pinglun|author|writer|kind|tag|time|date|count/i.test(meta)) score -= 28;
      if (/book_?inf|bookinfo|book-?info|book-detail|detail|comic-info|comic-header|article-header|sjxx|info-box|book_cov|sj_box/i.test(meta)) score += 22;
      if (isPage && /onefourbox|listbook-info|listbook-cove|list_dbe|recommend|related|hot|rank/i.test(meta)) score -= 22;
      if (first && AC_TITLE_BLACK.test(first)) score -= 60;
      if (first.length > 80) score -= 25;
      if (first.length < 2) score -= 15;
      if (/^[<>»›→←]/.test(first)) score -= 10;
      if (role === "chapterName") {
        if (/上一章|下一章|目录|更多章节|倒序|正序|全部章节|简介|书评|评论/.test(first)) score -= 60;
        if (first.length > 100) score -= 15;
      } else if (m.nonEmpty >= 3) {
        if (m.uniqueRatio >= 0.8) score += 12; else if (m.uniqueRatio < 0.5) score -= 30;
      }
    } else if (role === "author") {
      var authorSig = /作者|作\s*者|著者|author|writer/i.test(first) || /(?:^|[\s_-])(author|writer|zuozhe|aut)(?:[\s_-]|$)/i.test(meta);
      if (!authorSig) score -= 30;
      if (/作者|作\s*者|著者|author|writer/i.test(first)) score += 30;
      if (/author|writer|zuozhe|\baut\b/i.test(meta)) score += 28;
      if (/desc|intro|excerpt|summary|comment|review|content|text|title|name|kind|tag/i.test(meta)) score -= 28;
      if (first.length > 40) score -= 30;
      if (first.length < 2) score -= 10;
      if (/[:：]\s*$/.test(first)) score -= 20;
      if (el && el.previousElementSibling && /^H[1-6]$/.test(el.previousElementSibling.tagName)) score += 10;
      if (/^(p|span|em|i)$/i.test(tag)) score += 4;
    } else if (role === "kind") {
      var kindTextSig = /类别|类型|题材|分类\s*[:：]|标签\s*[:：]|genre|category/i.test(first);
      var kindMetaSig = /(?:^|[\s_-])(kind|category|cat|tag|type|genre)(?:[\s_-]|$)/i.test(meta);
      if (kindTextSig) score += 30;
      if (kindMetaSig) score += 28;
      if (!kindTextSig && !kindMetaSig) score -= 35;
      if (/desc|intro|excerpt|summary|comment|review|content|text|title|name|author/i.test(meta)) score -= 28;
      if (first.length > 20) score -= 25;
      if (first.length > 40) score -= 25;
    } else if (role === "wordCount") {
      var wcSig = /字数|总字数|word|count/i.test(first) || /(?:^|[\s_-])(word|count|size|num)(?:[\s_-]|$)/i.test(meta);
      if (!wcSig) score -= 35;
      if (/字数|总字数|word|count/i.test(first)) score += 32;
      if (/word|count|size|num/i.test(meta)) score += 24;
      if (/\d/.test(first) && /字|万|千/.test(first)) score += 15;
      if (/desc|intro|comment|review|content|text|title|name|author/i.test(meta)) score -= 28;
      if (first.length > 30) score -= 20;
    } else if (role === "date") {
      var dateSig = tag === "time" || (el.hasAttribute && el.hasAttribute("datetime")) || /\d{4}[-/年.]\d{1,2}[-/月.]\d{1,2}|\d{1,2}[-/月]\d{1,2}|刚刚|\d+\s*(?:分钟|小时|天)前/.test(first) || /(?:^|[\s_-])(time|date|update|pub|publish|riqi|creat)(?:[\s_-]|$)/i.test(meta);
      if (!dateSig) score -= 30;
      if (tag === "time") score += 20;
      if (el.hasAttribute && el.hasAttribute("datetime")) score += 15;
      if (/(?:^|[\s_-])(time|date|update|pub|publish|riqi|creat)(?:[\s_-]|$)/i.test(meta)) score += 24;
      if (/\d{4}[-/年.]\d{1,2}[-/月.]\d{1,2}|\d{1,2}[-/月]\d{1,2}|刚刚|\d+\s*(?:分钟|小时|天)前/.test(first)) score += 28;
      if (/^\d{4}$/.test(first)) { if (/desc|date|time|year/i.test(meta)) score += 12; else score -= 15; }
      if (/intro|excerpt|summary|comment|review|content|title|name|author/i.test(meta)) score -= 28;
      if (first.length > 30) score -= 15;
    } else if (role === "desc") {
      if (first.length >= 20) score += 10;
      if (first.length >= 40) score += 10;
      if (first.length >= 80) score += 10;
      if (first.length > 1200) score -= 20;
      if (/desc|intro|excerpt|summary|abstract|book_desc|jj_con|bookintro/i.test(meta)) score += 30;
      else if (/content|text|article|chapter|entry|post|read/i.test(meta)) score += 10;
      if (/comment|review|pinglun|reply|share|advert|banner|nav|footer|header|title|name|author|kind|date|time|tag/i.test(meta)) score -= 35;
      if (/^h[1-6]$/i.test(tag)) score -= 50;
      if (el.querySelector && el.querySelector("h1,h2,h3,h4,h5,h6")) score -= 40;
      if (/onebox|listbook-info|onefourbox|list_dbe/i.test(meta)) score -= 30;
      if (m.linkRatio > 0.5) score -= 30;
      if (m.linkRatio > 0.7) score -= 40;
      if (m.linkRatio < 0.1) score += 8;
      if (first.length < 20) score -= 20;
      if (/(?:类型|导演|主演|更新|状态|年份|作者|类别|总字数)[:：]/.test(first)) score -= 50;
      if (m.nonEmpty >= 3) {
        if (m.uniqueRatio >= 0.8) score += 8; else if (m.uniqueRatio < 0.5) score -= 20;
      }
    } else if (role === "image") {
      if (m.attr && /^data-(src|original|lazy-src|srcset)$/i.test(m.attr)) score += 10;
      else if (m.attr === "src") score += 2;
      if (tag === "img") score += 10;
      if (/thumb|cover|pic|photo|image|img|lazy|book-cover/i.test(meta)) score += 12;
      if (/icon|logo|avatar|qrcode|emoji|smile|spinner|placeholder|banner|advert|\bad\b/i.test(meta)) score -= 70;
      if (/book_cov|sjxx|sj_box|book_inf|bookinfo|book-?detail|comic-header|comic-info|detail-cover|cover-wrap/i.test(meta)) score += 28;
      if (/onefourbox|listbook-cove|list_dbe|hot|recommend|related/i.test(meta)) score -= 18;
      if (/cover|thumb|img|pic|book_cov|listbook-cove|gallery/i.test(meta)) score += 8;
      if (/\.(jpe?g|png|webp|gif|bmp|avif)(\?|#|$)/i.test(first)) score += 10;
      if (/placeholder|thumbnail\.png|loading|blank|spacer|1x1|pixel|base64|data:image/i.test(first)) score -= 60;
      if (m.nonEmpty >= 3) {
        if (m.uniqueRatio >= 0.8) score += 15; else if (m.uniqueRatio < 0.5) score -= 30;
      } else if (m.nonEmpty === 1 && m.hits >= 2) score -= 25;
      if (el && el.getAttribute) {
        var w = parseInt(el.getAttribute("width"), 10), h = parseInt(el.getAttribute("height"), 10);
        if ((w && w <= 32) || (h && h <= 32)) score -= 30;
      }
    } else if (role === "link" || role === "chapterUrl" || role === "tocUrl") {
      if (/^https?:\/\//i.test(first)) score += 5;
      if (AC_DETAIL_RE.test(first)) score += 28;
      if (/\/(?:book|books|novel|article|post|archives|chapter|read|video|movie|comic|manga|detail|info|story|play|watch|vod)\//i.test(first)) score += 12;
      if (/\d+\.html?/i.test(first)) score += 10;
      if (/category|tag|search|login|register|user|about|contact|privacy|top|rank|bookcase|shuku|sort|shelf/i.test(first)) score -= 35;
      if (AC_NAV_TEXT.test(text)) score -= 30;
      if (tag === "a") score += 5;
      if (/title|name|bookname|chapter|link|more/i.test(meta)) score += 15;
      if (/desc|intro|excerpt|comment|review|tag|category|nav|menu|footer|header|sidebar|icon/i.test(meta)) score -= 30;
      if (el && el.closest) {
        try { if (el.closest("h1,h2,h3,h4,h5,h6")) score += 12; } catch (e) {}
      }
      if (m.nonEmpty >= 3) {
        if (m.uniqueRatio >= 0.8) score += 15; else if (m.uniqueRatio < 0.5) score -= 25;
      }
      if (role === "tocUrl") {
        if (/目录|章节|全部章节|更多章节|catalog|toc/i.test(text)) score += 30;
        if (/(?:list|catalog|mulu|toc|chapter[-_]?list|showclist|index)/i.test(first)) score += 28;
        if (/cover|book_cov|book-cover/i.test(meta)) score += 18;
        if (/开始阅读|立即阅读|read/i.test(text)) score -= 15;
      }
      if (role === "chapterUrl" && /chapter|read|showclist/i.test(first)) score += 10;
    } else if (role === "lastChapter") {
      if (/last|latest|new|update|chapter/i.test(meta)) score += 20;
      if (/last|latest|new|update/i.test(meta)) score += 10;
      if (first.length > 80) score -= 30;
      if (AC_NAV_TEXT.test(first)) score -= 40;
      if (/desc|intro|comment|review|content|title|name|author/i.test(meta)) score -= 25;
      if (el && el.closest) {
        try { if (el.closest("a")) score += 8; } catch (e) {}
      }
      if (/第[0-9一二三四五六七八九十百千万零两]+[章节回卷]/.test(first)) score += 20;
    }
    return score;
  }
  function acVariantsFor(role, entry) {
    var el = entry.el;
    if (role === "image") {
      var attrs = [];
      for (var i = 0; i < AC_IMG_ATTRS.length; i++) {
        var a = AC_IMG_ATTRS[i];
        if (acTag(el) === "img" || (el.getAttribute && el.getAttribute(a))) {
          if (!attrs.some(function (x) { return x.attr === a; })) attrs.push({ method: "attr", attr: a });
        }
      }
      if (!attrs.length) attrs.push({ method: "attr", attr: "src" });
      return attrs;
    }
    if (role === "link" || role === "tocUrl" || role === "chapterUrl") return [{ method: "attr", attr: "href" }];
    if (role === "title" || role === "name" || role === "chapterName" || role === "lastChapter") {
      var full = acText(el);
      var own = acOwnTextGood(el, full);
      var arr = [{ method: "text", attr: "text" }];
      if (own) arr.push({ method: "text", attr: "ownText" });
      return arr;
    }
    return [{ method: "text", attr: "text" }];
  }
  function acSuffixFor(method, attr) {
    if (method === "text") return "@" + (attr || "text");
    if (method === "attr") return "@" + (attr || "href");
    return "";
  }
  function acFieldCandidates(key, kind, role, spec, mode) {
    var root = S.root || document;
    var pageScope = spec && spec.scope !== "item";
    var items = [], from = "";
    if (pageScope) {
      items = [root];
      from = "page";
    } else {
      var lr = currentListRule(key, mode);
      if (lr) {
        var curItems = ruleElements(root, lr);
        if (curItems.length) { items = curItems; from = "currentList"; }
      }
      if (!items.length) {
        var lists = acGetLists(root);
        if (lists.length) {
          var chosen = lists[0];
          if (key === "ruleToc.chapterName" || key === "ruleToc.chapterUrl") {
            var toc = lists.filter(function (x) { return /chapter|mulu|list|catalog/i.test(x.selector + " " + acMetaText(x.parent || x.nodes[0], 2)); });
            if (toc.length) chosen = toc[0];
          }
          items = chosen.nodes.slice();
          from = "inferred:" + chosen.selector;
        }
      }
      if (!items.length) return { candidates: [], note: "没有可用的列表条目：先设置列表规则，或让页面出现重复条目" };
    }
    var sourceItems = pageScope ? items : items.slice(0, Math.min(3, items.length));
    var selMap = new Map();
    for (var si = 0; si < sourceItems.length; si++) {
      var source = sourceItems[si];
      if (!source || !source.querySelectorAll) continue;
      var els = acCollectElements(source, role, pageScope);
      for (var ei = 0; ei < els.length && selMap.size < 260; ei++) {
        var el = els[ei];
        var sel = pageScope ? acChoosePageSelector(root, el) : acRelSelector(source, el);
        if (!sel) continue;
        var existing = selMap.get(sel);
        if (existing) {
          if (el === source) existing.self = true;
          continue;
        }
        selMap.set(sel, { sel: sel, el: el, self: el === source, sourceItem: source, pageScope: pageScope });
      }
    }
    var sample = pageScope ? [root] : acSampleItems(items, 40);
    var out = [], seenRule = {};
    selMap.forEach(function (entry) {
      var variants = acVariantsFor(role, entry);
      for (var vi = 0; vi < variants.length; vi++) {
        var v = variants[vi];
        var m = acEvalSelector(entry.sel, entry, role, v.method, v.attr, sample, pageScope, root);
        if (!m.nonEmpty) continue;
        if (role === "desc" && m.linkRatio > 0.6) continue;
        if (!pageScope && m.coverage < 0.35) continue;
        m.method = v.method;
        m.attr = v.attr;
        m.entry = entry;
        var score = acRoleScore(role, entry, entry.el, m);
        if (!pageScope && m.coverage < 0.6) score -= 30;
        if (score < 0) continue;
        var suffix = acSuffixFor(v.method, v.attr);
        var rule = "@css:" + entry.sel + suffix;
        if (role === "image" && v.method === "attr" && v.attr !== "src") {
          var hsrc = false;
          try { hsrc = !!(entry.el.getAttribute && entry.el.getAttribute("src")); } catch (e) {}
          if (hsrc) rule += "||" + entry.sel + "@src";
        }
        if (seenRule[rule]) continue;
        var ok = validateFieldRule(key, kind, rule);
        if (!ok.ok) continue;
        seenRule[rule] = 1;
        var reason = "列表范围：" + (from === "page" ? "当前页" : from === "currentList" ? "当前列表规则" : "自动推断条目") + " · 覆盖 " + Math.round(m.coverage * 100) + "%";
        if (!pageScope && m.nonEmpty >= 3 && m.uniqueRatio >= 0.8) reason += " · 值不重复";
        if (role === "image" && v.attr && (/^data-/.test(v.attr) || v.attr === "srcset")) reason += " · 懒加载属性 " + v.attr;
        out.push({ rule: rule, method: v.method, attr: v.attr, score: score, reason: reason, count: m.nonEmpty, first: m.first.slice(0, 200), el: entry.el });
      }
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return { candidates: out.slice(0, 12), note: from === "page" ? "基于当前页正文/详情结构" : (from === "currentList" ? "基于当前列表规则的条目标本" : "未设置列表规则，已自动推断重复条目：" + from.replace(/^inferred:/, "")) };
  }

  function acListCandidates(key, kind) {
    var root = S.root || document;
    var lists = acGetLists(root);
    var out = [], seen = {};
    for (var i = 0; i < lists.length && out.length < 12; i++) {
      var x = lists[i];
      var rule = x.rule;
      if (seen[rule]) continue;
      var ok = validateFieldRule(key, kind, rule);
      if (!ok.ok) continue;
      seen[rule] = 1;
      out.push({
        rule: rule, method: "element", attr: "", score: x.score,
        reason: x.reason, count: x.nodes.length, first: String(x.metrics.first || "").slice(0, 160), el: x.nodes[0]
      });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return {
      candidates: out.slice(0, 10),
      note: lists.length ? "已扫描页面重复结构 " + lists.length + " 组" : "未发现足够的重复条目（需要至少 2 个同结构兄弟）"
    };
  }

  function acExtractLabel(a) {
    var t = acText(a);
    if (t) return t;
    return String(a.getAttribute("title") || a.getAttribute("aria-label") || a.getAttribute("rel") || "").replace(/\s+/g, " ").trim();
  }
  function acLooksNextHref(href, cur) {
    if (!href) return false;
    var pats = [/[?&](?:page|paged|pageno|pg|p)=(\d+)/i, /\/page\/(\d+)/i, /\/p\/(\d+)/i, /_(\d+)\.html?/i];
    for (var i = 0; i < pats.length; i++) {
      var mh = pats[i].exec(href);
      if (!mh) continue;
      var hn = parseInt(mh[1], 10);
      var mc = pats[i].exec(cur || "");
      if (mc && parseInt(mc[1], 10) + 1 === hn) return true;
      if (!mc && hn === 2) return true;
    }
    if (/_2\.html?/i.test(href) && !/_\d+\.html?/i.test(cur || "")) return true;
    return false;
  }
  function acNextRaw(role) {
    var root = S.root || document;
    var anchors = acQsa(root, "a[href]");
    var cur = String(S.url || (typeof location !== "undefined" ? location.href : ""));
    var scored = [];
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      var raw = a.getAttribute("href") || "";
      if (!raw || /^(?:javascript:|#|mailto:|tel:)/i.test(raw)) continue;
      var href = acAbs(raw);
      if (!href || href === cur) continue;
      var label = acExtractLabel(a);
      var meta = acMetaText(a, 4);
      var rel = String(a.getAttribute("rel") || "").toLowerCase();
      var score = 0, bits = [];
      if (rel.indexOf("next") >= 0) { score += 120; bits.push("rel=next"); }
      if (/next/i.test(meta)) { score += 80; bits.push("next 语义"); }
      if (AC_NEXT_TEXT.test(label)) { score += 100; bits.push("文本「" + label.slice(0, 20) + "」"); }
      if (AC_PREV_TEXT.test(label) || /prev/i.test(meta)) score -= 150;
      if (AC_NAV_TEXT.test(label)) score -= 80;
      if (AC_PAGER_META.test(meta)) { score += 25; bits.push("翻页区"); }
      if (/(^|[\s_-])(nav|menu|header|footer|sidebar|breadcrumb|topbar|toolbar)([\s_-]|$)/i.test(meta)) score -= 120;
      if (acLooksNextHref(href, cur)) { score += 50; bits.push("页码递增"); }
      if (role === "nextContent" || role === "nextToc") {
        if (/下一章|下章|下一节|下一話|下一话|下一回|下一頁|下一则/.test(label)) { score += 30; bits.push("章节后继"); }
        if (/下一页|下页/.test(label)) score -= 15;
      } else if (/下一页|下页|next\s*page/i.test(label)) {
        score += 20;
      }
      if (!label) score -= 10;
      if (score <= 0) continue;
      scored.push({ a: a, href: href, label: label, score: score, bits: bits, meta: meta });
    }
    scored.sort(function (x, y) { return y.score - x.score; });
    return scored;
  }
  function acNextCandidates(role, key, kind) {
    var root = S.root || document;
    var raw = acNextRaw(role);
    var out = [], seen = {};
    for (var i = 0; i < raw.length && i < 30; i++) {
      var x = raw[i];
      var sel = acChoosePageSelector(root, x.a);
      if (!sel) continue;
      var rule = "@css:" + sel + "@href";
      if (seen[rule]) continue;
      var ok = validateFieldRule(key, kind, rule);
      if (!ok.ok) continue;
      seen[rule] = 1;
      var reason = "翻页链接 · " + (x.bits.join(" · ") || "下一页候选");
      out.push({ rule: rule, method: "attr", attr: "href", score: x.score, reason: reason, count: 1, first: x.href, el: x.a });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return { candidates: out.slice(0, 8), note: raw.length ? "找到 " + raw.length + " 个疑似翻页链接" : "未找到明确的下一页/下一章链接" };
  }

  function acContentImageCount(el) {
    var nodes = acQsa(el, "img,[data-src],[data-original],[data-lazy-src],[data-srcset]");
    var seen = new Set(), n = 0;
    for (var i = 0; i < nodes.length; i++) {
      var x = nodes[i];
      if (seen.has(x)) continue;
      seen.add(x);
      var meta = acMetaText(x, 3);
      if (/icon|logo|avatar|qrcode|emoji|smile|spinner|placeholder|1x1|pixel|banner|advert|modown-ad/i.test(meta)) continue;
      var tag = acTag(x);
      var has = tag === "img";
      if (!has) {
        for (var a = 0; a < AC_IMG_ATTRS.length; a++) if (x.getAttribute && x.getAttribute(AC_IMG_ATTRS[a])) { has = true; break; }
      }
      if (has) n++;
    }
    return n;
  }
  function acDepth(el, root) {
    var d = 0, p = el;
    while (p && p !== root && p.nodeType === 1) { d++; p = p.parentElement; }
    return d;
  }
  function acContentScan(root) {
    var all = acQsa(root, "*");
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var tag = acTag(el);
      if (/^(script|style|noscript|head|meta|link|title|svg|canvas|template|nav|footer|header|aside|form|button|select|option|textarea|html|body)$/i.test(tag)) continue;
      if (el.id === SY_STYLE_ID || el.id === "__sy_style") continue;
      var meta = acMetaText(el, 2);
      if (AC_BAD_REGION.test(meta)) continue;
      var text = acText(el);
      var imgCount = acContentImageCount(el);
      if (text.length < 40 && imgCount < 2) continue;
      var childCount = 0;
      try { childCount = el.querySelectorAll("*").length; } catch (e) {}
      var pCount = 0;
      try { pCount = el.querySelectorAll("p").length; } catch (e) {}
      var linkRatio = text.length ? Math.min(1, acLinkText(el) / text.length) : 0;
      var depth = acDepth(el, root);
      var ownMeta = acOwnMeta(el);
      var parentMeta = el.parentElement ? acOwnMeta(el.parentElement) : "";
      var SPECIFIC_RE = /article-content|article_content|entry-content|post-content|textarticle|chapter-content|read-content|content-text|article-body|novel-content/i;
      var textScore = Math.min(text.length, 3000) / 25;
      textScore += Math.min(30, pCount * 3);
      textScore += (1 - linkRatio) * 30;
      if (SPECIFIC_RE.test(ownMeta)) textScore += 60;
      else if (/content|article|chapter|text|read|novel|story|entry|post|book_desc|jj_con/i.test(ownMeta)) textScore += 35;
      else if (/content|article|chapter|text|read|novel|story|entry|post|book_desc|jj_con/i.test(parentMeta)) textScore += 10;
      if (childCount > 350) textScore -= 20;
      if (text.length > 9000) textScore -= 20;
      if (linkRatio > 0.5) textScore -= 30;
      textScore += Math.min(12, depth * 0.8);
      var imgScore = 0;
      if (imgCount >= 2) {
        imgScore = Math.min(imgCount, 50) * 3 + Math.min(20, (1 - linkRatio) * 10);
        if (/gallery|images|pics|photos|album|figure|picture|post-content|article-content|entry-content|textarticle|content/i.test(ownMeta + " " + parentMeta)) imgScore += 20;
        if (text.length < imgCount * 60) imgScore += 20;
        if (text.length < 50) imgScore += 20;
        if (text.length > 1500) imgScore -= 20;
        imgScore += Math.min(8, depth * 0.5);
      }
      var specific = SPECIFIC_RE.test(ownMeta);
      out.push({ el: el, tag: tag, text: text, imgCount: imgCount, pCount: pCount, linkRatio: linkRatio, depth: depth, meta: meta, textScore: textScore, imgScore: imgScore, specific: specific, firstImg: imgCount ? acFirstImageUrl(el) : "" });
    }
    for (var wi = 0; wi < out.length; wi++) {
      for (var wj = 0; wj < out.length; wj++) {
        if (wi === wj) continue;
        var big = out[wi], spec = out[wj];
        if (!spec.specific || big.el === spec.el) continue;
        if (big.el.contains && big.el.contains(spec.el) && spec.text.length >= 80 && spec.text.length >= big.text.length * 0.2) {
          big.textScore -= 50;
          break;
        }
      }
    }
    var maxText = 0, maxImg = 0, bestTextScore = -1e9;
    for (var j = 0; j < out.length; j++) {
      if (out[j].text.length > 0 && out[j].textScore > bestTextScore) { bestTextScore = out[j].textScore; maxText = out[j].text.length; }
      if (out[j].imgCount > maxImg) maxImg = out[j].imgCount;
    }
    var imageDominant = S.ctype === "image" || (maxImg >= 2 && maxText < 700);
    return { entries: out, imageDominant: imageDominant, maxText: maxText, maxImg: maxImg };
  }
  function acContentCandidates(key, kind, role, mode) {
    var root = S.root || document;
    var scan = acContentScan(root);
    var out = [], seen = {};
    for (var i = 0; i < scan.entries.length; i++) {
      var x = scan.entries[i];
      var sel = acChoosePageSelector(root, x.el);
      if (!sel) continue;
      var isKit = role === "kit:text";
      var textScore = x.textScore;
      if (scan.imageDominant && x.imgCount >= 2 && x.text.length < 600) textScore -= 15;
      if (x.text.length >= 30 && textScore > 5) {
        var ruleT = isKit ? "@css:" + sel : "@css:" + sel + "@html";
        if (!seen[ruleT]) {
          var okT = validateFieldRule(key, kind, ruleT);
          if (okT.ok) {
            seen[ruleT] = 1;
            var cntT = acQsa(root, sel).length || 1;
            out.push({
              rule: ruleT, method: isKit ? "element" : "html", attr: isKit ? "" : "html",
              score: textScore, reason: "文本密度 · " + x.text.length + " 字 · " + x.pCount + " 段 · 链接占比 " + Math.round(x.linkRatio * 100) + "%",
              count: cntT, first: x.text.slice(0, 160), el: x.el
            });
          }
        }
      }
      if (!isKit && x.imgCount >= 2 && x.imgScore > 0) {
        var imgScore = x.imgScore + (scan.imageDominant ? 40 : 0);
        var ruleI = "@css:" + sel + "@html";
        if (!seen[ruleI]) {
          var okI = validateFieldRule(key, kind, ruleI);
          if (okI.ok) {
            seen[ruleI] = 1;
            out.push({
              rule: ruleI, method: isKit ? "element" : "html", attr: isKit ? "" : "html",
              score: imgScore, reason: "图片容器 · " + x.imgCount + " 张图" + (x.text.length < 50 ? " · 纯图区域" : " · 文本 " + x.text.length + " 字"),
              count: x.imgCount, first: x.firstImg || x.text.slice(0, 160), el: x.el
            });
          }
        }
        if (!isKit && x.imgCount >= 2) {
          var ruleImg = "@css:" + sel + " img@html";
          if (!seen[ruleImg]) {
            var okImg = validateFieldRule(key, kind, ruleImg);
            if (okImg.ok) {
              seen[ruleImg] = 1;
              out.push({
                rule: ruleImg, method: "html", attr: "html", score: imgScore - 8,
                reason: "图片规则 · 取容器内 " + x.imgCount + " 张图", count: x.imgCount,
                first: x.firstImg || "", el: x.el
              });
            }
          }
        }
      }
    }
    out.sort(function (a, b) { return b.score - a.score; });
    var note = isKit ? "按文本密度与语义挑选文字容器" : (scan.imageDominant ? "页面以图片为主，已优先给出图片容器/图片规则" : "按文本密度与语义挑选正文区域");
    return { candidates: out.slice(0, 12), note: note };
  }

  function acPagerContainerFor(a, root) {
    var p = a ? a.parentElement : null, best = null;
    var steps = 0;
    while (p && p !== root && steps < 5) {
      var meta = acMetaText(p, 0);
      if (AC_PAGER_META.test(meta)) return p;
      if (!best) best = p;
      p = p.parentElement;
      steps++;
    }
    return best || a;
  }
  function acKitPageCandidates(key, kind) {
    var root = S.root || document;
    var raw = acNextRaw("next");
    var out = [], seen = {};
    for (var i = 0; i < raw.length && i < 12; i++) {
      var x = raw[i];
      var box = acPagerContainerFor(x.a, root);
      var boxSel = acChoosePageSelector(root, box);
      if (boxSel) {
        var r1 = "@css:" + boxSel;
        if (!seen[r1]) {
          var ok1 = validateFieldRule(key, kind, r1);
          if (ok1.ok) {
            seen[r1] = 1;
            var links = acQsa(box, "a[href]").length;
            out.push({
              rule: r1, method: "element", attr: "", score: x.score + 30,
              reason: "翻页容器 · " + (AC_PAGER_META.test(acMetaText(box, 0)) ? "分页语义 · " : "") + "含 " + links + " 个链接",
              count: 1, first: x.href, el: box
            });
          }
        }
      }
      var aSel = acChoosePageSelector(root, x.a);
      if (aSel) {
        var r2 = "@css:" + aSel;
        if (!seen[r2]) {
          var ok2 = validateFieldRule(key, kind, r2);
          if (ok2.ok) {
            seen[r2] = 1;
            out.push({
              rule: r2, method: "element", attr: "", score: x.score - 5,
              reason: "单个翻页链接 · " + x.label.slice(0, 20), count: 1, first: x.href, el: x.a
            });
          }
        }
      }
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return { candidates: out.slice(0, 8), note: raw.length ? "已从翻页链接定位容器" : "未找到翻页链接" };
  }
  function acFirstLinkOf(node) {
    var a = acTag(node) === "a" ? node : (node.querySelector ? node.querySelector("a[href]") : null);
    if (!a) return { text: "", href: "" };
    return { text: acText(a), href: acAbs(a.getAttribute("href") || "") };
  }
  function acKitLinkGroupCandidates(key, kind, role) {
    var root = S.root || document;
    var lists = acGetLists(root);
    var out = [], seen = {};
    for (var i = 0; i < lists.length && out.length < 10; i++) {
      var x = lists[i];
      if (x.metrics.covLink < 0.5 || x.nodes.length < 2) continue;
      var sampleN = Math.min(x.nodes.length, 30);
      var match = 0, firstLink = "", firstText = "", lineHit = 0;
      for (var j = 0; j < sampleN; j++) {
        var info = acFirstLinkOf(x.nodes[j]);
        var href = info.href || "";
        var text = info.text || "";
        if (!firstLink) firstLink = href;
        if (!firstText) firstText = text;
        if (role === "kit:ep") {
          if (/第\s*\d+\s*[集话話回期章]/.test(text) || /(?:episode|play|video|chapter)/i.test(href)) match++;
        } else if (role === "kit:jump") {
          if (/立即播放|在线播放|点击播放|开始播放|播放|观看|正片/.test(text) || /\/(?:play|watch|video|vod|bofang|movie)\b/i.test(href)) match++;
        } else if (role === "kit:line") {
          if (/线路|資源|资源|切换|播放源|备用|line|source|route/i.test(text + " " + href)) { match++; lineHit++; }
        }
      }
      if (role === "kit:line" && !lineHit) continue;
      var base = x.score * 0.55 + (match / sampleN) * 40;
      if (role === "kit:jump" && match === 0) base -= 20;
      if (role === "kit:ep" && match === 0) base -= 25;
      if (base <= 0) continue;
      var rule = "@css:" + x.selector;
      if (seen[rule]) continue;
      var ok = validateFieldRule(key, kind, rule);
      if (!ok.ok) continue;
      seen[rule] = 1;
      var reason = (role === "kit:ep" ? "选集链接组" : role === "kit:jump" ? "跳转/播放入口链接组" : "线路选择链接组") + " · 命中 " + x.nodes.length + " 项 · 特征 " + match + "/" + sampleN;
      out.push({ rule: rule, method: "element", attr: "", score: base, reason: reason, count: x.nodes.length, first: (firstText || firstLink).slice(0, 160), el: x.nodes[0] });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    var emptyNote = role === "kit:line" ? "未找到线路选择类链接组" : role === "kit:ep" ? "未找到选集链接组" : "未找到跳转/播放链接组";
    return { candidates: out.slice(0, 8), note: out.length ? "按链接组特征挑选" : emptyNote };
  }
  function acKitImageCandidates(key, kind) {
    var root = S.root || document;
    var lists = acGetLists(root);
    var out = [], seen = {};
    for (var i = 0; i < lists.length && out.length < 10; i++) {
      var x = lists[i];
      if (x.metrics.covImg < 0.5 || x.nodes.length < 2) continue;
      var rule = "@css:" + x.selector;
      if (seen[rule]) continue;
      var ok = validateFieldRule(key, kind, rule);
      if (!ok.ok) continue;
      seen[rule] = 1;
      out.push({
        rule: rule, method: "element", attr: "", score: x.score + 10,
        reason: "图片组 · 命中 " + x.nodes.length + " 项 · 图片覆盖 " + Math.round(x.metrics.covImg * 100) + "%",
        count: x.nodes.length, first: (x.firstImg || x.metrics.first || "").slice(0, 200), el: x.nodes[0]
      });
    }
    var scan = acContentScan(root);
    for (var j = 0; j < scan.entries.length; j++) {
      var e = scan.entries[j];
      if (e.imgCount < 2) continue;
      var sel = acChoosePageSelector(root, e.el);
      if (!sel) continue;
      var rule2 = "@css:" + sel;
      if (seen[rule2]) continue;
      var ok2 = validateFieldRule(key, kind, rule2);
      if (!ok2.ok) continue;
      seen[rule2] = 1;
      out.push({
        rule: rule2, method: "element", attr: "", score: e.imgScore + (scan.imageDominant ? 25 : 10),
        reason: "图片容器 · " + e.imgCount + " 张图", count: e.imgCount,
        first: (e.firstImg || e.text.slice(0, 160)), el: e.el
      });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return { candidates: out.slice(0, 10), note: out.length ? "按图片组/图片容器挑选" : "未找到成组图片（可能只有单图或脚本懒加载）" };
  }
  function acKitVideoCandidates(key, kind) {
    var root = S.root || document;
    var nodes = acQsa(root, "video,iframe,source");
    var out = [], seen = {};
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var src = String(el.getAttribute("src") || el.getAttribute("data-src") || "").trim();
      if (!src || /^about:blank$/i.test(src)) continue;
      var sel = acChoosePageSelector(root, el);
      if (!sel) continue;
      var rule = "@css:" + sel;
      if (seen[rule]) continue;
      var ok = validateFieldRule(key, kind, rule);
      if (!ok.ok) continue;
      seen[rule] = 1;
      var tagName = acTag(el);
      var isMedia = /\.(?:m3u8|mp4|m4v|webm|flv)(?:[?#]|$)/i.test(src);
      var isBlob = /^blob:/i.test(src);
      var score = 80 - i * 2;
      var reason = "视频/播放器元素 · " + tagName;
      if (tagName === "iframe" && !isMedia) { score = 70 - i * 2; reason = "播放页/iframe（真实地址在播放页里）"; }
      else if (tagName === "video" && isBlob) { score = 65 - i * 2; reason = "blob 视频（需用「抓真实地址」）"; }
      else if (isMedia) { reason = "视频直链 · " + tagName; }
      out.push({
        rule: rule, method: "element", attr: "", score: score,
        reason: reason, count: 1, first: acAbs(src).slice(0, 200), el: el
      });
    }
    return { candidates: out.slice(0, 6), note: out.length ? "找到视频/播放页元素；假链接请用「抓真实地址」" : "未找到可用的 video/iframe 地址" };
  }
  function acKitCandidates(key, kind, role, mode) {
    var sub = role.replace(/^kit:/, "");
    if (sub === "text") return acContentCandidates(key, kind, role, mode);
    if (sub === "image") return acKitImageCandidates(key, kind);
    if (sub === "page") return acKitPageCandidates(key, kind);
    if (sub === "ep" || sub === "jump" || sub === "line") return acKitLinkGroupCandidates(key, kind, role);
    if (sub === "video") return acKitVideoCandidates(key, kind);
    return { candidates: [], note: "该 kit 字段暂不支持自动候选" };
  }

  function acBuild(key, kind) {
    key = String(key || B.key || (B.pending && B.pending.key) || "");
    kind = String(kind || B.kind || (B.pending && B.pending.kind) || "");
    if (!key) return { key: key, kind: kind, mode: acMode(), candidates: [], note: "缺少字段 key" };
    var mode = acMode();
    var role = acFieldRole(key, kind);
    var spec = specFor(key, kind);
    var res;
    if (!S.root) res = { candidates: [], note: "页面尚未就绪" };
    else if (role === "list") res = acListCandidates(key, kind);
    else if (role === "next" || role === "nextContent" || role === "nextToc") res = acNextCandidates(role, key, kind);
    else if (role === "content") res = acContentCandidates(key, kind, role, mode);
    else if (/^kit:/.test(role)) res = acKitCandidates(key, kind, role, mode);
    else if (!role) res = { candidates: [], note: "该字段暂不支持自动候选" };
    else res = acFieldCandidates(key, kind, role, spec, mode);
    var cands = (res.candidates || []).filter(function (c) {
      var ok = validateFieldRule(key, kind, c.rule);
      return ok.ok && c.rule && c.rule.indexOf("@css:") === 0;
    }).map(function (c) {
      var score = Math.round(Number(c.score || 0) * 10) / 10;
      return {
        rule: c.rule, method: c.method || "", attr: c.attr || "", score: score,
        reason: c.reason || "", count: Number(c.count) || 0, first: String(c.first == null ? "" : c.first).slice(0, 200),
        el: c.el
      };
    });
    cands.sort(function (a, b) { return b.score - a.score; });
    var seen = {}, uniq = [];
    for (var i = 0; i < cands.length; i++) {
      if (seen[cands[i].rule]) continue;
      seen[cands[i].rule] = 1;
      uniq.push(cands[i]);
    }
    return { key: key, kind: kind, mode: mode, candidates: uniq.slice(0, 12), note: res.note || "" };
  }
  function acPublic(c) {
    return {
      rule: c.rule, method: c.method, attr: c.attr, score: c.score,
      reason: c.reason, count: c.count, first: c.first
    };
  }
  function syAutoCandidates(key, kind) {
    key = key || B.key || (B.pending && B.pending.key) || "";
    kind = kind || B.kind || (B.pending && B.pending.kind) || "";
    var built = acBuild(key, kind);
    acLastAuto = { key: built.key, kind: built.kind, mode: built.mode, items: built.candidates };
    if (!built.key) {
      return syJson({ ok: false, key: "", kind: built.kind || "", candidates: [], note: built.note || "缺少字段 key" });
    }
    return syJson({
      ok: true,
      key: built.key,
      kind: built.kind,
      candidates: built.candidates.map(acPublic),
      note: built.note || ""
    });
  }
  function syApplyAutoCandidate(key, kind, index) {
    key = key || B.key || (B.pending && B.pending.key) || "";
    kind = kind || B.kind || (B.pending && B.pending.kind) || "";
    var idx = parseInt(index, 10);
    if (!isFinite(idx) || idx < 0) idx = 0;
    var items = acLastAuto.items || [];
    if (!acLastAuto.key || acLastAuto.key !== key || acLastAuto.kind !== kind || !items.length) {
      var built = acBuild(key, kind);
      acLastAuto = { key: built.key, kind: built.kind, mode: built.mode, items: built.candidates };
      items = built.candidates;
    }
    var c = items[idx];
    if (!c) return syJson({ ok: false, note: "没有该候选序号：" + idx, candidates: items.length });
    var el = c.el;
    if (!el || el.nodeType !== 1) return syJson({ ok: false, note: "候选元素已失效，请重新生成" });
    var spec = specFor(key, kind);
    var mode = acLastAuto.mode || acMode();
    B.key = key;
    B.kind = kind;
    B.spec = spec;
    B.mode = mode;
    if (B.pending) {
      B.pending.key = key;
      B.pending.kind = kind;
      B.pending.mode = mode;
    }
    B.target = el;
    B.origin = B.origin || el;
    B.method = c.method || normalizeMethod(spec.default, spec);
    B.attr = c.attr || "";
    B.explicit = true;
    B.autoRule = c.rule;
    B.autoEl = el;
    try { syMarkTarget(); } catch (e) {}
    return syGetPickInfo();
  }



var api=window.__SY=window.__SY||{};
api.autoCandidates=syAutoCandidates; api.applyAutoCandidate=syApplyAutoCandidate;
})();
