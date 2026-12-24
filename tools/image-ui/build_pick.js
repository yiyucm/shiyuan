const fs = require('fs');
const path = require('path');
let minify;
try {
  ({ minify } = require('terser'));
} catch (e) {
  console.error('Missing dependency terser. Run `npm install` in tools/image-ui first.');
  process.exit(1);
}

(async () => {
  const dir = __dirname;
  for (const pair of [
    ['bridge_pick.readable.js', '../../android/assets/bridge_pick.js'],
    ['bridge_pick_auto.readable.js', '../../android/assets/bridge_pick_auto.js']
  ]) {
    const src = fs.readFileSync(path.join(dir, pair[0]), 'utf8');
    const out = await minify(src, { compress: { passes: 3 }, mangle: true, format: { comments: false } });
    if (out.error) throw out.error;
    const dest = path.resolve(dir, pair[1]);
    fs.writeFileSync(dest, out.code);
    console.log(pair[0], src.length, '->', out.code.length, '=>', dest);
  }
})().catch((e) => { console.error(e); process.exit(1); });
