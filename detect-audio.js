// Coarse local triad analysis. A file only lives in memory during the import.
// The decoder resamples before analysis. Never upload samples or microphone data.
const DetectAudio=(()=>{
  const N=4096, bins=Array.from({length:N},(_,i)=>parseInt(i.toString(2).padStart(12,'0').split('').reverse().join(''),2));
  const hann=Float32Array.from(bins,(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
  const cos=Float32Array.from(bins,(_,i)=>Math.cos(2*Math.PI*i/N));
  const sin=Float32Array.from(bins,(_,i)=>-Math.sin(2*Math.PI*i/N));
  const mod=n=>(n%12+12)%12;
  const names=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
  const triads=Array.from({length:24},(_,i)=>[i%12,(i+(i<12?4:3))%12,(i+7)%12]);
  const name=i=>names[i%12]+(i<12?'':'m');
  function fft(signal,from,re,im) {
    for(let i=0;i<N;i++) {
      const n=bins[i];
      re[i]=(signal[from+n]||0)*hann[n];
      im[i]=0;
    }
    for(let length=2;length<=N;length*=2) {
      const half=length/2;
      for(let pos=0;pos<N;pos+=length) for(let j=0;j<half;j++) {
        const a=pos+j,b=a+half,w=j*N/length;
        const x=re[b]*cos[w]-im[b]*sin[w], y=re[b]*sin[w]+im[b]*cos[w];
        re[b]=re[a]-x; im[b]=im[a]-y;
        re[a]+=x; im[a]+=y;
      }
    }
  }
  function frame(signal,sr,from,re,im) {
    fft(signal,from,re,im);
    const top=Math.min(N/2-2,Math.ceil(1350*N/sr));
    let max=0;
    for(let k=0;k<=top+1;k++) {
      re[k]=Math.sqrt(re[k]**2+im[k]**2);
      if(k>50*N/sr) max=Math.max(max,re[k]);
    }
    const a=Array(12).fill(0), bass=Array(12).fill(0);
    for(let k=Math.floor(48*N/sr);k<top;k++) {
      const left=re[k-1],mid=re[k],right=re[k+1];
      if(mid<max*.06 || mid<=left || mid<=right) continue;
      const hz=(k+.5*(left-right)/(left-2*mid+right))*sr/N;
      const midi=69+12*Math.log2(hz/440);
      const note=Math.round(midi);
      const weight=(mid/max)**.72*Math.exp(-4*(midi-note)**2);
      a[mod(note)]+=weight*(hz>700?.55:1);
      if(hz<170) bass[mod(note)]+=weight;
    }
    const sum=a.reduce((s,n)=>s+n,0)||1;
    const low=bass.reduce((s,n)=>s+n,0)||1;
    const chroma=a.map(v=>v/sum);
    return {max,chroma,scores:triads.map(([r,t,f])=>(
      1.15*chroma[r]+.98*chroma[t]+.85*chroma[f]+.24*bass[r]/low+
      Math.min(.13,chroma[t],chroma[r])-.4*chroma[mod(t+(mod(t-r)===4?-1:1))]))};
  }
  function findKey(frames) {
    const chroma=Array(12).fill(0);
    for(const f of frames) f.chroma.forEach((v,i)=>chroma[i]+=v);
    const weights=[[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],
      [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]];
    const scores=triads.map(([r],i)=>chroma.reduce((v,n,k)=>v+n*weights[+(i>=12)][mod(k-r)],0));
    return scores.indexOf(Math.max(...scores));
  }
  async function read(signal,sr,progress=async()=>{}) {
    const re=new Float32Array(N),im=new Float32Array(N), frames=[], step=Math.round(.21*sr);
    let loudest=0;
    for(let from=0;from+N/2<signal.length;from+=step) {
      const f=frame(signal,sr,from,re,im);
      f.time=from/sr;
      frames.push(f);
      loudest=Math.max(f.max,loudest);
      if(frames.length%60===0) await progress(Math.round(from/signal.length*100));
    }
    const present=frames.filter(f=>f.max>Math.max(.05,loudest*.035));
    if(present.length<3) return {raw:''};
    const key=findKey(present);
    const scale=key<12?[0,2,4,5,7,9,11]:[0,2,3,5,7,8,10];
    const bias=triads.map(tones=>tones.every(n=>scale.includes(mod(n-key)))?.046:0);
    let last=triads.map(()=>0);
    // Dynamic programming suppresses isolated melody and drum hits.
    for(const f of present) {
      const high=Math.max(...last), best=last.indexOf(high);
      f.back=last.map((v,i)=>v>=high-.69?i:best);
      last=f.scores.map((v,i)=>v+bias[i]+Math.max(last[i],high-.69));
    }
    let choice=last.indexOf(Math.max(...last));
    for(let i=present.length-1;i>=0;i--) {
      const f=present[i];
      f.choice=choice;
      choice=f.back[choice];
    }
    const groups=[];
    for(const f of present) {
      const prev=groups.at(-1);
      if(prev && prev.choice===f.choice && f.time-prev.end<1.6) prev.end=f.time;
      else groups.push({choice:f.choice,time:f.time,end:f.time});
    }
    const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
    const out=['{key: '+name(key)+'}'];
    for(let i=0;i<groups.length;i+=4) {
      out.push('['+stamp(groups[i].time)+']');
      out.push(groups.slice(i,i+4).map(g=>name(g.choice)).join('    '));
    }
    return {key:name(key),raw:out.join('\n'),groups};
  }
  async function decode(file) {
    if(file.size>55*1024*1024) throw Error('size');
    const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
    if(Offline) {
      try {
        const decoder=new Offline(1,1,11025);
        const data=await decoder.decodeAudioData(await file.arrayBuffer());
        if(data.duration>900) throw Error('size');
        return data.getChannelData(0);
      } catch(e) { if(e.message==='size') throw e; }
    }
    if(!/\.mp3$/i.test(file.name) && file.type!=='audio/mpeg') throw Error('format');
    const decoder=new globalThis['mpg123-decoder'].MPEGDecoder();
    await decoder.ready;
    try {
      const bytes=new Uint8Array(await file.arrayBuffer());
      const out=new Float32Array(900*11025);
      let index=0;
      for(let offset=0;offset<bytes.length;offset+=65536) {
        const {channelData,sampleRate}=decoder.decode(bytes.subarray(offset,offset+65536));
        if(!sampleRate || !channelData[0]?.length) continue;
        const pcm=channelData[0],stride=sampleRate/11025;
        for(let pos=0;pos<pcm.length;pos+=stride) {
          if(index>=out.length) throw Error('size');
          const start=Math.floor(pos),end=Math.min(pcm.length,Math.max(start+1,Math.floor(pos+stride)));
          let value=0;
          for(let i=start;i<end;i++) value+=pcm[i];
          out[index++]=value/(end-start);
        }
        if(!(offset%524288)) await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(!index) throw Error('format');
      return out.subarray(0,index);
    } finally { decoder.free(); }
  }
  return {read,decode};
})();
if (typeof module!=='undefined') module.exports=DetectAudio;
