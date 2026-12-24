const fs = require('fs');
const path = require('path');
let minify, csso;
try {
  ({ minify } = require('terser'));
} catch (e) {
  console.error('Missing dependency terser. Run `npm install` in tools/image-ui first.');
  process.exit(1);
}
try {
  csso = require('csso');
} catch (e) {
  console.error('Missing dependency csso. Run `npm install` in tools/image-ui first.');
  process.exit(1);
}

(async () => {
  const dir = __dirname;
  const uiSrc = fs.readFileSync(dir + '/image_ui.js', 'utf8');
  const ui = await minify(uiSrc, { ecma: 5, compress: { passes: 3, ecma: 5 }, mangle: true, format: { comments: false, ecma: 5 } });
  if (ui.error) throw ui.error;
  const cssSrc = fs.readFileSync(dir + '/image_ui.css', 'utf8');
  const css = csso.minify(cssSrc, { restructure: true });

  let src = fs.readFileSync(dir + '/kit_src.js', 'utf8');
  src = src.replace('__RP_UI_SCRIPT__', () => JSON.stringify('<script>' + ui.code + '</script>'));
  src = src.replace('__RP_IMAGE_CSS__', () => JSON.stringify(css.css));

  // 保留 /*@sy:if ...*/ 标记，供运行时按配置裁剪正文规则分支（ruleSlim）。
  // 关闭跨语句合并，避免压缩器把变量声明移过标记注释导致裁剪区间错位。
  const out = await minify(src, {
    ecma: 5,
    compress: { passes: 3, ecma: 5, join_vars: false, sequences: false, collapse_vars: false },
    mangle: true,
    format: { comments: /@sy:(?:if [\w|]+|end)/, ecma: 5 }
  });
  if (out.error) throw out.error;
  assertRuleMarkers(out.code);
  const dest = path.resolve(dir, '../../android/assets/bridge_kit.js');
  fs.writeFileSync(dest, out.code);
  console.log('ui  ', uiSrc.length, '->', ui.code.length);
  console.log('css ', cssSrc.length, '->', css.css.length);
  console.log('kit ', src.length, '->', out.code.length);
  console.log('out ', dest);
})().catch((e) => { console.error(e); process.exit(1); });

function assertRuleMarkers(code) {
  const markers = code.match(/\/\*@sy:[^*]*\*\//g) || [];
  let depth = 0;
  for (const m of markers) {
    if (m.startsWith('/*@sy:if ')) depth++;
    else if (m === '/*@sy:end*/') depth--;
    else throw new Error('Unexpected rule marker: ' + m);
    if (depth < 0 || depth > 1) throw new Error('Rule markers are not balanced: ' + markers.join(' '));
  }
  if (depth !== 0) throw new Error('Rule markers are not closed: ' + markers.join(' '));
}
