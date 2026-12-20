(() => {
  'use strict';
  const button=document.getElementById('music-button'),display=document.getElementById('music-note'),volume=document.getElementById('music-volume');
  let context,stream,source,analyser,oscillator,gain,frame,active=false,session=0,lastAnalysis=0,candidate=null,stable=0,lastTone=0;
  function pitch(samples,rate){
    let mean=0;for(const v of samples)mean+=v;mean/=samples.length;
    let energy=0;for(let i=0;i<samples.length;i++){samples[i]-=mean;energy+=samples[i]*samples[i];}
    if(Math.sqrt(energy/samples.length)<.012)return null;
    const min=Math.floor(rate/1100),max=Math.min(Math.floor(rate/75),samples.length/2),correlations=new Float32Array(max+1);
    for(let lag=min;lag<=max;lag++){let cross=0,a=0,b=0;for(let i=0;i<samples.length-max;i++){const x=samples[i],y=samples[i+lag];cross+=x*y;a+=x*x;b+=y*y;}correlations[lag]=cross/Math.sqrt(a*b||1);}
    // The first strong periodic peak favors the fundamental over octave echoes.
    let best=0;for(let lag=min+1;lag<max;lag++)if(correlations[lag]>.82&&correlations[lag]>=correlations[lag-1]&&correlations[lag]>correlations[lag+1]){best=lag;break;}
    if(!best)return null;
    const left=correlations[best-1],middle=correlations[best],right=correlations[best+1],denom=left-2*middle+right;
    return rate/(best+(denom?(left-right)/(2*denom):0));
  }
  function mute(){if(gain&&context)gain.gain.setTargetAtTime(0,context.currentTime,.035);}
  function stop(message='Sing or hum a melody'){
    session++;active=false;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());stream=null;
    source?.disconnect();source=null;oscillator?.stop();oscillator=null;if(context)context.close().catch(()=>{});context=null;gain=null;analyser=null;
    button.disabled=false;button.textContent='♫ Sing → chiptune';button.setAttribute('aria-pressed','false');display.textContent=message;candidate=null;stable=0;
  }
  async function start(){
    document.dispatchEvent(new Event('spectacle:music-start'));const attempt=++session;button.disabled=true;display.textContent='Requesting microphone…';
    try{
      const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false},video:false});
      if(attempt!==session){mic.getTracks().forEach(t=>t.stop());return;}
      stream=mic;context=new(window.AudioContext||window.webkitAudioContext)();await context.resume();if(attempt!==session)return;
      source=context.createMediaStreamSource(stream);analyser=context.createAnalyser();analyser.fftSize=2048;source.connect(analyser);
      oscillator=context.createOscillator();oscillator.type='square';gain=context.createGain();gain.gain.value=0;oscillator.connect(gain);gain.connect(context.destination);oscillator.start();
      active=true;lastTone=0;lastAnalysis=0;button.disabled=false;button.textContent='■ Stop chiptune';button.setAttribute('aria-pressed','true');display.textContent='Listening for a steady note…';
      const samples=new Float32Array(analyser.fftSize);
      function listen(now){if(!active)return;if(now-lastAnalysis>70){lastAnalysis=now;analyser.getFloatTimeDomainData(samples);const hz=pitch(samples,context.sampleRate);
        if(hz){const midi=Math.round(69+12*Math.log2(hz/440));stable=candidate===midi?stable+1:1;candidate=midi;
          if(stable>=2){lastTone=now;const note=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][((midi%12)+12)%12]+(Math.floor(midi/12)-1);display.textContent=`♪ ${note} · ${Math.round(hz)} Hz`;oscillator.frequency.setTargetAtTime(440*2**((midi-69)/12),context.currentTime,.015);gain.gain.setTargetAtTime(Number(volume.value)/100*.12,context.currentTime,.025);}
        }else{candidate=null;stable=0;}if(now-lastTone>220){mute();display.textContent='Listening for a steady note…';}
      }frame=requestAnimationFrame(listen);}frame=requestAnimationFrame(listen);
    }catch(error){if(attempt===session)stop(error.name==='NotAllowedError'?'Microphone permission denied.':'Could not start music mode. Use HTTPS or localhost.');}
  }
  button.addEventListener('click',()=>active?stop():start());
  button.textContent='♫ Sing → chiptune';
  volume.addEventListener('input',()=>{if(gain&&context)gain.gain.setTargetAtTime(active&&stable>=2?Number(volume.value)/100*.12:0,context.currentTime,.03);});
  document.addEventListener('spectacle:speech-start',()=>stop());document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',()=>stop());
})();
