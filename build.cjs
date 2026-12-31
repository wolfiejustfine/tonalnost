const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname, file), 'utf8');
const fonts = [];
const licenses = [];
for (const name of ['onest','lora']) {
  const dir = path.dirname(require.resolve('@fontsource-variable/' + name + '/package.json'));
  licenses.push(read(path.join(dir, 'LICENSE')));
  const faces = read(path.join(dir, 'wght.css')).match(/@font-face[^}]+}/g);
  for (const face of faces.filter(f => /-(latin|cyrillic)-wght-normal/.test(f))) {
    fonts.push(face.replace(/url\(\.\/(.*?)\)/, (_, file) =>
      'url(data:font/woff2;base64,' + fs.readFileSync(path.join(dir,file)).toString('base64') + ')'));
  }
}
const mp3Dir = path.dirname(require.resolve('mpg123-decoder'));
licenses.push(read('THIRD_PARTY.txt'));
const vars = {
  DECODER: Buffer.from(read(path.join(mp3Dir,'dist','mpg123-decoder.min.js')).split('//# sourceMappingURL=')[0]).toString('base64'),
  LICENSES: licenses.join('\n'), FONTS: fonts.join('\n'), CSS: read('style.css'),
  ENGINE: read('music.js'), EXAMPLE: JSON.stringify(read('song.txt').trim()), APP: read('app.js'),
  GUITAR: read('guitar.js'), SHAPES:read('shapes.js'), DETECT:read('detect-audio.js'),
  SONGS:read('songs.js'), PLAYER:read('player.js'), IMPORTS:read('imports.js'),
  BULKLYRICS:read('bulk-lyrics.js'), BULKUI:read('bulk-ui.js'),
  CATALOG:JSON.stringify(require('./book.cjs')().concat(require('./extras.json'))).replaceAll('<','\\u003c'),
  OFFLINE: read('offline.js'), QR:read('install-qr.svg'), SITE:read('install.url.txt').trim()
};
const tags = '<link rel="manifest" href="./app.webmanifest" crossorigin="use-credentials">\n' +
  '<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">';
const template = read('page.html');
const webAssets = ['app.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png'];
const hash = require('node:crypto').createHash('sha256');
for (const part of [template, ...Object.values(vars), tags, read('sw.js')]) hash.update(part);
for (const asset of webAssets) hash.update(fs.readFileSync(path.join(__dirname,asset)));
vars.VERSION = hash.digest('hex').slice(0,16);
const renderPage = web => template.replace(/%%([A-Z]+)%%/g, (_, key) => {
  if (key === 'WEBAPP') return web ? tags : '';
  if (!(key in vars)) throw Error('Unknown template key '+key);
  return vars[key];
});
const output = path.join(__dirname,'docs');
fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(__dirname, 'Тональность.html'), renderPage(false));
fs.writeFileSync(path.join(output,'.nojekyll'),'');
const html = renderPage(true);
const files = {'index.html': {body:html,type:'text/html; charset=utf-8'}};
fs.writeFileSync(path.join(output,'index.html'),html);
for (const asset of webAssets) {
  const png = asset.endsWith('.png');
  const data = fs.readFileSync(path.join(__dirname,asset));
  files[asset] = {body:data.toString(png ? 'base64':'utf8'),type:png ? 'image/png':'application/manifest+json'};
  fs.writeFileSync(path.join(output,asset),data);
}
const script = read('sw.js').replace('%%VERSION%%',vars.VERSION)
  .replace('/* BUNDLE */ {}',() => JSON.stringify(files));
fs.writeFileSync(path.join(output,'sw.js'),script);
console.log('Bundle version',vars.VERSION);
