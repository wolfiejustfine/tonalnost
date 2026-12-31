// Join by the original PDF id and verify the title. The supplied table starts
// at 2 and also contains a second index entry for «Искала».
const Music=require('./music');
const Songs=require('./songs');
const align=require('./align.cjs');
const list=require('./catalog.json');
const excerpts=require('./progressions.json');

function brief(entry, row, parts) {
  // Rows are written at the requested pitch. Store the inverse shift once so
  // reset, note spelling, slash bass and subsequent edits use the same engine.
  const shift=row.shift??0;
  const inverse=Music.transpose(row.key,-shift);
  const source=inverse.target;
  const render=Music.transpose(source,shift);
  const rows=[];
  const groups=parts.map(([label,...lines])=>{
    const chords=lines.map(line=>line.split(' ').map(symbol=>{
      const chord=Music.parseChord(symbol);
      if(!chord) throw Error(entry.name+' invalid chord '+symbol);
      const original=inverse.format(chord);
      if(render.format(Music.parseChord(original))!==symbol) throw Error(entry.name+' cannot round trip '+symbol);
      return original;
    }).join('    '));
    rows.push(...chords.map(line=>line.split(/\s+/)));
    return ['['+label+']',...chords].join('\n');
  });
  // v3 already contained seven separate lyric blocks. Later additions replace
  // chord-only charts, including the saved second version of a song.
  const lyrics=entry.lyricsVersion ? '' : entry.lyrics || (entry.raw && Songs.text(Music.parse(entry.raw)));
  if(lyrics) groups.push('[Слова]\n'+lyrics.trim());
  const raw=groups.join('\n\n');
  const settings={source,defaultShift:shift,brief:true};
  if(entry.lyrics) {
    if(parts.length===1 && ['Вступление','Начало'].includes(parts[0][0])) {
      const note=[row.note,'Аккорды только для вступления.'].filter(Boolean).join(' ');
      return {...settings,raw:raw+'\n\n[Слова]\n'+entry.lyrics.trim(),previous:raw,note};
    }
    // Keep the original text to distinguish stock charts from personal edits.
    const note=[row.note,entry.id===24?'Аккорды только для припевов.':'','Расстановка аккордов примерная.'].filter(Boolean).join(' ');
    return {...settings,raw:align(entry,rows),previous:raw,note};
  }
  const note=[row.note,lyrics && 'Слова без разметки.'].filter(Boolean).join(' ');
  return {...settings,raw,note};
}

function buildBook() {
  const book=list.map(e=>({...e}));
  const used=new Set();
  for(const row of excerpts) {
    const entry=book.find(x=>x.id===row.id);
    if(!entry || entry.name!==row.name || used.has(row.id)) throw Error('Check PDF id '+row.id);
    used.add(row.id);
    if(row.displayName) {
      entry.alias=entry.name;
      entry.name=row.displayName;
    }
    if(row.artist) entry.artist=row.artist;
    if(row.hint) {entry.hint=row.hint;continue;}
    const fragment=brief(entry,row,row.parts);
    if(row.url) entry.tableUrl=row.url;
    if(entry.raw) {
      if(entry.id===29) {
        const sections=[];
        for(const line of Music.parse(entry.raw).lines) {
          if(line.kind==='label') sections.push({label:line.text,symbols:[]});
          for(const cell of line.cells||[]) if(cell.chord) sections.at(-1).symbols.push(cell.chord.raw);
        }
        entry.previous=entry.raw;
        entry.raw=align(entry,sections);
        entry.note+=' · Расстановка аккордов примерная.';
      }
      // Preserve the more detailed chart and its source key. The recording
      // may have a different starting pitch from the supplied chord shapes.
      const distance=Music.mod(Music.pitch(row.key)-Music.pitch(entry.source));
      entry.defaultShift=distance>5?distance-12:distance;
      entry.alternate=fragment;
    } else {
      Object.assign(entry,fragment,{introduced:3});
      if(entry.otherLyrics) entry.alternate=brief({...entry,lyrics:entry.otherLyrics},row,row.parts);
      if(row.other) entry.alternate=brief(entry,{...row,key:row.otherKey||row.key,note:row.otherNote||row.note},row.other);
    }
  }
  // The first three extra songs were lyrics-only entries in v6. Keep their
  // ids when installing the supplied charts so a personal version still wins.
  for(const {sections,...entry} of require('./extras.json')) {
    const inline=sections.map(([title,...lines])=>['['+title+']',...lines].join('\n')).join('\n\n');
    const chart=Music.parse(inline);
    const raw=Music.plain(chart,c=>c.raw).trimEnd();
    book.push({...entry,raw,lyrics:Songs.text(chart),introduced:7});
  }
  return book;
}
module.exports=buildBook;
