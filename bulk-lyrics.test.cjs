const test=require('node:test');
const assert=require('node:assert/strict');
const B=require('./bulk-lyrics');
const M=require('./music');
const S=require('./songs');
const list=[
  {name:'Бумажный город',artist:'Тихий двор'},
  {name:'Fog in May',artist:'Lynn'},
  {name:'Берёзовый свет',artist:'Клён'},
  {name:'Moving — Brown Shoes'},
  {name:'Два яблука',artist:'Світанок'},
  {name:'Glass',alias:'Sea Glass'}
];
const read=s=>B.read(s,list);
const titles=s=>read(s).map(x=>x.item?.name);
const chorus='[Припев]\nОгонёк у окна\nВозвращает рассвет';
const clean='[Куплет 1]\nДалеко за рекой\nСкоро утро\n\n'+chorus;
const chart='[Куплет]\nAm    E7/G#    Dm    E7\n\n[Припев]\nF    G';
test('escaped Markdown, section links, performer, ads and entities in a single paste',()=>{
  const results=read([
    '[Текст песни «Бумажный город»]','[Куплет 1]','[Далеко за рекой](https://example.org/a)','**Скоро утро**',
    'You might also like','Fog in May','[Аннотация](https://ads.example.org/ad?id=abc)',
    '[Припев]','Огонёк&nbsp;у окна','Возвращает рассвет','\\-----------',
    '[\\[Verse 1\\]](https://genius.com/123/Lynn-fog-in-may/Verse-1)','[Ferry lights](https://genius.com/125/Lynn-fog-in-may/Ferry-lights)',
    'One &amp; two','You might also like','[Unrelated](https://genius.com/Test-glass-lyrics)','Artist'
  ].join('\\\r\n'));
  assert.equal(results.length,2);
  assert.deepEqual(results.map(r=>r.item),list.slice(0,2));
  assert.equal(results[0].text,clean);
  assert.equal(results[1].text,'[Verse 1]\nFerry lights\nOne & two');
  assert.equal(results[1].via,'link');
});
test('recognizes plain headings, artist pairs, Unicode, aliases and titles after a dash',()=>{
  const s='Тихий двор — Бумажный город\nПервая\n\nFog in May\nNext\n\n# Клен — Березовый свет\nСкоро\n===\nBrown Shoes\nПесня\n---\nСвiтанок - Два яблука\nТиха ніч\n---\nSea Glass\nGreen';
  assert.deepEqual(titles(s),list.map(r=>r.name));
  assert.deepEqual(read(s).map(r=>r.text),['Первая','Next','Скоро','Песня','Тиха ніч','Green']);
});
test('title inside a verse is a lyric, repeated first verses are preserved',()=>{
  const part='[Verse 1]\nFog in May\n[Chorus]\nFog in May';
  const single=read(part+'\n'+part);
  assert.equal(single.length,1);
  assert.equal(single[0].via,'words');
  assert.equal(single[0].text.split('Fog in May').length,5);
  assert.equal(read('The ferry sails\n\nFog in May\n---')[0].text,'The ferry sails\n\nFog in May');
  assert.deepEqual(titles(part+'\n[Куплет 1]\nМой бумажный город ждёт'),['Fog in May','Бумажный город']);
});
test('a dozen mixed-language blocks stay distinct without network lookups',()=>{
  const songs=Array.from({length:12},(_,i)=>({name:(i%2?'Маяк на берегу ':'Harbour Pier ')+(i+1)}));
  const input=songs.map((song,i)=>i%2?'[Текст песни «'+song.name+'»]\n[Куплет 1]\nПолоска света\nОтражается в окне':
    '[Verse 1]\n[Port number '+i+'](https://genius.com/17/Artist-'+song.name.replaceAll(' ','-')+'/Port)\nLook across the bay').join('\n\n---\n\n');
  const result=B.read(input,songs);
  assert.deepEqual(result.map(r=>r.item),songs);
  for(const entry of result)assert.equal(B.align('[Основной ход]\nC G',entry.text).aligned,2);
});
test('missing or ambiguous names stay unassigned',()=>{
  assert.equal(read('Там стоит бумажный город и берёзовый свет')[0].item,null);
  assert.equal(read('Вдоль замёрзшей реки')[0].item,null);
  assert.equal(B.read('Мосты\nМы увидим закат',[{name:'Мосты'},{name:'Мосты'}])[0].item,null);
  assert.deepEqual(read('---\n# Ничего\n[Куплет]\n---\nhttps://example.org\n'),[]);
});
test('page controls, ads, links and repeated headers keep the following stanzas',()=>{
  const [one,two]=read('Бумажный город\nТихий двор\n2023\nA−\nА+\nАвто 3\n−\n+\nСкоро утро\nYou might also like\n1\n2\n3\n4\n5\n6\n7\n8\nСолнце вышло\n[Текст песни «Берёзовый свет»]\nТихо');
  assert.equal(one.text,'Скоро утро\nСолнце вышло');
  assert.equal(two.item,list[2]);
});
test('chords keep source key and bass, anchors and repeated named sections',()=>{
  const result=B.align(chart,clean+'\n\n'+chorus);
  const parsed=M.parse(result.raw);
  assert.equal(result.lines,6);
  assert.equal(result.aligned,6);
  assert.deepEqual(parsed.chords.map(c=>c.raw),['Am','E7/G#','Dm','E7','F','G','F','G']);
  for(const l of parsed.lines.filter(l=>l.text && l.cells)) {
    assert.equal(l.cells[0].pos,0);
    for(const c of l.cells) assert.ok(!c.pos || l.text[c.pos-1]===' ');
  }
  assert.equal(S.text(parsed),'Далеко за рекой\nСкоро утро\nОгонёк у окна\nВозвращает рассвет\nОгонёк у окна\nВозвращает рассвет');
});
test('generic chord rows stay in order, sections and instrumentals retain boundaries',()=>{
  const raw='[0:00 · Вступление]\nEm G\n\n[0:15 · Куплет]\nDm Bb\n\n[0:50 · Припев]\nG/B C';
  const result=B.align(raw,clean);
  assert.deepEqual(M.parse(result.raw).chords,M.parse(raw).chords);
  assert.match(result.raw,/Вступление\]\nEm    G\n\n\[Куплет/);
  const other=B.align('[Вступление]\nDm G',clean);
  assert.equal(other.aligned,0);
  assert.ok(other.raw.startsWith('[Вступление]\nDm    G'));
  assert.deepEqual(M.parse(B.align('Cm F Bb\nEb Gm','Строчка\nЕщё одна').raw).chords.map(c=>c.raw),['Cm','F','Bb','Eb','Gm']);
});
test('a named loop repeats without creating new chords and keeps all words',()=>{
  const result=B.align('[Основной ход]\nAm Dm',clean);
  assert.deepEqual(M.parse(result.raw).chords.map(c=>c.raw),['Am','Dm','Am','Dm']);
  assert.equal(result.aligned,4);
});
test('no music, existing words, accidental chord rows or empty sections cannot be silently saved',()=>{
  assert.equal(B.align('','Одна строка'),null);
  assert.equal(B.align('Am\nСтарый текст','Новый текст'),null);
  assert.equal(B.align(chart,'[Припев]'),null);
  assert.equal(B.align(chart,'Am Dm\nОдна строка'),null);
});
