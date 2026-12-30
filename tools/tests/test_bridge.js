const fs = require('fs');
const path = require('path');
let JSDOM;
try {
  ({ JSDOM } = require('jsdom'));
} catch (e) {
  console.error('Missing dependency jsdom. Run `npm install` in tools/tests first.');
  process.exit(1);
}
const repo = path.resolve(__dirname, '../..');
const assets = path.resolve(__dirname, '../../android/assets');
const core = fs.readFileSync(path.join(assets, 'bridge.js'), 'utf8');
const pick = fs.readFileSync(path.join(assets, 'bridge_pick.js'), 'utf8');
const auto = fs.readFileSync(path.join(assets, 'bridge_pick_auto.js'), 'utf8');
const kit = fs.readFileSync(path.join(assets, 'bridge_kit.js'), 'utf8');
function load(html, url = 'https://e.test/p/1', withAuto = true) {
  const dom = new JSDOM(html, { url, runScripts: 'outside-only' });
  const w = dom.window;
  w.ShiYuan = { onPick() {} };
  w.eval(core); w.eval(pick); if (withAuto) w.eval(auto); w.eval(kit);
  w.__SY.sync(JSON.stringify({ url, baseUrl: url, mode: 'rss', rules: { rss: {}, book: {} }, kit: {}, ctype: 'text' }));
  return w;
}
let failed = 0;
function ok(name, cond, detail) {
  if (cond) console.log('PASS', name);
  else { failed++; console.log('FAIL', name, detail == null ? '' : detail); }
}
function cfg(over) {
  const base = {
    types: ['text'], pages: 0, episodes: false, textFirstPageOnly: true, httpsImg: true,
    sel: { text: '.article' }, attr: {}, follow: { jump: 1, line: 1, auto: true }
  };
  return Object.assign(base, over || {});
}
// 直接执行生成的正文规则，便于断言输出 HTML（selfCheckPage 只返回统计）。
function execRule(w, html, url, c, iframeMap) {
  const rule = w.__SY.buildContent(JSON.stringify(c));
  const code = rule.replace(/^<js>\s*/i, '').replace(/<\/js>\s*$/i, '');
  w.__testSrc = String(html);
  w.__testBase = url;
  w.__testJava = { ajax(u) { return (iframeMap && iframeMap[String(u)]) || ''; } };
  const out = w.eval('(function(){var src=__testSrc,baseUrl=__testBase,java=__testJava;' + code + ';return typeof result!=="undefined"?result:"";})()');
  const doc = new w.DOMParser().parseFromString(String(out), 'text/html');
  return { rule, out: String(out), doc };
}
(async () => {
  const html = '<html><body><div class="article"><h1>标题</h1><p>' + '正文内容'.repeat(50) + '</p><img class="cover" src="https://e.test/1.jpg"><img class="cover" src="https://e.test/2.jpg"></div><nav class="pager"><a href="/p/1">1</a><a href="/p/2">2</a><a href="/p/3">3</a><a href="/p/2">下一页</a></nav></body></html>';
  const w0 = load(html, 'https://e.test/p/1', false);
  ok('core does not expose auto before module load', typeof w0.__SY.autoCandidates === 'undefined');
  const w = load(html);
  ok('auto module loads', typeof w.__SY.autoCandidates === 'function');
  const img = JSON.parse(w.__SY.autoCandidates('kit.image', 'image'));
  ok('auto image candidates', img.candidates.length > 0, JSON.stringify(img).slice(0, 200));
  const page = JSON.parse(w.__SY.autoCandidates('kit.page', 'next'));
  ok('auto page candidates', page.candidates.length > 0);
  const batch = JSON.parse(w.__SY.probeKitBatch(JSON.stringify([{ key: 'kit.text', type: 'text', sel: '.article' }, { key: 'kit.page', type: 'page', sel: '.pager' }]), '{}'));
  ok('batch kit probe', batch.results.length === 2 && batch.results[0].probe.ok, JSON.stringify(batch).slice(0, 200));
  const textCfg = cfg();
  const rule = w.__SY.buildContent(JSON.stringify(textCfg));
  ok('content rule has no ad config', !/"ad":|adSel|adImg|adText/.test(rule));
  ok('generated rules contain no internal cut markers', !/@sy:/.test(rule));
  console.log('SIZE text-only', rule.length, '(baseline 18421)');
  ok('text-only rule trimmed significantly', rule.length < 9000, rule.length);
  ok('text-only rule drops video/image/episode/page code', !/player_aaaa|rpvsel|httpsUp|data-pages/.test(rule));
  const sc = JSON.parse(w.__SY.selfCheckPage(html, 'https://e.test/p/1', JSON.stringify(textCfg), ''));
  ok('text self-check', sc.ok && sc.textLen > 50 && sc.images === 0 && sc.videos === 0 && sc.episodes === 0, JSON.stringify(sc).slice(0, 200));
  {
    const r = execRule(w, html, 'https://e.test/p/1', textCfg);
    ok('text-only rule output', r.doc.getElementById('rptxt') && !r.doc.getElementById('rpvbox') && !r.doc.getElementById('rpimg') && !r.doc.getElementById('rpep') && !r.doc.getElementById('rpnext'), r.out.slice(0, 200));
  }
  const vcfg = cfg({ types: ['video'], sel: {}, videoUrl: 'https://e.test/real.m3u8' });
  const vr = JSON.parse(w.__SY.selfCheckPage('<html><body><video src="blob:fake"></video></body></html>', 'https://e.test/p/1', JSON.stringify(vcfg), ''));
  ok('fixed video URL used', vr.videos === 1, JSON.stringify(vr).slice(0, 200));
  {
    const fixedRule = w.__SY.buildContent(JSON.stringify(vcfg));
    console.log('SIZE video-fixed', fixedRule.length, '(baseline 22351)');
    ok('fixed video rule trimmed significantly', fixedRule.length < 9000, fixedRule.length);
    ok('fixed video rule drops dynamic extraction', !/player_aaaa/.test(fixedRule));
    const r = execRule(w, '<html><body><video src="https://e.test/ignored.m3u8"></video></body></html>', 'https://e.test/p/1', vcfg);
    const v = r.doc.querySelector('#rpvbox .rpv');
    ok('fixed video rule uses fixed URL', !!v && v.getAttribute('data-v') === 'https://e.test/real.m3u8', r.out.slice(0, 160));
  }
  const iframeCfg = cfg({ types: ['video'], sel: { video: 'iframe' } });
  const player = '<html><body><script>var player_aaaa={"url":"https:\\/\\/e.test\\/v.m3u8","encrypt":0};</script></body></html>';
  const ir = JSON.parse(w.__SY.selfCheckPage('<html><body><iframe src="/player.html"></iframe></body></html>', 'https://e.test/p/1', JSON.stringify(iframeCfg), '', JSON.stringify({ 'https://e.test/player.html': player })));
  ok('iframe player self-check', ir.videos === 1, JSON.stringify(ir).slice(0, 200));
  {
    const iframeRule = w.__SY.buildContent(JSON.stringify(iframeCfg));
    console.log('SIZE video-iframe', iframeRule.length, '(baseline 22327)');
    ok('iframe video rule trimmed', iframeRule.length < 16000, iframeRule.length);
    ok('iframe video rule keeps player_aaaa', /player_aaaa/.test(iframeRule));
    const r = execRule(w, '<html><body><iframe src="/player.html"></iframe></body></html>', 'https://e.test/p/1', iframeCfg, { 'https://e.test/player.html': player });
    const v = r.doc.querySelector('#rpvbox .rpv');
    ok('iframe player_aaaa encrypt=0 URL', !!v && v.getAttribute('data-v') === 'https://e.test/v.m3u8', r.out.slice(0, 160));
    const url1 = 'https://e.test/v1.m3u8';
    const enc1 = '<html><body><script>var player_aaaa={"url":"' + encodeURIComponent(url1) + '","encrypt":1};</script><!-- padding padding padding padding --></body></html>';
    const r1 = execRule(w, '<html><body><iframe src="/player.html"></iframe></body></html>', 'https://e.test/p/1', iframeCfg, { 'https://e.test/player.html': enc1 });
    const v1 = r1.doc.querySelector('#rpvbox .rpv');
    ok('iframe player_aaaa encrypt=1 URL', !!v1 && v1.getAttribute('data-v') === url1, r1.out.slice(0, 160));
    const url2 = 'https://e.test/v2.m3u8';
    const enc2 = '<html><body><script>var player_aaaa={"url":"' + Buffer.from(url2).toString('base64') + '","encrypt":2};</script><!-- padding padding padding padding --></body></html>';
    const r2 = execRule(w, '<html><body><iframe src="/player.html"></iframe></body></html>', 'https://e.test/p/1', iframeCfg, { 'https://e.test/player.html': enc2 });
    const v2 = r2.doc.querySelector('#rpvbox .rpv');
    ok('iframe player_aaaa encrypt=2 URL', !!v2 && v2.getAttribute('data-v') === url2, r2.out.slice(0, 160));
  }
  {
    const directCfg = cfg({ types: ['video'], sel: { video: 'video' } });
    const r = execRule(w, '<html><body><video src="https://e.test/direct.m3u8"></video></body></html>', 'https://e.test/p/1', directCfg);
    const v = r.doc.querySelector('#rpvbox .rpv');
    ok('dynamic video selector extraction', !!v && v.getAttribute('data-v') === 'https://e.test/direct.m3u8', r.out.slice(0, 160));
  }
  {
    const epCfg = cfg({ types: ['video'], sel: { ep: '.eps' }, videoUrl: 'https://e.test/fixed.m3u8' });
    const epHtml = '<html><body><div class="eps"><a href="/e1">第1集</a><a href="/e2">第2集</a></div></body></html>';
    const r = execRule(w, epHtml, 'https://e.test/p/1', epCfg);
    ok('episodes branch still works', r.doc.querySelectorAll('#rpep .ep').length === 2, r.out.slice(0, 200));
  }
  {
    const pageCfg = cfg({ sel: { text: '.article', page: '.pager' } });
    const pageRule = w.__SY.buildContent(JSON.stringify(pageCfg));
    ok('paging branch adds rpnext', /rpnext/.test(pageRule) && /data-next/.test(pageRule));
    const r = execRule(w, html, 'https://e.test/p/1', pageCfg);
    const nx = r.doc.getElementById('rpnext');
    ok('paging output has next URL and pages', !!nx && nx.getAttribute('data-next') === 'https://e.test/p/2' && nx.getAttribute('data-pages') === '3', nx ? nx.outerHTML : r.out.slice(0, 200));
    const ps = JSON.parse(w.__SY.selfCheckPage(html, 'https://e.test/p/1', JSON.stringify(pageCfg), '.pager'));
    ok('self-check keeps page info', ps.ok && ps.next === 'https://e.test/p/2' && ps.total === 3, JSON.stringify(ps));
  }
  {
    const imgCfg = cfg({ types: ['text', 'image'], sel: { text: '.article', image: '.cover' } });
    const r = execRule(w, html, 'https://e.test/p/1', imgCfg);
    ok('text+image keeps image and text output', r.doc.querySelectorAll('#rpimg img').length === 2 && r.doc.getElementById('rptxt') && r.doc.getElementById('rptxt').textContent.length > 50, r.out.slice(0, 200));
  }
  {
    const jumpCfg = cfg({ sel: { text: '.article', jump: '.play' } });
    const jumpHtml = '<html><body><div class="article"><p>' + '旧页正文'.repeat(60) + '</p></div><a class="play" href="https://e.test/play/1.html">立即播放</a></body></html>';
    const playHtml = '<html><body><div class="article"><p>' + '跳转后的正文'.repeat(60) + '</p></div></body></html>';
    const jumpRule = w.__SY.buildContent(JSON.stringify(jumpCfg));
    ok('jump branch adds follow code', /java\.ajax/.test(jumpRule), jumpRule.length);
    const r = execRule(w, jumpHtml, 'https://e.test/p/1', jumpCfg, { 'https://e.test/play/1.html': playHtml });
    ok('jump branch extracts target page', /跳转后的正文/.test(r.out) && !/旧页正文/.test(r.out), r.out.slice(0, 200));
  }

  // 阅读模式：按正文规则提取 HTML，供编辑页预览。
  const rd = load('<html><body><div class="article"><p>第一段正文</p><p>第二段正文</p></div></body></html>');
  const rdo = JSON.parse(rd.__SY.readerContent('@css:.article@html'));
  ok('readerContent extracts html', rdo.ok && /第一段正文/.test(rdo.html || ''), rdo.error || '');
  const rdbad = JSON.parse(rd.__SY.readerContent('@css:.not-exist@html'));
  ok('readerContent reports miss', !rdbad.ok && !!rdbad.error, JSON.stringify(rdbad));
  const rdjs = JSON.parse(rd.__SY.readerContent('<js>var result="<div class=\'x\'>JS 正文</div>";</js>'));
  ok('readerContent executes js rule', rdjs.ok && /JS 正文/.test(rdjs.html || ''), rdjs.error || '');

  // 安全点选：默认关闭；开启时内容点选跳过全屏广告浮层；广告点选穿透遮罩选到广告层。
  const dpick = load('<html><body><div class="content"><p>正文</p></div></body></html>');
  dpick.__SY.beginPick(JSON.stringify({ key: 'kit.text', kind: 'content' }));
  ok('safePick defaults off', !dpick.document.getElementById('__sy_pickmask'));
  dpick.__SY.endPick();
  const p = load('<html><body><div class="content"><p>正文</p></div></body></html>');
  p.__SY.beginPick(JSON.stringify({ key: 'kit.text', kind: 'content', safePick: false }));
  ok('safePick off creates no mask', !p.document.getElementById('__sy_pickmask'));
  p.__SY.endPick();
  const sp = load('<html><body><div class="content"><p>正文</p></div><div class="ad-overlay" style="position:fixed;inset:0;z-index:9999">广告</div></body></html>');
  const spContent = sp.document.querySelector('.content');
  const spOverlay = sp.document.querySelector('.ad-overlay');
  sp.document.elementsFromPoint = () => [sp.document.getElementById('__sy_pickmask'), spOverlay, spContent];
  sp.__SY.beginPick(JSON.stringify({ key: 'kit.text', kind: 'content', safePick: true }));
  ok('safePick on creates mask', !!sp.document.getElementById('__sy_pickmask'));
  sp.document.getElementById('__sy_pickmask').dispatchEvent(new sp.MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 }));
  const spInfo = JSON.parse(sp.__SY.getPickInfo());
  ok('safePick content skips fullscreen ad overlay', spInfo.rule === '@css:div.content', spInfo.rule);
  sp.__SY.endPick();
  ok('endPick removes mask', !sp.document.getElementById('__sy_pickmask'));
  const q = load('<html><body><div class="content"><p>正文</p></div><div class="ad-overlay" style="position:fixed;inset:0;z-index:9999">广告</div></body></html>');
  const ad = q.document.querySelector('.ad-overlay');
  q.document.elementsFromPoint = () => [q.document.getElementById('__sy_pickmask'), ad, q.document.querySelector('.content')];
  q.__SY.beginPick(JSON.stringify({ key: '__ad', kind: 'ad', safePick: true, pickAd: true }));
  q.document.getElementById('__sy_pickmask').dispatchEvent(new q.MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 }));
  const adInfo = JSON.parse(q.__SY.getPickInfo());
  ok('ad pick selects overlay', adInfo.rule === '@css:div.ad-overlay', adInfo.rule);
  q.__SY.endPick();

  // 源码清理与构建脚本去掉了 /tmp 兜底。
  const pickReadable = fs.readFileSync(path.join(repo, 'tools/image-ui/bridge_pick.readable.js'), 'utf8');
  const autoReadable = fs.readFileSync(path.join(repo, 'tools/image-ui/bridge_pick_auto.readable.js'), 'utf8');
  ok('unused pick functions removed', !/\bfunction\s+(inferList|syParentDepth)\b/.test(pickReadable));
  ok('unused auto functions removed', !/\bfunction\s+(acContains|acUses|acValueText)\b/.test(autoReadable));
  const buildKitSrc = fs.readFileSync(path.join(repo, 'tools/image-ui/build_kit.js'), 'utf8');
  const buildPickSrc = fs.readFileSync(path.join(repo, 'tools/image-ui/build_pick.js'), 'utf8');
  ok('build scripts have no /tmp/minify fallback', !/\/tmp\/minify/.test(buildKitSrc + buildPickSrc));

  if (failed) { console.error(failed + ' test(s) failed'); process.exit(1); }
  console.log('ALL PASS');
})().catch((e) => { console.error(e); process.exit(1); });
