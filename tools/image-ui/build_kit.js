const fs = require('fs');
const path = require('path');
function load(name) {
  try { return require(name); } catch (e) { return require('/tmp/minify/node_modules/' + name); }
}
const { minify } = load('terser');
const csso = load('csso');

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

  const out = await minify(src, { ecma: 5, compress: { passes: 3, ecma: 5 }, mangle: true, format: { comments: false, ecma: 5 } });
  if (out.error) throw out.error;
  const dest = path.resolve(dir, '../../android/assets/bridge_kit.js');
  fs.writeFileSync(dest, out.code);
  console.log('ui  ', uiSrc.length, '->', ui.code.length);
  console.log('css ', cssSrc.length, '->', css.css.length);
  console.log('kit ', src.length, '->', out.code.length);
  console.log('out ', dest);
})().catch((e) => { console.error(e); process.exit(1); });
