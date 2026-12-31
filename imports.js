// Source documents are handled locally. A URL may refer to a chart already
// present on the device, a self-contained fragment, or the user's own text file.
$('moreHome').onclick=$('more').onclick=()=>{
  $('extraTitle').textContent=atHome?'Меню песенника':'Меню песни';
  $('exportSong').open=false;
  $('extra').showModal();
  $('extra').scrollTop=0;
};
$('extra').addEventListener('click',e=>{
  if(e.target.closest('.menu-items button') && !e.target.closest('.zoom-row')) $('extra').close();
},true);
document.addEventListener('click',e=>{
  if(e.target.closest('#library,#edit,#more,#shapes,#simplify,#playHint')) transport?.pause();
},true);
let pendingWords=null;
function lyricsDialog({words='',readOnly=false,title='Слова песни',pending=null}={}) {
  pendingWords=pending;
  $('lyricsTitle').textContent=title;
  $('lyricsInfo').textContent=pending ? 'Пока есть только слова.' : readOnly ?
    'Слова уже сохранены. Изменить их вместе с аккордами можно в редакторе.' :
    'Вставьте слова по строкам. Проверьте автоматическую расстановку перед игрой.';
  $('lyricsText').readOnly=readOnly;
  $('lyricsText').value=words;
  $('lyricsSave').hidden=readOnly && !pending;
  $('lyricsSave').textContent=pending?'Добавить аккорды':'Добавить слова';
  $('lyricStatus').hidden=true;
  $('lyricsDialog').showModal();
  $('lyricsText').scrollTop=0;
}
$('lyricsOpen').onclick=$('attachWords').onclick=()=>{
  transport?.pause();
  const words=Songs.text(chart);
  lyricsDialog({words,readOnly:!!words});
};
$('bookWords').onclick=()=>lyricsDialog({words:draftLyrics,readOnly:true,title:bookEntry.name});
$('lyricsSave').onclick=()=>{
  if(pendingWords) {
    $('lyricsDialog').close();
    editor(true,pendingWords);
    return;
  }
  const combined=Songs.withLyrics(song.raw,$('lyricsText').value);
  if(combined===song.raw) {
    $('lyricStatus').textContent='Добавьте слова в поле выше или отредактируйте исходный текст.';
    $('lyricStatus').hidden=false;
    return;
  }
  $('lyricsDialog').close();
  editor(false);
  $('raw').value=combined;
  inspect();
  $('raw').focus();
  $('raw').setSelectionRange(0,0);
  $('raw').scrollTop=0;
};
async function shareLink() {
  let link;
  try { link=$('openSite').href.split('#')[0]+'#song='+Songs.encode(song); }
  catch {toast('Слишком длинная песня для ссылки. Скачайте TXT.');return;}
  if(navigator.share && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
    try {await navigator.share({title:song.name,url:link});return;}
    catch(e){ if(e.name==='AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(link);
    toast('Ссылка со словами, аккордами и тональностью скопирована');
  } catch {
    $('manualText').value=link;
    $('manual').showModal();
    $('manualText').select();
  }
}
$('shareSong').onclick=shareLink;
function openLink(value='',automatic=false) {
  transport?.pause();
  $('urlValue').value=value;
  $('urlManual').hidden=true;
  $('urlMessage').hidden=true;
  $('urlSave').disabled=false;
  $('urlDialog').showModal();
  if(automatic) $('urlForm').requestSubmit();
  else $('urlValue').focus();
}
$('pasteLink').onclick=$('libraryUrl').onclick=()=>openLink();
let linkRun=0,controller;
$('urlDialog').addEventListener('close',()=>{linkRun++;controller?.abort();});
function linkNotice(s,manual=false) {
  $('urlMessage').textContent=s;
  $('urlMessage').hidden=false;
  $('urlManual').hidden=!manual;
}
function acceptLink(result) {
  const prior=library.songs.find(s=>s.id===result.id || (s.name===result.name && s.raw===result.raw));
  if(!prior) library.songs.unshift(result);
  $('editor').close();
  $('urlDialog').close();
  openSong(prior||result);
  toast(prior?'Песня уже есть в библиотеке':'Песня добавлена на устройство');
}
function openLinkedDraft(entry,url) {
  $('urlDialog').close();
  if($('editor').open) {
    draftLink=url;
    if(entry) {
      bookEntry=entry;
      draftLyrics=entry.lyrics||'';
      $('name').value=entry.name;
      $('bookWords').hidden=!draftLyrics;
      $('fromBook').hidden=false;
      $('origin').hidden=!entry.url;
      $('origin').href=entry.url||'';
      $('songNote').textContent=entry.hint||bookHint(entry);
      inspect();
    }
  } else {editor(true,entry||null);draftLink=url;}
  $('audioStatus').hidden=false;
  $('audioStatus').textContent='Подбора пока нет. Вставьте свои аккорды или выберите «Из аудио». После сохранения эта ссылка откроет песню.';
}
$('urlManual').onclick=()=>openLinkedDraft(null,$('urlValue').value.trim());
$('urlForm').onsubmit=async e=>{
  e.preventDefault();
  const link=$('urlValue').value.trim();
  if(!Songs.address(link)) {linkNotice('Нужна полная ссылка, начинающаяся с https://');return;}
  const url=new URL(link);
  const nonce=++linkRun;
  const id='link-'+Date.now();
  if(url.hash.startsWith('#song=')) {
    try {
      const entry=Songs.decode(url.hash.slice(6));
      if(!validSong(entry) || !entry.name.trim() || !isChartText(entry.raw)) throw Error('chart');
      const {name,raw,source,shift,spell,capo,edits,reduce}=entry;
      acceptLink({id,name:name.slice(0,160),raw,source,shift,spell,capo,edits,reduce:!!reduce,player:Songs.options(entry)});
    } catch {linkNotice('Ссылка на песню повреждена. Скопируйте её целиком.');}
    return;
  }
  const {entry,found}=Songs.lookup(link,catalog,library.songs);
  if(found) return acceptLink(found);
  if(entry?.raw) return acceptLink(toSong(entry));
  if(entry) return openLinkedDraft(entry,link);
  // Only accept a direct plain-text document supplied by its author.
  // Never crawl a page, load third-party HTML, or follow a redirect.
  if(url.protocol!=='https:' || !/\.(txt|cho|chopro|chordpro|crd|pro)$/i.test(url.pathname)) {
    linkNotice('В библиотеке такой ссылки нет. Для импорта укажите прямую ссылку на ваш файл с аккордами или вставьте текст.',true);
    return;
  }
  if($('editor').open && $('raw').value.trim()) {
    linkNotice('Сначала сохраните набранный текст или закройте редактор.');
    return;
  }
  $('urlSave').disabled=true;
  linkNotice('Открываю текстовый файл…');
  controller=new AbortController();
  const request=controller;
  const timeout=setTimeout(()=>request.abort(),12000);
  try {
    const response=await fetch(url.href,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:request.signal});
    if(!response.ok || +(response.headers.get('content-length')||0)>512000 ||
      /html|xml|javascript|^audio|^video|^image/i.test(response.headers.get('content-type')||'')) throw Error('file');
    const blob=await response.blob();
    if(blob.size>512000) throw Error('file');
    const raw=await readTextFile(blob);
    if(nonce!==linkRun) return;
    if(!isChartText(raw)) return linkNotice('В файле нет распознаваемых аккордов. Попробуйте TXT или ChordPro.',true);
    const parsed=Music.parse(raw);
    const name=parsed.title || decodeURIComponent(url.pathname.split('/').pop()).replace(/\.[^.]+$/,'');
    const meta=matchBook(name);
    acceptLink({id,name:name.slice(0,160),raw:Songs.withLyrics(raw,meta?.lyrics),book:meta?.id,link,
      source:parsed.key,spell:'auto',shift:preferred(meta,parsed.key),tempo:meta?.tempo});
  } catch {
    if(nonce===linkRun) linkNotice('Не удалось открыть файл. Проверьте сеть и доступ для браузера. Файл можно также выбрать в редакторе.',true);
  } finally {clearTimeout(timeout);if(nonce===linkRun) $('urlSave').disabled=false;}
};
function isChartText(raw) {
  return typeof raw==='string' && raw.length<=180000 && !/<(?:!doctype|html|script|body)\b/i.test(raw) && !!Music.parse(raw).chords.length;
}
function offeredSong() {
  if(!location.hash.startsWith('#song=')) return;
  const value=location.href;
  try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  openLink(value);
  try {
    const entry=Songs.decode(new URL(value).hash.slice(6));
    if(validSong(entry)) linkNotice('Добавить «'+entry.name+'» на это устройство? Ваша библиотека сохранится.');
  } catch { linkNotice('Не удалось прочитать песню. Проверьте ссылку.'); }
}
addEventListener('hashchange',offeredSong);
offeredSong();
