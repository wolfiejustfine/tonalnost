const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Songs=require('./songs');

// A deterministic clock and a score with a gap before, between and after cues.
function reader() {
  let ms=0,frame,settle;
  const elements={},events={};
  const noop=()=>{};
  function node() {
    return {style:{},dataset:{},selectedOptions:[{}],replaceChildren:noop,
      classList:{toggle:noop,add:noop,remove:noop},setAttribute(k,v){this[k]=v},
      removeAttribute(k){delete this[k]},hasAttribute(k){return k==='data-position' && 'position' in this.dataset}};
  }
  const $=key=>elements[key]??=node();
  const context={$,Songs,workspace:{},navigator:{},performance:{now:()=>ms},
    document:{body:node(),documentElement:{scrollHeight:1700},querySelector:()=>null,addEventListener:noop},
    getComputedStyle:()=>({top:'0'}),addEventListener:(k,fn)=>{events[k]=fn},
    scrollY:0,innerHeight:650,scrollTo(x,y){context.scrollY=y},
    setTimeout(fn){settle=fn},clearTimeout(){settle=null},clearInterval:noop,
    requestAnimationFrame(fn){frame=fn},cancelAnimationFrame(){frame=null},
    make:noop,icon:noop,silence:noop,storeSongs:noop,
    song:{id:'test',player:{tempo:60,beats:2}}};
  context.window=context;
  const rows=[150,350,350,550,750,950].map(top=>({
    ...node(),getBoundingClientRect:()=>({top:top-context.scrollY})
  }));
  [1,2,4].forEach((row,i)=>{rows[row].dataset.position=String(i)});
  $('transport').offsetHeight=56;
  $('score').getBoundingClientRect=()=>({bottom:1100-context.scrollY});
  $('score').querySelectorAll=()=>rows;
  vm.runInNewContext(fs.readFileSync(require.resolve('./player.js'),'utf8'),context);
  return {$,p:context.transport,at:()=>rows.findIndex(r=>r['aria-current']==='true'),
    advance(dt){ms+=dt;frame?.()},events,context,settle:()=>settle?.()};
}

test('timeline includes unmarked lyrics and multiple chords per row in reading order',()=>{
  const {$,p,at,advance,context}=reader();
  assert.match($('pace').textContent,/0:12/);
  p.start();
  let y=0;
  for(let i=0;i<6;i++) {
    assert.equal(at(),i);
    assert.ok(context.scrollY>=y);
    y=context.scrollY;
    advance(2000);
  }
  assert.equal(p.running,false);
  assert.equal(at(),-1);
  assert.equal($('progress').style.transform,'scaleX(1)');
  p.stop();
  assert.equal(context.scrollY,0);
});
test('seek uses chord indices and preserves the active line after a tempo change',()=>{
  const {$,p,at,advance}=reader();
  p.start(2);
  assert.equal(at(),4);
  advance(1000);
  p.pause();
  advance(5000);
  $('beats').onchange({target:{value:'4'}});
  assert.match($('pace').textContent,/0:24/);
  p.start();
  advance(1900);
  assert.equal(at(),4);
  advance(200);
  assert.equal(at(),5);
  p.stop();
});
test('manual scrolling waits for touchend and a paused player never restarts by itself',()=>{
  const {p,at,context,events,settle}=reader();
  p.start();
  events.touchmove({type:'touchmove',target:{}});
  context.scrollY=335;
  events.scroll();
  settle();
  assert.equal(p.running,false);
  events.touchend();
  events.scroll();
  settle();
  assert.equal(p.running,true);
  assert.equal(at(),3);
  events.wheel({target:{}});
  p.pause();
  settle();
  assert.equal(p.running,false);
});
