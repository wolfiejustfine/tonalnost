const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const m = require('./music.js');
const demo = m.parse(fs.readFileSync(path.join(__dirname,'song.txt'),'utf8'));
const down = m.transpose('Am',-2);
const names = (chart,t = down) => chart.chords.map(t.format);
test('all supplied verses, reverse transposition and bass note', () => {
  assert.equal(demo.lines.filter(l=>l.kind==='lyrics').length,24);
  assert.equal(demo.chords.length,55);
  assert.equal(demo.key,'Am');
  assert.equal(down.target,'Gm');
  assert.deepEqual([...new Set(names(demo))],['Gm','Cm','D','G','Eb','D7','F7','Bb','G7','Bb/F','Fm','Ab']);
  const second = m.parse(m.plain(demo,down.format));
  assert.deepEqual(names(second,m.transpose('Gm',2)),demo.chords.map(c=>c.raw));
  assert.deepEqual(second.lines.map(l=>l.text),demo.lines.map(l=>l.text));
});
test('collapsed markdown, pasted inline chords, individual markup and plain runs',()=>{
  const block = '**Am    Dm   E** Строка один.    **F** Другая строка, **C/G     Gm** Третья.';
  const chart = m.parse(block);
  assert.deepEqual(names(chart),['Gm','Cm','D','Eb','Bb/F','Fm']);
  assert.deepEqual(chart.lines.map(l=>l.text),['Строка один.','Другая строка,','Третья.']);
  assert.deepEqual(names(m.parse('Am Dm E Строка один.      Am Dm E Строка два.')),['Gm','Cm','D','Gm','Cm','D']);
  assert.deepEqual(names(m.parse('**Am**   **Dm** **E**\nСтрока')),['Gm','Cm','D']);
  assert.deepEqual(names(m.parse('Текст [Am]и [Dm]слова')),['Gm','Cm']);
  assert.equal(m.parse('Am I right?\nA line of text\nСлова\nНичего').chords.length,0);
});
test('ChordPro directives and exact lyric offsets',()=>{
  const c=m.parse('{title: Проверка}\r\n{key: F#m}\r\n[Dm]Вот [C/G]текст.');
  assert.equal(c.key,'F#m');
  assert.equal(c.title,'Проверка');
  assert.equal(c.lines[0].text,'Вот текст.');
  assert.deepEqual(c.lines[0].cells.map(x=>x.pos),[0,4]);
});
test('every shift, spelling and inversion preserves intervals and suffixes',()=>{
  for (const minor of [true,false]) for(let i=0;i<12;i++) {
    const key = m.nameOf(i,minor);
    for (let shift=-11;shift<=11;shift++) for (const style of ['sharp','flat','auto']) {
      const t=m.transpose(key,shift,style);
      assert.equal(m.pitch(t.target),m.mod(i+shift));
      assert.equal(t.target.endsWith('m'),minor);
      for (const name of ['C6/9','F#m7b5/C#','Ebsus4','A♭maj7/G','D7(b9)','C♯add9','Bø7','G7+','Cdim7','Dm(maj7)','Bb/F']) {
        const c = m.parseChord(name);
        assert.ok(c,name);
        const moved = m.parseChord(t.format(c));
        assert.equal(m.pitch(moved.root),m.mod(m.pitch(c.root)+shift));
        assert.equal(c.suffix,moved.suffix);
        if (c.bass) assert.equal(m.pitch(moved.bass),m.mod(m.pitch(c.bass)+shift));
        if (!shift && style==='auto') assert.equal(t.format(c),name);
      }
    }
  }
});
test('no text is dropped on successive instrumental bars',()=>{
  const c=m.parse('| Am  F | C/G E7 |\n| Am  G | F   E7 |\n\nКуплет 2:\nA7     Dm\nСтрока');
  assert.equal(c.chords.length,10);
  assert.equal(c.lines[0].text,'');
  assert.equal(c.lines[1].text,'');
  assert.equal(c.lines.at(-1).text,'Строка');
});
test('preview plays the lower chord and respects slash bass',()=>{
  assert.deepEqual(m.voicing(m.parseChord('Am'),-2),[43,55,58,62]);
  assert.equal(m.voicing(m.parseChord('C/G'),-2)[0]%12,5);
  assert.equal(m.transpose('Hm',0,'auto',true).target,'Hm');
  assert.equal(m.transpose('C#m',-2,'auto',true).target,'Hm');
});
