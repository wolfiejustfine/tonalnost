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
  assert.equal(catalog.filter(e=>e.lyrics).length,7);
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
