// 广告拦截纯 JS 逻辑测试：从 AdBlockManager.java 抽取注入 WebView 的 JS 构建结果，
// 用 jsdom 验证 keep 白名单、广告选择器清理、预览/测试/关闭恢复。Android 原生设置 UI 不在此覆盖范围。
const fs = require('fs');
const path = require('path');
let JSDOM;
try {
  ({ JSDOM } = require('jsdom'));
} catch (e) {
  console.error('Missing dependency jsdom. Run `npm install` in tools/tests first.');
  process.exit(1);
}
const javaPath = path.resolve(__dirname, '../../android/src/cn/shiyuan/AdBlockManager.java');
const javaSrc = fs.readFileSync(javaPath, 'utf8');
let failed = 0;
function ok(name, cond, detail) {
  if (cond) console.log('PASS', name);
  else { failed++; console.log('FAIL', name, detail == null ? '' : detail); }
}
function unescapeJava(s) {
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i++];
    if (c !== '\\') { out += c; continue; }
    const n = s[i++];
    switch (n) {
      case 'n': out += '\n'; break;
      case 'r': out += '\r'; break;
      case 't': out += '\t'; break;
      case 'b': out += '\b'; break;
      case 'f': out += '\f'; break;
      case '"': out += '"'; break;
      case "'": out += "'"; break;
      case '\\': out += '\\'; break;
      case 'u': { const h = s.slice(i, i + 4); i += 4; out += String.fromCharCode(parseInt(h, 16)); break; }
      default: out += n;
    }
  }
  return out;
}
function extractStringConstants(src) {
  const map = {};
  const re = /static final String (\w+)\s*=\s*((?:\s*"(?:\\.|[^"\\])*"\s*\+?\s*)+);/g;
  let m;
  while ((m = re.exec(src))) {
    const lits = [];
    const re2 = /"((?:\\.|[^"\\])*)"/g;
    let x;
    while ((x = re2.exec(m[2]))) lits.push(unescapeJava(x[1]));
    map[m[1]] = lits.join('');
  }
  return map;
}
function findMethodBody(src, name) {
  const re = new RegExp('static String ' + name + '\\s*\\(');
  const m = re.exec(src);
  if (!m) throw new Error('AdBlockManager: method not found: ' + name);
  let i = src.indexOf('{', m.index + m[0].length);
  let depth = 0;
  const start = i;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start + 1, i); }
  }
  throw new Error('AdBlockManager: unclosed method: ' + name);
}
// 把 Java 的 return 字符串拼接表达式还原成 JS：字符串字面量 + 常量（如 KEEP_JS）+ cfg.toString()。
function javaReturnJs(body, consts, cfg) {
  const ri = body.indexOf('return ');
  if (ri < 0) throw new Error('AdBlockManager: method has no return: ' + JSON.stringify(body.slice(0, 80)));
  let i = ri + 7;
  let out = '';
  while (i < body.length) {
    const c = body[i];
    if (c === ';') break;
    if (/\s|\+|\(|\)/.test(c)) { i++; continue; }
    if (c === '"') {
      let j = i + 1, raw = '';
      while (j < body.length) {
        if (body[j] === '\\') { raw += body[j] + body[j + 1]; j += 2; continue; }
        if (body[j] === '"') break;
        raw += body[j++];
      }
      out += unescapeJava(raw);
      i = j + 1;
      continue;
    }
    let j = i;
    while (j < body.length && /[A-Za-z0-9_.]/.test(body[j])) j++;
    const tok = body.slice(i, j);
    if (consts[tok] !== undefined) out += consts[tok];
    else if (tok === 'cfg.toString') out += JSON.stringify(cfg);
    else throw new Error('AdBlockManager: cannot resolve token ' + tok + ' in ' + JSON.stringify(body.slice(Math.max(0, i - 20), i + 40)));
    i = j;
  }
  return out;
}
const consts = extractStringConstants(javaSrc);
function jsFor(name, cfg) {
  return javaReturnJs(findMethodBody(javaSrc, name), consts, cfg || {});
}
function loadDom(html) {
  const dom = new JSDOM(html, { url: 'https://e.test/p/1', runScripts: 'outside-only' });
  return dom;
}

// 1) keep 选择器 / 白名单匹配
{
  const dom = loadDom('<html><body><div class="article"><div class="ad" id="in">广告1</div><p class="promo" id="promo">推广</p></div><div class="ad" id="out">广告2</div></body></html>');
  const w = dom.window;
  w.eval(consts.KEEP_JS || 'function syAdKeepRoots(){return []}function syAdKept(){return false}');
  const roots = w.syAdKeepRoots(['.article']);
  ok('keep roots collected', roots.length === 1 && roots[0] === w.document.querySelector('.article'));
  ok('element inside keep root is kept', w.syAdKept(w.document.getElementById('in'), ['.article'], roots) === true);
  ok('keep root itself is kept', w.syAdKept(w.document.querySelector('.article'), ['.article'], roots) === true);
  ok('element outside keep root is not kept', w.syAdKept(w.document.getElementById('out'), ['.article'], roots) === false);
  ok('invalid keep selector ignored', w.syAdKept(w.document.getElementById('out'), ['[bad', '.article'], roots) === false);
  ok('keep selector fallback matches element', w.syAdKept(w.document.getElementById('promo'), ['.promo'], w.syAdKeepRoots(['[bad'])) === true);
  dom.window.close();
}

// 2) apply：保留 keep 根内广告，清理根外广告；关闭后恢复
{
  const html = '<html><body><div class="article"><div class="ad" id="in">广告1</div></div><div class="ad" id="out">广告2</div><div class="promo" id="promo">推广</div></body></html>';
  const dom = loadDom(html);
  const w = dom.window;
  const res = JSON.parse(w.eval(jsFor('buildApplyJs', { sel: ['.ad'], keep: ['.article'], delay: 700, maxPending: 2000 })));
  const inn = w.document.getElementById('in');
  const out = w.document.getElementById('out');
  const promo = w.document.getElementById('promo');
  ok('apply with keep reports kept element untouched', res.ok === 1 && res.total === 1 && res.counts.length === 1 && res.counts[0] === 1, JSON.stringify(res));
  ok('apply hides ad outside keep root', out.style.getPropertyValue('display') === 'none' && out.hasAttribute('hidden'));
  ok('apply keeps ad inside keep root', !inn.hasAttribute('hidden') && inn.style.getPropertyValue('display') === '');
  ok('apply does not touch other selectors', !promo.hasAttribute('hidden'));
  ok('apply with keep injects no global CSS', !w.document.getElementById('__syAdCss'));
  const restored = w.eval(jsFor('buildDisableJs'));
  ok('disable restores hidden element', restored === 1 && !out.hasAttribute('hidden') && out.style.getPropertyValue('display') === '' && w.__syAdDisabled === true, String(restored));
  dom.window.close();
}

// 3) apply：keep 为空时启用 CSS 兜底；多个选择器统计；无效选择器不崩
{
  const html = '<html><body><div class="ad">广告1</div><div class="ad">广告2</div><div class="promo">推广</div></body></html>';
  const dom = loadDom(html);
  const w = dom.window;
  const res = JSON.parse(w.eval(jsFor('buildApplyJs', { sel: ['.ad'], keep: [], delay: 700, maxPending: 2000 })));
  const st = w.document.getElementById('__syAdCss');
  ok('apply without keep uses CSS fallback', res.ok === 1 && res.total === 2 && res.counts[0] === 2 && res.css === true && res.style === true, JSON.stringify(res));
  ok('ad CSS style injected', !!st && /\.ad\{display:none!important\}/.test(st.textContent || ''), st ? st.textContent : '');
  const res2 = JSON.parse(w.eval(jsFor('buildApplyJs', { sel: ['[bad', '.ad'], keep: [], delay: 700, maxPending: 2000 })));
  ok('invalid ad selector ignored without breaking apply', res2.ok === 1 && res2.counts[0] === 0 && res2.counts[1] === 2, JSON.stringify(res2));
  const resRepeat = JSON.parse(w.eval(jsFor('buildApplyJs', { sel: ['.ad'], keep: [], delay: 700, maxPending: 2000 })));
  ok('repeated apply keeps hit count stable', resRepeat.ok === 1 && resRepeat.total === 2 && resRepeat.counts[0] === 2, JSON.stringify(resRepeat));
  const restored = w.eval(jsFor('buildDisableJs'));
  ok('disable removes CSS and restores ads', restored === 2 && !w.document.getElementById('__syAdCss'), String(restored));
  ok('disable clears cached keep roots', Array.isArray(w.__syAdKeepRoots) && w.__syAdKeepRoots.length === 0);
  dom.window.close();
}

// 4) preview：只高亮未被 keep 保护且命中的元素；clear 恢复
{
  const html = '<html><body><div class="article"><div class="ad" id="in">广告1</div></div><div class="ad" id="out">广告2</div></body></html>';
  const dom = loadDom(html);
  const w = dom.window;
  const n = w.eval(jsFor('buildPreviewJs', { sel: '.ad', keep: ['.article'] }));
  const inn = w.document.getElementById('in');
  const out = w.document.getElementById('out');
  ok('preview highlights only unprotected ad', n === 1 && out.style.getPropertyValue('outline') !== '' && inn.style.getPropertyValue('outline') === '', String(n));
  const cleared = w.eval(jsFor('buildPreviewClearJs'));
  ok('preview clear restores outline', cleared === 1 && out.style.getPropertyValue('outline') === '', String(cleared));
  dom.window.close();
}

// 5) test：统计命中与保留数量
{
  const html = '<html><body><div class="article"><div class="ad" id="in">广告1</div></div><div class="ad" id="out">广告2</div></body></html>';
  const dom = loadDom(html);
  const w = dom.window;
  const res = JSON.parse(w.eval(jsFor('buildTestJs', { sel: '.ad', keep: ['.article'] })));
  ok('test reports count/kept/samples', res.ok === true && res.count === 2 && res.kept === 1 && res.samples.length === 1 && res.samples[0] === 'div#out.ad', JSON.stringify(res));
  const bad = JSON.parse(w.eval(jsFor('buildTestJs', { sel: '[bad', keep: [] })));
  ok('test reports invalid selector gracefully', bad.ok === false && typeof bad.error === 'string', JSON.stringify(bad));
  dom.window.close();
}

if (failed) { console.error(failed + ' test(s) failed'); process.exit(1); }
console.log('ALL PASS');
