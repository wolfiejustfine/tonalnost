// Standard tuning, from the sixth (thick) string to the first.
const Guitar = ((M) => {
  const tuning = [40,45,50,55,59,64];
  const cache = new Map();
  const common = {
    C:'x32010', D:'xx0232', E:'022100', F:'xx3211', G:'320003', A:'x02220', B:'x24442',
    Cm:'x35543', Dm:'xx0231', Em:'022000', Fm:'133111', Gm:'355333', Am:'x02210', Bm:'x24432',
    Db:'x43121', Eb:'xx1343', Gb:'244322', Ab:'466544', Bb:'x13331',
    Dbm:'x46654', Ebm:'xx1342', Gbm:'244222', Abm:'466444', Bbm:'x13321',
    A7:'x02020', B7:'x21202', C7:'x32310', D7:'xx0212', E7:'020100', F7:'131211', G7:'320001',
    Am7:'x02010', Bm7:'x20202', Cm7:'x35343', Dm7:'xx0211', Em7:'020000', Gm7:'353333',
    Amaj7:'x02120', Cmaj7:'x32000', Dmaj7:'xx0222', Emaj7:'021100', Fmaj7:'xx3210',
    Asus2:'x02200', Asus4:'x02230', Dsus2:'xx0230', Dsus4:'xx0233', Esus4:'022200',
    'C/G':'332010', 'C/E':'032010', 'D/F#':'2x0232', 'G/B':'x20003', 'Am/G':'302210'
  };
  const small = {F:'xx321x',Fm:'xx311x',Gm:'xx533x',Cm:'x3101x',Ab:'xx654x',Bb:'xxx331',
    Eb:'x653xx',B:'xxx442',Bm:'xxx432',Gb:'xx432x',Db:'x431xx'};
  const key = c => M.nameOf(M.pitch(c.root),false,'flat') + c.suffix +
    (c.bass ? '/' + M.nameOf(M.pitch(c.bass),false,'sharp') : '');
  function positions(code) {
    return [...code].map(n => n === 'x' ? -1 : Number(n));
  }
  function notes(frets, capo=0) {
    return frets.flatMap((f,i)=>f<0 ? [] : [tuning[i]+f+capo]);
  }
  // Prefer one finger per note on the short shapes. A barre may only span
  // frets at or above the index finger, never an open or a muted string.
  function fingers(frets, short) {
    const stops = frets.map((f,i)=>({f,i})).filter(s=>s.f>0).sort((a,b)=>a.f-b.f || a.i-b.i);
    const first = stops[0]?.f || 1, high = stops.at(-1)?.f || 1;
    if (high-first>3) return;
    const low = stops.filter(s=>s.f===first);
    const start = low[0]?.i, end = low.at(-1)?.i;
    const bar = low.length>1 && (stops.length>4 || (!short && end-start===1 && stops.length>=4)) &&
      frets.slice(start,end+1).every(f=>f>=first) ? [start,end,first] : null;
    const fingers = [0,0,0,0,0,0];
    let finger = bar ? 1 : 0;
    for (const {f,i} of stops) fingers[i] = bar && f===first ? 1 : ++finger;
    if (finger>4) return;
    return {frets,fingers,bar,base:high>4 ? first : 1, cost:finger*1.25+(bar ? 4 : 0)+(high-first)*1.1 + (first-1)*.52};
  }
  function shape(c,short=false,capo=0) {
    const name=key(c), id=name+'|'+short+'|'+capo;
    if (cache.has(id)) return cache.get(id);
    const target = new Set(M.voicing(c,0).map(M.mod));
    const bass = M.pitch(c.bass || c.root);
    const limit = Math.min(15,19-capo);
    let best=null, score=Infinity;
    function inspect(frets, preferred=false) {
      const tones=notes(frets);
      if (tones.length<Math.min(3,target.size) || M.mod(Math.min(...tones))!==bass ||
          tones.some(n=>!target.has(M.mod(n))) || new Set(tones.map(M.mod)).size!==target.size) return;
      const result=fingers(frets,short);
      if (!result) return;
      const middleX=frets.slice(frets.findIndex(n=>n>=0),frets.findLastIndex(n=>n>=0)).filter(f=>f<0).length;
      const value = preferred ? -100 : result.cost + middleX*4 +
        (short ? Math.abs(tones.length-3)*.65+(result.bar ? 7 : 0) : (6-tones.length)*2.8);
      if (value<score) { score=value; best=result; }
    }
    const known=short ? small[name] || (common[name]?.includes('0') && common[name]) : common[name];
    if (known) {
      inspect(positions(known),true);
      const standard = {D:'000132',Dm:'000231',G:'210003',G7:'320001',Em:'023000',
        Gm:'134111',Fm:'134111',Gb:'134211',Gbm:'134111',Ab:'134211',Abm:'134111',
        Bm:'013421',Bbm:'013421',Cm:'013421',Dbm:'013421',Eb:'001243',
        'D/F#':'100243'};
      if(best && known===common[name] && standard[name]) best.fingers=[...standard[name]].map(Number);
    }
    if (!best && target.size<=6) {
      // Scan a hand-sized window. Enforce the written bass even for inversions.
      const current=[];
      for(let base=1;base<=limit && score>base*.5;base++) {
        const choices=tuning.map(n=>[-1,0,base,base+1,base+2,base+3].filter(f=>f<0 || (f<=limit && target.has(M.mod(n+f)))));
        function search(i,sounding) {
          if (i===6) { if(sounding>=target.size) inspect(current.slice()); return; }
          if (sounding+6-i<target.size) return;
          for (const f of choices[i]) {
            if (!sounding && f>=0 && M.mod(tuning[i]+f)!==bass) continue;
            current[i]=f;
            search(i+1,sounding+(f>=0));
          }
        }
        search(0,0);
      }
    }
    cache.set(id,best);
    return best;
  }
  function easier(c) {
    if (/^(5|power)$/.test(c.suffix)) return c.root+'5';
    if (/dim|°|ø|^o|m7b5/.test(c.suffix)) return c.root+'dim';
    if (/aug|^\+/.test(c.suffix)) return c.root+'aug';
    return c.root+(/^(?:m(?!aj)|min|MIN|-)/.test(c.suffix)?'m':'');
  }
  function cost(c) {
    const n=key(c);
    if (/^(?:A|Am|C|D|Dm|E|Em|G)(?:7)?$/.test(n)) return 0;
    if (common[n] && common[n].includes('0')) return 1;
    if (['F','B7','Eb'].includes(n)) return 2.4;
    return 4.5 + (c.bass ? 1 : 0) + (common[n] ? 0 : .8);
  }
  function plan(song,chart,capo=0,reduce=false) {
    const sounding=M.transpose(song.source,song.shift,song.spell,chart.useH);
    const form=M.transpose(song.source,song.shift-capo,song.spell,chart.useH);
    const edits=new Map(song.edits||[]);
    const rows = new Map();
    const format = c => {
      if (!rows.has(c.raw)) {
        const edit = M.parseChord(edits.get(c.raw)||'');
        const base=edit||c;
        const fingering=reduce && !edit ? M.parseChord(easier(c)) : base;
        rows.set(c.raw,{raw:c.raw,name:form.format(fingering),actual:sounding.format(fingering),
          original:sounding.format(c),modified:!!edit,sound:fingering});
      }
      return rows.get(c.raw).name;
    };
    chart.chords.forEach(format);
    const items=new Map([...rows.values()].map(item=>[item.name,item]));
    return {target:sounding.target,playKey:form.target,format,rows,items,capo,reduce,
      cost:[...items.keys()].reduce((v,n)=>v+cost(M.parseChord(n)),0)};
  }
  function suggest(song,chart,reduce=false) {
    const options=Array.from({length:8},(_,n)=>plan(song,chart,n,reduce));
    return options.reduce((a,b)=> b.cost+b.capo*.7 < a.cost+a.capo*.7 ? b : a);
  }
  // Store substitutions in the original key, so later key changes move them too.
  function fromShape(name, song) {
    const shift=song.shift-(song.capo||0);
    const play=M.transpose(song.source,shift).target;
    return M.transpose(play,-shift).format(M.parseChord(name));
  }
  return {tuning, notes, shape, easier, plan, suggest, fromShape};
})(typeof module !== 'undefined' ? require('./music.js') : Music);
if (typeof module!=='undefined') module.exports=Guitar;
