// Bulk paste is deliberately local. Links are hints about a title, never requests.
const BulkLyrics = ((M)=>{
  const norm=s=>s.toLowerCase().normalize('NFKC').replace(/ё/g,'е')
    .replace(/[’'ʼ\`]/g,'').replace(/[^\p{L}\d]+/gu,' ').trim()
    .replace(/[а-яіїєґ]+[iа-яіїєґ]*|i[а-яіїєґ]+/gu,w=>w.replace(/i/g,'і'));
  const compact=s=>norm(s).replaceAll(' ','');
  const trimTitle=s=>s.replace(/^[#\s"«„“‘»\[]+|[\s"”»’\]]+$/g,'').replace(/^\d{1,3}[.)]\s+/,'');
  const divide=/^(?:[-=_*~—–─•·]{3,}|\{(?:new_song|ns)\})$/i;
  const recommendation=/^(?:you might also like|вам также (?:может понравиться|могут понравиться)|смотрите также|рекомендуем также|похожие песни)\s*:?$/i;
  const labels=[
    ['pre','предприпев|передприспів|pre[ -]?chorus'],
    ['chorus','припев|присп[іi]в|chorus|refrain|рефрен'],
    ['verse','куплет|verse|строфа'],
    ['bridge','бридж|мост|bridge|переход'],
    ['intro','интро|вступление|вступ|intro|начало'],
    ['outro','аутро|финал|концовка|кода|outro|ending'],
    ['solo','проигрыш|програш|соло|(?:guitar )?solo|instrumental(?: break| outro)?|interlude'],
    ['loop','основной ход|вся песня|аккорды|основная часть|loop']
  ].map(([kind,pattern])=>[kind,new RegExp('^(?:'+pattern+')(?:$|[ .:·,№(\\d])','iu')]);
  function section(s) {
    const label=s.replace(/^\[|\]$|[.:]$/g,'').replace(/^\d+:\d+\s*·?\s*/,'').trim();
    const part=labels.find(([,p])=>p.test(label));
    return part?.[0]||'';
  }
  function heading(s) {
    const t=s.replace(/^#+\s*/,'');
    if(/^\[.*\]$/.test(t)) return !!section(t);
    const base=t.replace(/[:.]$/,'').replace(/\s*(?:№?\s*\d+|\s+[ivx]+)$/i,'');
    return !!section(t) && (/^[\p{L}-]+$/u.test(base) || /^(guitar solo|instrumental (?:break|outro)|pre chorus|основной ход)$/i.test(base));
  }
  const entity={amp:'&',lt:'<',gt:'>',nbsp:' ',quot:'"',apos:"'",rsquo:'’',laquo:'«',raquo:'»',mdash:'—',ndash:'–'};
  function unpack(raw) {
    const links=[];
    let text=raw.replace(/[\u200B-\u200F\uFEFF\u00AD]/g,'').replace(/\\([\[\]*_\-])/g,'$1').replace(/\\+\s*$/,'')
      .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(a,k)=>{
        if(k[0]!=='#') return entity[k.toLowerCase()]??a;
        const n=Number(k.slice(1).replace(/^x/i,'0x'));
        return n>0 && n<=0x10ffff ? String.fromCodePoint(n) : '';
      })
      .replace(/\[(\[[^\]\n]*\]|[^\[\]\n]*)\]\((https?:\/\/[^\s()]*(?:\([^\s()]*\)[^\s()]*)*)\)/gi,
        (_,caption,url)=>{links.push(url);return caption})
      .replace(/https?:\/\/[^\s]+/gi,u=>{links.push(u);return ''})
      .replace(/<\/?[a-z][^>]*>/gi,'').replace(/^\s*(?:>\s*)+/,'').replace(/\*+/g,'')
      .replace(/^_+|_+$/g,'').replace(/^\s*\[\d{1,2}:\d\d(?:\.\d+)?\]\s*/,'').replace(/\s+/g,' ').trim();
    return {text,links};
  }
  function indexOf(items) {
    const names=new Map(),artists=new Set();
    const index=items.map(item=>{
      const artist=compact(item.artist||'');
      if(artist) artists.add(artist);
      const forms=[...new Set([item.name,item.alias,...item.name.split(/\s+[—–]\s+/).slice(1)]
        .filter(Boolean).map(norm).filter(Boolean))];
      for(const form of forms) {
        const name=compact(form);
        for(const k of new Set([name,artist+name,name+artist])) {
          if(!names.has(k)) names.set(k,new Set());
          names.get(k).add(item);
        }
      }
      return {item,forms};
    });
    function exact(s) {
      const match=names.get(compact(s));
      return match?.size===1?[...match][0]:null;
    }
    function fromLink(link) {
      try {
        const u=new URL(link);
        if(!/^(?:www\.)?genius\.com$/i.test(u.hostname)) return;
        const slug=decodeURIComponent(u.pathname).replace(/^\/(?:\d+\/)?/,'').split('/')[0].replace(/-lyrics$/i,'');
        const parts=norm(slug).split(' ').slice(-30);
        for(let i=0;i<parts.length;i++){
          const match=exact(parts.slice(i).join(' '));
          if(match) return match;
        }
      } catch { /* malformed copied link */ }
    }
    function fromWords(body) {
      const words=' '+norm(body)+' ',matches=[];
      for(const {item,forms} of index) {
        for(const form of forms) {
          if(form.length<4 || !words.includes(' '+form+' ')) continue;
          if(!form.includes(' ') && form.length<7 && words.indexOf(' '+form+' ')===words.lastIndexOf(' '+form+' ')) continue;
          matches.push({item,form});
          break;
        }
      }
      const best=matches.filter(m=>!matches.some(n=>n.form!==m.form && (' '+n.form+' ').includes(' '+m.form+' ')));
      return best.length===1 ? best[0].item : null;
    }
    return {exact,fromLink,fromWords,artists};
  }

  function readWords(input,items) {
    const {exact,fromLink,fromWords,artists}=indexOf(items);
    const rows=input.replace(/\r\n?|\u2028|\u2029|<br\s*\/?>|<\/p>/ig,'\n').split('\n').map(raw=>
      divide.test(raw.trim().replaceAll('\\',''))?{end:true,text:'',links:[]}:unpack(raw));
    const newVerse=s=>/^\[?(?:куплет|verse)\s*(?:1|i)(?:\s*[:\]]|$)/i.test(s);
    // A repeat of the first verse is common. Only split on it when a different
    // catalogue title can be identified on each side.
    function changesSong(i) {
      const previous=target || [...links][0] || fromWords(body.join('\n'));
      if(!previous)return false;
      const next=[];
      for(let j=i+1;j<rows.length;j++){
        const r=rows[j];
        if(r.end || newVerse(r.text) || recommendation.test(r.text))break;
        const linked=r.links.map(fromLink).find(Boolean);
        if(linked)return previous!==linked;
        next.push(r.text);
      }
      const candidate=fromWords(next.join('\n'));
      return candidate && candidate!==previous;
    }
    const result=[];
    let body=[],title='',target=null,links=new Set(),ads=0,lyrics=0;
    function finish() {
      const text=body.join('\n').trim().replace(/\n{3,}/g,'\n\n');
      if(text && lyrics) {
        const link=links.size===1?[...links][0]:null;
        let item=target || (!title && links.size<=1 && (link || fromWords(text))) || null;
        if(target && link && target!==link) item=null;
        result.push({title,text,item,via:!item?'':target?'title':link?'link':'words'});
      }
      body=[];title='';target=null;links.clear();lyrics=0;ads=0;
    }
    for(let i=0;i<rows.length;i++){
      const row=rows[i],s=row.text;
      if(row.end){finish();continue}
      const plain=s.replace(/^#{1,6}\s*/,'');
      const h=heading(plain);
      const explicit=trimTitle(plain).match(/^(?:(?:текст песни|слова песни|текст пісні|lyrics (?:of|for)|song|название|песня)\s*[:\-—]?\s+(.+)|(.+?)\s+(?:lyrics|[—–-]\s*текст(?: песни)?))$/i);
      if(recommendation.test(s)){ads=8;continue}
      if(ads) {
        if(h || explicit || /^#\s/.test(s) || (!s && !row.links.length)) ads=0;
        else {ads--;continue}
      }
      if(!s){
        if(!row.links.length && body.length && body.at(-1)) body.push('');
        continue;
      }
      if(/read more\s*(?:svg)?$/i.test(s)){
        const link=row.links.map(fromLink).find(Boolean);
        if(link){
          if(lyrics)finish();
          links.add(link);
        }
        continue;
      }
      // Some song sheets put an album line between the year and font controls.
      if(!lyrics && target && /^[12]\d{3}$/.test(s) && rows[i+1]?.text &&
        rows.slice(i+2,i+5).find(r=>r.text)?.text.match(/^[AА][−-]$/i)) {i++;continue}
      if(/^(?:\d+\s+(?:contributors?|translations?)|contributors?|translations?|embed|\d*embed|advertisement|реклама|скачать (?:ноты|песню|текст)|аккорды|авто\s*\d*|[AА][+−-]|[+−-]|→)$/i.test(s)
        || (!lyrics && /^[12]\d{3}$/.test(s)) || /^[-—#]?\s*(?:музыка|слова|lyrics by|исполнитель|альбом)\s*:/i.test(s)) continue;
      const name=trimTitle(explicit?.[1]||explicit?.[2]||plain);
      const byline=name.split(/\s+[—–-]\s+/);
      const sides=byline.length===2?byline.map(exact).filter(Boolean):[];
      const match=exact(plain) || exact(name) || (explicit && exact(name.split(/\s*[»”"]\s*(?:ft\.?|feat\.?).*/i)[0])) ||
        (sides.length===1 && sides[0]);
      const gap=!i || !rows[i-1].text;
      const next=rows[i+1]?.text||'';
      const after=next || (!rows[i+1]?.end && rows[i+2]?.text) || '';
      const nextHeading=heading(after);
      const isTitle=!h && (explicit || /^#{1,6}\s/.test(s) ||
        (match && (!body.length || (gap && after && (nextHeading || target ||
          (match.artist && compact(after)===compact(match.artist)))) ||
          (target && lyrics && match!==target && nextHeading) || (compact(name)!==compact(match.name) && name.length>match.name.length+2))));
      if(isTitle && !(!explicit && !/^#/.test(s) && match && (target===match || links.has(match)) && body.length)) {
        if(lyrics) finish();
        title=name;
        target=match||null;
        continue;
      }
      if(!lyrics && artists.has(compact(name)))continue;
      if(lyrics && newVerse(plain) && changesSong(i))finish();
      const linked=row.links.map(fromLink).find(Boolean);
      if(linked) {
        if(lyrics && links.size && !links.has(linked) && (h || gap)) finish();
        links.add(linked);
      }
      if(h || /^\[[^\[\]]+\]$/.test(plain)){
        if(body.length && body.at(-1)) body.push('');
        body.push('['+plain.replace(/^\[|\]$|[:.]$/g,'')+']');
      }else{
        body.push(plain);
        lyrics++;
      }
    }
    finish();
    return result;
  }

  // Ready-to-play charts retain their original columns. Never run these
  // rows through the text-only cleaner, which collapses spaces.
  function chartBlock(block,find) {
    const lines=block.replace(/\r\n?/g,'\n').split('\n').map(l=>l
      .replace(/\\+\s*$/,'').replace(/&(?:nbsp|#32|#x20);/gi,' ')
      .replace(/\u00a0/g,' ').replace(/\*\*/g,'').trimEnd()).filter((l,i,a)=>l || a[i-1]);
    while(!lines[0] && lines.length) lines.shift();
    const title=trimTitle(lines.shift()||'').replace(/^(?:песня|название)\s*:\s*/i,'');
    if(!title || title.length>160 || heading(title) || M.parse(title).chords.length ||
       /https?:\/\/|you might also like|<[^>]+>/i.test(block)) return null;
    const out=[];
    let pairs=0;
    for(const line of lines) {
      const t=line.trim();
      if(!t) {out.push('');continue}
      const instrumental=t.match(/^(проигрыш|вступление|соло|intro|solo):\s*(.+)$/i);
      if(instrumental && M.isChordRow(instrumental[2])) {
        out.push('['+instrumental[1]+']',instrumental[2]);
      } else if(heading(t)) {
        out.push('['+t.replace(/^\[|\]$|:$/g,'')+']');
      } else if(M.isChordRow(t)) {
        out.push(line);
      } else {
        const above=out.at(-1),inline=/\[[A-H][^\]\n]*\]/.test(t) && M.parse(t).chords.length;
        if(inline || (above && M.isChordRow(above))) {
          pairs++;
          const twice=t.match(/^(.+?)\s*\}\s*[xх×]2$/i);
          if(twice) {
            out.push(twice[1]);
            if(!inline)out.push(above);
            out.push(twice[1]);
            continue;
          }
        }
        out.push(line);
      }
    }
    if(!pairs)return null;
    const text=out.join('\n').replace(/^\n+/,'').trimEnd();
    const chart=M.parse(text);
    if(!chart.chords.length || !M.lyricText(chart))return null;
    return {title,text,item:find(title),via:'title',chart:true};
  }
  function read(input,items) {
    const {exact}=indexOf(items);
    const blocks=input.replace(/\r\n?/g,'\n').split(/\n[ \t]*\\?[-=_~—–─•·]{3,}[ \t]*(?:\n|$)/);
    return blocks.flatMap(block=>{
      const chart=chartBlock(block,exact);
      return chart ? [chart] : readWords(block,items);
    });
  }

  // Work in the saved source key. The regular reader handles the player's shift,
  // accidental preferences, capo and substitutions after import.
  function align(raw,text) {
    const original=M.parse(raw);
    if(!original.chords.length || M.lyricText(original)) return null;
    const groups=[];
    let current={kind:'',label:'',symbols:[]};
    for(const l of original.lines) {
      if(l.kind==='label') {
        if(current.symbols.length) groups.push(current);
        current={kind:section(l.text),label:l.text,symbols:[]};
      }
      for(const c of l.cells||[]) if(c.chord) current.symbols.push(c.chord.raw);
    }
    if(current.symbols.length) groups.push(current);

    const words=[],stanzas=[];
    let stanza;
    for(const line of text.split(/\r?\n/)) {
      const t=line.trim();
      if(!t){if(stanza?.lines.length) stanza=null;continue}
      const isHeading=heading(t) || /^\[[^\[\]]+\]$/.test(t);
      if(!stanza || isHeading) {
        stanza={label:isHeading?t.replace(/^\[|\]$|:$/g,''):'',kind:isHeading?section(t):'',lines:[]};
        stanzas.push(stanza);
      }
      if(!isHeading){stanza.lines.push(t);words.push(t)}
    }
    if(!words.length)return null;
    const output=[],expected=[];
    let aligned=0;
    function write(label,lines,symbols) {
      if(output.length)output.push('');
      if(label)output.push('['+label+']');
      expected.push(...symbols);
      if(!lines.length){
        for(let i=0;i<symbols.length;i+=4) output.push(symbols.slice(i,i+4).join('    '));
        return;
      }
      for(const [i,line] of lines.entries()) {
        const a=Math.ceil(i*symbols.length/lines.length),b=Math.ceil((i+1)*symbols.length/lines.length);
        const row=symbols.slice(a,b);
        if(!row.length){output.push(line);continue}
        const starts=Array.from(line.matchAll(/\S+/g),m=>m.index);
        // Keep the original text editable. Colliding cues on very short lines
        // fall back to a compact chord row rather than splitting a word.
        let chords='';
        for(let j=0;j<row.length;j++){
          const at=starts[Math.floor(j*starts.length/row.length)];
          chords=chords.padEnd(Math.max(at,chords.length?chords.length+2:0))+row[j];
        }
        output.push(chords,line);
        aligned++;
      }
    }
    // Match an unlabelled repeat to a known stanza. Infer alternating sections
    // only when the chart names them and the same refrain actually recurs.
    const form=st=>st.lines.map(norm).join('\n');
    const namedParts=new Map();
    for(const st of stanzas) {
      if(!st.kind || !st.lines.length) continue;
      const key=form(st);
      if(!namedParts.has(key)) namedParts.set(key,st);
      else if(namedParts.get(key)?.kind!==st.kind) namedParts.set(key,null);
    }
    for(const st of stanzas) {
      if(st.label) continue;
      const copy=namedParts.get(form(st));
      if(copy) {st.kind=copy.kind;st.label=copy.label;}
    }
    const parts=groups.filter(g=>g.kind!=='intro' && g.kind!=='outro');
    if(stanzas.length>=4 && stanzas.every(st=>!st.label) &&
      parts.length===2 && parts[0].kind==='verse' && parts[1].kind==='chorus') {
      const repeated=form(stanzas[1]);
      if(repeated && stanzas.every((st,i)=>(form(st)===repeated)===(i%2===1))) {
        stanzas.forEach((st,i)=>{st.kind=parts[i%2].kind;st.label=parts[i%2].label;});
      }
    }
    // Use the entire supplied phrase once, then start a fresh copy for each
    // additional group of lines. Never loop a timed chart or an instrumental.
    function repeat(group,lines) {
      const {symbols,label,kind}=group;
      if(!['loop','verse','chorus'].includes(kind) || /^\d+:\d+/.test(label) || lines.length<=symbols.length)
        return symbols;
      return lines.map((_,i)=>symbols[i%symbols.length]);
    }
    const named=stanzas.some(st=>st.kind && groups.some(g=>g.kind===st.kind));
    if(groups.length===1 && groups[0].kind==='loop') {
      for(const st of stanzas) {
        write(st.label,st.lines,st.lines.length?repeat(groups[0],st.lines):[]);
      }
    } else if(named || groups.every(g=>['intro','outro','solo'].includes(g.kind))) {
      let cursor=0;
      const used=new Map();
      if(groups[0].kind==='intro' && stanzas[0].kind!=='intro'){
        write(groups[0].label,[],groups[0].symbols);
        cursor++;
      }
      for(const st of stanzas) {
        // Explicit repeated headings can reuse the same supplied section.
        const group=st.kind && groups.find((g,i)=>i>=cursor && g.kind===st.kind);
        if(group) {
          while(groups[cursor]!==group) {
            const g=groups[cursor++];
            write(g.label,[],g.symbols);
          }
          cursor++;
          used.set(st.kind,group);
        }
        const src=group||used.get(st.kind);
        write(st.label,st.lines,src?repeat(src,st.lines):[]);
      }
      for(const g of groups.slice(cursor))write(g.label,[],g.symbols);
    } else {
      // Unlabelled input: distribute the exact supplied sequence in order.
      const symbols=original.chords.map(c=>c.raw);
      let i=0;
      for(const st of stanzas){
        const a=Math.ceil(i*symbols.length/words.length);
        i+=st.lines.length;
        write(st.label,st.lines,symbols.slice(a,Math.ceil(i*symbols.length/words.length)));
      }
    }
    const result=output.join('\n'),parsed=M.parse(result);
    // A standalone lyric can also look like a chord or directive. Never
    // silently change the music or drop a line in that case.
    if(M.lyricText(parsed)!==words.join('\n') || parsed.chords.length!==expected.length ||
      parsed.chords.some((c,i)=>c.raw!==expected[i]))return null;
    return {raw:result,lines:words.length,aligned};
  }
  return {read,align,heading};
})(typeof module!=='undefined'?require('./music.js'):Music);
if(typeof module!=='undefined') module.exports=BulkLyrics;
