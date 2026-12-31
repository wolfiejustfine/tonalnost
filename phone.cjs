// Optional Windows shortcut. The personal installation address is stable.
// No server, Wi-Fi sharing, firewall changes or runtime dependencies are needed.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8').trim();
const link = read('install.url.txt');
const graphic = read('install-qr.svg');
const html = `<!DOCTYPE html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Тональность на iPhone</title>
<style>
  :root { color-scheme:light dark; background:#fff; color:#232326; --link:#ae4119; --muted:#59595c }
  body { margin:auto; max-width:860px; padding:24px; font:18px/1.5 system-ui,sans-serif; min-height:calc(100dvh - 48px); display:grid; align-items:center }
  main { display:grid; align-items:center; grid-template-columns:1fr minmax(240px,38%); gap:40px }
  h1 { font:600 clamp(28px,4vw,36px)/1.2 Georgia,serif; margin:0 0 24px }
  ol { padding-left:1.35em }
  li { margin:12px 0; padding-left:6px }
  li::marker { color:var(--link); font-weight:bold }
  p { color:var(--muted); font-size:16px }
  a { color:var(--link); text-underline-offset:4px; display:inline-block; padding:10px 0; font-weight:600 }
  a:focus-visible { outline:3px solid var(--link); outline-offset:3px }
  svg { display:block; width:100%; background:#fff; fill:#101010 }
  @media (prefers-color-scheme:dark) { :root { background:#151517; color:#f5f5f5; --link:#ffab78; --muted:#cdcdcf } }
  @media (max-width:680px) { main { display:flex; flex-direction:column; gap:18px } svg { max-width:264px } }
</style></head>
<body><main>
<section>
  <h1>Тональность на iPhone</h1>
  <ol>
    <li>Наведите камеру iPhone на код и откройте ссылку в Safari.</li>
    <li>Нажмите «Поделиться» и выберите «На экран Домой». Если есть пункт «Открыть как веб-приложение», включите его. Нажмите «Добавить».</li>
    <li>Запустите приложение с экрана «Домой» при включённом интернете и дождитесь надписи <strong>«Доступно офлайн»</strong>.</li>
  </ol>
  <p>Теперь можно петь без интернета. Компьютер для запуска не нужен.</p>
  <a href="${link}">Открыть в браузере</a>
</section>
${graphic}
</main></body></html>`;
fs.writeFileSync(path.join(__dirname,'install.html'),html);
