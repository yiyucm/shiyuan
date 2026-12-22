/* [模块] 点选、规则与源码树 */
(function(){
var C=window.__SY_CORE; if(!C) return; var S=C.S, B=C.B;
var $ = function(id){ if(id === "url") return { value: S.url || "" }; return { value: "" }; };
  var RP_CLASSES = ["rp-hv", "rp-picked", "rp-hit", "rp-ins-hl", "picked", "ins-hl", "hit", "hv", "__sy_ins", "__sy_hv", "__sy_picked"];
  var DYNAMIC = /(^|[-_])(active|hover|selected|current|focus|open|loading|shown|is-|js-|css-|sc-|emotion-|post-id-|item-\d+|_\d{5,})/i;
  var HASHY = /[a-f0-9]{6,}/i;
  function isDynamic(s) {
    return DYNAMIC.test(String(s)) || HASHY.test(String(s));
  }
  function stableClasses(el) {
    const out = [];
    const raw = typeof el?.className === "string" ? el.className : el?.getAttribute?.("class") || "";
    for (const c of String(raw).split(/\s+/)) {
      if (!c || c.indexOf("__sy_") === 0 || !/^[a-zA-Z][\w-]*$/.test(c)) continue;
      if (isDynamic(c) || RP_CLASSES.includes(c)) continue;
      out.push(c);
    }
    return out;
  }
  function containsNode(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    if (typeof a.contains === "function") {
      try {
        return a.contains(b);
      } catch {
      }
    }
    let cur = b;
    while (cur) {
      if (cur === a) return true;
      cur = cur.parentElement;
    }
    return false;
  }
  function qsa(root, sel) {
    try {
      return Array.from(root.querySelectorAll(sel));
    } catch {
      return [];
    }
  }
  function seg(el) {
    if (!el || el.nodeType !== 1) return "";
    const tag = el.tagName.toLowerCase();
    const id = (el.id || "").trim();
    if (id && /^[a-zA-Z][\w-]*$/.test(id) && !isDynamic(id) && !/^\d+$/.test(id)) {
      return `${tag}#${id}`;
    }
    const cls = stableClasses(el);
    if (cls.length) return `${tag}.${cls.slice(0, 2).join(".")}`;
    return tag;
  }
  function collectionPath(root, el, stop) {
    const out = [];
    let cur = el;
    const parts = [];
    while (cur && cur.nodeType === 1 && cur !== stop && cur !== root) {
      parts.unshift(seg(cur));
      const sel = parts.join(" > ");
      out.push({ el: cur, sel, n: qsa(root, sel).length });
      cur = cur.parentElement;
    }
    return out.reverse();
  }
  function uniquePath(root, el, stop) {
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== stop && cur !== root) {
      const parent = cur.parentElement;
      let s = cur.tagName.toLowerCase();
      if (parent) {
        const same = Array.from(parent.children).filter((n) => n.tagName === cur.tagName);
        if (same.length > 1) s += `:nth-of-type(${same.indexOf(cur) + 1})`;
      }
      parts.unshift(s);
      const sel = parts.join(" > ");
      if (qsa(root, sel).length === 1) return sel;
      cur = parent;
    }
    return parts.join(" > ");
  }
  function xpathOf(el, stop) {
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== stop) {
      const parent = cur.parentElement;
      const same = parent ? Array.from(parent.children).filter((n) => n.tagName === cur.tagName) : [cur];
      let s = cur.tagName.toLowerCase();
      if (same.length > 1) s += `[${same.indexOf(cur) + 1}]`;
      parts.unshift(s);
      cur = parent;
    }
    return "//" + parts.join("/");
  }
  function defaultRule(el) {
    if (!el || el.nodeType !== 1) return "";
    const cls = stableClasses(el);
    let s = cls.length ? `class.${cls[0]}.0` : `tag.${el.tagName.toLowerCase()}.0`;
    if (el.id && /^[a-zA-Z][\w-]*$/.test(el.id)) s = `id.${el.id}.0`;
    return s + "@text";
  }
  function fingerprint(el) {
    if (!el || el.nodeType !== 1) return "";
    const kids = Array.from(el.children || []).slice(0, 6).map((k) => k.tagName.toLowerCase()).join(",");
    const cls = stableClasses(el).slice(0, 3).sort().join(".");
    const flags = ["img", "a", "h1", "h2", "h3", "time"].filter((t) => el.querySelector && el.querySelector(t)).join("");
    return `${el.tagName.toLowerCase()}|${kids}|${cls}|${flags}`;
  }
  function groupSel(root, el, stop, opts = {}) {
    if (!el || el.nodeType !== 1) return { sel: "", n: 0 };
    const max = opts.max || 300;
    const paths = collectionPath(root, el, stop);
    const near = paths.filter((p) => p.n >= 2 && p.n <= max);
    let pool = near.filter((p) => /[.#]/.test(p.sel));
    if (!pool.length) pool = near;
    if (!pool.length) return { sel: "", n: 0 };
    const segs = (p) => p.sel.split(" > ").length;
    const tight = pool.filter((p) => p.n <= 100);
    const use = tight.length ? tight : pool;
    use.sort((a, b) => segs(a) - segs(b) || a.n - b.n);
    const best = use[0];
    return { sel: best.sel, n: best.n };
  }
  function candidates(root, el, stop) {
    const paths = collectionPath(root, el, stop);
    const multi = paths.filter((p) => p.n >= 2);
    const best = multi.length ? multi[multi.length - 1] : paths[paths.length - 1] || { sel: seg(el), n: 1 };
    const uniq = uniquePath(root, el, stop);
    const scoreOf = (sel) => {
      let s = 0;
      if (/#[\w-]+/.test(sel)) s += 100;
      if (/\.[\w-]+/.test(sel)) s += 30;
      s -= (sel.split(">").length || 1) * 3;
      if (isDynamic(sel)) s -= 40;
      return s;
    };
    return [
      { kind: "CSS", label: "@css:", rule: "@css:" + best.sel, n: best.n, score: scoreOf(best.sel), sel: best.sel },
      { kind: "XPath", label: "//", rule: xpathOf(el, stop), n: 1, score: 20, sel: "" },
      { kind: "JSOUP Default", label: "Default", rule: defaultRule(el), n: 1, score: 10, sel: "" },
      { kind: "\u552F\u4E00\u5B9A\u4F4D", label: "unique", rule: "@css:" + uniq, n: qsa(root, uniq).length, score: 5, sel: uniq }
    ];
  }
  function inferList(root, samples, negatives = [], stop) {
    const pos = (samples || []).filter(Boolean);
    if (pos.length < 2) return null;
    const neg = new Set(negatives || []);
    let lca = pos[0];
    while (lca && !pos.every((p) => containsNode(lca, p))) lca = lca.parentElement;
    if (!lca || lca === root || lca === root.parentNode) lca = root;
    const groups = new Map();
    const walk = (node, depth) => {
      if (!node || node.nodeType !== 1 || depth > 8) return;
      if (RP_CLASSES.some((c) => String(node.className || "").split(/\s+/).includes(c))) return;
      const fp = fingerprint(node);
      if (fp) {
        if (!groups.has(fp)) groups.set(fp, []);
        groups.get(fp).push(node);
      }
      Array.from(node.children || []).forEach((c) => walk(c, depth + 1));
    };
    walk(lca, 0);
    let best = null;
    for (const [, nodes2] of groups) {
      if (nodes2.length < 2) continue;
      if (!pos.every((p) => nodes2.some((n) => n === p || containsNode(n, p)))) continue;
      if (nodes2.some((n) => neg.has(n))) continue;
      if (Array.from(neg).some((n) => nodes2.some((x) => containsNode(x, n)))) continue;
      if (!best || nodes2.length > best.nodes.length) best = { nodes: nodes2 };
    }
    if (!best) return null;
    const item = best.nodes[0];
    const parent = item.parentElement;
    const childSeg = seg(item);
    const full = parent && parent !== root && parent !== stop ? `${collectionPath(root, parent, stop).slice(-1)[0]?.sel || seg(parent)} > ${childSeg}` : childSeg;
    const nodes = qsa(root, full);
    const isItem = /^(li|article|tr|dd|dt|section)$/i.test(item.tagName) || /item|card|row|post/i.test(item.className || "");
    return {
      sel: full,
      n: nodes.length || best.nodes.length,
      nodes: nodes.length ? nodes : best.nodes,
      isItem,
      fp: fingerprint(item)
    };
  }
  var PLACEHOLDER_RE = /default|loading|blank|placeholder|1x1|data:image|base64|thumbnail|spinner|grey|gray|no-?image|pixel|holder/i;
  function unwrapImageUrl(u) {
    const s = String(u || "");
    const i = s.indexOf("/api/img?");
    if (i < 0) return s;
    try {
      const v = new URLSearchParams(s.slice(i + "/api/img?".length)).get("u");
      return v || s;
    } catch {
      return s;
    }
  }
  function lazyInfo(el) {
    const img = el?.tagName === "IMG" ? el : el?.querySelector ? el.querySelector("img") : null;
    if (!img) return null;
    const src = unwrapImageUrl(img.getAttribute("src") || "");
    const original = unwrapImageUrl(img.getAttribute("data-rp-placeholder-src") || src);
    const lifted = img.getAttribute("data-rp-lazy") === "1";
    const isPlaceholder2 = lifted || PLACEHOLDER_RE.test(original) || PLACEHOLDER_RE.test(src);
    const real = ["data-src", "data-original", "data-lazy-src", "data-srcset", "srcset"].find((a) => img.getAttribute(a));
    return { img, isPlaceholder: isPlaceholder2, real, cls: stableClasses(img) };
  }
  function absolutize2(value, base) {
    const v = String(value || "").trim();
    if (!v || /^(data:|mailto:|tel:|#|about:|blob:)/i.test(v)) return v;
    if (/^javascript\s*:/i.test(v)) return "";
    try {
      return new URL(v, base).href;
    } catch {
      return v;
    }
  }
  function findIn(el, selector) {
    if (!el || !el.querySelector) return null;
    return el.querySelector(selector);
  }
  function buildRule(field, ctype, ctx = {}) {
    const { el, sel = "" } = ctx;
    if (!el) return "";
    const tag = el.tagName.toLowerCase();
    const cls = stableClasses(el);
    const clsPart = cls.length ? "." + cls[0] : "";
    const short = tag + clsPart;
    switch (field) {
      case "categoryName": {
        const h = findIn(el, "h1,h2,h3,h4,[title]");
        const target = h || el;
        const t = target.tagName ? target.tagName.toLowerCase() : tag;
        const base = target.getAttribute && target.getAttribute("title") ? `${t}@title` : `${t}@text`;
        const txt = (target.textContent || "").trim();
        const clean = /共\s*\d+\s*篇/.test(txt) ? "##\u5171\\s*\\d+\\s*\u7BC7.*$##" : "";
        return base + clean;
      }
      case "categoryUrl": {
        const a = tag === "a" ? el : findIn(el, "a[href]");
        return a ? "a@href" : short + "@text";
      }
      case "list":
        return "@css:" + (sel || short);
      case "title": {
        const h = findIn(el, "h1,h2,h3,h4") || (el.tagName && /^H[1-6]$/.test(el.tagName) ? el : null);
        const target = h || el;
        const a = target.tagName === "A" ? target : findIn(target, "a[href]");
        const cand = a || target;
        const own = Array.from(cand.childNodes || []).filter((n) => n.nodeType === 3 && String(n.nodeValue || "").trim()).map((n) => n.nodeValue.trim()).join("");
        const badge = Array.from(cand.children || []).some((c) => String(c.textContent || "").trim().length <= 6);
        const cc = stableClasses(cand);
        const name = cand.tagName.toLowerCase() + (cc.length ? "." + cc[0] : "");
        return own && badge ? `${name}@ownText` : `${name}@text`;
      }
      case "desc":
        return "@css:" + (sel || short) + "@text";
      case "link": {
        const a = tag === "a" ? el : findIn(el, "a[href]");
        return a ? `a${stableClasses(a).length ? "." + stableClasses(a)[0] : ""}@href` : short + "@href";
      }
      case "image": {
        const li = lazyInfo(el);
        if (li) {
          const c = li.cls.length ? "." + li.cls[0] : "";
          if (li.isPlaceholder && li.real) return `img${c}@${li.real}||img${c}@src`;
          if (li.real) return `img${c}@${li.real}`;
        }
        return `img${clsPart}@src`;
      }
      case "pubDate": {
        const t = findIn(el, "time,[datetime]");
        return t ? "time@text" : `${short}@text`;
      }
      case "next": {
        const a = tag === "a" ? el : findIn(el, "a[href]");
        return a ? `a${stableClasses(a).length ? "." + stableClasses(a)[0] : ""}@href` : short + "@href";
      }
      case "video":
        return `@css:${sel || short} video@src||${sel || short} iframe@src`;
      case "content": {
        if (ctype === "image") {
          return `@js:(function(){var a=result.match(/data-src="([^"]+)"/g)||[];var o=[];for(var i=0;i<a.length;i++){o.push('<img src="'+a[i].slice(10,-1)+'">')};return o.join('\\n')})()`;
        }
        if (ctype === "video") return `@css:${sel || short} video@html||${sel || short} iframe@html`;
        return `@css:${sel || short}@html`;
      }
      default:
        return sel || short;
    }
  }
  function generateSort(nodes, baseUrl) {
    return (nodes || []).map((n) => {
      const a = n.tagName === "A" ? n : n.querySelector ? n.querySelector("a[href]") : null;
      if (!a) return null;
      const href = absolutize2(a.getAttribute("href"), baseUrl);
      if (!href) return null;
      const h = a.querySelector("h1,h2,h3,h4,[title]") || a;
      let name = h.getAttribute && h.getAttribute("title") || h.textContent || "";
      name = name.replace(/共\s*\d+\s*篇(文章|内容)?/g, "").replace(/\s+/g, " ").trim();
      return name ? `${name}::${href}` : null;
    }).filter(Boolean);
  }
  function guessSourceName(url) {
    try {
      const h = new URL(url).hostname.replace(/^www\./, "");
      const main = h.split(".")[0] || h;
      return main.charAt(0).toUpperCase() + main.slice(1);
    } catch {
      return "\u672A\u547D\u540D\u6E90";
    }
  }
  function ruleElements(root, rule) {
    for (const raw of String(rule || "").split("||")) {
      let expr = raw.replace(/##[\s\S]*$/, "").trim();
      if (!expr) continue;
      expr = expr.replace(/^@css:/i, "").replace(/^@XPath:/i, "");
      expr = expr.replace(/@[a-zA-Z][\w-]*\s*$/i, "").trim();
      if (!expr || /^(@js:|@json:|\$\.|<js>)/i.test(expr)) continue;
      const dm = /^(class|tag|id)\.([\w-]+)\.\d+$/i.exec(expr);
      if (dm) {
        expr = dm[1].toLowerCase() === "class" ? "." + dm[2] : dm[1].toLowerCase() === "id" ? "#" + dm[2] : dm[2];
      }
      if (expr.startsWith("/")) continue;
      const nodes = qsa(root, expr);
      if (nodes.length) return nodes;
    }
    return [];
  }
  function findItemRoot(root, el) {
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== root) {
      chain.push(cur);
      cur = cur.parentElement;
    }
    for (const node of chain) {
      const parent = node.parentElement;
      if (!parent || !parent.children) continue;
      const fp = fingerprint(node);
      if (!fp || !node.children || node.children.length === 0) continue;
      const sibs = Array.from(parent.children).filter((n) => n !== node && fingerprint(n) === fp);
      if (sibs.length >= 1) return node;
    }
    return null;
  }
  function relativeSelector(itemRoot, el) {
    if (!el || !itemRoot) return seg(el);
    const parts = [];
    let cur = el;
    const ceiling = itemRoot.parentElement;
    while (cur && cur.nodeType === 1 && cur !== itemRoot && cur !== ceiling && parts.length < 12) {
      let s = seg(cur);
      if (!/[.#]/.test(s) && cur.parentElement) {
        let same = 0, idx = 0;
        for (const ch of cur.parentElement.children) {
          if (ch.tagName === cur.tagName) { same++; if (ch === cur) idx = same; }
        }
        if (same > 1) s += ":nth-of-type(" + idx + ")";
      }
      parts.unshift(s);
      cur = cur.parentElement;
    }
    if (!parts.length) return seg(el);
    for (let i = parts.length - 1; i >= 0; i--) {
      const cand = parts.slice(i).join(" > ");
      const nodes = qsa(itemRoot, cand);
      if (nodes.length === 1 && nodes[0] === el) return cand;
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const cand = parts.slice(i).join(" > ");
      if (qsa(itemRoot, cand).includes(el)) return cand;
    }
    return parts.join(" > ");
  }
  function evalInScope(root, rule, baseUrl, opts = {}) {
    const { scope = "source", method = "text", listRule = "" } = opts;
    const out = { count: 0, items: 0, samples: [], all: [], scope, method, mode: "normal", note: "" };
    if (!root || !rule || !String(rule).trim()) return { ...out, note: "\u89C4\u5219\u4E3A\u7A7A" };
    if (method === "batch") {
      const lines = String(rule).split("\n").map((s) => s.trim()).filter((s) => s.includes("::"));
      return { ...out, count: lines.length, mode: "batch", samples: lines.slice(0, 3), all: lines.slice(0, 1e3) };
    }
    if (scope === "value" || method === "value") {
      const v = String(rule).trim();
      return { ...out, count: v ? 1 : 0, mode: "value", samples: v ? [v.slice(0, 160)] : [], all: v ? [v] : [] };
    }
    if (method === "element") {
      const els = ruleElements(root, rule);
      const elsDesc = els.slice(0, 1e3).map((n) => `<${n.tagName.toLowerCase()}>${String(n.className || "").trim() ? " ." + String(n.className).trim().split(/\s+/)[0] : ""}`);
      return {
        ...out,
        count: els.length,
        items: els.length,
        mode: "element",
        samples: elsDesc.slice(0, 3),
        all: elsDesc,
        note: els.length < 2 ? `\u53EA\u547D\u4E2D ${els.length} \u4E2A\u5143\u7D20\uFF0C\u5217\u8868\u89C4\u5219\u901A\u5E38\u5E94 \u22652` : ""
      };
    }
    if (scope !== "item") {
      const p = evalRule(root, rule, baseUrl);
      return { ...out, count: p.count, samples: p.samples, all: p.values || p.samples, note: p.note, mode: "normal" };
    }
    let items = listRule ? ruleElements(root, listRule) : [];
    let inferred = false;
    if (!items.length) {
      const anchor = ruleElements(root, rule)[0];
      const container = anchor ? findItemRoot(root, anchor) : null;
      if (container && container.parentElement) {
        const fp = fingerprint(container);
        items = Array.from(container.parentElement.children).filter((n) => fingerprint(n) === fp);
        inferred = true;
      }
    }
    if (!items.length) {
      const p = evalRule(root, rule, baseUrl);
      return {
        ...out,
        count: p.count,
        samples: p.samples,
        all: p.values || p.samples,
        mode: "item-no-list",
        note: "\u5C1A\u672A\u8BBE\u7F6E\u5217\u8868\u89C4\u5219\uFF0C\u4E14\u65E0\u6CD5\u4ECE DOM \u63A8\u65AD\u6761\u76EE\uFF0C\u6682\u6309\u6574\u9875\u8BD5\u8DD1\uFF08\u547D\u4E2D\u6570\u4E0D\u4EE3\u8868\u6761\u76EE\u5185\u7ED3\u679C\uFF09"
      };
    }
    let matched = 0;
    let maxPerItem = 0;
    let extraValue = "";
    let dupSame = false;
    const samples = [];
    const all = [];
    for (const item of items.slice(0, 200)) {
      const p = evalRule(item, rule, baseUrl);
      if (p.count > 0) {
        matched++;
        if (samples.length < 3 && p.samples.length) samples.push(p.samples[0]);
        for (const v of p.values || p.samples) {
          if (all.length < 1e3) all.push(v);
        }
        const uniq = [...new Set(p.samples.map((x) => String(x)))];
        if (p.count > 1 && uniq.length === 1) dupSame = true;
        if (p.count > maxPerItem) {
          maxPerItem = p.count;
          extraValue = uniq.length > 1 ? uniq[1] : "";
        }
      }
    }
    return {
      ...out,
      count: matched,
      items: items.length,
      samples,
      all,
      mode: "item",
      maxPerItem,
      extraValue,
      dupSame,
      note: (inferred ? "\u5217\u8868\u89C4\u5219\u672A\u8BBE\u7F6E\uFF0C\u6761\u76EE\u6309 DOM \u81EA\u52A8\u63A8\u65AD" : "") + (matched === 0 ? " \xB7 \u6761\u76EE\u5185\u672A\u547D\u4E2D\uFF1A\u9009\u62E9\u5668\u53EF\u80FD\u662F\u6574\u9875\u7EDD\u5BF9\u8DEF\u5F84" : "")
    };
  }
  function evalRule(root, rule, baseUrl) {
    const out = { count: 0, samples: [], values: [], note: "" };
    if (!rule || !root) return out;
    const chain = String(rule).split("||").map((s) => s.trim()).filter(Boolean);
    let picked = null;
    for (const part of chain) {
      const r = evalOne(root, part, baseUrl);
      if (r.count > 0) {
        picked = r;
        break;
      }
      if (!picked) picked = r;
    }
    return picked || out;
  }
  function evalOne(root, part, baseUrl) {
    const res = { count: 0, samples: [], values: [], note: "" };
    let expr = String(part).replace(/##[\s\S]*$/, "").trim();
    if (/^@js:|<@js:/i.test(expr) || /^\$\.|^@json:/i.test(expr)) {
      return { ...res, note: "JS / JSONPath \u89C4\u5219\u65E0\u6CD5\u5728 DOM \u9884\u89C8\u4E2D\u6267\u884C\uFF0C\u8BF7\u7528 App \u5185\u300C\u8C03\u8BD5\u300D\u590D\u6838" };
    }
    let selector = "";
    let attr2 = "text";
    let mode = "css";
    if (expr.startsWith("@css:")) {
      expr = expr.slice(5);
      const m = /@(text|html|href|src|title|content|ownText|textNodes|all|data-src|[\w-]+)\s*$/i.exec(expr);
      if (m) {
        attr2 = m[1];
        expr = expr.slice(0, m.index);
      }
      selector = expr.trim();
    } else if (/^@XPath:|^\/\//i.test(expr)) {
      mode = "xpath";
      selector = expr.replace(/^@XPath:/i, "");
      const m = /@(text|html|href|src|title|[\w-]+)\s*$/i.exec(selector);
      if (m) {
        attr2 = m[1];
        selector = selector.slice(0, m.index);
      }
    } else {
      const m = /^([^@\s]+)@([\w-]+)$/.exec(expr);
      if (m) {
        selector = m[1];
        attr2 = m[2];
      } else selector = expr;
    }
    if (!selector) return { ...res, note: "\u65E0\u6CD5\u89E3\u6790\u89C4\u5219" };
    let nodes = [];
    try {
      if (mode === "xpath") {
        const xr = (root.ownerDocument || root).evaluate(selector, root.nodeType === 9 ? root : root, null, 7, null);
        for (let i = 0; i < xr.snapshotLength; i++) nodes.push(xr.snapshotItem(i));
      } else {
        nodes = qsa(root, selector);
      }
    } catch (e) {
      return { ...res, note: "\u9009\u62E9\u5668\u65E0\u6CD5\u6267\u884C\uFF1A" + e.message };
    }
    if (!nodes.length && root.nodeType === 1 && /^[\w.#\[][^ >]*$/.test(selector) && typeof root.matches === "function") {
      try {
        if (root.matches(selector)) nodes = [root];
      } catch {
      }
    }
    const values = nodes.slice(0, 1e3).map((n) => {
      if (n.nodeType !== 1) return String(n.nodeValue || "").trim();
      let v = "";
      switch (attr2.toLowerCase()) {
        case "html":
          v = n.innerHTML || "";
          break;
        case "href":
          v = absolutize2(n.getAttribute("href"), baseUrl);
          break;
        case "src":
        case "data-src":
        case "data-original":
          v = absolutize2(unwrapImageUrl(n.getAttribute(attr2) || n.getAttribute("src")), baseUrl);
          break;
        case "title":
        case "content":
        case "value":
        case "alt":
          v = n.getAttribute(attr2) || "";
          break;
        case "owntext":
          v = Array.from(n.childNodes).filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join("");
          break;
        case "textnodes":
          v = n.textContent || "";
          break;
        case "all":
          v = n.outerHTML || "";
          break;
        default:
          v = (n.textContent || "").trim();
      }
      return String(v).replace(/\s+/g, " ").trim();
    }).filter(Boolean);
    return {
      count: values.length,
      samples: values.slice(0, 3).map((s) => s.slice(0, 160)),
      values,
      note: values.length ? "" : "\u672A\u547D\u4E2D\u4EFB\u4F55\u5143\u7D20\uFF1A\u68C0\u67E5\u9009\u62E9\u5668\u662F\u5426\u8FC7\u4E25\u3001\u9875\u9762\u662F\u5426\u7531 JS \u6E32\u67D3"
    };
  }

  var METHODS = {
    element: { name: "\u5143\u7D20\u96C6\u5408", label: "\u5143\u7D20\u96C6\u5408\uFF08\u4E0D\u5E26 @\u53D6\u503C\uFF09" },
    text: { name: "\u6587\u5B57", label: "\u6587\u5B57 @text / @ownText" },
    html: { name: "HTML", label: "HTML @html" },
    attr: { name: "\u5C5E\u6027", label: "\u5C5E\u6027 @href / @src" },
    value: { name: "\u76F4\u63A5\u503C", label: "\u76F4\u63A5\u503C\uFF08\u6587\u672C / URL / \u5E03\u5C14 / JS\uFF09" },
    batch: { name: "\u6279\u91CF\u5206\u7C7B", label: "\u6279\u91CF\u5206\u7C7B \u540D\u79F0::URL" }
  };
  var SCOPE_NAME = {
    source: "\u5217\u8868\u7EA7\uFF08\u6574\u9875\uFF09",
    item: "\u6761\u76EE\u7EA7\uFF08\u6BCF\u4E2A\u5361\u7247\u5185\uFF09",
    article: "\u6587\u7AE0\u7EA7\uFF08\u6253\u5F00\u94FE\u63A5\u540E\uFF09",
    value: "\u76F4\u63A5\u503C"
  };
  var SUFFIX_RE = /@([a-zA-Z][\w-]*)\s*$/;
  var stripClean = (s) => String(s || "").replace(/##[\s\S]*$/, "");
  var partsOf = (rule) => String(rule || "").split("||").map((s) => stripClean(s).trim()).filter(Boolean);
  function valueSuffix(rule) {
    const p = partsOf(rule)[0] || "";
    const m = SUFFIX_RE.exec(p);
    return m ? m[1].toLowerCase() : "";
  }
  function isElementRule(rule) {
    const s = String(partsOf(rule)[0] || "").replace(/^@css:/i, "").replace(/^@XPath:/i, "").trim();
    return !!s && !SUFFIX_RE.test(s) && !/::/.test(s) && !/^(@js:|@json:|\$\.)/i.test(s);
  }
  var hasOneSuffix = (rule, allowed) => partsOf(rule).some((p) => {
    const m = SUFFIX_RE.exec(p);
    return !!m && allowed.includes(m[1].toLowerCase());
  });
  var allSuffix = (rule, wanted) => {
    const ps = partsOf(rule);
    return !!ps.length && ps.every((p) => {
      const m = SUFFIX_RE.exec(p);
      return !!m && m[1].toLowerCase() === wanted;
    });
  };
  var isBatch = (rule) => {
    const lines = String(rule || "").split("\n").map((s) => s.trim()).filter(Boolean);
    return !!lines.length && lines.every((l) => l.includes("::"));
  };
  var ELEMENT_SPEC = {
    scope: "source",
    methods: ["element"],
    default: "element",
    attrs: [],
    level: "ERROR",
    check: isElementRule,
    message: "\u5217\u8868 / \u76EE\u5F55\u89C4\u5219\u53EA\u80FD\u662F\u300C\u6761\u76EE\u5143\u7D20\u300D\u9009\u62E9\u5668\uFF08\u5982 @css:div.post.grid\uFF09\uFF0C\u4E0D\u80FD\u5E26 @text / @html / @href / @class \u7B49\u53D6\u503C\u540E\u7F00\uFF0C\u4E5F\u4E0D\u80FD\u662F\u300C\u540D\u79F0::URL\u300D\u5206\u7C7B\u6587\u672C",
    hint: "\u547D\u4E2D\u6570\u5E94\u7B49\u4E8E\u9875\u9762\u4E0A\u7684\u5361\u7247 / \u6761\u76EE\u6570\u91CF\uFF08\u22652\uFF09"
  };
  var TEXT_SPEC = {
    scope: "item",
    methods: ["text", "attr"],
    default: "text",
    attrs: ["title", "content", "datetime", "alt"],
    level: "WARN",
    check: (r) => hasOneSuffix(r, ["text", "owntext", "textnodes", "title", "content", "alt", "datetime"]),
    message: "\u6587\u5B57\u7C7B\u5B57\u6BB5\u5E94\u5E26 @text / @ownText / @textNodes \u7B49\u53D6\u503C\u540E\u7F00\uFF0C\u7EAF\u9009\u62E9\u5668\u8BED\u4E49\u542B\u7CCA",
    hint: "\u6807\u9898\u542B\u77ED\u89D2\u6807\uFF08\u5982\u300C\u5728\u7EBF\u300D\uFF09\u65F6\u4F18\u5148 @ownText"
  };
  var DESC_SPEC = {
    ...TEXT_SPEC,
    methods: ["text", "html"],
    default: "text",
    check: (r) => hasOneSuffix(r, ["text", "owntext", "textnodes", "html", "title", "content"]),
    message: "\u63CF\u8FF0\u89C4\u5219\u5E94\u5E26 @text \u6216 @html \u53D6\u503C\u540E\u7F00\uFF0C\u4E0D\u80FD\u662F\u7EAF\u9009\u62E9\u5668"
  };
  var LINK_SPEC = {
    scope: "item",
    methods: ["attr"],
    default: "attr",
    attrs: ["href"],
    level: "ERROR",
    check: (r) => allSuffix(r, "href"),
    message: "\u94FE\u63A5\u89C4\u5219\u5FC5\u987B\u4EE5 @href \u7ED3\u5C3E\uFF08Legado \u7528\u5B83\u4F5C\u4E3A\u6761\u76EE\u552F\u4E00\u6807\u8BC6\uFF09\uFF0C\u4E0D\u80FD\u7528\u6587\u5B57 / HTML / @src",
    hint: "\u53EA\u5141\u8BB8\u300C\u5C5E\u6027 \xB7 href\u300D\u8FD9\u4E00\u79CD\u63D0\u53D6\u65B9\u5F0F"
  };
  var IMAGE_SPEC = {
    scope: "item",
    methods: ["attr"],
    default: "attr",
    attrs: ["data-src", "src", "data-original", "data-lazy-src", "srcset", "data-srcset", "alt"],
    level: "WARN",
    check: (r) => hasOneSuffix(r, ["src", "data-src", "data-original", "data-lazy-src", "srcset", "data-srcset"]),
    message: "\u56FE\u7247\u89C4\u5219\u5E94\u53D6 @src / @data-src \u7B49\u56FE\u7247\u5C5E\u6027",
    hint: "\u61D2\u52A0\u8F7D\u7AD9\u53EF\u53CC\u5199\u515C\u5E95\uFF1A@css:\u9009\u62E9\u5668@data-src||\u9009\u62E9\u5668@src\uFF08@css: \u53EA\u5199\u7B2C\u4E00\u6BB5\uFF09"
  };
  var NEXT_SPEC = {
    scope: "source",
    methods: ["attr", "value"],
    default: "attr",
    attrs: ["href"],
    level: "WARN",
    check: (r) => partsOf(r).some((p) => valueSuffix(p) === "href" || /^(PAGE\b|https?:\/\/|\{\{|<js>)/i.test(p)),
    message: "\u4E0B\u4E00\u9875\u89C4\u5219\u5E94\u53D6 @href\uFF0C\u6216\u586B PAGE / \u7EDD\u5BF9 URL / URL \u6A21\u677F",
    hint: "\u8BA2\u9605\u6E90\u5B98\u65B9\u5B57\u6BB5\u540D\u662F ruleNextPage\uFF08ruleNextArticles \u662F\u65E7\u6559\u7A0B\u7B14\u8BEF\uFF0C\u5BFC\u51FA\u4ECD\u53CC\u5199\u517C\u5BB9\uFF09"
  };
  var CONTENT_SPEC = {
    scope: "article",
    methods: ["html", "text"],
    default: "html",
    level: "WARN",
    check: (r) => partsOf(r).some((p) => hasOneSuffix(p, ["html", "text", "textnodes", "all"]) || /^(@js:|<js>)/i.test(p)),
    message: "\u6B63\u6587\u89C4\u5219\u5E94\u5E26 @html / @textNodes \u7B49\u53D6\u503C\u540E\u7F00"
  };
  var BATCH_SPEC = {
    scope: "source",
    methods: ["batch"],
    default: "batch",
    attrs: [],
    level: "ERROR",
    check: isBatch,
    message: "\u5206\u7C7B URL \u5FC5\u987B\u662F\u300C\u540D\u79F0::\u7F51\u5740\u300D\u591A\u884C\u683C\u5F0F\uFF08sortUrl / exploreUrl\uFF09",
    hint: "\u70B9\u4E00\u4E2A\u540C\u7C7B\u5143\u7D20\u5373\u53EF\u6279\u91CF\u751F\u6210\u6574\u7EC4\u5206\u7C7B"
  };
  var VALUE_SPEC = {
    scope: "value",
    methods: ["value"],
    default: "value",
    attrs: [],
    level: "WARN",
    check: (r) => !/^\s*(@css:|@XPath:)/i.test(String(r)),
    message: "\u5143\u6570\u636E / \u5F00\u5173\u5B57\u6BB5\u5E94\u586B\u76F4\u63A5\u503C\uFF0C\u4E0D\u662F\u63D0\u53D6\u89C4\u5219",
    hint: "\u6E90\u540D\u79F0\u3001\u6E90 URL\u3001Header\u3001JS\u3001\u5E03\u5C14\u503C\u90FD\u4E0D\u9700\u8981\u70B9\u7F51\u9875\u5143\u7D20"
  };
  var SEARCH_URL_SPEC = {
    scope: "value",
    methods: ["value"],
    default: "value",
    attrs: [],
    level: "ERROR",
    check: (r) => /{{\s*[^}]*key[^}]*\s*}}/i.test(String(r)) && !/^\s*(@css:|@XPath:)/i.test(String(r)),
    message: '\u641C\u7D22\u5730\u5740\u5FC5\u987B\u5305\u542B {{key}} \u5173\u952E\u5B57\u5360\u4F4D\u7B26\uFF1AGET \u5199\u300C\u7F51\u5740?searchkey={{key}}\u300D\uFF0CPOST \u5199\u300C\u7F51\u5740,{"method":"POST","body":"searchkey={{key}}"}\u300D',
    hint: "\u5728\u7F51\u9875\u91CC\u8F93\u5165\u5173\u952E\u8BCD\u3001\u70B9\u4E00\u6B21\u300C\u641C\u7D22\u300D\u6309\u94AE\u5373\u53EF\u81EA\u52A8\u6293\u53D6\u5E76\u5224\u578B"
  };
  var KIT_FIELDS = {
    "kit.text": { label: "\u6587\u5B57\u5BB9\u5668", kind: "content", hint: "\u70B9\u6B63\u6587\u6240\u5728\u90A3\u4E00\u5757\uFF0C\u53D6\u5176\u4E2D\u7684\u6BB5\u843D" },
    "kit.image": { label: "\u56FE\u7247", kind: "image", hint: "\u70B9\u4E00\u5F20\u56FE\u5373\u53EF\uFF0C\u6309\u540C\u7ED3\u6784\u53D6\u5168\u90E8" },
    "kit.video": { label: "\u89C6\u9891", kind: "video", hint: "\u70B9 video / iframe\uFF0C\u6216\u88C5\u4E86\u5B83\u7684\u5BB9\u5668" },
    "kit.ep": { label: "\u9009\u96C6", kind: "link", hint: "\u70B9\u4EFB\u610F\u4E00\u96C6\uFF0C\u6309\u540C\u6837\u7ED3\u6784\u53D6\u5168\u96C6" },
    "kit.jump": { label: "\u8DF3\u8F6C\u9875", kind: "link", hint: "\u5148\u5728\u5DE5\u5177\u91CC\u6253\u5F00\u4E00\u4E2A\u300C\u5185\u5BB9\u8BE6\u60C5\u9875\u300D(movie/xxx.html)\uFF0C\u518D\u70B9\u9875\u9762\u91CC\u7684\u300C\u7ACB\u5373\u64AD\u653E\u300D\u94FE\u63A5 \u2014\u2014 \u9996\u9875 / \u5206\u7C7B\u9875\u4E0A\u8FD9\u4E2A\u4F4D\u7F6E\u53EA\u6709\u5BFC\u822A\uFF0C\u70B9\u4E0D\u5230\u64AD\u653E\u5165\u53E3" },
    "kit.line": { label: "\u9009\u62E9\u7EBF\u8DEF", kind: "link", hint: "\u70B9\u6240\u9009\u7EBF\u8DEF\u91CC\u7684\u4E00\u4E2A\u94FE\u63A5\uFF0C\u8DF3\u8F6C\u548C\u9009\u96C6\u53EA\u8BA4\u8FD9\u6761\u7EBF\u8DEF" },
    "kit.page": { label: "\u7FFB\u9875\u533A", kind: "next", hint: "\u70B9\u9875\u7801\u90A3\u4E00\u6392\uFF08\u6216\u300C\u4E0B\u4E00\u9875\u300D\u6309\u94AE\uFF09\uFF0C\u9875\u6570\u81EA\u52A8\u8BA4\uFF0C\u70B9\u54EA\u4E00\u6761\u6BCF\u9875\u73B0\u8BA4" }
  };
  var KIT_SPEC = {
    scope: "source",
    methods: ["element", "attr"],
    default: "element",
    attrs: [],
    level: "WARN",
    check: (r) => {
      const s = String(r).trim();
      if (!/^@css:/i.test(s)) return false;
      const body = s.slice(5);
      const m = /^([^@]+)(@[a-zA-Z][\w-]*)?$/.exec(body);
      return !!m && m[1].trim().length > 0;
    },
    message: "\u53EA\u9700\u9009\u4E2D\u5143\u7D20\uFF08@css:\u9009\u62E9\u5668\uFF09\uFF0C\u6700\u591A\u5E26\u4E00\u4E2A @\u5C5E\u6027 \u53D6\u503C",
    hint: "\u9ED8\u8BA4\u6309\u300C\u5143\u7D20\u96C6\u5408\u300D\u751F\u6210\uFF0C\u5DE5\u5177\u81EA\u5DF1\u53D6\u5730\u5740\uFF1B\u5730\u5740\u5728\u5947\u602A\u5C5E\u6027\u91CC\u65F6\u6539\u300C\u5C5E\u6027\u300D\u624B\u52A8\u6307\u5B9A"
  };
  var KIT_SCOPE_ONLY = { ...KIT_SPEC, methods: ["element"] };
  var isKitKey = (k) => Object.prototype.hasOwnProperty.call(KIT_FIELDS, String(k || ""));
  var kitSub = (k) => String(k || "").replace(/^kit\./, "");
  var PERMISSIVE_SPEC = {
    scope: "source",
    methods: ["element", "text", "html", "attr", "value", "batch"],
    default: "value",
    attrs: [],
    check: () => true,
    level: "WARN"
  };
  var ITEM = (spec) => ({ ...spec, scope: "item" });
  var ARTICLE = (spec) => ({ ...spec, scope: "article" });
  var HEADER_SPEC = {
    scope: "source",
    methods: ["value"],
    default: "value",
    attrs: [],
    level: "WARN",
    check: (r) => {
      const s = String(r || "").trim();
      if (!s) return true;
      try {
        const o = JSON.parse(s);
        return !!o && typeof o === "object" && !Array.isArray(o);
      } catch {
        return false;
      }
    },
    message: '\u8BF7\u6C42\u5934\u5FC5\u987B\u662F\u5408\u6CD5\u7684 JSON \u5BF9\u8C61\u5B57\u7B26\u4E32\uFF0C\u4F8B\u5982 {"User-Agent":"Mozilla/5.0 \u2026"}',
    hint: "\u70B9\u300C\u8BF7\u6C42\u5934\u300D\u5B57\u6BB5\u4F1A\u6309\u672C\u6B21\u6293\u53D6\u5B9E\u9645\u4F7F\u7528\u7684\u8BF7\u6C42\u5934\u81EA\u52A8\u751F\u6210 JSON\uFF1B\u4E5F\u53EF\u4EE5\u624B\u5199"
  };
  var SPEC_BY_KEY = {
    ruleArticles: ELEMENT_SPEC,
    sortUrl: BATCH_SPEC,
    ruleNextPage: NEXT_SPEC,
    ruleNextArticles: NEXT_SPEC,
    ruleTitle: TEXT_SPEC,
    rulePubDate: { ...TEXT_SPEC, attrs: ["datetime", "content", "title"] },
    ruleDescription: DESC_SPEC,
    ruleImage: IMAGE_SPEC,
    ruleLink: LINK_SPEC,
    ruleContent: CONTENT_SPEC,
    searchUrl: SEARCH_URL_SPEC,
    exploreUrl: BATCH_SPEC
  };
  for (const sec of ["ruleSearch", "ruleExplore"]) {
    SPEC_BY_KEY[`${sec}.bookList`] = ELEMENT_SPEC;
    for (const k of ["name", "author", "kind", "wordCount", "lastChapter"]) {
      SPEC_BY_KEY[`${sec}.${k}`] = ITEM(TEXT_SPEC);
    }
    SPEC_BY_KEY[`${sec}.intro`] = ITEM(DESC_SPEC);
    SPEC_BY_KEY[`${sec}.coverUrl`] = ITEM(IMAGE_SPEC);
    SPEC_BY_KEY[`${sec}.bookUrl`] = ITEM(LINK_SPEC);
  }
  for (const k of ["name", "author", "kind", "lastChapter"]) {
    SPEC_BY_KEY[`ruleBookInfo.${k}`] = ARTICLE(TEXT_SPEC);
  }
  SPEC_BY_KEY["ruleBookInfo.intro"] = ARTICLE(DESC_SPEC);
  SPEC_BY_KEY["ruleBookInfo.coverUrl"] = ARTICLE(IMAGE_SPEC);
  SPEC_BY_KEY["ruleBookInfo.tocUrl"] = ARTICLE(LINK_SPEC);
  SPEC_BY_KEY["ruleToc.chapterList"] = ELEMENT_SPEC;
  SPEC_BY_KEY["ruleToc.chapterName"] = ITEM(TEXT_SPEC);
  SPEC_BY_KEY["ruleToc.chapterUrl"] = ITEM(LINK_SPEC);
  SPEC_BY_KEY["ruleToc.nextTocUrl"] = NEXT_SPEC;
  SPEC_BY_KEY["ruleContent.content"] = CONTENT_SPEC;
  SPEC_BY_KEY["ruleContent.nextContentUrl"] = ARTICLE(NEXT_SPEC);
  var VALUE_KEYS = new Set([
    "sourceName",
    "sourceUrl",
    "sourceIcon",
    "sourceGroup",
    "sourceComment",
    "loginUrl",
    "loginUi",
    "loginCheckJs",
    "coverDecodeJs",
    "header",
    "variableComment",
    "enableJs",
    "loadWithBaseUrl",
    "style",
    "injectJs",
    "contentWhitelist",
    "contentBlacklist",
    "urlRule",
    "articleStyle",
    "customOrder",
    "singleUrl",
    "enabled",
    "bookSourceName",
    "bookSourceUrl",
    "bookSourceGroup",
    "bookSourceComment",
    "bookSourceType",
    "bookUrlPattern",
    "lastUpdateTime",
    "respondTime",
    "weight",
    "ruleContent.imageDecode",
    "ruleContent.webJs"
  ]);
  var ROLE_SPEC = {
    list: ELEMENT_SPEC,
    title: TEXT_SPEC,
    link: LINK_SPEC,
    image: IMAGE_SPEC,
    date: TEXT_SPEC,
    desc: DESC_SPEC,
    next: NEXT_SPEC,
    content: CONTENT_SPEC,
    video: CONTENT_SPEC,
    category: BATCH_SPEC,
    text: VALUE_SPEC,
    url: VALUE_SPEC,
    name: VALUE_SPEC,
    header: VALUE_SPEC,
    js: VALUE_SPEC,
    bool: VALUE_SPEC,
    searchUrl: SEARCH_URL_SPEC,
    exploreUrl: BATCH_SPEC
  };
  var FIELD_SPEC = SPEC_BY_KEY;
  function specFor(key, kind) {
    const k = String(key || "");
    if (k === "kit.text" || k === "kit.page") return KIT_SCOPE_ONLY;
    if (isKitKey(k)) return KIT_SPEC;
    if (k === "header") return HEADER_SPEC;
    if (VALUE_KEYS.has(k)) return VALUE_SPEC;
    if (SPEC_BY_KEY[k]) return SPEC_BY_KEY[k];
    if (/^rule/i.test(k)) return ROLE_SPEC[kind] || PERMISSIVE_SPEC;
    return ROLE_SPEC[kind] || VALUE_SPEC;
  }
  var ALIAS = { smart: "element", peers: "batch" };
  function normalizeMethod(method, spec) {
    const m = ALIAS[method] || method;
    if (spec && Array.isArray(spec.methods) && spec.methods.includes(m)) return m;
    return spec ? spec.default : m || "value";
  }
  function effectiveMethod(method, spec) {
    const m = ALIAS[method] || method;
    if (B && B.explicit && ["element", "text", "html", "attr", "value", "batch"].includes(m)) return m;
    return normalizeMethod(m, spec);
  }
  function validateFieldRule(key, kind, rule) {
    const spec = specFor(key, kind);
    const v = rule == null ? "" : String(rule);
    if (!v.trim()) return { ok: true, level: null, key, message: "" };
    if (/@css:/i.test(v.slice(1))) {
      return {
        ok: false,
        level: "ERROR",
        key,
        message: "@css: \u524D\u7F00\u53EA\u80FD\u51FA\u73B0\u5728\u6574\u6761\u89C4\u5219\u5F00\u5934\uFF0C|| \u540E\u7684\u5907\u9009\u9879\u4E0D\u80FD\u91CD\u590D\u5199\uFF08App \u7AEF\u89E3\u6790\u4F1A\u76F4\u63A5\u62A5\u9519\u3001\u53D6\u4E0D\u5230\u503C\uFF09",
        hint: "\u5199\u6CD5\uFF1A@css:\u9009\u62E9\u5668@data-src||\u9009\u62E9\u5668@src\uFF08\u515C\u5E95\u6BB5\u4E0D\u5E26\u524D\u7F00\uFF09"
      };
    }
    const ok = typeof spec.check === "function" ? spec.check(v) : true;
    return { ok, level: ok ? null : spec.level || "ERROR", key, message: ok ? "" : spec.message || "\u89C4\u5219\u5F62\u6001\u4E0D\u7B26\u5408\u8BE5\u5B57\u6BB5", hint: spec.hint || "" };
  }
  function listRuleKey(key, mode) {
    if (mode === "rss") return "ruleArticles";
    const sec = String(key || "").split(".")[0];
    return { ruleSearch: "ruleSearch.bookList", ruleExplore: "ruleExplore.bookList", ruleToc: "ruleToc.chapterList" }[sec] || "";
  }

  function bestSel(el, opts) {
    if (!el || !S.root) return { sel: "", n: 0, nodes: [] };
    if (opts && opts.group) {
      const g = groupSel(S.root, el, S.root, opts);
      if (g.sel) return { sel: g.sel, n: g.n, nodes: qsa(S.root, g.sel) };
    }
    const cs = candidates(S.root, el, S.root);
    const c = cs.find((x) => x.kind === "CSS") || cs[0];
    const sel = c.sel || seg(el);
    return { sel, n: c.n || 1, nodes: qsa(S.root, sel) };
  }
  function sortFrom(el) {
    const nodes = bestSel(el).nodes;
    return generateSort(nodes.length ? nodes : [el], S.baseUrl).join("\n");
  }
  var KIND_FIELD = {
    list: "list",
    title: "title",
    link: "link",
    image: "image",
    date: "pubDate",
    desc: "desc",
    next: "next",
    content: "content",
    video: "video"
  };
  function currentListRule(key, mode) {
    const k = listRuleKey(key, mode);
    return k ? String((S.rules[mode] || {})[k] || "") : "";
  }
  function itemRootFor(key, mode, el) {
    const lr = currentListRule(key, mode);
    const items = lr ? ruleElements(S.root, lr) : [];
    return items.find((n) => n === el || containsNode(n, el)) || findItemRoot(S.root, el);
  }
  function preciseSel(el) {
    if (!el || !S.root) return seg(el);
    const paths = collectionPath(S.root, el, S.root).slice().reverse();
    const uniq = paths.find((p) => p.n === 1 && qsa(S.root, p.sel)[0] === el);
    return uniq ? uniq.sel : uniquePath(S.root, el, S.root) || bestSel(el).sel;
  }
  function closestLink(el) {
    let p = el, g = 0;
    while (p && p.nodeType === 1 && g++ < 30) {
      const tag = String(p.tagName || "").toLowerCase();
      if (tag === "a" && p.getAttribute) {
        const h = p.getAttribute("href") || p.getAttribute("data-href") || p.getAttribute("data-url");
        if (h) return p;
      }
      p = p.parentElement;
    }
    return null;
  }
  function pickLinkTarget(el) {
    if (!el) return el;
    const a = closestLink(el);
    if (a) return a;
    if (el.querySelectorAll) {
      try {
        const as = el.querySelectorAll("a[href],a[data-href],a[data-url]");
        if (as.length === 1) return as[0];
      } catch (e) {}
    }
    return el;
  }
  function resolvePickTarget(el, key) {
    if (!el || !isKitKey(key)) return el;
    const sub = kitSub(key);
    if (sub === "ep" || sub === "jump" || sub === "line" || sub === "page") return pickLinkTarget(el);
    return el;
  }
  function goodLinkGroup(sel, n) {
    if (!sel || n <= 1 || n > 300) return false;
    const s = String(sel).trim();
    return /[.#]/.test(s) || s.indexOf(">") >= 0;
  }
  function pagerScopeSel(el) {
    if (!el || !S.root) return seg(el);
    const tag = (n) => String(n && n.tagName || "").toLowerCase();
    const boxSel = (box) => {
      const pick = (sel) => {
        const n = qsa(S.root, sel).length;
        return n >= 1 && n <= 3 ? sel : "";
      };
      const id = box.getAttribute && box.getAttribute("id") || "";
      if (id && /^[\w-]+$/.test(id)) {
        const s = pick("#" + id);
        if (s) return s;
      }
      const cls = stableClasses(box).filter((c) => c.length < 30);
      for (const c of cls) {
        const s = pick(`${tag(box)}.${c}`) || pick(`.${c}`);
        if (s) return s;
      }
      return preciseSel(box);
    };
    const PAGER_RE = /(^|[\s_-])(pagination|pager|paging|paginate|pagenav|pagenavi|pagenum|pagebar|page-bar|pagelist|page-list|page-nav|fenye|turn|pages)([\s_-]|$)/i;
    let p = el, g = 0;
    while (p && p !== S.root && g++ < 5) {
      const meta = `${p.getAttribute && p.getAttribute("class") || ""} ${p.getAttribute && p.getAttribute("id") || ""}`;
      if (PAGER_RE.test(meta)) return boxSel(p);
      p = p.parentElement;
    }
    const a = closestLink(el);
    if (a) return boxSel(a);
    if (el.querySelectorAll) {
      try {
        const as = el.querySelectorAll("a[href],a[data-href],a[data-url]");
        if (as.length === 1) return boxSel(as[0]);
      } catch (e) {}
    }
    return boxSel(el);
  }
  function selectorFor(spec, key, mode, el, method) {
    if (spec.scope === "item") {
      const item = itemRootFor(key, mode, el);
      return item ? relativeSelector(item, el) : preciseSel(el);
    }
    return method === "element" ? bestSel(el).sel : preciseSel(el);
  }
  function textAttrFor(key, el) {
    if (!/title|name/i.test(String(key))) return "text";
    const own = Array.from(el.childNodes || []).filter((n) => n.nodeType === 3 && String(n.nodeValue || "").trim()).map((n) => n.nodeValue.trim()).join("");
    const badge = Array.from(el.children || []).some((c) => String(c.textContent || "").trim().length <= 6);
    return own && badge ? "ownText" : "text";
  }
  function directValue(kind, el, mode) {
    const R = S.rules[mode] || {};
    switch (kind) {
      case "name":
        return R.sourceName || R.bookSourceName || guessSourceName(S.url);
      case "url":
        return S.url || $("url").value;
      case "image": {
        const img = el && el.tagName === "IMG" ? el : el && el.querySelector ? el.querySelector("img") : null;
        return img ? absolutize2(unwrapImageUrl(img.getAttribute("data-src") || img.getAttribute("src")), S.baseUrl) : "";
      }
      case "text":
        return el ? String(el.textContent || "").trim().slice(0, 80) : "";
      case "bool":
        return "true";
      case "next": {
        const a = el && el.tagName === "A" ? el : el && el.querySelector ? el.querySelector("a[href]") : null;
        return a ? absolutize2(a.getAttribute("href"), S.baseUrl) : "";
      }
      case "searchUrl":
        return "/search?q={{key}}";
      case "exploreUrl":
        return "\u5206\u7C7B::/tag/{{page}}";
      case "header":
      case "js":
        return "";
      default:
        return "";
    }
  }
  function textBoxFrom(el) {
    if (!el || !S.root) return el;
    const tag = String(el.tagName || "").toLowerCase();
    if (!/^h[1-6]$/.test(tag)) return el;
    const chars = (n) => String(n && n.textContent || "").replace(/\s+/g, "").length;
    const media = (n) => n && n.querySelectorAll ? n.querySelectorAll("img,picture,video,iframe,figure").length : 0;
    let cur = el.parentElement, g = 0;
    while (cur && cur !== S.root && g++ < 5) {
      if (chars(cur) >= 30 && (media(cur) > 0 || chars(cur) >= 80)) return cur;
      cur = cur.parentElement;
    }
    return el;
  }
  function fastListSel(el){
  if(!el || !el.tagName) return "";
  var tag=String(el.tagName).toLowerCase();
  var cls=stableClasses(el).filter(function(c){return /^[A-Za-z_][\w-]*$/.test(c);});
  if(cls.length) return tag+"."+cls.slice(0,3).join(".");
  var p=el.parentElement;
  if(p && p!==S.root && p.children && p.children.length>1){
    var ptag=String(p.tagName).toLowerCase();
    var pcls=stableClasses(p).filter(function(c){return /^[A-Za-z_][\w-]*$/.test(c);});
    var base=pcls.length ? ptag+"."+pcls.slice(0,2).join(".") : ptag;
    return base+" "+tag;
  }
  return tag;
}
function fastSeg(node){
  if(!node || !node.tagName) return "";
  var tag=String(node.tagName).toLowerCase();
  var cls=stableClasses(node).filter(function(c){return /^[A-Za-z_][\w-]*$/.test(c);});
  if(cls.length) return tag+"."+cls.slice(0,2).join(".");
  var p=node.parentElement;
  if(p){
    var same=0, idx=0;
    for(var i=0;i<p.children.length;i++){
      var ch=p.children[i];
      if(String(ch.tagName||"").toLowerCase()===tag){ same++; if(ch===node) idx=same; }
    }
    if(same>1) return tag+":nth-of-type("+idx+")";
  }
  return tag;
}
function fastSame(a,b){
  if(!a || !b || a===b) return false;
  if(String(a.tagName||"")!==String(b.tagName||"")) return false;
  var ca=stableClasses(a).slice(0,2).join(" "), cb=stableClasses(b).slice(0,2).join(" ");
  return ca===cb;
}
function fastHasSibling(el){
  var p=el && el.parentElement;
  if(!p) return false;
  for(var i=0;i<p.children.length;i++){
    if(fastSame(el,p.children[i])) return true;
  }
  return false;
}
function fastSimpleSeg(node){
  if(!node || !node.tagName) return "";
  var tag=String(node.tagName).toLowerCase();
  var cls=stableClasses(node).filter(function(c){return /^[A-Za-z_][\w-]*$/.test(c);});
  return tag+(cls.length?"."+cls.slice(0,2).join("."):"");
}
function fastItemSel(el){
  if(!el || !el.tagName || !S.root) return "";
  if(fastHasSibling(el)) return fastSimpleSeg(el);
  var itemRoot=null, p=el.parentElement;
  while(p && p!==S.root){
    if(fastHasSibling(p)){ itemRoot=p; break; }
    p=p.parentElement;
  }
  if(!itemRoot) return "";
  var path=[], cur=el;
  while(cur && cur!==itemRoot){
    path.unshift(fastSeg(cur));
    cur=cur.parentElement;
  }
  for(var i=path.length-1;i>=0;i--){
    var cand=path.slice(i).join(" > ");
    try{
      var nodes=qsa(itemRoot,cand);
      if(nodes.length===1 && nodes[0]===el) return cand;
    }catch(e){}
  }
  return path.length ? path.join(" > ") : fastSeg(el);
}
function makeRule(key, kind, el, method, attrOverride, mode) {
    const md = mode || S.mode;
    if (isKitKey(key)) {
      const sub = kitSub(key);
      el = resolvePickTarget(el, key);
      let sel2 = null;
      if (sub === "image" || sub === "video") {
        const bs = bestSel(el, { group: true, max: 300 });
        if (bs.sel && bs.n > 0 && bs.n <= 300) sel2 = bs.sel;
      } else if (sub === "ep") {
        const bs = bestSel(el, { group: true, max: 300 });
        if (goodLinkGroup(bs.sel, bs.n)) sel2 = bs.sel;
      } else if (sub === "jump" || sub === "line") {
        const bs2 = bestSel(el, { group: true, max: 300 });
        sel2 = goodLinkGroup(bs2.sel, bs2.n) ? bs2.sel : preciseSel(el);
      } else if (sub === "page") {
        sel2 = pagerScopeSel(el);
      } else if (sub === "text") {
        sel2 = preciseSel(textBoxFrom(el));
      } else {
        sel2 = preciseSel(el);
      }
      if (!sel2) sel2 = preciseSel(el);
      const kspec = specFor(key, kind);
      const km = effectiveMethod(method, kspec);
      if (km === "attr") {
        const a = attrOverride || pickAttr(el, kind, kspec);
        if (a && /^[a-zA-Z][\w:-]*$/.test(a)) return "@css:" + sel2 + "@" + a;
      }
      if (km === "text") return "@css:" + sel2 + "@text";
      if (km === "html") return "@css:" + sel2 + "@html";
      return "@css:" + sel2;
    }
    const spec = specFor(key, kind);
    const m = effectiveMethod(method, spec);
    if (m === "value") return directValue(kind, el, md);
    if (m === "batch") return sortFrom(el);
    if (m === "element" && kind === "list") {
      const fast = fastListSel(el);
      if (fast) return "@css:" + fast;
    }
    let sel = "";
    if (spec.scope === "item") {
      sel = fastItemSel(el);
      if (!sel) sel = selectorFor(spec, key, md, el, m);
    } else {
      sel = selectorFor(spec, key, md, el, m);
    }
    const base = "@css:" + sel;
    if (m === "element") return base;
    if (m === "text") return base + "@" + textAttrFor(key, el);
    if (m === "html") return base + "@html";
    if (m === "attr") {
      const a = attrOverride || pickAttr(el, kind, spec);
      const r = base + "@" + a;
      if (kind === "image" && a !== "src") return r + "||" + sel + "@src";
      return r;
    }
    return buildRule(
      KIND_FIELD[kind] || kind,
      S.ctype,
      { el, sel: bestSel(el).sel, baseUrl: S.baseUrl }
    );
  }

  var isRpAttr = (n) => /^data-rp-/i.test(n);
  function attrList(el, spec) {
    const base = spec && spec.attrs && spec.attrs.length ? spec.attrs.slice() : ["href", "data-src", "src", "title", "alt", "content"];
    if (el && typeof el.hasAttribute === "function") {
      base.sort((a, b) => (el.hasAttribute(b) ? 1 : 0) - (el.hasAttribute(a) ? 1 : 0));
      if (!(spec && spec.attrs && spec.attrs.length)) {
        for (let i = 0; i < el.attributes.length; i++) {
          const n = el.attributes[i].name;
          if (!base.includes(n) && !isRpAttr(n) && /^[a-zA-Z][\w:-]*$/.test(n)) base.push(n);
        }
      }
    }
    return base;
  }
  function pickAttr(el, kind, spec) {
    const allow = spec && spec.attrs && spec.attrs.length ? spec.attrs : ["href", "data-src", "src", "title", "alt", "data-original", "content"];
    for (const a of allow) if (el.hasAttribute(a)) return a;
    if (el && el.attributes) {
      for (let i = 0; i < el.attributes.length; i++) {
        const n = el.attributes[i].name;
        if (!isRpAttr(n) && /url|href/i.test(n)) return n;
      }
    }
    return allow[0] || "text";
  }

  var SY_STYLE_ID = "__sy_style";
  var SY_CSS =
    ".__sy_hv{outline:2px solid #ff5252 !important;outline-offset:1px;background-color:rgba(255,82,82,.10) !important;cursor:crosshair !important}" +
    ".__sy_picked{outline:3px solid #4fc3f7 !important;background-color:rgba(79,195,247,.14) !important}" +
    ".__sy_ins{outline:3px solid #ff8a3d !important;outline-offset:1px;background-color:rgba(255,138,61,.18) !important}";

  function syJson(v) { return JSON.stringify(v); }
  function syParse(v) {
    if (v && typeof v === "object") return v;
    var s = v == null ? "" : String(v);
    if (!s.trim()) return {};
    try { return JSON.parse(s); } catch (e) { return {}; }
  }
  function syEscAttr(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/"/g, "&quot;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function syTagName(el) { return String(el && el.tagName || "").toLowerCase(); }
  function syClasses(el) {
    var raw = "";
    try {
      raw = el && typeof el.className === "string"
        ? el.className
        : (el && el.getAttribute ? el.getAttribute("class") || "" : "");
    } catch (e) { raw = ""; }
    var out = [];
    var arr = String(raw).split(/\s+/);
    for (var i = 0; i < arr.length; i++) {
      var c = arr[i];
      if (c && c.indexOf("__sy_") !== 0) out.push(c);
    }
    return out;
  }
  function syNodeLabel(el) {
    if (!el || !el.tagName) return "";
    var s = "<" + syTagName(el);
    var id = "";
    try { id = el.id ? String(el.id) : ""; } catch (e) {}
    if (id && id.indexOf("__sy_") !== 0) s += ' id="' + syEscAttr(id.slice(0, 40)) + '"';
    var cls = syClasses(el).slice(0, 2);
    if (cls.length) s += ' class="' + syEscAttr(cls.join(" ").slice(0, 60)) + '"';
    s += ">";
    return s.length > 110 ? s.slice(0, 109) + "\u2026" : s;
  }
  function syText(el, max) {
    var t = "";
    try { t = String(el && el.textContent || ""); } catch (e) { t = ""; }
    t = t.replace(/\s+/g, " ").trim();
    return t.slice(0, max || 100);
  }
  function syParentDepth(el) {
    var n = 0;
    var p = el && el.parentElement;
    while (p && p !== S.root && p.nodeType === 1) { n++; p = p.parentElement; }
    return n;
  }
  function syInRoot(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el === S.root) return false;
    if (S.root && typeof S.root.contains === "function") {
      try { return S.root.contains(el); } catch (e) { return true; }
    }
    return true;
  }
  function sySpecOut(spec) {
    spec = spec || {};
    return {
      scope: spec.scope || "",
      methods: (spec.methods || []).slice(),
      default: spec.default || "",
      attrs: (spec.attrs || []).slice(),
      hint: spec.hint || ""
    };
  }
  function syStyleEl() {
    try { return document.getElementById(SY_STYLE_ID); } catch (e) { return null; }
  }
  function syEnsureStyle() {
    var st = syStyleEl();
    if (st) return st;
    try {
      st = document.createElement("style");
      st.id = SY_STYLE_ID;
      st.textContent = SY_CSS;
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { st = null; }
    return st;
  }
  function syRemoveStyle() {
    var st = syStyleEl();
    if (st && st.parentNode) {
      try { st.parentNode.removeChild(st); } catch (e) {}
    }
  }
  function syRemoveClass(name) {
    try {
      var list = document.querySelectorAll("." + name);
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].classList) list[i].classList.remove(name);
      }
    } catch (e) {}
  }
  function syClearMarks() {
    syRemoveClass("__sy_hv");
    syRemoveClass("__sy_picked");
    syRemoveClass("__sy_ins");
    B.hoverEl = null;
  }
  function syMarkTarget() {
    syRemoveClass("__sy_picked");
    syRemoveClass("__sy_ins");
    try {
      if (B.target && B.target.classList) B.target.classList.add("__sy_ins");
    } catch (e) {}
  }
  function syDetach() {
    try {
      document.removeEventListener("click", syOnClick, true);
      document.removeEventListener("mouseover", syOnOver, true);
      document.removeEventListener("mouseout", syOnOut, true);
    } catch (e) {}
  }
  function syOnOver(e) {
    if (!B.picking) return;
    var el = e.target;
    if (!el || el.nodeType !== 1 || el === S.root || el === document.documentElement) return;
    if (el.id === SY_STYLE_ID) return;
    if (B.hoverEl && B.hoverEl !== el && B.hoverEl.classList) {
      B.hoverEl.classList.remove("__sy_hv");
    }
    B.hoverEl = el;
    try { el.classList.add("__sy_hv"); } catch (err) {}
  }
  function syOnOut(e) {
    if (!B.picking) return;
    var el = e.target;
    if (el && el.classList) {
      try { el.classList.remove("__sy_hv"); } catch (err) {}
    }
    if (B.hoverEl === el) B.hoverEl = null;
  }
  function syOnClick(e) {
    if (!B.picking) return;
    var el = e.target;
    if (!el || el.nodeType !== 1) el = el && el.parentElement ? el.parentElement : null;
    if (el) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!el || el === S.root || el === document.documentElement) return;
    if (el.id === SY_STYLE_ID) return;
    if (!B.pending) return;
    var p = B.pending;
    el = resolvePickTarget(el, p.key);
    var spec = specFor(p.key, p.kind);
    B.spec = spec;
    B.origin = el;
    B.target = el;
    if (!B.explicit) {
      B.method = normalizeMethod(spec.default, spec);
      B.attr = pickAttr(el, p.kind, spec);
    }
    B.rows = [];
    B.children = [];
    B.showHtml = false;
    syClearAutoRule();
    syRemoveClass("__sy_hv");
    B.hoverEl = null;
    syMarkTarget();
    try {
      if (window.ShiYuan && typeof window.ShiYuan.onPick === "function") {
        window.ShiYuan.onPick("{}");
      } else if (window.console && console.log) {
        console.log("[__SY] picked " + syNodeLabel(el));
      }
    } catch (err) {
      try { if (window.console && console.log) console.log("[__SY] onPick error", err); } catch (e2) {}
    }
  }

  function syBeginPick(pendingJson) {
    var p = syParse(pendingJson);
    if (!p || !p.key) return syJson({ ok: false, note: "pending 缺少 key" });
    p.kind = p.kind || "text";
    p.mode = p.mode || S.mode || "rss";
    S.pending = p;
    S.mode = p.mode;
    B.pending = p;
    B.key = p.key;
    B.kind = p.kind;
    B.label = p.label || p.key;
    B.mode = p.mode;
    B.origin = null;
    B.target = null;
    B.spec = specFor(p.key, p.kind);
    B.method = normalizeMethod(B.spec.default, B.spec);
    B.attr = "";
    B.explicit = false;
    syClearAutoRule();
    B.rows = [];
    B.children = [];
    B.showHtml = false;
    B.picking = true;
    syDetach();
    syClearMarks();
    syEnsureStyle();
    try {
      document.addEventListener("click", syOnClick, true);
      document.addEventListener("mouseover", syOnOver, true);
      document.addEventListener("mouseout", syOnOut, true);
    } catch (e) {}
    return syJson({
      ok: true,
      key: p.key,
      kind: p.kind,
      mode: p.mode,
      method: B.method,
      spec: sySpecOut(B.spec)
    });
  }

  function syClearAutoRule() {
    B.autoRule = "";
    B.autoEl = null;
  }

  function syEndPick() {
    syClearAutoRule();
    B.picking = false;
    syDetach();
    syClearMarks();
    syRemoveStyle();
    S.pending = null;
    return syJson({ ok: true });
  }

  function sySetMethod(method) {
    syClearAutoRule();
    var spec = B.spec || specFor(B.key, B.kind);
    B.spec = spec;
    B.explicit = false;
    B.method = normalizeMethod(String(method == null ? "" : method), spec);
    return syJson({ ok: true, method: B.method });
  }

  function sySetExtract(method, attr) {
    syClearAutoRule();
    var m = String(method == null ? "" : method);
    if (!/^[a-zA-Z][\w-]*$/.test(m)) return syJson({ ok: false, note: "\u65B9\u6CD5\u540D\u4E0D\u5408\u6CD5" });
    var a = String(attr == null ? "" : attr).trim();
    if (a && !/^[a-zA-Z][\w:-]*$/.test(a)) return syJson({ ok: false, note: "\u5C5E\u6027\u540D\u4E0D\u5408\u6CD5" });
    B.spec = B.spec || specFor(B.key, B.kind);
    B.method = m;
    B.attr = a;
    B.explicit = true;
    return syJson({ ok: true, method: B.method, attr: B.attr, explicit: true });
  }

  function sySetAttr(attr) {
    syClearAutoRule();
    var a = String(attr == null ? "" : attr).trim();
    if (a && !/^[a-zA-Z][\w:-]*$/.test(a)) {
      return syJson({ ok: false, attr: B.attr, note: "\u5c5e\u6027\u540d\u4e0d\u5408\u6cd5" });
    }
    B.attr = a;
    return syJson({ ok: true, attr: B.attr });
  }

  function sySetShowHtml(on) {
    B.showHtml = !!(on === true || on === "true" || on === 1 || on === "1");
    return syJson({ ok: true, showHtml: B.showHtml });
  }

  function syMove(dir) {
    syClearAutoRule();
    var t = B.target;
    if (!t) return syJson({ ok: false, note: "\u672a\u9009\u4e2d\u5143\u7d20" });
    var d = String(dir || "");
    var n = null;
    var note = "";
    if (d === "parent") {
      n = t.parentElement;
      if (n === S.root || !syInRoot(n)) { n = null; note = "\u5df2\u5230\u9876\u5c42"; }
    } else if (d === "firstChild") {
      n = t.firstElementChild;
      if (!n) note = "\u6ca1\u6709\u5b50\u6807\u7b7e";
    } else if (d === "prevSibling") {
      n = t.previousElementSibling;
      if (!n) note = "\u6ca1\u6709\u4e0a\u4e00\u4e2a\u540c\u7ea7\u6807\u7b7e";
    } else if (d === "nextSibling") {
      n = t.nextElementSibling;
      if (!n) note = "\u6ca1\u6709\u4e0b\u4e00\u4e2a\u540c\u7ea7\u6807\u7b7e";
    } else if (d === "origin") {
      n = B.origin;
      if (!n) note = "\u8fd8\u6ca1\u6709\u539f\u59cb\u70b9\u9009\u8282\u70b9";
    } else {
      note = "\u672a\u77e5\u65b9\u5411\uff1a" + d;
    }
    if (!n || !syInRoot(n)) return syJson({ ok: false, note: note || "\u65e0\u6cd5\u79fb\u52a8" });
    B.target = n;
    syMarkTarget();
    return syJson({ ok: true, note: "" });
  }

  function syGetKitSelection() {
    var key = B.key || (B.pending && B.pending.key) || "";
    var kind = B.kind || (B.pending && B.pending.kind) || "";
    var sub = (B.pending && B.pending.sub) || (isKitKey(key) ? kitSub(key) : String(key || "").replace(/^kit\./, ""));
    var out = { ok: false, rule: "", sel: "", attr: "", sub: sub || "" };
    if (!B.target || !sub) return syJson(out);
    var kitKey = isKitKey(key) ? key : "kit." + sub;
    var spec = specFor(kitKey, kind);
    var method = effectiveMethod(B.method || spec.default, spec);
    var attr = B.attr || pickAttr(B.target, kind, spec);
    var rule = "";
    if (B.autoRule && B.autoEl === B.target) {
      rule = String(B.autoRule);
    } else {
      try {
        rule = String(makeRule(kitKey, kind, B.target, method, attr, (B.pending && B.pending.mode) || S.mode) || "");
      } catch (e) {
        return syJson(out);
      }
    }
    var rawSel = rule.replace(/^@css:/i, "");
    var am = /@([a-zA-Z][\w:-]*)\s*$/.exec(rawSel);
    var attrName = am ? am[1] : "";
    var sel = cleanSel(attrName ? rawSel.slice(0, am.index) : rawSel);
    out.ok = !!sel;
    out.rule = rule;
    out.sel = sel;
    out.attr = attrName;
    out.sub = sub;
    return syJson(out);
  }

  function syOuterClean(el) {
    try {
      var clone = el.cloneNode(true);
      var nodes = [clone];
      if (clone.querySelectorAll) nodes = nodes.concat(Array.prototype.slice.call(clone.querySelectorAll("*")));
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.classList) {
          var cls = [];
          for (var j = 0; j < n.classList.length; j++) {
            if (n.classList[j].indexOf("__sy_") !== 0) cls.push(n.classList[j]);
          }
          if (cls.length) n.setAttribute("class", cls.join(" ")); else n.removeAttribute("class");
        }
        if (n.id && n.id.indexOf("__sy_") === 0) n.removeAttribute("id");
      }
      return String(clone.outerHTML || "");
    } catch (e) {
      try { return String(el.outerHTML || ""); } catch (e2) { return ""; }
    }
  }

  function syAllResults() {
    var key = B.key || (B.pending && B.pending.key) || "";
    var kind = B.kind || (B.pending && B.pending.kind) || "";
    var spec = B.spec || specFor(key, kind);
    var method = effectiveMethod(B.method || spec.default, spec);
    var attr = B.attr || pickAttr(B.target, kind, spec);
    var mode = (B.pending && B.pending.mode) || S.mode || "rss";
    var rule = "";
    if (B.autoRule && B.autoEl === B.target) { rule = String(B.autoRule); }
    else { try { rule = String(makeRule(key, kind, B.target, method, attr, mode) || ""); } catch (e) { rule = ""; } }
    var out = { ok: true, results: [], total: 0, note: "" };
    try {
      var p = evalInScope(S.root, rule, S.baseUrl, {
        scope: spec && spec.scope || "source",
        method: method,
        listRule: currentListRule(key, mode)
      });
      var all = p.all || p.values || p.samples || [];
      out.total = p.count || all.length;
      out.results = all.slice(0, 1000).map(function (v) { return String(v == null ? "" : v).slice(0, 2000); });
      out.note = p.note || "";
    } catch (e) {
      out.ok = false;
      out.note = String(e && e.message || e);
    }
    return syJson(out);
  }

  function syPreviewRules(input) {
    var list = input;
    if (typeof input === "string") {
      try { list = JSON.parse(input); } catch (e) { list = []; }
    }
    if (!Array.isArray(list)) list = [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i] || {};
      var key = String(it.key || "");
      var kind = String(it.kind || "");
      var rule = String(it.rule == null ? "" : it.rule);
      if (!key || !rule.trim()) continue;
      var res = { key: key, count: 0, items: 0, ok: false, summary: "抓取: 未命中", note: "" };
      try {
        var spec = specFor(key, kind);
        var trimmed = rule.trim();
        if (kind === "js" || /^<js>/i.test(trimmed) || /^@js:/i.test(trimmed)
            || /^@json:/i.test(trimmed) || /^\$\./.test(trimmed)) {
          res.note = kind === "content" ? "内容规则需在阅读调试中查看" : "JS/JSONPath 规则需在调试里复核";
          res.summary = "抓取: " + res.note;
        } else {
          var method = kind === "list" ? "element" : "text";
          var p = evalInScope(S.root, rule, S.baseUrl, {
            scope: (spec && spec.scope) || "source",
            method: method,
            listRule: currentListRule(key, S.mode)
          });
          var first = p.samples && p.samples.length ? String(p.samples[0]).replace(/\s+/g, " ").trim() : "";
          if (first.length > 120) first = first.slice(0, 120) + "…";
          res.count = Number(p.count) || 0;
          res.items = Number(p.items) || 0;
          res.ok = res.count > 0;
          res.note = p.note || "";
          if (method === "element") {
            var firstItem = "";
            try {
              var els = ruleElements(S.root, rule);
              if (els && els.length) firstItem = String(els[0].textContent || "").replace(/\s+/g, " ").trim();
            } catch (e2) {}
            if (firstItem.length > 80) firstItem = firstItem.slice(0, 80) + "…";
            res.summary = res.ok
              ? "抓取: " + res.count + " 个元素" + (firstItem ? " · 首项 " + firstItem : "")
              : "抓取: 未命中";
          } else if (p.mode === "item") {
            var countText = res.items > 200
              ? "抽检 " + res.count + " 条（共 " + res.items + " 条）"
              : res.count + "/" + res.items + " 条";
            res.summary = res.ok
              ? "抓取: " + countText + (first ? " · 首条 " + first : "")
              : "抓取: 未命中";
          } else {
            res.summary = res.ok
              ? "抓取: " + res.count + " 条" + (first ? " · 首条 " + first : "")
              : "抓取: 未命中";
          }
          if (!res.ok && res.note) res.summary += " · " + res.note;
        }
      } catch (e) {
        res.note = "预览失败：" + String(e && e.message || e);
        res.summary = "抓取: " + res.note;
      }
      out.push(res);
    }
    return syJson({ ok: true, results: out });
  }

  function sySelectTreeNode(i) {
    syClearAutoRule();
    var idx = parseInt(i, 10);
    if (!isFinite(idx) || idx < 0 || idx >= (B.treeNodes || []).length) return syJson({ ok: false });
    var n = B.treeNodes[idx];
    if (!n) return syJson({ ok: false });
    B.target = n;
    syMarkTarget();
    return syJson({ ok: true });
  }

  function syRelated(relation) {
    var t = B.target;
    var rel = String(relation || "");
    if (!t) return syJson({ ok: false, relation: rel, items: [] });
    var els = [];
    if (rel === "parent") {
      var p = t.parentElement;
      while (p && p !== S.root && syInRoot(p) && els.length < 80) { els.push(p); p = p.parentElement; }
    } else if (rel === "sibling") {
      var par = t.parentElement;
      if (par && par.children) {
        for (var i = 0; i < par.children.length; i++) {
          if (par.children[i] !== t && els.length < 200) els.push(par.children[i]);
        }
      }
    } else if (rel === "children") {
      var kids = t.children || [];
      for (var j = 0; j < kids.length && els.length < 200; j++) els.push(kids[j]);
    } else {
      return syJson({ ok: false, relation: rel, note: "未知关系", items: [] });
    }
    B.related = els;
    var items = [];
    for (var k = 0; k < els.length; k++) {
      var el = els[k];
      var content = "";
      try { content = syText(el, 120); } catch (e) {}
      if (!content) {
        try {
          content = String(el.getAttribute("title") || el.getAttribute("alt") || el.getAttribute("src") || el.getAttribute("href") || "");
        } catch (e2) {}
      }
      if (!content) {
        try { content = String(el.outerHTML || "").replace(/\s+/g, " ").slice(0, 120); } catch (e3) {}
      }
      items.push({ i: k, label: syNodeLabel(el), tag: syTagName(el), content: String(content || "").slice(0, 160) });
    }
    return syJson({ ok: true, relation: rel, count: items.length, items: items });
  }

  function sySelectRelated(i) {
    syClearAutoRule();
    var idx = parseInt(i, 10);
    if (!isFinite(idx) || idx < 0 || idx >= (B.related || []).length) return syJson({ ok: false });
    var n = B.related[idx];
    if (!n) return syJson({ ok: false });
    B.target = n;
    syMarkTarget();
    return syJson({ ok: true });
  }

function cleanSel(v){
  let s=String(v==null?"":v).trim();
  s=s.replace(/^@css:/i,"").replace(/@[a-zA-Z]+$/g,"").trim();
  s=s.replace(/[\r\n]+/g," ").replace(/["'`]/g,"").replace(/\s+/g," ").trim();
  if(s.length>300) s=s.slice(0,300);
  return s;
}
function syTreeLabel(el){
  if(!el || !el.tagName) return "";
  var s="<"+syTagName(el);
  var id="";
  try{ id=el.id?String(el.id):""; }catch(e){}
  if(id && id.indexOf("__sy_")!==0) s+=' id="'+syEscAttr(id.slice(0,40))+'"';
  var cls=syClasses(el).slice(0,2);
  if(cls.length) s+=' class="'+syEscAttr(cls.join(" ").slice(0,60))+'"';
  var names=["href","src","data-src","title","alt","target"];
  for(var i=0;i<names.length;i++){
    var a=names[i], v="";
    try{ v=el.getAttribute&&el.getAttribute(a)||""; }catch(e){ v=""; }
    if(v) s+=' '+a+'="'+syEscAttr(String(v).slice(0,60))+'"';
  }
  s+=">";
  return s.length>220?s.slice(0,219)+"…":s;
}
function syBuildTree(){
  var t=B.target, nodes=[], items=[];
  if(!t || !t.tagName){ B.treeNodes=[]; return {items:items,truncated:false,count:0}; }
  var truncated=false;
  var add=function(node,depth,current){
    if(items.length>=400){ truncated=true; return; }
    if(node && node.id===SY_STYLE_ID) return;
    var i=nodes.length; nodes.push(node);
    var kids=node.children||[], has=false;
    for(var j=0;j<kids.length;j++){ if(kids[j] && kids[j].id!==SY_STYLE_ID){ has=true; break; } }
    items.push({i:i,depth:depth,label:syTreeLabel(node),tag:syTagName(node),hasChildren:has,current:!!current});
  };
  add(t,0,true);
  var walk=function(el,depth){
    var kids=el.children||[];
    for(var k=0;k<kids.length;k++){
      if(items.length>=400){ truncated=true; return; }
      var child=kids[k];
      if(child && child.id===SY_STYLE_ID) continue;
      add(child,depth,false);
      walk(child,depth+1);
      if(truncated) return;
    }
  };
  walk(t,1);
  B.treeNodes=nodes;
  return {items:items,truncated:truncated,count:items.length};
}
function nodeValue(n, attr2, baseUrl){
  if(n.nodeType!==1) return String(n.nodeValue||"").trim();
  var v="";
  switch(String(attr2||"text").toLowerCase()){
    case "html": v=n.innerHTML||""; break;
    case "href": v=absolutize2(n.getAttribute("href"),baseUrl); break;
    case "src": case "data-src": case "data-original":
      v=absolutize2(unwrapImageUrl(n.getAttribute(attr2)||n.getAttribute("src")),baseUrl); break;
    case "title": case "content": case "value": case "alt":
      v=n.getAttribute(attr2)||""; break;
    case "owntext":
      v=Array.from(n.childNodes).filter(function(c){return c.nodeType===3;}).map(function(c){return c.nodeValue;}).join(""); break;
    case "textnodes": v=n.textContent||""; break;
    case "all": v=n.outerHTML||""; break;
    default: v=(n.textContent||"").trim();
  }
  return String(v).replace(/\s+/g," ").trim();
}
function evalOneHead(root, part, baseUrl){
  var res={count:0,first:"",note:""};
  var expr=String(part).replace(/##[\s\S]*$/,"").trim();
  if(/^@js:|<@js:/i.test(expr) || /^\$\.|^@json:/i.test(expr)){
    res.note="JS / JSONPath 规则无法在 DOM 预览中执行，请用 App 内「调试」复核";
    return res;
  }
  var selector="", attr2="text", mode="css";
  if(expr.startsWith("@css:")){
    expr=expr.slice(5);
    var m=/@(text|html|href|src|title|content|ownText|textNodes|all|data-src|[\w-]+)\s*$/i.exec(expr);
    if(m){ attr2=m[1]; expr=expr.slice(0,m.index); }
    selector=expr.trim();
  } else if(/^@XPath:|^\/\//i.test(expr)){
    mode="xpath";
    selector=expr.replace(/^@XPath:/i,"");
    var mx=/@(text|html|href|src|title|[\w-]+)\s*$/i.exec(selector);
    if(mx){ attr2=mx[1]; selector=selector.slice(0,mx.index); }
  } else {
    var mp=/^([^@\s]+)@([\w-]+)$/.exec(expr);
    if(mp){ selector=mp[1]; attr2=mp[2]; } else selector=expr;
  }
  if(!selector){ res.note="无法解析规则"; return res; }
  var nodes=[];
  try{
    if(mode==="xpath"){
      var xr=(root.ownerDocument||root).evaluate(selector,root.nodeType===9?root:root,null,7,null);
      for(var i=0;i<xr.snapshotLength;i++) nodes.push(xr.snapshotItem(i));
    } else nodes=qsa(root,selector);
  }catch(e){ res.note="选择器无法执行："+e.message; return res; }
  if(!nodes.length && root.nodeType===1 && /^[\w.#\[][^ >]*$/.test(selector) && typeof root.matches==="function"){
    try{ if(root.matches(selector)) nodes=[root]; }catch(e){}
  }
  res.count=nodes.length;
  for(var j=0;j<nodes.length;j++){
    var v=nodeValue(nodes[j],attr2,baseUrl);
    if(v){ res.first=v; break; }
  }
  if(!res.first) res.note="未命中任何元素：检查选择器是否过严、页面是否由 JS 渲染";
  return res;
}
function evalRuleHead(root, rule, baseUrl){
  var out={count:0,first:"",note:""};
  if(!rule || !root) return out;
  var chain=String(rule).split("||").map(function(s){return s.trim();}).filter(Boolean);
  for(var i=0;i<chain.length;i++){
    var h=evalOneHead(root,chain[i],baseUrl);
    if(h.count>0) return h;
    if(!out.note && h.note) out.note=h.note;
  }
  return out;
}
function fastElementSet(rule){
  var expr=String(rule||"").replace(/^@css:/i,"");
  var am=/@[a-zA-Z][\w-]*\s*$/i.exec(expr);
  if(am) expr=expr.slice(0,am.index);
  expr=expr.trim();
  if(!expr || /[\s>+~,:\[\]()]/.test(expr)) return null;
  var parts=expr.split(".");
  var tag=parts[0], classes=parts.slice(1).filter(Boolean);
  var col=null;
  if(classes.length && /^[a-z][\w-]*$/i.test(tag)) col=document.getElementsByClassName(classes.join(" "));
  else if(classes.length && !tag) col=document.getElementsByClassName(classes.join(" "));
  else if(/^[a-z][\w-]*$/i.test(tag)) col=document.getElementsByTagName(tag);
  if(!col) return null;
  if(!tag) return {length:col.length, first:col[0]||null};
  var first=col[0];
  if(first && first.tagName && first.tagName.toLowerCase()===tag.toLowerCase()){
    return {length:col.length, first:first};
  }
  return null;
}
function syProbeHead(key,kind,spec,method,rule,mode){
  var out={count:0,total:0,results:[],note:"",items:0,mode:""};
  try{
    if(method==="batch"){
      var lines=String(rule||"").split("\n").map(function(s){return s.trim();}).filter(function(s){return s && s.indexOf("::")>=0;});
      out.count=lines.length; out.total=lines.length; out.items=lines.length; out.mode="batch";
      if(lines.length) out.results=[lines[0].slice(0,500)];
      out.note=lines.length?"":"没有生成「名称::URL」分类行";
      return out;
    }
    if(method==="value"){
      var v=String(rule==null?"":rule).trim();
      out.count=v?1:0; out.total=v?1:0; out.mode="value";
      if(v) out.results=[v.slice(0,500)];
      out.note=v?"":"直接值为空";
      return out;
    }
    if(method==="element"){
      var fast=fastElementSet(rule);
      var els = fast ? null : ruleElements(S.root,rule);
      var n = fast ? fast.length : els.length;
      var firstEl = fast ? fast.first : (els.length ? els[0] : null);
      out.count=n; out.total=n; out.items=n; out.mode="element";
      if(firstEl){
        var cs=syClasses(firstEl);
        out.results=["<"+syTagName(firstEl)+">"+(cs.length?" ."+cs[0]:"")];
      }
      out.note=n<2?"只命中 "+n+" 个元素，列表规则通常应 ≥2":"";
      return out;
    }
    var scope=spec&&spec.scope||"source";
    if(scope==="item"){
      var items=[], listRule=currentListRule(key,mode);
      if(!listRule){
        var ph0=evalRuleHead(S.root,rule,S.baseUrl);
        out.count=ph0.count; out.total=ph0.count; out.results=ph0.first?[ph0.first.slice(0,500)]:[]; out.note=ph0.note;
        return out;
      }
      if(listRule) items=ruleElements(S.root,listRule);
      if(!items.length){
        var anchor=ruleElements(S.root,rule)[0];
        var container=anchor?findItemRoot(S.root,anchor):null;
        if(container && container.parentElement){
          var fp=fingerprint(container);
          items=Array.from(container.parentElement.children).filter(function(n){return fingerprint(n)===fp;});
        }
      }
      if(!items.length){
        var p=evalRuleHead(S.root,rule,S.baseUrl);
        out.count=p.count; out.total=p.count; out.results=p.first?[p.first.slice(0,500)]:[]; out.note=p.note;
        return out;
      }
      out.count=items.length; out.total=items.length; out.items=items.length; out.mode="item";
      var lim=Math.min(items.length,50);
      for(var i=0;i<lim;i++){
        var ph=evalRuleHead(items[i],rule,S.baseUrl);
        if(ph.first){ out.results=[ph.first.slice(0,500)]; break; }
      }
      out.note=listRule?"":"列表规则未设置，条目按 DOM 自动推断";
      return out;
    }
    var p2=evalRuleHead(S.root,rule,S.baseUrl);
    out.count=p2.count; out.total=p2.count; out.mode="normal";
    if(p2.first) out.results=[p2.first.slice(0,500)];
    out.note=p2.note;
  }catch(e){ out.note="试跑失败："+String(e&&e.message||e); }
  return out;
}
function syGetPickInfo(){
  var target=B.target, key=B.key||(B.pending&&B.pending.key)||"", kind=B.kind||(B.pending&&B.pending.kind)||"";
  var spec=B.spec||specFor(key,kind); B.spec=spec;
  var mode=(B.pending&&B.pending.mode)||S.mode||"rss";
  if(!target || !target.tagName){
    return syJson({ok:false,tag:"",spec:sySpecOut(spec),method:"",attr:"",attrs:[],presentAttrs:[],explicit:false,rule:"",probe:{count:0,total:0,results:[],note:"未选中元素"},tree:{items:[],truncated:false,count:0},showHtml:!!B.showHtml,html:"",recommendedMethod:"",recommendedAttr:""});
  }
  var method=effectiveMethod(B.method||spec.default,spec);
  B.method=method;
  var attrs=attrList(target,spec);
  if(!B.explicit && (!B.attr || attrs.indexOf(B.attr)<0)) B.attr=pickAttr(target,kind,spec);
  var present=[];
  try { for(var ai=0;ai<target.attributes.length;ai++){ var an=target.attributes[ai].name; if(an.indexOf("data-rp-")!==0) present.push(an); } } catch(e) {}
  var attr=B.attr, rule="";
  if (B.autoRule && B.autoEl === target) { rule = String(B.autoRule); }
  else { try{ rule=String(makeRule(key,kind,target,method,attr,mode)||""); }catch(e){ rule=""; } }
  var probe=syProbeHead(key,kind,spec,method,rule,mode);
  var tree=syBuildTree();
  var html="";
  if(B.showHtml){ try{ html=String(syOuterClean(target)||"").slice(0,700); }catch(e){ html=""; } }
  return syJson({ok:true,tag:syTagName(target),spec:sySpecOut(spec),method:method,attr:attr,attrs:attrs,presentAttrs:present,explicit:!!B.explicit,rule:rule,probe:probe,tree:tree,showHtml:!!B.showHtml,html:html,recommendedMethod:normalizeMethod(spec.default,spec),recommendedAttr:pickAttr(target,kind,spec)});
}
function sySelectChild(i){
  if(!B.target) return syJson({ok:false});
  syClearAutoRule();
  var kids=B.target.children||[];
  var idx=parseInt(i,10);
  if(!isFinite(idx)||idx<0||idx>=kids.length) return syJson({ok:false});
  B.target=kids[idx]; syMarkTarget(); return syJson({ok:true});
}
function syTree(){ var tree=syBuildTree(); return syJson({ok:true,items:tree.items,truncated:tree.truncated,count:tree.count}); }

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
      out.push({
        rule: rule, method: "element", attr: "", score: 80 - i * 2,
        reason: "视频/播放器元素 · " + acTag(el), count: 1, first: acAbs(src).slice(0, 200), el: el
      });
    }
    return { candidates: out.slice(0, 6), note: out.length ? "找到视频/iframe 元素" : "未找到可用的 video/iframe 地址" };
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

window.__SY = window.__SY || {};
var api = window.__SY;
api.beginPick=syBeginPick; api.endPick=syEndPick; api.getPickInfo=syGetPickInfo;
api.setMethod=sySetMethod; api.setAttr=sySetAttr; api.setExtract=sySetExtract; api.setShowHtml=sySetShowHtml;
api.move=syMove; api.selectChild=sySelectChild; api.getKitSelection=syGetKitSelection;
api.related=syRelated; api.selectRelated=sySelectRelated;
api.tree=syTree; api.selectTreeNode=sySelectTreeNode; api.allResults=syAllResults;
api.previewRules=syPreviewRules;
api.autoCandidates=syAutoCandidates; api.applyAutoCandidate=syApplyAutoCandidate;
window.__SY_END_PICK=syEndPick;
})();
