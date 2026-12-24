const fs = require('fs');
const path = require('path');
let JSDOM;
try { ({ JSDOM } = require('jsdom')); } catch (e) { ({ JSDOM } = require('/tmp/sy-test/node_modules/jsdom')); }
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
  const cfg = { types: ['text'], pages: 0, episodes: false, textFirstPageOnly: true, httpsImg: true, sel: { text: '.article' }, attr: {}, follow: { jump: 1, line: 1, auto: true } };
  const rule = w.__SY.buildContent(JSON.stringify(cfg));
  ok('content rule has no ad config', !/"ad":|adSel|adImg|adText/.test(rule));
  const sc = JSON.parse(w.__SY.selfCheckPage(html, 'https://e.test/p/1', JSON.stringify(cfg), ''));
  ok('text self-check', sc.ok && sc.textLen > 50, JSON.stringify(sc).slice(0, 200));
  const vcfg = { types: ['video'], pages: 0, episodes: false, textFirstPageOnly: true, httpsImg: true, sel: {}, attr: {}, videoUrl: 'https://e.test/real.m3u8', follow: { jump: 1, line: 1, auto: true } };
  const vr = JSON.parse(w.__SY.selfCheckPage('<html><body><video src="blob:fake"></video></body></html>', 'https://e.test/p/1', JSON.stringify(vcfg), ''));
  ok('fixed video URL used', vr.videos === 1, JSON.stringify(vr).slice(0, 200));
  const iframeCfg = { types: ['video'], pages: 0, episodes: false, textFirstPageOnly: true, httpsImg: true, sel: { video: 'iframe' }, attr: {}, follow: { jump: 1, line: 1, auto: true } };
  const player = '<html><body><script>var player_aaaa={"url":"https:\\/\\/e.test\\/v.m3u8","encrypt":0};</script></body></html>';
  const ir = JSON.parse(w.__SY.selfCheckPage('<html><body><iframe src="/player.html"></iframe></body></html>', 'https://e.test/p/1', JSON.stringify(iframeCfg), '', JSON.stringify({ 'https://e.test/player.html': player })));
  ok('iframe player self-check', ir.videos === 1, JSON.stringify(ir).slice(0, 200));
  const p = load('<html><body><div class="content"><p>正文</p></div></body></html>');
  p.__SY.beginPick(JSON.stringify({ key: 'kit.text', kind: 'content', safePick: false }));
  ok('safePick off creates no mask', !p.document.getElementById('__sy_pickmask'));
  p.__SY.endPick();
  const q = load('<html><body><div class="content"><p>正文</p></div><div class="ad-overlay" style="position:fixed;inset:0;z-index:9999">广告</div></body></html>');
  const ad = q.document.querySelector('.ad-overlay');
  q.document.elementsFromPoint = () => [q.document.getElementById('__sy_pickmask'), ad, q.document.querySelector('.content')];
  q.__SY.beginPick(JSON.stringify({ key: '__ad', kind: 'ad', safePick: true, pickAd: true }));
  q.document.getElementById('__sy_pickmask').dispatchEvent(new q.MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 }));
  const adInfo = JSON.parse(q.__SY.getPickInfo());
  ok('ad pick selects overlay', adInfo.rule === '@css:div.ad-overlay', adInfo.rule);
  q.__SY.endPick();
  if (failed) { console.error(failed + ' test(s) failed'); process.exit(1); }
  console.log('ALL PASS');
})();
