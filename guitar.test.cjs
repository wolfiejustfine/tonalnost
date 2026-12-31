const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const M=require('./music.js');
const G=require('./guitar.js');
const A=require('./detect-audio.js');
const book=require('./catalog.json');
const example=fs.readFileSync(path.join(__dirname,'song.txt'),'utf8');
test('original PDF metadata and both audio charts survive the import',()=>{
  assert.equal(book.length,46);
  assert.equal(book.filter(x=>x.url && !x.webSource).length,40);
  assert.equal(book.filter(x=>x.url && x.webSource).length,6);
  assert.equal(book.filter(x=>x.name==='Искала').length,1);
  assert.equal(book.filter(x=>x.raw).length,2);
  assert.equal(book.filter(x=>x.shift||x.target).length,10);
  for (const x of book) {
    if(x.url) assert.equal(new URL(x.url).protocol,'https:');
    if(x.raw) assert.ok(M.parse(x.raw).chords.length>10);
  }
});
function check(name,short=false,capo=0) {
  const chord=M.parseChord(name);
  const pos=G.shape(chord,short,capo);
  assert.ok(pos,'No shape for '+name);
  assert.equal(pos.frets.length,6);
  const midi=G.notes(pos.frets,capo);
  assert.equal(M.mod(Math.min(...midi)),M.mod(M.pitch(chord.bass||chord.root)+capo),name+' bass');
  assert.deepEqual(new Set(midi.map(M.mod)),new Set(M.voicing(chord,capo).map(M.mod)),name+' tones');
  for(const [i,n] of pos.frets.entries()) {
    assert.equal(n>0,!!pos.fingers[i],name+' finger');
    assert.ok(pos.fingers[i]>=0 && pos.fingers[i]<=4);
    if(n>0) assert.ok(n>=pos.base && n<pos.base+4 && n+capo<=19);
  }
  if(pos.bar) for(const n of pos.frets.slice(pos.bar[0],pos.bar[1]+1)) assert.ok(n>=pos.bar[2]);
}
test('6-string diagrams play every required note, including slash bass',()=>{
  for(const suffix of ['','m','7','m7','maj7','sus2','sus4','dim','5']) {
    for(let i=0;i<12;i++) {
      const chord=M.nameOf(i,false)+suffix;
      check(chord);
      check(chord,true);
    }
  }
  for(const name of ['C/G','Bb/F','G/B','F/A','D/F#','H7','F#m7b5']) check(name);
});
test('all bundled charts have diagrams at the default pitch and after transposition',()=>{
  const charts=require('./book.cjs')().flatMap(e=>[e,e.alternate]).filter(e=>e?.raw);
  for (const song of [{source:'Am',raw:example},...charts]) {
    const chart=M.parse(song.raw);
    for(let shift=-6;shift<6;shift++) {
      const plan=G.plan({...song,shift},chart);
      for(const name of plan.items.keys()) check(name);
    }
  }
});
test('Eb and Ab can be played as D and G one step lower or with capo 1 at concert pitch',()=>{
  const song={source:'Eb',shift:0,spell:'auto'},chart=M.parse('Eb Ab');
  const best=G.suggest(song,chart);
  assert.equal(best.capo,1);
  assert.deepEqual([...best.items.keys()],['D','G']);
  assert.deepEqual([...best.items.values()].map(x=>x.actual),['Eb','Ab']);
  assert.equal(best.target,'Eb');
  const lower=G.plan({...song,shift:-best.capo},chart);
  assert.equal(lower.capo,0);
  assert.equal(lower.target,'D');
  assert.deepEqual([...lower.items.keys()],['D','G']);
});
test('lowered sample, easy forms with capo and manual substitutions keep pitch and lyrics',()=>{
  const song={source:'Am',shift:-2,spell:'auto'},chart=M.parse(example);
  const best=G.suggest(song,chart);
  assert.equal(best.capo,3);
  assert.equal(best.target,'Gm');
  assert.equal(best.playKey,'Em');
  assert.equal(best.rows.get('F').name,'C');
  assert.equal(best.rows.get('Bb').name,'F');
  for(const [name,item] of best.items) {
    check(name,false,3);
    const notes=G.notes(G.shape(M.parseChord(name)).frets,3);
    assert.deepEqual(new Set(notes.map(M.mod)),new Set(M.voicing(item.sound,song.shift).map(M.mod)));
  }
  const edits=[['F',G.fromShape('D7',song)]];
  const changed=G.plan({...song,edits},chart);
  assert.equal(changed.rows.get('F').name,'D7');
  assert.equal(G.plan({...song,edits,shift:-1},chart).rows.get('F').name,'D#7');
  assert.equal(G.plan(song,chart).rows.get('F').name,'Eb');
  assert.equal(G.easier(M.parseChord('Ebmaj7/G')),'Eb');
  assert.equal(G.easier(M.parseChord('Abm9')),'Abm');
  assert.equal(G.easier(M.parseChord('Abdim7')),'Abdim');
});
test('audio analysis distinguishes basic triads and rejects silence',async()=>{
  for(const [expected,notes] of [['C',[48,52,55,60]],['Am',[45,52,57,60,64]],['Eb',[51,55,58,63]]]) {
    const samples=Float32Array.from({length:22050},(_,i)=>notes.reduce((s,n)=>s+.1*Math.sin(i/11025*2*Math.PI*440*2**((n-69)/12)),0));
    const result=await A.read(samples,11025);
    assert.equal(M.parse(result.raw).chords[0].raw,expected);
  }
  assert.equal((await A.read(new Float32Array(40000),11025)).raw,'');
});
