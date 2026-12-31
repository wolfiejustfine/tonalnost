// Compare changes before editing the song. No capo unless explicitly selected.
let withCapo=false, trial;
const markFret = n => n+'-й лад';
const describeShift = n => !n ? 'Как сейчас' : 'Ниже на '+n+' '+unit(n);
function guitarChoices() {
  $('useCapo').setAttribute('aria-pressed',String(withCapo));
  $('noCapo').setAttribute('aria-pressed',String(!withCapo));
  $('capoLabel').textContent=withCapo?'Каподастр':'Высота голоса';
  const reduce=$('reduce').checked;
  const best=Guitar.suggest(song,chart,reduce);
  const max=withCapo ? 11 : Math.min(7,song.shift+11);
  const pick=withCapo ? song.capo || best.capo || 1 : Math.min(max,best.capo);
  $('fret').replaceChildren();
  for(let n=withCapo?1:0;n<=max;n++) {
    const title=withCapo ? markFret(n) : describeShift(n);
    $('fret').add(new Option(title+(n===best.capo?' ✓':''),n));
  }
  $('fret').value=pick;
  compareChords();
}
function compareChords() {
  const n=Number($('fret').value);
  trial=Guitar.plan({...song,shift:song.shift-(withCapo?0:n)},chart,withCapo?n:0,$('reduce').checked);
  $('suggestion').textContent=withCapo ?
    'Играйте от '+trial.playKey+'. Звучит '+trial.target+'. Высота голоса сохранится.' :
    n ? 'Песня перейдёт из '+trans.target+' в '+trial.target+'. Петь на '+n+' '+unit(n)+' ниже.' :
    'Звучит '+trans.target+'. Для игры без баррэ нажмите на аккорд и посмотрите лёгкую форму.';
  const examples=new Set();
  $('changes').replaceChildren();
  $('changes').classList.remove('wide-names');
  for(const [id,item] of trial.rows) {
    const original=trans.rows.get(id).name;
    if (original===item.name || examples.has(original+' '+item.name)) continue;
    examples.add(original+' '+item.name);
    if (original.length+item.name.length>6) $('changes').classList.add('wide-names');
    const change=make('div');
    change.append(make('span','',original),icon('right'),make('strong','',item.name));
    $('changes').append(change);
  }
  if (!examples.size && !n) $('changes').append(make('span','', 'Сейчас уже выбраны удобные формы.'));
}
$('simplify').onclick = () => {
  withCapo=!!song.capo;
  $('reduce').checked=!!song.reduce;
  $('undoGuitar').disabled=!song.capo && !song.reduce && !song.edits?.length && !Number.isInteger(song.beforeEasy);
  guitarChoices();
  $('guitar').showModal();
};
$('playHint').onclick=$('simplify').onclick;
$('noCapo').onclick=()=>{ withCapo=false; guitarChoices(); };
$('useCapo').onclick=()=>{ withCapo=true; guitarChoices(); };
$('fret').onchange=compareChords;
$('reduce').onchange=compareChords;
$('applyGuitar').onclick=()=>{
  if (!withCapo && Number($('fret').value)) {
    song.beforeEasy??=song.shift;
    song.shift-=Number($('fret').value);
  }
  song.capo=trial.capo;
  song.reduce=trial.reduce;
  $('guitar').close();
  render();
};
function clearGuitar() {
  song.capo=0;
  song.reduce=false;
  song.edits=[];
  if (Number.isInteger(song.beforeEasy)) song.shift=song.beforeEasy;
  delete song.beforeEasy;
}
$('undoGuitar').onclick=()=>{
  clearGuitar();
  $('guitar').close();
  render();
};
function svgNode(kind,attrs,text) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',kind);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  if(text!==undefined) node.textContent=text;
  return node;
}
function diagram(pos,name) {
  if (!pos) return make('p','fine','Нет точной схемы. Попробуйте «Упростить».');
  const label=pos.frets.map(n=>n<0?'пропустить':n===0?'открытая':String(n)).join(', ');
  const svg=svgNode('svg',{viewBox:'0 0 174 172',role:'img','aria-label':name+', лады от шестой струны к первой — '+label});
  const X=i=>32+i*25, Y=f=>39+(f-pos.base)*29;
  const draw=(kind,data,t)=>svg.append(svgNode(kind,data,t));
  const line=(x1,y1,x2,y2,width,color)=>draw('line',{x1,y1,x2,y2,stroke:color,'stroke-width':width,'stroke-linecap':'round'});
  function text(x,y,value,size=14,fill='currentColor') {
    draw('text',{x,y:y+size*.34,'text-anchor':'middle','font-weight':600,'font-size':size,fill},value);
  }
  if(pos.base>1) text(11,39,pos.base,14);
  for(let i=0;i<5;i++) line(X(0),25+29*i,X(5),25+29*i,i===0 && pos.base===1?4:1.3,'currentColor');
  for(let i=0;i<6;i++) {
    const x=X(i);
    line(x,25,x,141,2-i*.23,'currentColor');
    if(pos.frets[i]<0) {
      line(x-4,6,x+4,14,1.9,'currentColor');
      line(x+4,6,x-4,14,1.9,'currentColor');
    } else if(!pos.frets[i]) draw('circle',{cx:x,cy:10,r:4.7,fill:'none',stroke:'currentColor','stroke-width':1.8});
    text(x,157,'EADGBE'[i],13,'var(--muted)');
  }
  if(pos.bar) line(X(pos.bar[0]),Y(pos.bar[2]),X(pos.bar[1]),Y(pos.bar[2]),20,'var(--warm)');
  pos.frets.forEach((f,i)=>{
    if(f<1) return;
    draw('circle',{cx:X(i),cy:Y(f),r:10.4,fill:'var(--warm)'});
    text(X(i),Y(f),pos.fingers[i],15,'var(--surface)');
  });
  return svg;
}
function grip(name,light=false) {
  return Guitar.shape(Music.parseChord(name),light,song.capo||0);
}
function showDiagrams() {
  $('shapeHelp').textContent=(song.capo?'Каподастр на '+song.capo+'-м ладу. От него считайте лады. ':'')+
    'Нажмите на схему, чтобы увеличить её и послушать аккорд.';
  const grid=$('shapeGrid');
  grid.replaceChildren();
  for (const [name,item] of trans.items) {
    const b=make('button');
    b.append(make('strong','',name),diagram(grip(name),name));
    if(song.capo) b.append(make('small','','Звучит '+item.actual));
    b.onclick=()=>{
      previousGrid={scroll:$('diagrams').scrollTop,index:[...grid.children].indexOf(b)};
      $('diagrams').close();
      showFinger(name,true);
    };
    grid.append(b);
  }
  if(!$('diagrams').open) $('diagrams').showModal();
}
$('shapes').onclick=showDiagrams;
let selectedChord, fullGrip, lightGrip, useLight, previousGrid;
$('backShapes').onclick=()=>{
  $('finger').close();
  showDiagrams();
  $('shapeGrid').children[previousGrid.index]?.focus({preventScroll:true});
  $('diagrams').scrollTop=previousGrid.scroll;
};
function showFinger(name,fromGrid=false,position=null) {
  $('playHere').hidden=position===null;
  $('playHere').onclick=()=>{
    $('finger').close();
    silence();
    transport?.start(position);
  };
  $('backShapes').hidden=!fromGrid;
  selectedChord=name;
  useLight=false;
  fullGrip=grip(name);
  lightGrip=grip(name,true);
  $('otherShape').hidden=!fullGrip || !lightGrip || String(fullGrip.frets)===String(lightGrip.frets);
  $('substitution').open=false;
  $('replaceLabel').textContent='Все '+name+' заменить на';
  $('replaceValue').value='';
  $('replaceInfo').textContent='Изменится звучание. Исходный текст сохранится. Отмена через «Упростить» → «Убрать упрощения».';
  paintGrip();
  $('finger').showModal();
  $('finger').scrollTop=0;
  playGrip();
}
function paintGrip() {
  const pos=useLight ? lightGrip : fullGrip;
  $('fingerTitle').textContent=selectedChord+(song.capo?' · звучит '+trans.items.get(selectedChord).actual:'');
  $('fretboard').replaceChildren(diagram(pos,selectedChord));
  const lines=[];
  if(song.capo) lines.push('Капо '+song.capo+'. Лады от капо.');
  if(pos) {
    lines.push(pos.frets.map(f=>f<0?'×':f).join(' '));
    if(pos.bar) lines.push('Баррэ на '+pos.bar[2]+'-м ладу');
    else lines.push('Без баррэ');
  }
  $('shapeNotes').textContent=lines.join('\n');
  $('otherShape').textContent=useLight?'Основная форма':'Лёгкая форма';
}
function playGrip() {
  const pos=useLight?lightGrip:fullGrip;
  if (pos) play(Guitar.notes(pos.frets,song.capo||0),selectedChord);
  else hear(selectedChord);
}
$('otherShape').onclick=()=>{ useLight=!useLight; paintGrip(); };
$('hearShape').onclick=playGrip;
$('finger').onclick=e=>{
  if(e.target!==$('finger')) return;
  const box=e.target.getBoundingClientRect();
  if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) e.target.close();
};
$('replaceChord').onsubmit=e=>{
  e.preventDefault();
  const next=$('replaceValue').value.trim().replace(/^[a-h]/,s=>s.toUpperCase());
  if(!Music.parseChord(next) || next===selectedChord) {
    $('replaceInfo').textContent='Укажите другой аккорд, например Am, G7 или C/E.';
    return;
  }
  const edits=new Map(song.edits||[]);
  for (const [raw,item] of trans.rows) {
    if(item.name===selectedChord) edits.set(raw,Guitar.fromShape(next,song));
  }
  song.edits=[...edits];
  $('finger').close();
  if ($('diagrams').open) $('diagrams').close();
  render();
  toast(selectedChord+' → '+next+' во всей песне');
};
