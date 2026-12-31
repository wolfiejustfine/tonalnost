// File and link helpers. A shared chart lives in a URL fragment, not a server database.
const Songs=((M,B)=>{
  const text=M.lyricText;
  function withLyrics(raw,lyrics) {
    if(!lyrics?.trim()) return raw;
    // Keep timing marks on full, time-coded charts without section cues in
    // the pasted text. Short charts and both paste dialogs share alignment.
    if(/^\[\d+:\d+\s*·/m.test(raw) && !lyrics.split(/\r?\n/).some(s=>B.heading(s.trim())))
      return linearLayout(raw,lyrics);
    return B.align(raw,lyrics)?.raw ?? raw;
  }
  // v6's exact layout also identifies untouched single-paste charts on upgrade.
  function linearLayout(raw,lyrics) {
    if(!lyrics?.trim()) return raw;
    const chart=M.parse(raw);
    if(!chart.chords.length || text(chart)) return raw;
    const words=lyrics.split(/\r?\n/).map(s=>s.trim()).filter(s=>s && !/^\[.*\]$/.test(s));
    if(!words.length) return raw;
    const lines=chart.lines.filter(l=>l.cells?.length);
    const out=[];
    let i=0;
    for(const line of chart.lines) {
      if(!line.cells?.length) {
        if(line.kind==='label') out.push('['+line.text+']');
        if(line.kind==='space') out.push('');
        continue;
      }
      const from=Math.floor(i*words.length/lines.length);
      const to=Math.floor(++i*words.length/lines.length);
      const group=words.slice(from,to);
      const symbols=line.cells.filter(c=>c.chord).map(c=>c.chord.raw);
      if(!group.length || !symbols.length) {
        out.push(M.plain({lines:[line]},c=>c.raw));
        continue;
      }
      for(let j=0;j<group.length;j++) {
        const a=Math.round(j*symbols.length/group.length),b=Math.round((j+1)*symbols.length/group.length);
        const row=symbols.slice(a,b);
        if(row.length) {
          const step=Math.max(4,Math.floor(group[j].length/row.length));
          out.push(row.map(c=>c.padEnd(Math.max(step,c.length+1))).join('').trimEnd());
        }
        out.push(group[j]);
      }
    }
    const result=out.join('\n');
    return M.parse(result).chords.length===chart.chords.length ? result : raw;
  }
  const cleanLyrics=s=>s.replace(/\0/g,'').replace(/\r\n?/g,'\n').replace(/^\s*\d+\.\s+/gm,'').replace(/^\[\d+:\d+(?:\.\d+)?\]\s*/gm,'').trim();
  function id3(data) {
    const bytes=new Uint8Array(data);
    const str=(i,n)=>String.fromCharCode(...bytes.slice(i,i+n));
    if(str(0,3)!=='ID3' || ![3,4].includes(bytes[3])) return '';
    const read=(i,sync)=>bytes.slice(i,i+4).reduce((n,b)=>n*(sync?128:256)+b,0);
    const end=Math.min(bytes.length,10+read(6,true));
    for(let i=10;i+10<=end;) {
      const tag=str(i,4), size=read(i+4,bytes[3]===4);
      i+=10;
      if(size<1 || i+size>end) break;
      if(tag==='USLT' && size>6) {
        const code=bytes[i], wide=code===1||code===2;
        let pos=i+4;
        for(;pos<i+size;pos+=wide?2:1) if(bytes[pos]===0 && (!wide||!bytes[pos+1])) {pos+=wide?2:1;break;}
        const encoding=['windows-1252',bytes[pos]===254?'utf-16be':'utf-16le','utf-16be','utf-8'][code];
        if(!encoding) return '';
        const value=cleanLyrics(new TextDecoder(encoding).decode(bytes.slice(pos,i+size)));
        if(value.split('\n').filter(l=>l.trim() && !/^\s*[\[(]/.test(l)).length>=2) return value;
      }
      i+=size;
    }
    return '';
  }
  async function fileLyrics(file) {
    try{return id3(await file.slice(0,2097152).arrayBuffer());}catch{return '';}
  }
  function options(s) {
    const prefs=s?.player||{};
    const clip=(v,min,max,base)=>Number.isInteger(v)&&v>=min&&v<=max?v:base;
    return {tempo:clip(prefs.tempo,35,200,clip(s?.tempo,35,200,78)),
      beats:[1,2,3,4,6,8].includes(prefs.beats)?prefs.beats:4,
      mode:['bass','both','drums'].includes(prefs.mode)?prefs.mode:'off',
      volume:clip(prefs.volume,0,100,55)};
  }
  function encode(s) {
    const {name,raw,source,shift,spell,capo,reduce,edits,tempo}=s;
    const bytes=new TextEncoder().encode(JSON.stringify({name,raw,source,shift,spell,capo,reduce,edits,tempo,player:options(s)}));
    if(bytes.length>80000) throw Error('size');
    let body='';
    for(const b of bytes) body+=String.fromCharCode(b);
    return btoa(body).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  }
  function decode(value) {
    if(!/^[a-zA-Z0-9_-]{1,110000}$/.test(value)) throw Error('invalid');
    const raw=atob(value.replaceAll('-','+').replaceAll('_','/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(raw,ch=>ch.charCodeAt(0))));
  }
  function address(link) {
    try {
      const url=new URL(link);
      if(!/^https?:$/.test(url.protocol) || url.username || url.password) return '';
      return url.hostname.toLowerCase().replace(/^(?:www|\d+)\./,'')+decodeURIComponent(url.pathname).replace(/\/+$/,'').toLowerCase();
    } catch { return ''; }
  }
  function lookup(link,list,library) {
    const path=address(link);
    if(!path) return {};
    const entry=list.find(x=>[x.url,x.tableUrl,x.lyricsUrl].some(url=>url && address(url)===path));
    const found=library.find(s=>(entry && s.book===entry.id) || (s.link && address(s.link)===path));
    return {entry,found};
  }
  function fromBook(entry) {
    return {id:'book-'+entry.id,book:entry.id,name:entry.name,source:entry.source,spell:'auto',
      shift:entry.defaultShift??entry.shift??entry.trial??0,raw:entry.raw,note:entry.note,tempo:entry.tempo};
  }
  const bookVersion=7;
  // Used both on device upgrades and when importing a backup without a version.
  // Match the old chart byte for byte. Keep all personal settings and edits.
  function updateBuiltin(song,builtins,from=0) {
    const entry=builtins.find(b=>b.id===song.book);
    if(!entry || from>=(entry.lyricsVersion || (entry.lyrics ? 4 : 2))) return;
    for(const settings of [song,song.otherSettings]) {
      if(typeof settings?.raw!=='string') continue;
      const version=[entry,entry.alternate].find(v=>v && (settings.raw===v.previous ||
        (v.lyricsVersion===7 && settings.raw===linearLayout(v.previous,v.lyrics))));
      if(version) {
        settings.raw=version.raw;
        settings.note=version.note;
        if(settings===song) song.tempo??=entry.tempo;
      } else if(from<2 && settings.raw===entry.raw && song.id==='book-'+entry.id) {
        settings.note=entry.note;
        song.tempo??=entry.tempo;
      }
    }
  }
  // Only install entries introduced since the user's previous release.
  // A deleted song stays deleted and a personal chart always wins.
  function upgradeBook(library,builtins) {
    const from=library.bookVersion||0;
    if(from>=bookVersion) return false;
    for(const song of library.songs) updateBuiltin(song,builtins,from);
    for(const entry of builtins) {
      if((entry.introduced??1)<=from) continue;
      if(library.songs.some(x=>x.book===entry.id || x.id==='book-'+entry.id || x.raw===entry.raw)) continue;
      library.songs.push(fromBook(entry));
    }
    library.bookVersion=bookVersion;
    return true;
  }
  function arrangement(s,entry) {
    if(!entry) return null;
    if(s.raw===entry.raw || s.edition===0) return entry;
    if(s.raw===entry.alternate?.raw || s.edition===1) return entry.alternate;
    return null;
  }
  return {text,withLyrics,id3,fileLyrics,options,encode,decode,address,lookup,fromBook,bookVersion,updateBuiltin,upgradeBook,arrangement};
})(typeof module!=='undefined'?require('./music.js'):Music,typeof module!=='undefined'?require('./bulk-lyrics.js'):BulkLyrics);
if(typeof module!=='undefined') module.exports=Songs;
