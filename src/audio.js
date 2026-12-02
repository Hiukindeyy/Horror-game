/* ====== ÂM THANH: tổng hợp trực tiếp, không cần file ====== */
const Snd=(()=>{
  let ac,out,noiseBuf,wind,windG,drone,droneG,muted=false,screamAudio=null,screamAudioFailed=false,pendingScreamFallback=null;
  function init(){
    if(ac){ if(ac.state==='suspended') ac.resume().catch(e=>console.error('Audio resume failed:',e)); return true; }
    try{
      ac=new (window.AudioContext||window.webkitAudioContext)();
      out=ac.createGain(); out.gain.value=muted?0:.7;
      const crush=ac.createWaveShaper(), curve=new Float32Array(4096); for(let i=0;i<4096;i++){ const x=i/2047.5-1; curve[i]=Math.round(x*22)/22; } crush.curve=curve;
      const tape=ac.createBiquadFilter(); tape.type='lowpass'; tape.frequency.value=5200; out.connect(crush); crush.connect(tape); tape.connect(ac.destination);
      noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      wind=ac.createBufferSource(); wind.buffer=noiseBuf; wind.loop=true; const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=320; windG=ac.createGain(); windG.gain.value=0; wind.connect(f); f.connect(windG); windG.connect(out); wind.start();
      droneG=ac.createGain(); droneG.gain.value=0; const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420; droneG.connect(out); lp.connect(droneG);
      for(const hz of [55,58.3,82.4]){ const o=ac.createOscillator(); o.type='sawtooth'; o.frequency.value=hz; o.connect(lp); o.start(); }
      return true;
    }catch(e){ ac=null; console.error('Audio initialization failed:',e); return false; }
  }
  function chain(pan){ if(pan===undefined||!ac.createStereoPanner) return out; const p=ac.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,pan)); p.connect(out); return p; }
  function tone(f,dur,{type='sine',vol=.2,to,pan,at=0,vib}={}){
    if(!ac||vol<.003) return; const t=ac.currentTime+at, o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
    if(to) o.frequency.exponentialRampToValueAtTime(to,t+dur);
    if(vib){ const l=ac.createOscillator(), lg=ac.createGain(); l.frequency.value=vib; lg.gain.value=f*.06; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t+dur); }
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.03,dur/3)); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g); g.connect(chain(pan)); o.start(t); o.stop(t+dur+.05);
  }
  function noise(dur,{vol=.2,freq=800,type='bandpass',q=1,pan,at=0}={}){
    if(!ac||vol<.003) return; const t=ac.currentTime+at, s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    s.buffer=noiseBuf; f.type=type; f.frequency.value=freq; f.Q.value=q; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(f); f.connect(g); g.connect(chain(pan)); s.start(t,Math.random()); s.stop(t+dur+.02);
  }
  function synthesizedScream(soft){
    if(!ac){ console.warn('Goatman scream skipped: audio needs a user gesture to start.'); return; }
    if(ac.state==='suspended') ac.resume().catch(e=>console.error('Audio resume failed:',e));
    const v=soft?.11:.28;
    tone(610,1.05,{type:'sawtooth',vol:v,to:175,vib:8});
    tone(870,.82,{type:'triangle',vol:v*.62,to:260,vib:11,at:.08});
    tone(390,.78,{type:'square',vol:v*.4,to:125,vib:15,at:.12});
    tone(520,.78,{type:'sawtooth',vol:v*.88,to:145,vib:10,at:.82});
    tone(760,.58,{type:'triangle',vol:v*.52,to:210,vib:14,at:.9});
    noise(1.35,{vol:v*.3,freq:1250,type:'bandpass',q:.65});
    noise(.9,{vol:v*.16,freq:420,type:'lowpass',q:.8,at:.4});
  }
  function fallbackScream(request,error){
    if(error&&!screamAudioFailed) console.error('Goatman voice playback failed; using synthesized scream.',error);
    screamAudioFailed=true;
    if(!request||pendingScreamFallback!==request) return;
    pendingScreamFallback=null;
    if(!muted) synthesizedScream(request.soft);
  }
  function stopScream(){
    pendingScreamFallback=null;
    if(screamAudio){ screamAudio.pause(); screamAudio.currentTime=0; }
  }
  return {
    init,
    toggle(){ muted=!muted; if(out) out.gain.value=muted?0:.7; if(muted){ stopScream(); if(window.speechSynthesis) speechSynthesis.cancel(); } return muted; },
    stopScream,
    ambience(w,d){ if(!ac) return; windG.gain.setTargetAtTime(w,ac.currentTime,.6); droneG.gain.setTargetAtTime(d,ac.currentTime,.35); },
    step(v){ noise(.07,{vol:v,freq:500+Math.random()*300}); },
    hoof(v,pan){ noise(.05,{vol:v,freq:1100,q:6,pan}); tone(110,.09,{vol:v,to:60,pan}); },
    twig(){ noise(.09,{vol:.4,freq:2600,q:3}); noise(.06,{vol:.3,freq:1800,q:3,at:.05}); },
    heart(v){ tone(62,.12,{vol:v,to:40}); tone(54,.14,{vol:v*.8,to:36,at:.17}); },
    cricket(v){ for(let i=0;i<3;i++) tone(4300,.035,{vol:v,at:i*.06,pan:Math.random()*2-1}); },
    bleat(v,pan){ tone(330,1.1,{type:'sawtooth',vol:v*.5,to:190,pan,vib:13}); tone(247,1.1,{type:'square',vol:v*.18,to:140,pan,vib:11}); },
    call(v,pan){ for(let i=0;i<4;i++) tone([620,520,700,440][i],.24,{type:'triangle',vol:v,to:[560,480,500,330][i],pan,at:i*.27,vib:6}); },
    spotted(){ for(const f of [233,247,466,494]) tone(f,.9,{type:'sawtooth',vol:.13,to:f*1.5}); noise(.5,{vol:.25,freq:1500}); },
    scare(soft){ const v=soft?.12:.34; for(const f of [180,191,372,720]) tone(f,1.3,{type:'sawtooth',vol:v*.6,to:f*.35,vib:23}); noise(1,{vol:v,freq:900,q:.5}); },
    pickup(){ tone(660,.18,{vol:.14}); tone(990,.35,{vol:.12,at:.12}); tone(70,1.4,{type:'triangle',vol:.22,to:45,at:.35}); },
    static(d,v){ noise(d,{vol:v,freq:2300,q:.4}); for(let i=0;i<d*14;i++) noise(.025,{vol:v*1.2,freq:900+Math.random()*3200,q:5,at:Math.random()*d}); },
    reverse(v){ for(const f of [98,103.5,146]) tone(f,1.5,{type:'square',vol:v*.35,to:f*2.4,vib:5}); },
    scream(soft){
      if(muted) return;
      if(screamAudioFailed){ synthesizedScream(soft); return; }
      const request={soft:!!soft};
      pendingScreamFallback=request;
      try{
        if(!screamAudio){
          const a=new Audio('goatman-voice.wav');
          screamAudio=a;
          a.addEventListener('error',()=>{
            const request=pendingScreamFallback;
            fallbackScream(request,a.error);
          });
          a.preload='auto';
        }
        screamAudio.volume=soft?.4:1;
        screamAudio.currentTime=0;
        const playback=screamAudio.play();
        if(playback&&typeof playback.then==='function'){
          playback.then(()=>{
            if(pendingScreamFallback===request) pendingScreamFallback=null;
          },error=>fallbackScream(request,error));
        }
      }catch(error){ fallbackScream(request,error); }
    },
    lullaby(v){ [523,622,523,466,415,466,523,392].forEach((f,i)=>tone(f*(1+(Math.random()-.5)*.035),.62,{type:'square',vol:v,at:i*.52+(i>5?.25:0),vib:4+Math.random()*3,pan:Math.sin(i)})); },
    key(){ tone(180+Math.random()*60,.025,{type:'square',vol:.035}); },
    click(){ tone(1400,.03,{type:'square',vol:.06}); },
    throwHit(v,pan){ noise(.12,{vol:v,freq:1400,q:2,pan}); tone(190,.1,{vol:v,to:90,pan}); },
    hide(){ noise(.35,{vol:.2,freq:1500,q:.7}); },
    gasp(){ noise(.55,{vol:.35,freq:950,q:2.5}); },
    win(){ [392,494,587,784].forEach((f,i)=>tone(f,.7,{type:'triangle',vol:.14,at:i*.2})); },
    speak(text,volume=.55,pitch=1.25,rate=.72){ if(muted||!window.speechSynthesis) return; try{ const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith('en')); if(!v) return; const u=new SpeechSynthesisUtterance(text.replace(/"/g,'')); u.voice=v; u.lang=v.lang; u.rate=rate; u.pitch=pitch; u.volume=volume; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){} }
  };
})();
