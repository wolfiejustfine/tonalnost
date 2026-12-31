// Word numbers are 1-based. Each block pairs a stanza from the user's songbook
// with whole rows from the user's chord table. These are reading cues, not timings.
// Keep the words and symbols in their original files so they can be checked separately.
function placements(id, rows, shortText) {
  const starts = n => Array.from({length:n}, () => [1]);
  // Timed lyrics without a supplied part. Do not assign the preceding
  // section's last chord to a whole verse or instrumental break.
  const wordsOnly = (label,n) => [label,[],...Array.from({length:n},()=>[])];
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
    case 2: { // От заката до рассвета
      const [loop]=rows;
      const answer=word=>loop.length===4?[1,word]:[1];
      const refrain=['Припев', [loop,loop], [1,6],answer(4),[1,6],answer(3)];
      return [
        ['Куплет 1', [loop,loop], [1,4],answer(5),[1,4],answer(6)],
        refrain,
        ['Куплет 2', [loop,loop], [1,5],answer(6),[1,5],answer(5)],
        refrain,
        ['Переход', [loop,loop,loop], [1,6],answer(3),[1,7],answer(6),[1,5],answer(5)],
        refrain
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
    case 4: { // Сансара
      const [intro, verse, a, b]=rows;
      const words=[[1,5],[1,4],[1],[1,5],[1]];
      const refrain=label=>[label,[a,b,a,b],...words,...words];
      const voices='Припев · Баста и Диана Арбенина, все';
      const verses=Array(5).fill(verse);
      return [
        ['Вступление', [intro]],
        ['Куплет 1 · Баста', verses, [1,3],[1],[1,4],[1],[1],[1,7],[1,6],[1,5],[1],[1]],
        refrain(voices),
        ['Куплет 2 · Баста', verses, [1,4],[1],[1,6],[1,7],[1],[1,9],[1],[1,5],[1],[1]],
        refrain('Припев · Все'),
        ['Бридж · Диана Арбенина', [a,b], ...words],
        refrain(voices)
      ];
    }
    case 5: { // Люби меня люби
      const [loop]=rows;
      const refrain=['Припев', [loop,loop], [1,4],[1,4],[1,4],[1,3]];
      return [
        ['Куплет 1', [loop], ...starts(4)], refrain,
        ['Повтор', [loop], [1,3],[1,3]],
        ['Куплет 2', [loop], ...starts(4)], refrain,
        ['Повтор', [loop], [1,4],[1,4]], refrain,
        ['Припев', [loop,loop,loop.slice(0,1)], ...refrain.slice(2), [1]]
      ];
    }
    case 6: { // Дорога в облака
      const [verse,p,q,r,...chorus]=rows;
      const detailed=chorus.length===4;
      const refrain=detailed
        ? ['Припев',chorus,[1,5],[1,4],[1,5],[1,3]]
        : ['Припев',chorus,[1,3,5],[1,4],[1,3,6],[1,3]];
      return [
        ['Куплет 1', [verse,verse], [1],[1,4],[1],[1,3]],
        detailed ? ['Переход', [p,q,r], [1,3,5,6],[1,3,5],[1,7]]
                 : ['Переход', [p,q,r], [1,5],[1,5],[1,7]],
        refrain,
        ['Куплет 2', [verse,verse], [1],[1,2],[1],[1,3]],
        detailed ? ['Переход', [p,q,r], [1,4,6,9],[1,3,4],[1,5]]
                 : ['Переход', [p,q,r], [1,6],[1,4],[1,5]],
        refrain
      ];
    }
    case 7: { // Проклятый старый дом
      const [intro,a,b,chorus,breakRow]=rows;
      const refrain=['Припев', [chorus,chorus], [1,6],[1,5],[1,5],[1,4,7],[1]];
      return [
        ['Вступление', [intro]],
        ['Куплет 1', [a,b], [1,4],[1,4],[1,4],[1],[1]],
        refrain,
        ['Куплет 2', [a,b], [1,5],[1,6],[1,4],[1],[1]],
        refrain,
        ['Проигрыш', [breakRow]],
        ['Финал · По схеме куплета', [a], [1,5],[1,4]]
      ];
    }
    case 8: { // House of the Rising Sun
      const verse = (n,...at) => ['Куплет '+n,rows,...at];
      const first=[[1,3,5,7],[1,3,4],[1,4,6,9],[1,3,5]];
      return [
        verse(1,...first),
        verse(2,[1,2,3,5],[1,3,5],[1,2,3,5],[1,3,4]),
        verse(3,[1,3,5,7],[1,3,5],[1,3,5,7],[1,3,5]),
        verse(4,[1,2,3,5],[1,4,6],[1,3,5,7],[1,4,6]),
        verse(5,[1,2,4,6],[1,3,6],[1,2,4,6],[1,3,5]),
        verse(6,...first)
      ];
    }
    case 9: { // Песня друзей
      const [a,b,c,breakRow]=rows;
      const verse=[a,b,c,breakRow];
      return [
        ['Куплет 1', verse, [1,4],[1,4],[1,4,6],[1,3],[1,3],[1,2],[1,2]],
        ['Куплет 2', verse, [1,4],[1,4],[1,3,4],[1,3],[1,3],[1,2],[1,2]],
        ['Куплет 3', verse, [1,4],[1,4],[1,4,5],[1,4],[1,4],[1,2],[1,3]]
      ];
    }
    case 10: { // Медведица
      const [loop]=rows;
      const part=title=>[title,[loop],...starts(4)];
      if(shortText) {
        const short=['Припев', [loop], [1],[1,4],[1]];
        return [part('Куплет 1'),short,part('Куплет 2'),short];
      }
      const refrain=['Припев', [loop,loop], [1,2,5],[1],[1,2,5],[1]];
      return [
        part('Куплет 1'), part('Продолжение'), refrain,
        part('Куплет 2'), part('Продолжение'), refrain,
        ['Припев', [loop,loop], [1,5],[1,5],[1,2,5],[1]],
        ['Финал', [loop.slice(0,1)], [1]]
      ];
    }
    case 11: { // Утекай
      const [a,b,c,chorus]=rows;
      const verse=n=>['Куплет '+n,[a,b,c],[1],[1],[1],[1],[1,4],[1,4],[1]];
      const refrain=['Припев',[chorus],[1,2],[1,2],[1]];
      return [verse(1),refrain,verse(2),refrain,wordsOnly('Финал',1)];
    }
    case 12: { // Rape Me
      const [loop]=rows;
      const part=label=>[label,[loop],...starts(4)];
      const refrain=part('Припев');
      return [
        part('Куплет 1'),refrain,part('Куплет 2'),refrain,
        part('Бридж'),part('Куплет 1 · Повтор'),refrain,
        ['Финал',[loop,loop,loop.slice(0,1)],...starts(9)]
      ];
    }
    case 13: { // Heart Shaped Box
      const [loop]=rows;
      const verse=label=>[label,Array(4).fill(loop),[1,4,7],[1,4,7],[1,4,7],[1,5,9]];
      const refrain=['Припев',[loop,loop,loop],[1,3],[1],[1,3],[1],[1,3],[1],[]];
      return [
        verse('Куплет 1'),refrain,
        ['Куплет 2',Array(4).fill(loop),[1,3,6],[1,4,7],[1,4,7],[1,4,8]],
        refrain,verse('Куплет 1 · Повтор'),[...refrain,[],[]]
      ];
    }
    case 15: { // Прекрасное далёко
      const [a,b,c,d,e]=rows;
      const verse=[a,b,c], h=[[1,3],[1,6],[1,4],[1,4]];
      const refrain=['Припев',[d,e],...h];
      return [
        ['Куплет 1',verse,[1,4],[1,4],[1,3,5],[1,4]],refrain,
        ['Куплет 2',verse,[1,4],[1,4],[1,3,5],[1,4]],refrain,
        ['Куплет 3',verse,[1,4],[1,5],[1,3,5],[1,4]],
        ['Припев',[d,e,d,e],...h,...h]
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
    case 19: { // Сид и Нэнси
      const refrain=['Припев',rows,[1,4],[1],[1,5],[1]];
      return [
        ['Куплет 1',rows,[1,4],[1],[1,3],[1]],refrain,
        ['Куплет 2',rows,[1,4],[1],[1,4],[1]],refrain,
        ['Куплет 3',rows,[1,4],[1],[1,4],[1]],refrain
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
    case 22: { // I Hate Everything About You
      const [v,pre,a,b,bridge]=rows;
      const verse=label=>[label,[v,v],...starts(4)];
      const lead=['Предприпев',[pre],[1,5]];
      const at=[[1,3],[1,4],[1,3],[1,3,5]];
      const refrain=['Припев',[a,b],...at];
      return [
        verse('Куплет 1'),verse('Куплет 2'),lead,refrain,
        verse('Куплет 1 · Повтор'),lead,refrain,
        ['Бридж',[bridge],[1,6],[1,6]],
        ['Припев',[a,b,a,b],...at,...at]
      ];
    }
    case 23: { // Чёрная луна
      const [v,h]=rows;
      const verse=n=>['Куплет '+n,[v,v],[1],[1],[1,4],[1],[1],[1,4]];
      const part=[[1,3],[1],[1],[1,4]];
      const refrain=['Припев',[h,h],...part,...part];
      return [
        verse(1),refrain,verse(2),
        ['Припев',[h,h,h],...part,...part,...part],
        refrain,refrain,wordsOnly('Финал',2)
      ];
    }
    case 24: { // What I’ve Done — only the chorus is in the supplied table.
      const refrain=['Припев',rows,[1,3,5],[1,4],[1],[1,4,7]];
      const lead=wordsOnly('Предприпев',1);
      return [
        wordsOnly('Куплет 1',4),lead,refrain,
        wordsOnly('Куплет 2',4),lead,refrain,
        wordsOnly('Бридж',4),['Припев',rows,[1,2,4],...refrain.slice(3)],
        wordsOnly('Финал',8)
      ];
    }
    case 25: { // Frozen — Let It Go
      const [v,h]=rows;
      const pre=wordsOnly('Предприпев',4);
      const refrain=['Припев',[h,h],...starts(8)];
      return [
        ['Куплет 1',[v,v],[1,6],[1],[1],[1],[1,6],[1]],
        pre,refrain,
        ['Куплет 2',[v],...starts(4)],pre,
        ['Припев',[h,h],[1,4],...starts(6)],
        wordsOnly('Бридж',4),refrain
      ];
    }
    case 28: { // Северный ветер
      const [verse,chorus]=rows;
      const ref=[[1],[1],[1,6],[1,3]];
      const pre=['Предприпев',[verse],...starts(4)];
      return [
        ['Куплет 1',[verse],...starts(4)],['Проигрыш',[]],
        ['Куплет 2',[verse],...starts(4)],pre,
        ['Припев',[chorus,chorus],...ref],
        ['Куплет 1 · Повтор',[verse],...starts(4)],pre,
        ['Припев',[chorus,chorus,chorus,chorus],...ref,...ref]
      ];
    }
    case 29: { // The Diary of Jane — retain every bar of the saved cover.
      const [intro,first,a,second,b,end]=rows;
      const timed=(part,...positions)=>[part.label.replace('Первая часть','Куплет 1').replace('Вторая часть','Куплет 2'),[part.symbols],...positions];
      return [
        timed(intro),
        timed(first,[1,4,7,9],[1,4,6,8,10],[1,4,7,10],[1,4,6,8,11]),
        timed(a,[1,4],[1,4],[1,5],[1,4],[1,5]),
        timed(second,[1,5],[1,5],[1],[1,4],[1,5],[1]),
        timed(b,[1,4],...starts(8)),
        [end.label.replace('Финал','Бридж'),[end.symbols.slice(0,4)],...starts(4),[]],
        ['Припев',[end.symbols.slice(4)],...starts(8)]
      ];
    }
    case 30: { // Королевна
      const [a,b,c,d]=rows;
      const verse=[a,b],refrain=[c,d];
      return [
        ['Куплет 1', verse, [1,9],[1,7],[1,9],[1,5]],
        ['Куплет 2', verse, [1,9],[1,6],[1,7],[1,6]],
        ['Припев', refrain, [1,5],[1,7,9],[1,6],[1,8]],
        ['Куплет 3', verse, [1,6],[1,6],[1,7],[1,6]],
        ['Припев', refrain, [1,3],[1,5,7],[1,6],[1,7]],
        ['Припев', refrain, [1,5],[1,6,8],[1,6],[1,6]],
        ['Куплет 4', verse, [1,7],[1,4],[1,8],[1,7]],
        ['Переход', verse, [1,5],[1,5],[1,5],[1,3]],
        ['Финал', verse, [1,8],[1,5],[1,7],[1,9]]
      ];
    }
    case 31: { // Дракон
      return [
        ['Куплет 1', rows, [1,2,3],[1,4],[1,4,6],[1,3,4],[1,3]],
        ['Куплет 2', rows, [1,3,4],[1,3],[1,3,4],[1,2,3],[1,4]],
        ['Куплет 3', rows, [1,2,3],[1,3],[1,3,5],[1,2,4],[1,3]],
        ['Припев', rows, ...starts(11),[1,4]],
        ['Куплет 4', rows, [1,3,5],[1,3],[1,3,4],[1,3,4],[1,4]]
      ];
    }
    case 32: { // Двери Тамерлана
      const verse=rows.slice(0,4),refrain=rows.slice(4);
      const pair=[1,2];
      return [
        ['Куплет 1', verse, [1,2,3],[1,2,3],[1,3,5],[1,2,3]],
        ['Припев', refrain, pair,pair,pair,[1,3]],
        ['Куплет 2', verse, [1,3,4],[1,3,4],[1,3,4],[1,2,3]],
        ['Припев', refrain, pair,pair,pair,[1,4]],
        ['Куплет 3', verse, [1,3,4],[1,2,3],[1,3,5],[1,3,5]],
        ['Припев', refrain, [1,3],[1,3],pair,pair],
        ['Повтор', [...refrain,...refrain], pair,[1,3],pair,pair,pair,[1,3],[1,3],pair],
        ['Переход', refrain, [1,4],[1,3],[1,5],[1,3]],
        ['Финал', [...refrain,...refrain], [1,4],pair,pair,pair,pair,[1,2],[1,3],[1,3]]
      ];
    }
    case 37: { // Russians
      const [intro,v,a,b,c]=rows;
      const refrain=['Припев',[a,b,c],[1,3,5],[1,2,3],[1,3,6],[1,4,7]];
      return [
        ['Вступление',[intro]],
        ['Куплет 1',[v,v],...starts(8)],
        ['Куплет 2',[v],...starts(4)],refrain,
        ['Куплет 3',[v,v],...starts(8)],refrain
      ];
    }
    case 39: { // I Want to Break Free
      return [
        ['Куплет 1',rows,...starts(6)],
        ['Куплет 2',rows,[1],[1],[1],[1],[1,5]],
        ['Бридж',rows,[1],[1],[],[1],[1],[1],[1]],
        ['Куплет 3',rows,[1],[1],[],[1],[1],[1],[1]],
        ['Финал',rows,[1,4],[1,4],[1,8]]
      ];
    }
    case 41: { // Той день
      const [v,a,b,h]=rows;
      const pair=[[1,3],[1]];
      const pre=['Переход',[a,b],[1,3],[1],[1,3],[1]];
      const refrain=['Припев',[h,h],[1,4],[1],[1],[1,4],[1],[1]];
      return [
        ['Куплет 1',[v,v,v,v],...pair,...pair,[1,2],[1],[1],[1,4]],
        pre,[...refrain,[]],
        ['Куплет 2',[v,v],...pair,...pair],
        pre,refrain,[...refrain,[]]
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
    case 44: { // Gone Forever
      const [loop]=rows;
      const refrain=['Припев', [loop], ...starts(4)];
      return [
        ['Куплет 1', [loop], ...starts(4)], refrain,
        ['Куплет 2', [loop], ...starts(4)], refrain,
        ['Бридж', [loop,loop], [1],[1],[1,6],[1],[1],[1,3]],
        ['Куплет 2 · Повтор', [loop], [1,6],[1,7]], refrain,
        ['Финал', [loop], [1,4],[1,4]]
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
    case 46: { // Солнце Монако
      const [loop]=rows;
      const refrain=['Припев', [loop,loop], ...starts(8)];
      const pre=['Предприпев', [loop], ...starts(4)];
      return [
        refrain, ['Куплет 1', [loop], ...starts(4)], pre,
        refrain, ['Куплет 2', [loop,loop], ...starts(8)], pre, refrain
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
  const blocks=placements(entry.id,rows,entry.lyrics===entry.otherLyrics);
  const fail=label=>{throw Error('Check word positions for '+entry.name+' · '+label);};
  const output=blocks.map(([label,parts,...anchors])=>{
    const symbols=parts.flat();
    const lines=['['+label+']'];
    if(!parts.length && !anchors.length) return lines[0];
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
      if(row) lines.push(row);
      lines.push(text);
    });
    if(symbols.length) fail(label);
    return lines.join('\n');
  });
  if(stanzas.length) fail('extra stanza');
  return output.join('\n\n');
};
