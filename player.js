// Player timing in beats. Use an absolute clock, not a series of relative timers.
transport=(()=>{
  let running=false, currentSong=null, prefs, steps=[], chordSteps=[], lines=[], active=-1;
  let startTime=0, startBeat=0, frame=0, nextBeat=0, timer=0, master, noise;
  let lastWritten=-1, layoutDirty=true, wake, moving=false, touching=false;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const now=()=>performance.now()/1000;
  const position=()=>startBeat+(running?(now()-startTime)*prefs.tempo/60:0);
  // Every chord or unmarked *source* line gets one interval. A visual wrap
  // never adds beats. Audio, seeking, progress and scrolling use this same list.
  const duration=()=>steps.length*prefs.beats;
  function showState() {
    const button=$('play');
    const label=running?'Приостановить прокрутку':startBeat?'Продолжить прокрутку':'Начать прокрутку';
    button.replaceChildren(icon(running?'pause':'play'),make('span','',running?'Пауза':'Играть'));
    button.title=label+' · Пробел';
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-pressed',String(running));
    button.disabled=!steps.length;
    $('rewind').disabled=!running && !startBeat && active<0;
    document.body.classList.toggle('performing',running);
  }
  function showPreferences() {
    $('bpm').textContent=prefs.tempo;
    $('tempo').value=prefs.tempo;
    $('gain').value=prefs.volume;
    $('beats').value=prefs.beats;
    $('band').value=prefs.mode;
    $('bandName').hidden=prefs.mode==='off';
    $('volumeControls').hidden=prefs.mode==='off';
    $('bandName').textContent=$('band').selectedOptions[0].textContent;
    $('tempoValue').textContent=prefs.tempo+' BPM';
    $('gainValue').textContent=prefs.volume+' %';
    $('slower').disabled=prefs.tempo<=35;
    $('faster').disabled=prefs.tempo>=200;
    const seconds=prefs.beats*60/prefs.tempo;
    const total=Math.round(steps.length*seconds);
    const time=Math.floor(total/60)+':'+String(total%60).padStart(2,'0');
    $('pace').textContent='Прокрутка ≈ '+time+' · '+seconds.toFixed(1).replace('.',',')+' с на аккорд.'+
      (steps.length>chordSteps.length?' Строки без аккордов идут в том же темпе без звука.':'');
  }
  function highlight(i) {
    if(active===i) return;
    if(steps[active]) {
      steps[active].classList.remove('current');
      steps[active].removeAttribute('aria-current');
    }
    active=i;
    const current=steps[active];
    if(current) {
      current.classList.add('current');
      current.setAttribute('aria-current','true');
    }
  }
  function refresh() {
    const change=currentSong!==song || currentSong?.id!==song.id;
    if(change) {
      if(running) pause();
      currentSong=song;
      startBeat=0;
      prefs=Songs.options(song);
      $('progress').style.transform='scaleX(0)';
    }
    const selected=active>=0;
    highlight(-1);
    steps=Array.from($('score').querySelectorAll('[data-position],.words'));
    chordSteps=[];
    steps.forEach((el,i)=>{
      if(el.hasAttribute('data-position')) chordSteps[Number(el.dataset.position)]=i;
    });
    layoutDirty=true;
    if(running || (!change && selected)) highlight(Math.floor(position()/prefs.beats));
    showPreferences();
    showState();
    if(running) restartSound();
  }
  function geometry() {
    lines=[];
    const scroll=window.scrollY;
    for(const [index,el] of steps.entries()) {
      // Flex rows of standalone chords can wrap. The element's own top
      // distinguishes their rows even when the parent is the same.
      const top=el.getBoundingClientRect().top+scroll;
      if(lines.length && top<=lines.at(-1).top+2) continue;
      lines.push({index,beat:index*prefs.beats,top});
    }
    const bottom=$('score').getBoundingClientRect().bottom+scroll;
    lines.push({index:steps.length,beat:duration(),top:Math.max(lines.at(-1)?.top||0,bottom-12)});
    const bar=$('transport');
    const inset=bar.offsetHeight+(parseFloat(getComputedStyle(bar).top)||0);
    const focusY=Math.max(inset+36,Math.min(innerHeight*.36,330));
    const maxY=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,bottom-innerHeight+22));
    // Ease into the reading position. At the top, move only half a row
    // per row until there is room above the current chord for context.
    const first=Math.max(inset+12,lines[0].top);
    for(const line of lines) {
      const focus=Math.min(focusY,first+Math.max(0,line.top-first)*.5);
      line.y=clamp(line.top-focus,0,maxY);
    }
    layoutDirty=false;
  }
  function scrollTarget(beat) {
    if(layoutDirty) geometry();
    let a=0,b=lines.length-1;
    while(b-a>1) {
      const mid=(a+b)>>1;
      if(lines[mid].beat<=beat) a=mid; else b=mid;
    }
    const line=lines[a],next=lines[b];
    return line.y+(next.y-line.y)*clamp((beat-line.beat)/Math.max(1,next.beat-line.beat),0,1);
  }
  function tick() {
    if(!running) return;
    const beat=position();
    if(beat>=duration()) {
      pause();
      startBeat=0;
      highlight(-1);
      $('progress').style.transform='scaleX(1)';
      showState();
      $('rewind').disabled=false;
      return;
    }
    highlight(Math.floor(beat/prefs.beats));
    $('progress').style.transform='scaleX('+(beat/duration())+')';
    if(!moving && !$('speed').open) {
      const to=scrollTarget(beat);
      const delta=to-window.scrollY;
      // Preserve a comfortable drift across line breaks and after manual seeking.
      const target=Math.abs(delta)>3 ? window.scrollY+Math.sign(delta)*Math.min(Math.abs(delta),Math.max(2,Math.abs(delta)*.09)) : to;
      const y=Math.round(target);
      if(y!==lastWritten || Math.abs(window.scrollY-y)>1) {
        window.scrollTo(0,y);
        lastWritten=y;
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function haltSound() {
    clearInterval(timer);
    timer=0;
    if(!master) return;
    const old=master;
    master=null;
    old.gain.cancelScheduledValues(audio.currentTime);
    old.gain.setTargetAtTime(0,audio.currentTime,.009);
    setTimeout(()=>old.disconnect(),80);
  }
  // One short bass note derived from the displayed harmony. In capo mode
  // use the actual sounding root or slash bass, not the shape name.
  function bassNote(item,time,len,amount) {
    const chord=Music.parseChord(item.actual);
    const midi=28+Music.mod(Music.pitch(chord.bass||chord.root)-4);
    const hz=440*2**((midi-69)/12);
    const filter=audio.createBiquadFilter();
    filter.type='lowpass';
    filter.frequency.setValueAtTime(1250,time);
    filter.frequency.exponentialRampToValueAtTime(260,time+len);
    const env=audio.createGain();
    env.gain.setValueAtTime(.0001,time);
    env.gain.linearRampToValueAtTime(amount,time+.013);
    env.gain.exponentialRampToValueAtTime(amount*.44,time+len*.55);
    env.gain.exponentialRampToValueAtTime(.0001,time+len);
    filter.connect(env).connect(master);
    for(const [type,ratio,level] of [['triangle',1,.84],['sine',2,.33],['sine',3,.11]]) {
      const osc=audio.createOscillator(),v=audio.createGain();
      osc.type=type;
      osc.frequency.value=hz*ratio;
      v.gain.value=level;
      osc.connect(v).connect(filter);
      osc.start(time);osc.stop(time+len+.01);
    }
  }
  function kick(time) {
    const osc=audio.createOscillator(),env=audio.createGain();
    osc.frequency.setValueAtTime(135,time);
    osc.frequency.exponentialRampToValueAtTime(52,time+.08);
    env.gain.setValueAtTime(.0001,time);
    env.gain.linearRampToValueAtTime(.52,time+.004);
    env.gain.exponentialRampToValueAtTime(.0001,time+.27);
    osc.connect(env).connect(master);
    osc.start(time);osc.stop(time+.28);
  }
  function brush(time,snare=false) {
    if(!noise) {
      noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.25),audio.sampleRate);
      const channel=noise.getChannelData(0);
      for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1;
    }
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=audio.createGain();
    source.buffer=noise;
    filter.type=snare?'bandpass':'highpass';
    filter.frequency.value=snare?1850:6900;
    const length=snare?.15:.057;
    env.gain.setValueAtTime(snare?.34:.105,time);
    env.gain.exponentialRampToValueAtTime(.0001,time+length);
    source.connect(filter).connect(env).connect(master);
    source.start(time);source.stop(time+length);
  }
  function pulse(i,t) {
    const b=steps[Math.floor(i/prefs.beats)];
    if(!b?.dataset.chord) return;
    const item=trans.items.get(b.dataset.chord);
    const local=i%prefs.beats, sec=60/prefs.tempo;
    if(item && prefs.mode!=='drums' && (local===0 || (prefs.beats!==3 && local%2===0))) {
      bassNote(item,t,Math.min(.92,sec*(local? .68: .99)),local?.43:.62);
    }
    if(prefs.mode!=='bass') {
      const down=prefs.beats===3 ? local===0 : i%2===0;
      if(down) kick(t);
      else brush(t,true);
      brush(t+sec*.5);
    }
  }
  function schedule() {
    if(!running || !master || audio.state!=='running') return;
    const beat=position(),sec=60/prefs.tempo;
    if(nextBeat<beat-.15) nextBeat=Math.ceil(beat);
    while(nextBeat<duration() && (nextBeat-beat)*sec<.11) {
      pulse(nextBeat,audio.currentTime+.018+Math.max(0,(nextBeat-beat)*sec));
      nextBeat++;
    }
  }
  function restartSound() {
    haltSound();
    if(!running || prefs.mode==='off') return;
    try {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context) throw Error();
      audio ||= new Context();
      if(audio.state!=='running') audio.resume().catch(()=>toast('Разрешите звук и нажмите ▶ ещё раз.'));
      master=audio.createGain();
      master.gain.value=prefs.volume/100*.78;
      master.connect(audio.destination);
      nextBeat=Math.ceil(position()-.045);
      schedule();
      timer=setInterval(schedule,25);
    } catch {haltSound();toast('Браузер не поддерживает сопровождение. Прокрутка продолжится без звука.');}
  }
  async function keepScreenOn() {
    if(!navigator.wakeLock || wake) return;
    try {
      const lock=await navigator.wakeLock.request('screen');
      if(!running) {lock.release();return;}
      wake=lock;
      lock.addEventListener('release',()=>{if(wake===lock) wake=null;});
    } catch { /* Optional, playback works even without a wake lock. */ }
  }
  function start(index) {
    // "Play from here" receives a chord number, not a timeline index.
    startStep(Number.isInteger(index)?chordSteps[index]:undefined);
  }
  function startStep(index) {
    if(!steps.length || workspace.hidden) return;
    cancelDrag();
    silence();
    if(Number.isInteger(index)) {
      if(running) pause();
      startBeat=clamp(index,0,steps.length-1)*prefs.beats;
    } else if(running) return;
    if(startBeat>=duration()) startBeat=0;
    running=true;
    startTime=now();
    lastWritten=-1;
    layoutDirty=true;
    showState();
    keepScreenOn();
    restartSound();
    tick();
  }
  function pause() {
    cancelDrag();
    if(!running) return;
    startBeat=position();
    running=false;
    cancelAnimationFrame(frame);
    haltSound();
    if(wake) {wake.release().catch(()=>{});wake=null;}
    showState();
  }
  function stop(scroll=true) {
    pause();
    startBeat=0;
    highlight(-1);
    $('progress').style.transform='scaleX(0)';
    showState();
    if(scroll) window.scrollTo(0,0);
  }
  function preferences(next) {
    const where=position()/prefs.beats;
    prefs={...prefs,...next};
    startBeat=where*prefs.beats;
    startTime=now();
    song.player={...prefs};
    if('beats' in next) layoutDirty=true;
    showPreferences();
    if('volume' in next && master) master.gain.setTargetAtTime(prefs.volume/100*.78,audio.currentTime,.02);
    else restartSound();
    storeSongs();
  }
  $('play').onclick=()=>running?pause():start();
  $('rewind').onclick=()=>stop();
  $('band').onchange=e=>preferences({mode:e.target.value});
  $('tempoOpen').onclick=()=>$('speed').showModal();
  $('tempo').oninput=e=>preferences({tempo:+e.target.value});
  $('slower').onclick=()=>preferences({tempo:Math.max(35,prefs.tempo-5)});
  $('faster').onclick=()=>preferences({tempo:Math.min(200,prefs.tempo+5)});
  $('gain').oninput=e=>preferences({volume:+e.target.value});
  $('beats').onchange=e=>preferences({beats:+e.target.value});
  $('defaultTempo').onclick=()=>{const {tempo,beats}=Songs.options({tempo:song.tempo});preferences({tempo,beats});};
  // Resynchronise to the line under the reader's eye after a manual drag.
  let dragTimer;
  function cancelDrag() {
    clearTimeout(dragTimer);
    touching=moving=false;
  }
  function settle() {
    if(!moving) return;
    clearTimeout(dragTimer);
    if(touching) return;
    dragTimer=setTimeout(()=>{
      moving=false;
      if(document.hidden || workspace.hidden || !steps.length || document.querySelector('dialog[open]')) return;
      geometry();
      const distance=l=>Math.abs(l.y-scrollY);
      const line=lines.slice(0,-1).reduce((a,b)=>distance(a)<=distance(b)?a:b);
      startStep(line.index);
    },350);
  }
  function dragging(e) {
    if((!running && !moving) || e.ctrlKey || e.touches?.length>1 || e.target.closest?.('dialog,input,select')) return;
    if(!moving) {pause();moving=true;}
    touching=e.type==='touchmove';
    settle();
  }
  addEventListener('touchmove',dragging,{passive:true});
  for(const event of ['touchend','touchcancel']) {
    addEventListener(event,()=>{touching=false;settle();},{passive:true});
  }
  // Safari scrolls by inertia after touchend. Wait for the last scroll.
  addEventListener('scroll',settle,{passive:true});
  addEventListener('wheel',dragging,{passive:true});
  addEventListener('resize',()=>{layoutDirty=true;});
  addEventListener('pagehide',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  addEventListener('keydown',e=>{
    if(workspace.hidden || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select')) return;
    if(e.code==='Space' && !e.repeat && (!e.target.closest('button') || e.target===$('play'))) {
      e.preventDefault();
      $('play').click();
    }
  });
  refresh();
  return {start,pause,stop,refresh,get running(){return running;}};
})();
