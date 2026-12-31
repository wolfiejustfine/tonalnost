// Word numbers are 1-based. Each block pairs a stanza from the user's songbook
// with whole rows from the user's chord table. These are reading cues, not timings.
// Keep the words and symbols in their original files so they can be checked separately.
function placements(id, rows) {
  const starts = n => Array.from({length:n}, () => [1]);
  switch(id) {
    case 1: { // Лететь
      const [verse, chorus] = rows;
      const refrain = ['Припев', [chorus,chorus], [1],[1],[1,3], [1],[1],[1,4]];
      return [
        ['Куплет 1', [verse,verse], ...starts(8)],
        refrain,
        ['Куплет 2', [verse,verse], ...starts(8)],
        refrain, refrain, refrain,
        ['Повтор', [chorus], ...starts(4)],
        ['Финал', [verse.slice(0,1)], [1]] // First line of the first stanza again.
      ];
    }
    case 3: { // Выхода нет
      const [intro, verse, chorus, end] = rows;
      const refrain = ['Припев', [chorus,chorus,end], [1,3],[1,4],[1,3],[1,3],[1,2],[1]];
      return [
        ['Вступление', [intro]],
        ['Куплет 1', [verse,verse], [1,4,8],[1,3,5],[1,4,7],[1,3],[1]],
        refrain,
        ['Куплет 2', [verse,verse], [1,4,7],[1,3,5],[1,4,7],[1,3],[1]],
        refrain,
        ['Куплет 3', [verse,verse], [1,4,8],[1,3,5],[1,4,7],[1,3],[1]],
        ['Припев', [chorus,chorus,end,end], ...refrain.slice(2), [1,2],[1]]
      ];
    }
    case 16: { // Как жизнь без весны
      const [a,b,c,d,e,f] = rows;
      // The final two lines of each long stanza repeat verbatim.
      const main = [a,b,c,d,c,d];
      const response = ['Припев', [e,f], [1],[1],[1,4],[1,5]];
      return [
        ['Куплет 1', main, [1,2,4,5,7],[1,3,5,7],[1,3,4,6],[1,4,6],[1,3,4,6],[1,4,6]],
        response,
        ['Куплет 2', main, [1,2,3,5],[1,3,5,6,8],[1,2,3,4],[1,4,7],[1,2,3,4],[1,4,7]],
        response, response
      ];
    }
    case 21: { // Smells Like Teen Spirit
      const [loop] = rows;
      const pre = ['Переход', [loop,loop], [1,3],[1,3],[1,3],[1,3]];
      const chorus = ['Припев', [loop,loop,loop], [1,5],[1,5],[1,4],[1,5],[1,3],[1],[1]];
      return [
        ['Куплет 1', [loop,loop], [1,5],[1,5],[1,3],[1,5]],
        pre, chorus,
        ['Куплет 2', [loop,loop], [1,4],[1,5],[1,4],[1,4]],
        pre, chorus,
        ['Куплет 3', [loop,loop], [1,4],[1,5],[1,4],[1,3]],
        pre,
        ['Припев', [loop,loop,loop], [1,5],[1,5],[1,4],[1,5],[1,3],[1,3]],
        ['Финал', [loop,loop], [1,3],[1,3],[1,3],[1],[1]]
      ];
    }
    case 43: { // Искала
      const [verse, a, b] = rows;
      const refrain = ['Припев', [a,b], [1,3,5],[1,3],[1,3,5]];
      return [
        ['Куплет 1', [verse,verse], [1,4],[1,3],[1,5],[1,6]],
        refrain,
        ['Куплет 2', [verse,verse], [1,4],[1,4],[1,5],[1],[1]],
        refrain,
        ['Повтор', [verse], [1],[1],[1,2]],
        refrain, refrain,
        ['Финал', [verse,verse], [1,4],[1,3],[1,5],[1,3]]
      ];
    }
    case 45: { // Бобр
      const [loop] = rows;
      const refrain = ['Припев', [loop], ...starts(4)];
      return [
        ['Куплет 1', [loop,loop], ...starts(8)],
        ['Куплет 2', [loop], ...starts(4)],
        refrain,
        ['Куплет 3', [loop], ...starts(4)],
        refrain,
        ['Куплет 4', [loop], ...starts(4)]
      ];
    }
    case 47: { // Валет и дама
      const [verse, a, b, end] = rows;
      const refrain = ['Припев', [a,b,a,b], [1,4,6],[1],[1,5,6],[1]];
      return [
        ['Куплет 1', [verse,verse,verse,verse], [1,4,6],[1,4,6],[1,4,7],[1,4,5]],
        refrain,
        ['Куплет 2', [verse,verse,verse,verse], [1,3,4],[1,4,6],[1,4,6],[1,4,6]],
        refrain,
        ['Концовка', [end,end], [1,3],[1],[1]],
        ['Повтор припева', [a,b], [1,5,6],[1]]
      ];
    }
    default: throw Error('Missing word positions for song '+id);
  }
}

// Emit the same editable two-line notation as the example in song.txt.
// Reject stale positions rather than dropping a lyric or shifting the next stanza.
module.exports=function align(entry, rows) {
  const stanzas=entry.lyrics.trim().split(/\n\s*\n/);
  const blocks=placements(entry.id,rows);
  const fail=label=>{throw Error('Check word positions for '+entry.name+' · '+label);};
  const output=blocks.map(([label,parts,...anchors])=>{
    const symbols=parts.flat();
    const lines=['['+label+']'];
    if(!anchors.length) return [...lines,symbols.join('    ')].join('\n');
    const words=stanzas.shift()?.split('\n');
    if(words?.length!==anchors.length) fail(label);
    words.forEach((text,i)=>{
      const tokens=Array.from(text.matchAll(/\S+/g));
      let row='';
      for(const n of anchors[i]) {
        const pos=tokens[n-1]?.index;
        if(pos===undefined || (row && pos<=row.length) || !symbols.length) fail(label+' / '+(i+1));
        row=row.padEnd(pos)+symbols.shift();
      }
      lines.push(row,text);
    });
    if(symbols.length) fail(label);
    return lines.join('\n');
  });
  if(stanzas.length) fail('extra stanza');
  return output.join('\n\n');
};
