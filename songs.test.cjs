const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('./songs');
const M=require('./music');
const catalog=require('./catalog.json');
test('all 46 PDF titles resolve by their own online link without fetching a chart',()=>{
  assert.equal(catalog.length,46);
  assert.deepEqual(catalog.filter(x=>x.webSource).map(x=>x.id),[1,8,12,19,30,31]);
  for(const entry of catalog) {
    assert.equal(new URL(entry.url).protocol,'https:');
    assert.equal(S.lookup(entry.url,catalog,[]).entry.id,entry.id);
  }
});
test('the recording metadata is combined with the previously analysed sections',()=>{
  const entry=catalog.find(e=>e.id===17);
  const chart=M.parse(entry.raw);
  assert.equal(S.text(M.parse(entry.previous)),'');
  assert.equal(chart.chords.length,81);
  assert.equal(S.text(chart).split('\n').length,52);
  assert.equal(entry.tempo,105);
  assert.equal(catalog.filter(e=>e.lyrics && !e.lyricsVersion).length,7);
});
test('adding words preserves all symbols in the original order, including long names',()=>{
  const entry=catalog.find(e=>e.id===29);
  for(const n of [1,3,7,23,55,99]) {
    const words=Array.from({length:n},(_,i)=>'Строка '+i).join('\n');
    const chart=M.parse(S.withLyrics(entry.raw,words));
    assert.deepEqual(chart.chords.map(c=>c.raw),M.parse(entry.raw).chords.map(c=>c.raw));
    assert.equal(S.text(chart),words);
  }
  const old='A7  Dm\nСлова';
  assert.equal(S.withLyrics(old,'Новые слова'),old);
});
test('offline links carry words, key, chord edits, capo and tempo, excluding local data',()=>{
  const s={name:'Моя песня 🎸',raw:'[Ab]Слова [D]и музыка',shift:-2,source:'Ab',spell:'auto',link:'private',
    capo:1,edits:[['D','G']],player:{tempo:104,beats:2,volume:22,mode:'both'}};
  const link=S.encode(s);
  assert.match(link,/^[\w-]+$/);
  const {link:excluded,...expected}=s;
  assert.deepEqual(S.decode(link),expected);
  assert.throws(()=>S.decode('bad#data'));
  assert.throws(()=>S.encode({...s,raw:'A'.repeat(85000)}));
});
test('lookup resolves saved arrangements instead of requesting external pages',()=>{
  const entry=catalog.find(e=>e.id===17);
  const stored=[{id:'my copy',book:entry.id}];
  assert.equal(S.lookup(entry.url+'?utm_source=abc',catalog,stored).found.id,'my copy');
  assert.equal(S.lookup(entry.url+'/',catalog,[]).entry.id,17);
  assert.equal(S.address('javascript:alert(1)'),'');
  assert.equal(S.address('https://user:password@example.org/test.txt'),'');
  assert.equal(S.lookup('https://unknown.example/test',catalog,stored).found,undefined);
});
test('decoder reads unsynchronised lyrics and skips instrumental notes',()=>{
  const encode=s=>{
    const bytes=Buffer.concat([Buffer.from([3]),Buffer.from('eng\0'+s)]);
    const meta=Buffer.concat([Buffer.from('USLT'),Buffer.from([0,0,0,bytes.length,0,0]),bytes]);
    return Buffer.concat([Buffer.from([73,68,51,3,0,0,0,0,0,meta.length]),meta]);
  };
  assert.equal(S.id3(encode('Первая строка\nВторая строка')),'Первая строка\nВторая строка');
  assert.equal(S.id3(encode('[Intro]\n(instrumental)\n[Chorus]\n(no words)')),'');
});
test('playback options are constrained, muted by default, tempo is per song',()=>{
  assert.deepEqual(S.options({tempo:105}),{tempo:105,beats:4,mode:'off',volume:55});
  assert.deepEqual(S.options({player:{tempo:0,volume:250,beats:-1,mode:'none'}}),S.options({}));
  assert.equal(S.options({tempo:105,player:{tempo:84}}).tempo,84);
});

const book=require('./book.cjs')();
const progressions=require('./progressions.json');
const ready=book.filter(e=>e.raw);
const available=ready.filter(e=>e.id<100);
test('book distinguishes supplied fragments from hints and preserves older lyrics',()=>{
  assert.equal(available.length,36);
  assert.deepEqual(book.filter(e=>e.alternate).map(e=>e.id),[2,6,10,17,29]);
  assert.deepEqual(book.filter(e=>!e.raw).map(e=>e.id),[14,18,20,26,33,34,35,38,40,42]);
  assert.match(book.find(e=>e.id===38).hint,/нота A/);
  assert.equal(available.filter(e=>S.text(M.parse(e.raw))).length,36);
  for(const entry of book.filter(e=>e.lyrics)) {
    assert.equal(S.text(M.parse(entry.raw)),entry.lyrics.trim().replace(/\n+/g,'\n'));
  }
});
test('all supplied sections, chords and bass notes appear exactly at the requested pitch',()=>{
  for(const row of progressions.filter(x=>x.parts)) {
    const entry=book.find(x=>x.id===row.id);
    const variants=entry.brief?[entry,entry.alternate]:[entry.alternate];
    for(const [i,parts] of [row.parts,row.other].entries()) {
      if(!parts) continue;
      const version=variants[i],song=S.fromBook(version);
      assert.equal(song.capo||0,0);
      assert.equal(song.shift,row.shift??0);
      // Check the exact table before layout expands rows across repeated stanzas.
      const chart=M.parse(entry.lyrics ? version.previous : song.raw);
      const t=M.transpose(song.source,song.shift);
      assert.equal(t.target,i && row.otherKey || row.key,row.name);
      const expected=parts.flatMap(([, ...lines])=>lines.flatMap(line=>line.split(' ')));
      assert.deepEqual(chart.chords.map(t.format),expected,row.name);
      if(entry.lyrics) {
        const shown=M.parse(song.raw).chords.map(t.format);
        assert.deepEqual(new Set(shown),new Set(expected),row.name);
        for(const [, ...lines] of parts) {
          const fragment=lines.flatMap(line=>line.split(' '));
          assert.ok(shown.some((_,i)=>fragment.every((chord,j)=>shown[i+j]===chord)),row.name);
        }
      }
      assert.deepEqual(chart.lines.filter(l=>l.kind==='label' && l.text!=='Слова').map(l=>l.text),parts.map(p=>p[0]));
      assert.equal(S.lookup(row.url||entry.url,book,[]).entry.id,row.id);
    }
  }
  for(const id of [17,29]) {
    const entry=book.find(e=>e.id===id);
    const full=S.fromBook(entry);
    assert.equal(M.transpose(full.source,full.shift).target,progressions.find(e=>e.id===id).key);
    assert.ok(M.parse(full.raw).chords.length>50);
  }
  const h=book.find(e=>e.id===13);
  const loop=M.parse(h.previous).chords.map(c=>c.raw);
  assert.deepEqual(loop,['A','F','D']);
  assert.deepEqual(M.parse(h.raw).chords.map(c=>c.raw),Array(21).fill(loop).flat());
});
test('all three screenshot charts use existing ids and retain supplied cues',()=>{
  const extras=ready.filter(e=>e.id>100 && e.id<=103);
  assert.equal(new Set(book.map(e=>e.id)).size,53);
  assert.equal(ready.length,43);
  assert.deepEqual(extras.map(e=>e.source),['Am','C','Em']);
  assert.deepEqual(extras.map(e=>e.lyrics.split(/\n+/).length),[20,12,28]);
  assert.deepEqual(extras.map(e=>M.parse(e.raw).chords.length),[56,42,61]);
  for(const entry of extras) {
    const parsed=M.parse(entry.raw);
    assert.ok(parsed.lines.filter(l=>l.kind==='lyrics').every(l=>l.cells.length && l.text.trim()));
    assert.equal(M.plain(parsed,c=>c.raw),entry.raw);
    assert.equal(S.fromBook(entry).shift,0);
    assert.equal(S.withLyrics(entry.raw,'Не заменять'),entry.raw);
  }
  const personal={...S.fromBook(extras[1]),raw:'[C]Личный вариант'};
  const lib={bookVersion:6,songs:[personal]};
  assert.ok(S.upgradeBook(lib,ready));
  assert.deepEqual(lib.songs.map(s=>s.book),[102,101,103,106,108,109,110]);
  assert.equal(personal.raw,'[C]Личный вариант');
  assert.equal(S.upgradeBook(lib,ready),false);
  const removed={bookVersion:7,songs:[]};
  assert.equal(S.upgradeBook(removed,ready),false);
  assert.deepEqual(removed.songs,[]);
});
test('new charts preserve interludes, stated repeats and the key change after transposition',()=>{
  const extra=ready.filter(e=>e.id>103).map(e=>M.parse(e.raw));
  assert.deepEqual(extra.map(s=>s.chords.length),[68,78,88,54]);
  assert.deepEqual(extra.map(s=>S.text(s).split('\n').length),[15,18,22,24]);
  assert.equal(extra[0].lines.filter(l=>l.kind==='lyrics' && !l.text).length,2);
  const parts=ready.find(e=>e.id===108).raw.split('\n\n');
  assert.equal(parts.length,6);
  for(const i of [1,3,5]) {
    const [a,b]=M.parse(parts[i]).lines.filter(l=>l.kind==='lyrics');
    assert.deepEqual(a,b);
  }
  for(let shift=-6;shift<6;shift++){
    const t=M.transpose('Am',shift);
    const roots=parts.filter((_,i)=>!(i%2)).map(p=>M.pitch(t.format(M.parse(p).chords[0])));
    assert.equal(roots[0],roots[1]);
    assert.equal(M.mod(roots[2]-roots[1]),2);
  }
  assert.equal(extra[3].lines.filter(l=>l.kind==='label' && l.text==='Припев').length,3);
});
test('an intro-only chart keeps the remaining lyrics separate',()=>{
  const entry=book.find(e=>e.id===27);
  const song=M.parse(entry.raw);
  assert.equal(song.chords.length,6);
  assert.equal(song.lines.filter(l=>l.kind==='lyrics' && l.text && !l.cells.length).length,34);
  assert.match(entry.note,/только для вступления/);
});
test('aligned table excerpts keep word boundaries, stanza order and intentional gaps',()=>{
  const aligned=available.filter(e=>e.lyrics && e.id!==27);
  assert.deepEqual(aligned.filter(e=>!e.lyricsVersion).map(e=>e.id),[1,3,16,21,43,45,47]);
  let count=0;
  for(const entry of aligned) {
    for (const version of [entry,entry.id!==29 && entry.alternate].filter(Boolean)) {
      const parsed=M.parse(version.raw);
      const lyrics=parsed.lines.filter(line=>line.kind==='lyrics' && line.text);
      const sections=parsed.lines.filter(line=>line.kind==='label');
      assert.ok(!sections.some(line=>line.text==='Слова'));
      const instrumental=parsed.lines.filter(l=>l.kind==='lyrics' && !l.text).length;
      const words=version===entry.alternate && entry.otherLyrics || entry.lyrics;
      assert.equal(sections.length,words.trim().split(/\n\s*\n/).length+instrumental+(entry.id===28?1:0));
      assert.deepEqual(lyrics.map(l=>l.text),words.trim().split(/\n+/));
      assert.match(version.note,/примерная/);
      assert.equal(M.plain(parsed,c=>c.raw),version.raw);
      const gaps={11:1,13:5,23:2,24:22,25:12,29:1,39:2,41:2};
      assert.equal(lyrics.filter(line=>!line.cells.length).length,gaps[entry.id]||0,entry.name);
      for(const line of lyrics) {
        if(!entry.lyricsVersion) count++;
        if(!line.cells.length) continue;
        assert.equal(line.cells[0]?.pos,0,entry.name);
        for(const cell of line.cells) {
          assert.ok(cell.chord && line.text[cell.pos] && /\S/.test(line.text[cell.pos]));
          assert.ok(!cell.pos || /\s/.test(line.text[cell.pos-1]),entry.name);
        }
      }
    }
  }
  assert.equal(count,230);
});
test('v7 replaces the old one-pass layout, never a personal change or a deleted chart',()=>{
  const updated=available.filter(e=>e.lyricsVersion===7);
  assert.deepEqual(updated.map(e=>e.id),[8,11,12,13,19,22,23,24,25,29,37,39,41]);
  const e=updated.find(e=>e.id===13);
  const lyrics=e.lyrics.split(/\n+/);
  const old=lyrics.slice();
  // The v6 single-paste importer spread three changes over all 35 lines.
  const notes=M.parse(e.previous).chords;
  for(const [i,n] of [5,17,29].entries()) old[n]=notes[i].raw+'\n'+old[n];
  const raw='[Основной ход]\n'+old.join('\n');
  const saved={...S.fromBook(e),raw,shift:2,capo:1,player:{tempo:95,beats:2}};
  const edit={...saved,raw:raw.replace('\n','\nМоя строка\n')};
  const untouched=structuredClone(edit);
  const lib={bookVersion:6,songs:[saved,edit]};
  assert.equal(S.upgradeBook(lib,available),true);
  assert.equal(lib.songs.length,2);
  assert.equal(saved.raw,e.raw);
  assert.equal(saved.shift,2);
  assert.equal(saved.capo,1);
  assert.equal(saved.player.tempo,95);
  assert.deepEqual(edit,untouched);
  const backup={...saved,raw};
  S.updateBuiltin(backup,available);
  assert.equal(backup.raw,e.raw);
  assert.equal(S.upgradeBook(lib,available),false);
});
test('the cover keeps all bars, timestamps and words in both editions',()=>{
  const e=book.find(x=>x.id===29);
  const after=M.parse(e.raw),before=M.parse(e.previous);
  assert.equal(after.chords.length,62);
  assert.deepEqual(after.chords,before.chords);
  const times=p=>p.lines.filter(l=>l.kind==='label' && /^\d+:/.test(l.text)).map(l=>l.text.split(' ')[0]);
  assert.deepEqual(times(after),times(before));
  assert.equal(S.text(after).split('\n').length,37);
  assert.equal(S.text(M.parse(e.alternate.raw)),S.text(after));
  assert.equal(M.parse(e.alternate.raw).chords.length,2);
  const saved={...S.fromBook(e),raw:e.previous,otherSettings:{raw:e.alternate.previous}};
  S.updateBuiltin(saved,ready,6);
  assert.equal(saved.raw,e.raw);
  assert.equal(saved.otherSettings.raw,e.alternate.raw);
});
test('each matching stanza restarts its own supplied chart',()=>{
  for(const [id,count] of [[11,2],[12,3],[13,3],[19,3],[22,3],[23,4],[24,3],[25,3],[37,2],[41,3]]) {
    const song=ready.find(e=>e.id===id);
    const blocks=song.raw.split('\n\n').filter(t=>t.startsWith('[Припев]'));
    assert.equal(blocks.length,count,song.name);
    const symbols=blocks.map(raw=>M.parse(raw).chords.map(c=>c.raw));
    for(const row of symbols) {
      assert.ok(row.length>=symbols[0].length);
      assert.deepEqual(row.slice(0,symbols[0].length),symbols[0],song.name);
    }
  }
});
test('upgrading v5 charts keeps personal keys, changes and every supplied line',()=>{
  const updated=available.filter(e=>e.lyricsVersion===6);
  assert.deepEqual(updated.map(e=>e.id),[15,27,28,30,31,32,44,46]);
  const changes={id:'copy',book:44,raw:'[C]Моя строка',shift:-2};
  const songs=updated.map(e=>({...S.fromBook(e),raw:e.previous,shift:-3,player:{tempo:95}}));
  const library={bookVersion:5,songs:[...songs,{...changes}]};
  assert.ok(S.upgradeBook(library,available));
  assert.equal(library.songs.length,updated.length+1);
  assert.deepEqual(library.songs.at(-1),changes);
  for(const [i,entry] of updated.entries()) {
    assert.equal(songs[i].raw,entry.raw);
    assert.equal(songs[i].shift,-3);
    assert.equal(songs[i].player.tempo,95);
    assert.ok(!/https?:|You might also like|[\\*]/.test(entry.lyrics));
    if(entry.lyricsUrl) assert.equal(S.lookup(entry.lyricsUrl,book,[]).entry.id,entry.id);
  }
  assert.deepEqual(songs.map(s=>S.text(M.parse(s.raw)).split('\n').length),[28,34,32,36,32,44,30,44]);
  assert.equal(S.upgradeBook(library,available),false);
});
test('new lyrics replace only stock charts in both stored versions, including backups',()=>{
  const updated=available.filter(e=>e.lyricsVersion===5);
  assert.deepEqual(updated.map(e=>e.id),[2,4,5,6,7,9,10]);
  for(const entry of updated) {
    assert.equal(S.text(M.parse(entry.previous)),'');
    assert.ok(!/https?:|You might also like|[\\*]/.test(entry.lyrics));
    if(entry.lyricsUrl) assert.equal(S.lookup(entry.lyricsUrl,book,[]).entry.id,entry.id);
  }
  const first=updated[0],primary={...S.fromBook(first),raw:first.previous,shift:-1};
  const alt={...primary,raw:first.alternate.previous,edition:1,shift:1,otherSettings:{...primary}};
  const custom={...primary,raw:primary.raw+'\nМой текст',otherSettings:{...alt}};
  const lib={bookVersion:4,songs:[alt]};
  assert.ok(S.upgradeBook(lib,available));
  assert.equal(lib.songs.length,1);
  assert.equal(alt.raw,first.alternate.raw);
  assert.equal(alt.otherSettings.raw,first.raw);
  assert.equal(alt.shift,1);
  assert.equal(alt.otherSettings.shift,-1);
  assert.equal(S.arrangement(alt,first),first.alternate);
  S.updateBuiltin(custom,available);
  assert.equal(custom.raw,primary.raw+'\nМой текст');
  assert.equal(custom.otherSettings.raw,first.alternate.raw);
  assert.equal(S.upgradeBook(lib,available),false);
});
test('v3 stock charts and backups gain word positions without changing personal settings',()=>{
  const entries=available.filter(e=>e.lyrics);
  const old=entries.map(e=>({...S.fromBook(e),raw:e.previous,note:'Слова без разметки.',
    name:'Личное название',shift:-2,capo:1,spell:'flat',player:{tempo:84,mode:'off'},edits:[['G','G7']]}));
  const saved=structuredClone(old);
  const custom={...old[0],id:'personal',raw:old[0].raw+'\nМоя пометка'};
  const library={bookVersion:3,open:custom.id,zoom:2,songs:[...old,structuredClone(custom)]};
  assert.ok(S.upgradeBook(library,available));
  assert.equal(library.bookVersion,S.bookVersion);
  assert.equal(library.songs.length,entries.length+1);
  for(const [i,entry] of entries.entries()) {
    assert.deepEqual(library.songs[i],{...saved[i],raw:entry.raw,note:entry.note});
    S.updateBuiltin(saved[i],available);
    assert.deepEqual(saved[i],library.songs[i]);
  }
  assert.deepEqual(library.songs.at(-1),custom);
  assert.equal(S.upgradeBook(library,available),false);
  const removed={bookVersion:3,songs:[]};
  S.upgradeBook(removed,available);
  assert.equal(removed.songs.length,0);
});
test('upgrade adds new rows once and leaves local settings, user charts and deletions alone',()=>{
  const existing={...S.fromBook(available.find(x=>x.id===17)),shift:-4,player:{mode:'bass',tempo:98}};
  const personal={...S.fromBook(available.find(x=>x.id===3)),raw:'[Dm]Тест',id:'custom',shift:-1};
  const library={bookVersion:2,songs:[existing,personal],open:'custom',zoom:4};
  const old=structuredClone(library);
  assert.ok(S.upgradeBook(library,available));
  assert.equal(library.songs.length,35);
  assert.deepEqual(library.songs.slice(0,2),old.songs);
  assert.equal(library.songs.filter(x=>x.book===3).length,1);
  assert.equal(library.songs.some(x=>x.book===29),false);
  assert.equal(library.open,'custom');
  assert.equal(library.zoom,4);
  library.songs.pop();
  assert.equal(S.upgradeBook(library,available),false);
  assert.equal(library.songs.length,34);
});
