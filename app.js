const $ = id => document.getElementById(id);
const make = (name, cls, text) => {
  const el = document.createElement(name);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
};
const paths = {
  play:'M7 4l13 8L7 20Z',pause:'M7 5v14M17 5v14',rewind:'M5 5v14M19 5L8 12l11 7z',
  back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',
  phone:'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18.5h2',
  swap:'M3 7h17l-4-4M21 17H4l4 4',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2.2 5.3L21 21',
  more:'M5 12h.2M12 12h.2M19 12h.2',
  chain:'M10 14l4-4M7 10l-2 2a5 5 0 0 0 7 7l2-2M17 14l2-2a5 5 0 0 0-7-7l-2 2',
  words:'M4 5h16M4 10h12M4 15h16M4 20h9',
  grid: 'M4 3v18M9.3 3v18M14.7 3v18M20 3v18M4 5h16M4 12h16M4 19h16M8 8.5h2.5m3 7h2.5',
  guitar:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  books: 'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 6v15M5 9h4m-4 4h3m8-4h3m-3 4h3',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.1 9a3 3 0 1 1 4.4 3c-1 .6-1.5 1-1.5 2m0 3h.01',
  reset: 'M3 4v6h6M3.3 10a9 9 0 1 1 .8 6',
  down: 'M6 9l6 6 6-6', right: 'M4 12h16m-6-6 6 6-6 6',
  edit: 'm15 5 4 4M4 16 17 3a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L8 20l-5 1z',
  copy: 'M8 10a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1',
  download: 'M12 3v12M7 10l5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  print: 'M6 8V3h12v5M6 18H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2M6 14h12v7H6zM18 11h.2',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  shrink: 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5',
  sound: 'M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14',
  close: 'M6 6l12 12M6 18 18 6',
  trash: 'M3 6h18M9 6V3h6v3m-10 0 1.2 14q.1 1 1 1h9.6q.9 0 1-1L19 6M10 10v7m4-7v7'
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k,v] of Object.entries({class:'ico',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',
    'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true})) svg.setAttribute(k,v);
  const p = document.createElementNS(svg.namespaceURI,'path');
  p.setAttribute('d',paths[name]);
  svg.append(p);
  return svg;
}
document.querySelectorAll('[data-icon]').forEach(n => n.prepend(icon(n.dataset.icon)));
document.addEventListener('pointerdown',()=>document.body.classList.add('touch-focus'),true);
document.addEventListener('keydown',()=>document.body.classList.remove('touch-focus'),true);
let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').hidden = true, 3000);
}

const storage = 'tonality.songs.v1';
const demo = () => ({ id:'sample', name:'Мне нравится', raw:initialText, source:'Am', shift:-2, spell:'auto' });
const toSong = Songs.fromBook;
const builtins = catalog.filter(x=>x.raw);
let library = { songs:[demo(),...builtins.map(toSong)],bookVersion:Songs.bookVersion, open:'sample', zoom:0 };
const validSong = s => s && typeof s.raw === 'string' && typeof s.name === 'string' &&
  typeof s.source === 'string' && /^[A-H][#b]?m?$/.test(s.source) && Number.isInteger(s.shift) &&
  Math.abs(s.shift) <= 11 && ['auto','sharp','flat'].includes(s.spell) &&
  (s.capo===undefined || (Number.isInteger(s.capo) && s.capo>=0 && s.capo<=11)) &&
  (s.beforeEasy==null || (Number.isInteger(s.beforeEasy) && Math.abs(s.beforeEasy)<=11)) &&
  (s.edits===undefined || (Array.isArray(s.edits) && s.edits.every(p=>Array.isArray(p) && p.length===2 &&
    p.every(n=>typeof n==='string' && Music.parseChord(n)))));
try {
  const saved = JSON.parse(localStorage.getItem(storage));
  if (Array.isArray(saved?.songs) && saved.songs.every(validSong)) library = saved;
} catch { toast('Хранилище недоступно. Скачайте песню, чтобы сохранить её.'); }
function storeSongs() {
  try { localStorage.setItem(storage, JSON.stringify(library)); }
  catch { toast('Не удалось сохранить в браузере. Скачайте песню в TXT.'); }
}
if(Songs.upgradeBook(library,builtins)) storeSongs();
let transport;
let song = library.songs.find(s => s.id === library.open) || library.songs[0] || demo();
let chart = Music.parse(song.raw), trans, chords = new Map(), reading = false, inPrint = false;
const mobileLayout = matchMedia('(max-width:900px)');
const workspace = document.querySelector('.workspace');
let atHome = true, catalogScroll = 0;
try {
  history.scrollRestoration = 'manual';
  history.replaceState({view:'catalog'},'');
} catch { /* Local files may lack History API support. */ }
const shiftText = v => v < 0 ? '−' + Math.abs(v) : v > 0 ? '+' + v : '0';
const unit = v => v === 1 ? 'полутон' : v > 1 && v < 5 ? 'полутона' : 'полутонов';
function fillKeys(select, key, onlyTarget = false, spell = 'auto') {
  select.replaceChildren();
  for (const minor of onlyTarget ? [key.endsWith('m')] : [true,false]) {
    const group = make('optgroup');
    group.label = minor ? 'Минор' : 'Мажор';
    const names = Array.from({length:12},(_,i) => Music.nameOf(i,minor,spell));
    if (!onlyTarget) {
      for (let i=0;i<12;i++) {
        for (const spelling of ['sharp','flat']) {
          const n = Music.nameOf(i,minor,spelling);
          if (!names.includes(n)) names.push(n);
        }
      }
    }
    if (key.endsWith('m') === minor && !names.includes(key)) names.push(key);
    names.sort((a,b) => Music.pitch(a) - Music.pitch(b));
    for (const name of names) {
      const option = new Option(name,name);
      option.title = Music.ru(name);
      group.append(option);
    }
    select.append(group);
  }
  select.value = key;
  select.title = Music.ru(key);
}
function setShift(shift) {
  delete song.beforeEasy;
  song.shift = Math.max(-11, Math.min(11,shift));
  render();
}
$('lower').onclick = () => setShift(song.shift - 1);
$('higher').onclick = () => setShift(song.shift + 1);
$('qdown').onclick = $('lower').onclick;
$('qup').onclick = $('higher').onclick;
const compact = mobileLayout;
const knobs = document.querySelector('.knobs');
const sidebar = document.querySelector('.tools');
const listen = document.querySelector('.listen');
const songHeading = document.querySelector('.song-head');
// Reuse one form in the desktop sidebar and the phone's key dialog.
function placeControls() {
  const popup = compact.matches || reading;
  if (popup) $('keySettings').querySelector('.footer').before(knobs);
  else {
    if ($('keySettings').open) $('keySettings').close();
    sidebar.prepend(knobs);
  }
  $('quick').hidden = !popup;
  if(compact.matches) $('transport').before(songHeading);
  else $('transport').prepend(songHeading);
  (compact.matches ? workspace : sidebar).append(listen);
  transport?.refresh();
}
placeControls();
compact.addEventListener('change',placeControls);
$('fold').onclick=()=>{
  transport?.pause();
  $('keySettings').showModal();
};
$('source').onchange = e => { song.source = e.target.value; setShift(0); };
$('target').onchange = e => {
  const offset = Music.mod(Music.pitch(e.target.value) - Music.pitch(song.source));
  setShift(offset >= 6 ? offset - 12 : offset);
};
$('reset').onclick = () => { clearGuitar(); song.spell = 'auto'; setShift(0); };
document.querySelectorAll('[data-spell]').forEach(b => b.onclick = () => {
  song.spell = b.dataset.spell;
  render();
});
function chordButton(name, text = name) {
  const b = make('button', '', text);
  b.title = 'Аппликатура и звук — ' + name;
  b.setAttribute('aria-haspopup','dialog');
  b.dataset.chord = name;
  b.onclick = () => {
    const index=Number(b.dataset.position);
    transport?.pause();
    showFinger(name,false,Number.isInteger(index)?index:null);
  };
  return b;
}
// A single Tab stop per instrument, with arrows for nearby keys and chords.
function makeNavigable(id) {
  const group = $(id);
  const items = [...group.querySelectorAll('button')];
  if (!items.length) return;
  items.forEach((b,i) => b.tabIndex = i === 0 ? 0 : -1);
  group.onfocusin = e => {
    if (!items.includes(e.target)) return;
    group.querySelector('button[tabindex="0"]')?.setAttribute('tabindex','-1');
    e.target.tabIndex = 0;
  };
  group.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !items.includes(e.target)) return;
    const i = items.indexOf(e.target);
    const to = { ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:items.length-1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    items[Math.min(items.length-1,Math.max(0,to))].focus();
  };
}
function render(save = true) {
  workspace.hidden = atHome;
  $('collection').hidden = !atHome;
  document.body.classList.toggle('at-home',atHome);
  if (atHome) {
    transport?.stop(false);
    silence();
    document.title = 'Песенник · Тональность';
    fillLibrary();
    if (save) storeSongs();
    return;
  }
  const group = document.activeElement.closest('#score,#palette');
  const index = group ? [...group.querySelectorAll('button')].indexOf(document.activeElement) : -1;
  silence();
  trans = Guitar.plan(song,chart,song.capo||0,!!song.reduce);
  const hints=[];
  if(song.capo) hints.push('Капо '+song.capo+' · играйте '+trans.playKey+' · звучит '+trans.target);
  if(song.reduce) hints.push('Простые аккорды');
  if(song.edits?.length) hints.push('Замены — '+song.edits.length);
  if(Number.isInteger(song.beforeEasy)) hints.push('До упрощения — '+Music.transpose(song.source,song.beforeEasy,song.spell).target);
  $('playHint').hidden=!hints.length;
  $('playHint').textContent=hints.join(' · ');
  const entry=metaFor(song);
  const variant=Songs.arrangement(song,entry);
  const short=variant?.brief && variant.raw===song.raw;
  workspace.classList.toggle('brief',!!short);
  $('chartNote').textContent=song.note || (short && chart.lines.filter(l=>l.kind==='label').length>1 ? 'Основные ходы' : '');
  $('chartNote').hidden=!$('chartNote').textContent;
  $('missingWords').hidden=!!Songs.text(chart);
  $('lyricsOpen').hidden=!$('missingWords').hidden;
  $('switchChart').hidden=!variant || !entry?.alternate;
  if(!$('switchChart').hidden) {
    const switchText=entry.otherLyrics
      ? (variant===entry?'Короткий текст':'Полный текст')
      : variant===entry
      ? (entry.brief?'Другой подбор':'Короткий вариант из таблицы')
      : (entry.brief?'Основной подбор':'Вернуться к подбору по записи');
    $('switchChart').replaceChildren(icon('swap'),switchText);
  }
  $('title').textContent = song.name;
  document.title = song.name + ' · ' + trans.target + ' — Тональность';
  $('tonicName').textContent = trans.target;
  $('ruKey').textContent = Music.ru(trans.target);
  fillKeys($('source'),song.source);
  fillKeys($('target'),trans.target,true,song.spell);
  $('shift').textContent = shiftText(song.shift);
  $('unit').textContent = unit(Math.abs(song.shift));
  $('lower').disabled = song.shift <= -11;
  $('higher').disabled = song.shift >= 11;
  $('qdown').disabled = $('lower').disabled;
  $('qup').disabled = $('higher').disabled;
  $('foldKey').textContent = trans.target;
  $('fold').setAttribute('aria-label','Тональность '+trans.target+' · настройки');
  $('tonic').setAttribute('aria-label','Послушать '+trans.target);
  const sourceUrl=short && entry.tableUrl?.startsWith('https:') ? entry.tableUrl : entry?.url;
  $('sourceLink').hidden = !sourceUrl;
  if (sourceUrl) $('sourceLink').href = sourceUrl;
  $('reset').disabled = !song.shift && song.spell === 'auto' && !hints.length;
  document.querySelectorAll('[data-spell]').forEach(b => b.setAttribute('aria-pressed', b.dataset.spell === song.spell));
  chords = new Map([...trans.items].map(([name,item])=>[name,item.sound]));
  $('palette').replaceChildren(...Array.from(chords.keys(), name => chordButton(name)));
  makeNavigable('palette');
  renderScore();
  if (index >= 0) group.querySelectorAll('button')[index]?.focus({preventScroll:true});
  if (save) storeSongs();
}

// Each chord is anchored to a measured lyric prefix, even with a proportional font.
// Wrap the two rows together and keep adjacent long chord symbols from colliding.
const measure = document.createElement('canvas').getContext('2d');
let lastWidth, lastSize;
function renderScore() {
  if (!trans || workspace.hidden) return;
  const box = $('score');
  const base = reading ? 24 : matchMedia('(max-width:650px)').matches ? 16 : 20;
  const size = inPrint ? 16 : base + library.zoom;
  box.style.fontSize = size + 'px';
  $('smaller').disabled = library.zoom <= -4;
  $('bigger').disabled = library.zoom >= 10;
  const width = Math.max(100, inPrint ? 630 : box.clientWidth - 2);
  lastWidth = box.clientWidth;
  lastSize = base;
  const font = getComputedStyle(box).fontFamily;
  const textWidth = s => measure.measureText(s).width;
  const lyricFont = '400 ' + size + 'px ' + font;
  const chordFont = '700 ' + (.92*size) + 'px ' + font;
  const output = document.createDocumentFragment();
  let chordIndex=0;
  let separateWords=false;
  for (const line of chart.lines) {
    if (line.kind !== 'lyrics') {
      if(line.kind==='label') separateWords=line.text==='Слова';
      output.append(make('div', line.kind === 'space' ? 'rest' : 'label',line.text));
      continue;
    }
    if (!line.cells.length) {
      output.append(make('div',separateWords?'words unaligned':'words',line.text));
      continue;
    }
    separateWords=false;
    const cells = Music.mapCells(line.cells,trans.format);
    const text = line.text;
    if(!text && workspace.classList.contains('brief') && cells.every(c=>c.name)) {
      const row=make('div','harmony chord-row');
      for(const item of cells) {
        const el=chordButton(item.name,item.text);
        el.dataset.position=chordIndex++;
        row.append(el);
      }
      output.append(row);
      continue;
    }
    let start = 0, index = 0;
    do {
      measure.font = lyricFont;
      let end = text.length;
      if (textWidth(text.slice(start)) > width) {
        let lo = start+1, hi = text.length;
        while (lo < hi) {
          const mid = Math.ceil((lo+hi)/2);
          if (textWidth(text.slice(start,mid)) <= width) lo = mid;
          else hi = mid-1;
        }
        const space = text.lastIndexOf(' ',lo);
        end = space > start ? space+1 : lo;
        // A very short tail looks like a new lyric. Prefer to wrap at a chord
        // and keep its phrase together, or move the preceding word with it.
        const tail=text.slice(end).trim();
        if (space>start && /^\S+(?:\s+\S+){0,2}$/.test(tail)) {
          const cue=cells.slice().reverse().find(({pos})=>
            pos>start && pos<=end && /\s/.test(text[pos-1]) && /\S\s+\S/.test(text.slice(pos)) &&
            textWidth(text.slice(start,pos))>=width*.42 && textWidth(text.slice(pos))<=width);
          const prev=text.lastIndexOf(' ',space-1);
          if (cue) end=cue.pos;
          else if (!/\s/.test(tail) && prev>start && textWidth(text.slice(prev+1))<=width) end=prev+1;
        }
      }
      const group = make('div',end<text.length?'music-line continues':'music-line');
      let row = make('div','harmony'), after = 0, origin = start;
      while (index < cells.length && (end === text.length || cells[index].pos < end)) {
        const item = cells[index++];
        measure.font = lyricFont;
        const offset = text ? textWidth(text.slice(origin, item.pos)) +
          Math.max(0, item.pos - Math.max(origin,text.length))*size*.32 : (item.pos-origin)*size*.48;
        measure.font = chordFont;
        const itemWidth = Math.max(item.name ? 24 : 0,textWidth(item.text) + 1);
        let x = Math.max(after, Math.min(offset,width-itemWidth));
        if (x + itemWidth > width && after > 0) {
          group.append(row); row = make('div','harmony');
          origin = item.pos; x = 0;
        }
        const el = item.name ? chordButton(item.name,item.text) : make('span','',item.text);
        if(item.name) el.dataset.position=chordIndex++;
        el.style.left = x+'px';
        if (itemWidth > width) el.style.fontSize = width/itemWidth+'em';
        row.append(el);
        after = x+itemWidth+size*.43;
      }
      if (row.children.length) group.append(row);
      if (text) group.append(make('div','lyric',text.slice(start,end).trimEnd()));
      output.append(group);
      start = end;
    } while (start < text.length);
  }
  box.replaceChildren(output);
  makeNavigable('score');
  transport?.refresh();
}
function resize() {
  if (!inPrint && (lastWidth !== $('score').clientWidth || lastSize !== (reading ? 24 : innerWidth <= 650 ? 16 : 20))) renderScore();
}
new ResizeObserver(resize).observe($('score'));
window.addEventListener('resize',resize);
function zoom(by) {
  library.zoom = Math.max(-4, Math.min(10, library.zoom + by));
  renderScore();
  storeSongs();
}
$('smaller').onclick = () => zoom(-2);
$('bigger').onclick = () => zoom(2);
function toggleReading() {
  const anchor = [...$('score').children].findIndex(x => x.getBoundingClientRect().bottom > 55);
  const scrolled = $('score').getBoundingClientRect().top < 0;
  reading = !reading;
  document.body.classList.toggle('reading',reading);
  placeControls();
  $('stage').replaceChildren(icon(reading ? 'shrink':'expand'),reading?'Выйти из режима чтения':'Режим чтения');
  $('stage').title = reading ? 'Выйти из режима чтения (Esc)' : 'Режим чтения';
  $('stage').setAttribute('aria-label',$('stage').title);
  renderScore();
  if (scrolled && anchor >= 0) {
    const el = $('score').children[anchor];
    if (el) window.scrollBy(0,el.getBoundingClientRect().top - 65);
  }
}
$('stage').onclick = toggleReading;
window.addEventListener('keydown', e => {
  if (workspace.hidden || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea,select')) return;
  if (e.key === 'Escape' && reading) toggleReading();
  if (e.key === '-' || e.key === '+' || e.key === '=') {
    e.preventDefault();
    setShift(song.shift + (e.key === '-' ? -1 : 1));
    if (reading) toast(trans.target + ' · ' + shiftText(song.shift));
  }
});

// Only the pressed key or chord sounds. A new press fades out the previous one.
let audio, voice, releaseTimer, backupPlayer, backupURL;
const partials = [[1,.76,1.9],[2.001,.23,1.04],[3.002,.097,.74],[4.006,.052,.48],[6.012,.025,.18]];
function silence() {
  clearTimeout(releaseTimer);
  if (backupURL) {
    backupPlayer.pause();
    URL.revokeObjectURL(backupURL);
    backupURL = '';
  }
  if (voice) {
    const old = voice;
    old.gain.setTargetAtTime(0,audio.currentTime,.018);
    setTimeout(() => old.disconnect(),120);
    voice = null;
  }
  document.querySelectorAll('.playing,.lit').forEach(el => el.classList.remove('playing','lit'));
}
// A local PCM preview for browsers where HTML audio is the only audio API.
function playWav(notes) {
  const rate = 22050, n = rate * 2;
  const buffer = new ArrayBuffer(44 + n*2), data = new DataView(buffer);
  const samples = new Float32Array(n);
  const text = (offset,s) => [...s].forEach((ch,i)=>data.setUint8(offset+i,ch.charCodeAt(0)));
  const int = (offset,value) => data.setUint32(offset,value,true);
  text(0,'RIFF'); int(4,36+n*2); text(8,'WAVEfmt '); int(16,16);
  int(20,65537); int(24,rate); int(28,rate*2); int(32,1048578);
  text(36,'data'); int(40,n*2);
  for (const note of notes) {
    const omega = 2*Math.PI*440*2**((note-69)/12)/rate;
    for (const [ratio,level,decay] of partials) {
      if (omega*ratio >= Math.PI) continue;
      let a = level;
      const fade = Math.exp(-5/(decay*rate));
      for (let i=0;i<n && a>.0002;i++,a*=fade) samples[i] += a*Math.sin(omega*ratio*i);
    }
  }
  const volume = 9200/Math.sqrt(notes.length);
  for (let i=0;i<n;i++) data.setInt16(44+i*2,Math.max(-32767,Math.min(32767,
    samples[i]*volume*Math.min(1,i/175,(n-i)/1150))),true);
  backupPlayer ||= new Audio();
  const url = URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));
  backupPlayer.src = backupURL = url;
  backupPlayer.play()?.catch(error => {
    if (url !== backupURL) return;
    toast(error.name === 'NotAllowedError' ? 'Разрешите звук в браузере' :
      'Этот браузер не воспроизводит звук. Попробуйте открыть песню в другом браузере.');
  });
}
function play(notes, name, button) {
  silence();
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (Context && !audio) {
      try { audio = new Context(); } catch {}
    }
    if (audio) playWebAudio(notes);
    else playWav(notes);
    if (name) {
      document.querySelectorAll('[data-chord]').forEach(el => el.classList.toggle('playing',el.dataset.chord === name));
      if (name === trans.playKey) $('tonic').classList.add('playing');
      const displayed = new Set();
      for (const note of notes) {
        const midi = note >= 48 && note < 72 ? note : 48 + Music.mod(note);
        if (displayed.has(midi % 12)) continue;
        displayed.add(midi % 12);
        pianoKeys[midi-48].classList.add('lit');
      }
    }
    if (button) button.classList.add('lit');
    releaseTimer = setTimeout(silence,2350);
  } catch { toast('Звук недоступен в этом браузере'); }
}
function playWebAudio(notes) {
    if (audio.state === 'suspended') audio.resume().catch(() => toast('Разрешите звук в браузере'));
    const t = audio.currentTime+.012;
    voice = audio.createGain();
    voice.gain.value = .29 / Math.sqrt(notes.length);
    voice.connect(audio.destination);
    for (const midi of notes) {
      const hz = 440 * 2 ** ((midi-69)/12);
      for (const [ratio,level,decay] of partials) {
        const osc = audio.createOscillator(), env = audio.createGain();
        osc.frequency.value = hz*ratio;
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(level,t+.009);
        env.gain.exponentialRampToValueAtTime(level*.38,t+.21*decay);
        env.gain.exponentialRampToValueAtTime(.0001,t+decay*1.65);
        osc.connect(env).connect(voice);
        osc.start(t);
        osc.stop(t+decay*1.7);
      }
    }
}
function hear(name) { play(Music.voicing(chords.get(name),song.shift),name); }
$('tonic').onclick = () => play(Music.voicing(Music.parseChord(song.source),song.shift),trans.playKey);
const pianoKeys = [];
let octave, whites;
for (let i=0;i<24;i++) {
  if (!(i%12)) {
    whites = 0;
    octave = make('div','octave');
    $('piano').append(octave);
  }
  const black = [1,3,6,8,10].includes(i%12);
  const key = make('button',black ? 'black':'white', i===12 ? 'C' : '');
  if (black) key.style.left = (whites/7*100)+'%';
  else whites++;
  key.title = Music.nameOf(i,false,'sharp') + (3+Math.floor(i/12));
  key.setAttribute('aria-label',key.title);
  key.onclick = () => play([48+i], null,key);
  octave.append(key);
  pianoKeys.push(key);
}
makeNavigable('piano');

$('print').onclick = () => {
  window.print();
  if (inPrint && !matchMedia('print').matches) { inPrint = false; renderScore(); }
};
window.addEventListener('beforeprint',()=>{ inPrint=true; renderScore(); });
window.addEventListener('afterprint',()=>{ inPrint=false; renderScore(); });
const getText = () => (song.capo ? '[Каподастр на '+song.capo+'-м ладу · звучит '+trans.target+']\n' : '')+Music.plain(chart,trans.format);
$('copy').onclick = async () => {
  const text = getText();
  try { await navigator.clipboard.writeText(text); }
  catch {
    const buffer = make('textarea');
    buffer.value = text;
    buffer.style.cssText = 'position:fixed;left:-200vw;top:0';
    document.body.append(buffer);
    buffer.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    buffer.remove();
    if (!copied) {
      $('manualText').value = text;
      $('manual').showModal();
      $('manualText').select();
      return;
    }
  }
  toast('Текст с аккордами скопирован');
};
$('download').onclick = () => {
  const a = make('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff',getText().replace(/\n/g,'\r\n')],{type:'text/plain;charset=utf-8'}));
  a.download = (song.name+' — '+trans.target).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')+'.txt';
  document.body.append(a);
  a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};

document.querySelectorAll('[data-close]').forEach(b=>b.onclick = () => b.closest('dialog').close());
$('help').onclick = () => $('guide').showModal();
let creating, manualKey, draft, bookEntry, userShift=false, audioDraft=false, analysisId=0, draftLyrics='', draftLink='';
function preferred(entry,key) {
  if(entry?.target) {
    const delta=Music.mod(Music.pitch(entry.target)-Music.pitch(key));
    if(Number.isInteger(entry.shift) && Music.mod(entry.shift)===delta) return entry.shift;
    return delta>=6 ? delta-12 : delta;
  }
  return entry?.shift??entry?.trial??(entry?-2:0);
}
function displayShifts() {
  const key=$('editkey').value, chosen=userShift ? Number($('newShift').value) : preferred(bookEntry,key);
  $('newShift').replaceChildren();
  for(let n=-11;n<=11;n++) {
    const target=Music.transpose(key,n).target;
    $('newShift').add(new Option(n ? target+' ('+shiftText(n)+')' : target+' (исходная)',n));
  }
  $('newShift').value=chosen;
}
$('newShift').onchange=()=>userShift=true;
function inspect() {
  draft = Music.parse($('raw').value);
  const count = draft.chords.length;
  document.querySelector('.analysis label').hidden=!count;
  document.querySelector('.new-shift').hidden=!creating || !count;
  $('count').textContent = count ? 'Найдено аккордов — ' + count : $('raw').value.trim() ?
    'Аккорды не распознаны. Проверьте запись, например Am или C/G.' : '';
  $('save').disabled = count === 0;
  if (!manualKey) fillKeys($('editkey'),draft.key);
  displayShifts();
  $('name').placeholder = draft.title || 'Можно оставить пустым';
}
function editor(isNew,entry=null) {
  transport?.pause();
  draftLyrics=entry?.lyrics||'';
  draftLink=entry?.url||'';
  $('bookWords').hidden=!draftLyrics;
  analysisId++;
  audioDraft=false;
  userShift=false;
  bookEntry=entry;
  $('pasteLink').hidden=!isNew || !!entry;
  $('audioStatus').hidden=true;
  $('audioImport').disabled=false;
  $('fromBook').hidden=!entry;
  $('origin').hidden=!entry?.url;
  $('origin').href=entry?.url||'';
  const lyricsOnly=entry?.lyrics && !entry.raw;
  $('songNote').textContent=lyricsOnly ? 'Вставьте аккорды ниже. Слова добавятся автоматически.' : entry ? entry.hint || bookHint(entry) : '';
  silence();
  creating = isNew;
  manualKey = !isNew;
  $('editTitle').textContent = lyricsOnly ? 'Добавить аккорды' : isNew ? 'Новая песня' : 'Изменить песню';
  $('save').textContent = isNew ? 'Добавить песню' : 'Сохранить';
  $('name').value = isNew ? entry?.name||'' : song.name;
  $('raw').value = isNew ? '' : song.raw;
  fillKeys($('editkey'),song.source);
  inspect();
  $('editor').showModal();
  fitEditor();
  document.querySelector('.edit-body').scrollTop = 0;
  if(!entry) $('raw').focus();
  $('raw').setSelectionRange(0,0);
  $('raw').scrollTop = 0;
}
function fitEditor() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  for(const dialog of [$('editor'),$('batchDialog')]) {
    if(!dialog.open) continue;
    dialog.style.setProperty('--visible-height', viewport.height+'px');
    dialog.style.setProperty('--visible-top', viewport.offsetTop+'px');
  }
}
window.visualViewport?.addEventListener('resize',fitEditor);
window.visualViewport?.addEventListener('scroll',fitEditor);
$('emptyNew').onclick = () => editor(true);
$('example').onclick = () => { library.songs.push(demo()); openSong(library.songs[0]); };
$('edit').onclick = () => editor(false);
$('editkey').onchange = () => { manualKey=true; displayShifts(); };
$('raw').oninput = inspect;
$('raw').onpaste = e => {
  const plain=e.clipboardData?.getData('text/plain')?.trim()||'';
  if(creating && !$('raw').value.trim() && /^https?:\/\/\S+$/i.test(plain)) {
    e.preventDefault();
    openLink(plain,true);
    return;
  }
  const html = e.clipboardData?.getData('text/html');
  // Restore chord groups that would otherwise be flattened by rich-text paste.
  if (!html || !/<(?:strong|b)\b/i.test(html) || e.clipboardData.getData('text/plain').includes('**')) return;
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const fragment = tpl.content;
  fragment.querySelectorAll('script,style,title,noscript').forEach(el => el.remove());
  let groups = 0;
  for (const el of fragment.querySelectorAll('strong,b')) {
    const text = el.textContent.trim();
    if (!text || !text.split(/\s+/).every(token => Music.parseChord(token))) continue;
    groups++;
    el.replaceWith('**'+text+'**');
  }
  if (!groups) return;
  fragment.querySelectorAll('br').forEach(el=>el.replaceWith('\n'));
  fragment.querySelectorAll('div,p,li,pre').forEach(el=>el.append('\n'));
  const value = fragment.textContent.replace(/\n{3,}/g,'\n\n').trimEnd();
  e.preventDefault();
  const field = $('raw');
  field.setRangeText(value,field.selectionStart,field.selectionEnd,'end');
  inspect();
};
$('import').onclick = () => $('file').click();
$('file').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  try {
    $('raw').value = await readTextFile(file);
    audioDraft = false;
    manualKey = false;
    inspect();
    if (!$('name').value.trim()) $('name').value = draft.title || file.name.replace(/\.[^.]+$/,'');
    if(creating && !bookEntry) { bookEntry=matchBook($('name').value); displayShifts(); }
  } catch { $('count').textContent = 'Не удалось прочитать файл'; }
};
function openSong(next, navigate=true) {
  transport?.stop(false);
  if (atHome) catalogScroll=window.scrollY;
  if (navigate) {
    const state={view:'song',id:next.id};
    try {
      if(atHome) history.pushState(state,'');
      else history.replaceState(state,'');
    } catch { /* The in-app back button works without browser history. */ }
  }
  atHome=false;
  song = next;
  chart = Music.parse(song.raw);
  library.open = song.id;
  render();
  window.scrollTo(0,0);
  $('title').focus({preventScroll:true});
}
function showCatalog() {
  if (reading) toggleReading();
  atHome=true;
  $('libraryStatus').hidden=true;
  render(false);
  window.scrollTo(0,catalogScroll);
  const current=[...$('readyEntries').children].find(row=>row.dataset.song===song.id);
  (current || $('songsTitle')).focus({preventScroll:true});
}
function returnToCatalog() {
  if (history.state?.view==='song') history.back();
  else showCatalog();
}
window.addEventListener('popstate',e=>{
  if(location.hash.startsWith('#song=')) return;
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  const entry=e.state?.view==='song' && library.songs.find(s=>s.id===e.state.id);
  if(entry) openSong(entry,false);
  else showCatalog();
});
$('songform').onsubmit = e => {
  e.preventDefault();
  if (!draft.chords.length) return;
  const source = $('editkey').value, name = $('name').value.trim() || draft.title ||
    draft.lines.find(l => l.kind==='lyrics' && l.text.trim())?.text.trim().slice(0,70) || 'Без названия';
  const entry = creating ? {id:Date.now().toString(),spell:'auto',shift:0} : song;
  if (entry.source !== source) entry.shift = 0;
  if (creating) {
    entry.shift=Number($('newShift').value);
    const match=bookEntry || matchBook(name);
    if(match) entry.book=match.id;
  } else if (song.raw!==$('raw').value) {
    const meta=metaFor(song);
    const version=Songs.arrangement(song,meta);
    if(version && meta.alternate) entry.edition=version===meta ? 0 : 1;
    entry.edits=[];
    delete entry.note;
  }
  if(audioDraft) entry.note='Автоподбор по аудио · проверьте на слух';
  if(creating && draftLink) entry.link=draftLink;
  const attach=draftLyrics||metaFor(entry)?.lyrics;
  Object.assign(entry,{ name,source,raw:Songs.withLyrics($('raw').value,attach) });
  if(creating && bookEntry?.tempo) entry.tempo=bookEntry.tempo;
  if (creating) library.songs.unshift(entry);
  $('editor').close();
  openSong(entry);
};
$('library').onclick = returnToCatalog;
$('add').onclick = () => editor(true);
function libraryNotice(text) {
  $('libraryStatus').textContent = text;
  $('libraryStatus').hidden = false;
  $('libraryStatus').scrollIntoView({block:'nearest'});
}
$('backup').onclick = async () => {
  const file = new File([JSON.stringify({format:'tonality-v1',songs:library.songs,open:library.open})],
    'Тональность — библиотека.json',{type:'application/json'});
  if (navigator.canShare?.({files:[file]}) && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
    try { await navigator.share({files:[file]}); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = make('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  $('collection').append(a);
  a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('restore').onclick = () => $('backupFile').click();
$('backupFile').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  let data;
  try {
    if (file.size > 12*1024*1024) throw Error();
    data = JSON.parse(await file.text());
    if (data?.format !== 'tonality-v1' || !Array.isArray(data.songs) || !data.songs.length ||
      !data.songs.every(s => validSong(s) && s.name.trim() && s.raw.trim())) throw Error();
  } catch {
    libraryNotice('Выберите файл .json, созданный кнопкой «Скачать библиотеку».');
    return;
  }
  const signature = s => JSON.stringify([s.name,s.raw,s.source,s.shift,s.spell,s.capo||0,!!s.reduce,s.edits||[],Songs.options(s),s.otherSettings]);
  const existing = new Set(library.songs.map(signature));
  const added = [];
  for (const entry of data.songs) {
    Songs.updateBuiltin(entry,builtins);
    const key = signature(entry);
    if (existing.has(key)) continue;
    existing.add(key);
    const {name,raw,source,shift,spell,book,note,capo,edits,reduce,beforeEasy,otherSettings} = entry;
    added.push({id:Date.now()+'-'+added.length,name,raw,source,shift,spell,book,note,capo,edits,reduce,beforeEasy,
      edition:[0,1].includes(entry.edition)?entry.edition:undefined,
      otherSettings:otherSettings && validSong({...otherSettings,name}) ? chartSettings(otherSettings) : undefined,
      player:Songs.options(entry),tempo:entry.tempo,link:typeof entry.link==='string'?entry.link:undefined});
  }
  if (!added.length) { libraryNotice('Все песни из копии уже в библиотеке.'); return; }
  const next = {...library,songs:added.concat(library.songs),open:library.open || added[0].id};
  try { localStorage.setItem(storage,JSON.stringify(next)); }
  catch { libraryNotice('Недостаточно места для копии. Текущие песни сохранены.'); return; }
  library = next;
  inCatalog=false; $('findSong').value=''; fillLibrary();
  libraryNotice('Добавлено песен — ' + added.length + '. Прежние записи сохранены.');
};

let inCatalog=true;
const normal=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/gi,'');
const bookHint=item=>[item.shift?shiftText(item.shift):'',item.target||''].filter(Boolean).join(' · ');
function matchBook(title) {
  const match=normal(title);
  const exact=catalog.find(e=>normal(e.name)===match || (e.alias && normal(e.alias)===match) ||
    normal((e.artist||'')+e.name)===match || normal(e.name+(e.artist||''))===match);
  if(exact) return exact;
  const similar=catalog.filter(e=>{
    const name=normal(e.name.replace(/^The /i,''));
    return name.length>=7 && match.includes(name);
  });
  return similar.length===1 ? similar[0] : null;
}
const metaFor=s=>catalog.find(e=>e.id===s.book);
function chartSettings({source,shift,spell,capo,edits,reduce,beforeEasy,raw,note}) {
  return {source,shift,spell,capo,edits,reduce,beforeEasy,raw,note};
}
$('switchChart').onclick=()=>{
  const entry=metaFor(song);
  const current=Songs.arrangement(song,entry);
  if(!current || !entry.alternate) return;
  const next=current===entry ? entry.alternate : entry;
  const saved=song.otherSettings;
  const settings=saved && validSong({...saved,name:song.name}) ? saved : toSong(next);
  const otherSettings=chartSettings(song);
  Object.assign(song,chartSettings(settings),{edition:next===entry ? 0 : 1,otherSettings});
  openSong(song);
};
const wordsCache=new WeakMap();
function hasLyrics(item) {
  const cached=wordsCache.get(item);
  if(cached?.raw===item.raw) return cached.found;
  const found=!!Songs.text(Music.parse(item.raw));
  wordsCache.set(item,{raw:item.raw,found});
  return found;
}
function fillLibrary() {
  const savedIds = new Set(library.songs.map(s=>s.book));
  const pending = catalog.filter(item=>!savedIds.has(item.id));
  const songs = library.songs;
  $('backup').disabled = library.songs.length === 0;
  $('showReady').setAttribute('aria-pressed',String(!inCatalog));
  $('showBook').setAttribute('aria-pressed',String(inCatalog));
  $('showReady').textContent='С аккордами · '+songs.length;
  $('showBook').textContent='Все песни · '+(library.songs.length+pending.length);
  const ready=$('readyEntries'), drafts=$('pendingEntries');
  ready.replaceChildren();
  drafts.replaceChildren();
  const query=normal($('findSong').value);
  const rows=inCatalog ? songs.concat(pending) : songs;
  for (const [index,item] of rows.entries()) {
    const saved=index<songs.length;
    const meta=saved ? metaFor(item) : item;
    if (query && !normal([item.name,meta?.artist||'',meta?.name||'',meta?.alias||''].join(' ')).includes(query)) continue;
    const choose=make('button','choose');
    if(saved) choose.dataset.song=item.id;
    const title=make('span','',item.name);
    const details=[meta?.artist,!saved && bookHint(meta),!saved && meta?.hint && 'Есть подсказка',
      (saved ? hasLyrics(item) : !!meta?.lyrics) && 'Есть слова',
      item.capo && 'Капо '+item.capo].filter(Boolean).join(' · ');
    if (details) title.append(make('small','',details));
    choose.append(title);
    if(saved) {
      choose.append(make('strong','',Music.transpose(item.source,item.shift,item.spell).target));
    } else if(item.raw) {
      choose.append(make('strong','','Вернуть'));
    } else choose.title=item.lyrics?'Читать слова':'Добавить аккорды';
    choose.append(icon('forward'));
    choose.onclick=()=>{
      if(saved) openSong(item);
      else if(item.raw) { const add=toSong(item); library.songs.unshift(add); openSong(add); }
      else if(item.lyrics) lyricsDialog({words:item.lyrics,readOnly:true,title:item.name,pending:item});
      else editor(true,item);
    };
    (saved ? ready : drafts).append(choose);
  }
  $('bookDescription').hidden=!drafts.childElementCount;
  $('bookDescription').textContent=drafts.querySelector('strong')?'Другие песни':'Без аккордов';
  $('empty').hidden=!!(ready.childElementCount || drafts.childElementCount);
  $('emptyHeading').textContent=query?'Ничего не найдено':'Здесь пока нет песен';
  $('example').hidden=!!library.songs.length;
}
$('emptyLibrary').onclick=()=>{
  $('findSong').value='';
  inCatalog=true;
  fillLibrary();
};
$('removeSong').onclick=()=>{
  $('removeText').textContent='«'+song.name+'» исчезнет из библиотеки этого устройства.';
  $('remove').showModal();
};
$('confirmRemove').onclick=()=>{
  library.songs=library.songs.filter(x=>x!==song);
  library.open='';
  storeSongs();
  $('remove').close();
  returnToCatalog();
};
$('showReady').onclick=()=>{inCatalog=false;fillLibrary();};
$('showBook').onclick=()=>{inCatalog=true;fillLibrary();};
$('findSong').oninput=fillLibrary;
$('bulk').onclick=()=>$('bulkFile').click();
async function readTextFile(file) {
  const bytes=await file.arrayBuffer();
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  catch{return new TextDecoder('windows-1251').decode(bytes);}
}
$('bulkFile').onchange=async e=>{
  const files=Array.from(e.target.files);
  e.target.value='';
  if (!files.length) return;
  const added=[],known=new Set(library.songs.map(s=>s.raw.trim()));
  const stamp=Date.now();
  let audioCount=0,skipped=0;
  $('bulk').disabled=true;
  for (const [index,file] of files.entries()) {
    const before=added.length;
    try {
      const isAudio=file.type.startsWith('audio/') || /\.(mp3|wav|m4a|flac|aac|ogg)$/i.test(file.name);
      if(!isAudio && file.size>2e6) continue;
      const report=percent=>libraryNotice('Файл '+(index+1)+' из '+files.length+' · '+percent+' %');
      let text;
      if(isAudio) {
        report(0);
        const samples=await DetectAudio.decode(file);
        text=(await DetectAudio.read(samples,11025,async percent=>{
          report(percent);
          await new Promise(resolve=>setTimeout(resolve,0));
        })).raw;
    } else text=await readTextFile(file);
      const embedded=isAudio ? await Songs.fileLyrics(file) : '';
      for(const raw of text.split(/^\s*\{(?:new_song|ns)\}\s*$/im)) {
        const parsed=Music.parse(raw);
        if (!parsed.chords.length || known.has(raw.trim())) continue;
        const name=parsed.title||file.name.replace(/\.[^.]+$/,'');
        const entry=matchBook(name);
        added.push({id:stamp+'-'+added.length,book:entry?.id,name:isAudio&&entry?entry.name:name,
          raw:Songs.withLyrics(raw,embedded||entry?.lyrics),tempo:entry?.tempo,
          shift:preferred(entry,parsed.key),spell:'auto',source:parsed.key,note:isAudio?'Автоподбор по аудио · проверьте на слух':undefined});
        if(isAudio) audioCount++;
        known.add(raw.trim());
      }
    } catch { /* Preserve every successful import in the batch. */ }
    finally { if(before===added.length) skipped++; }
  }
  $('bulk').disabled=false;
  if(!added.length) {libraryNotice('Новых аккордов нет. Проверьте формат файлов и повторы. Подходят MP3, TXT и ChordPro.'); return;}
  const next={...library,songs:added.concat(library.songs),open:library.open||added[0].id};
  try {localStorage.setItem(storage,JSON.stringify(next));}
  catch { libraryNotice('Не хватило места для песен. Прежняя библиотека сохранена.'); return; }
  library=next;
  $('findSong').value='';
  inCatalog=false;
  fillLibrary();
  libraryNotice('Добавлено песен — '+added.length+'.'+(skipped?' Пропущено файлов — '+skipped+'.':'')+
    (audioCount?' Подборы по аудио проверьте на слух.':''));
};
$('audioImport').onclick=()=>$('audioFile').click();
$('editor').addEventListener('close',()=>analysisId++);
$('audioFile').onchange=async e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(!file) return;
  const id=++analysisId;
  const status=$('audioStatus');
  status.hidden=false;
  status.textContent='Читаю запись на устройстве…';
  $('audioImport').disabled=true;
  const initial=$('raw').value;
  try {
    if(file.size>55*1024*1024) throw Error('size');
    const data=await DetectAudio.decode(file);
    if(id!==analysisId) return;
    const result=await DetectAudio.read(data,11025,async percent=>{
      if(id!==analysisId) throw Error('cancel');
      status.textContent='Ищу аккорды… '+percent+' %';
      await new Promise(resolve=>setTimeout(resolve,0));
    });
    if(id!==analysisId) return;
    if(!result.raw) {
      status.textContent='Не слышно устойчивых аккордов. Попробуйте запись с инструментальным сопровождением.';
      return;
    }
    if($('raw').value!==initial) {status.textContent='Вы изменили текст во время разбора. Изменения сохранены в редакторе.';return;}
    if(!$('name').value.trim()) $('name').value=file.name.replace(/\.[^.]+$/,'');
    if(!bookEntry && creating) bookEntry=matchBook($('name').value);
    const words=await Songs.fileLyrics(file)||draftLyrics||bookEntry?.lyrics;
    if(id!==analysisId || $('raw').value!==initial) return;
    $('raw').value=(initial.trim()?initial.trimEnd()+'\n\n':'')+Songs.withLyrics(result.raw,words);
    manualKey=!!initial.trim();
    audioDraft=true;
    inspect();
    status.textContent='Черновик по записи. Проверьте аккорды и тональность на слух.'+(initial.trim()?' Добавлен в конец текста.':'');
    $('raw').scrollTop=initial.trim()?$('raw').scrollHeight:0;
  } catch(err) {
    if(id!==analysisId) return;
    status.textContent=err.message==='size'?'Выберите запись до 15 минут и 55 МБ.':'Не удалось разобрать аудио. Попробуйте MP3, WAV или M4A.';
  } finally { if(id===analysisId) $('audioImport').disabled=false; }
};
render(false);
document.fonts.ready.then(renderScore);
