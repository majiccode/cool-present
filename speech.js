(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const ns = 'http://www.w3.org/2000/svg';
  let active = false, starting = false, session = 0, recognition, stream, audio, analyser, source;
  let meterFrame, underlineFrame, restartTimer, layer, nib, queue = [], marked = new Set(), current = null;
  let drawing = false;
  const normalize = word => word.normalize('NFKC').toLocaleLowerCase().replace(/[’‘]/g, "'");
  const words = text => [...text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)].map(m => ({ text: normalize(m[0]), offset: m.index, length: m[0].length }));
  function drawingCommand(text){
    const match=normalize(text).match(/\b(?:draw|sketch|paint)\s+(?:(?:me|us)\s+)?(?:(?:a|an|the|some|little|beautiful|big)\s+)*(.+?)[.!?]*$/);
    if(!match)return false;
    const subjects=[[/\b(?:horse|pony)\b/,'horse'],[/\b(?:cow|cattle)\b/,'cow'],[/\b(?:chicken|hen|rooster)\b/,'chicken'],[/\brainbow\b/,'rainbow'],[/\b(?:car|automobile)\b/,'car'],[/\b(?:truck|lorry)\b/,'truck'],[/\b(?:person|human|man|woman|child)\b/,'person'],[/\bbutterfl(?:y|ies)\b/,'butterfly'],[/\b(?:flower|flowers|rose|daisy)\b/,'flower'],[/\b(?:house|home|cottage)\b/,'little house'],[/\b(?:bird|songbird|robin)\b/,'songbird'],[/\b(?:teacup|tea cup|cup)\b/,'teacup'],[/\b(?:sun|cloud|clouds|sunshine)\b/,'sun and cloud'],[/\b(?:mushroom|mushrooms|toadstool)\b/,'mushrooms'],[/\b(?:boat|sailboat|sailing boat|ship)\b/,'sailing boat']];
    const found=subjects.find(([pattern])=>pattern.test(match[1]));
    if(!found){status('Try “draw a horse”, cow, chicken, rainbow, car, truck, person, butterfly, flower, house, bird, or boat.');return true;}
    document.dispatchEvent(new CustomEvent('spectacle:draw',{detail:{subject:found[1]}}));status(`Pencil drawing requested: ${found[1]}.`);return true;
  }
  function status(text) { $('mic-status').textContent = text; }
  function resetUnderlines() {
    cancelAnimationFrame(underlineFrame); layer?.remove(); nib?.remove();
    layer = null; nib = null; queue = []; marked = new Set(); current = null; drawing = false;
  }
  function createLayer(slide) {
    layer = document.createElementNS(ns, 'svg'); layer.classList.add('spoken-underlines');
    layer.setAttribute('aria-hidden', 'true'); layer.setAttribute('width', slide.scrollWidth); layer.setAttribute('height', slide.scrollHeight); slide.append(layer);
    nib = document.createElement('div'); nib.className = 'speech-nib'; nib.setAttribute('aria-hidden', 'true');
    const brush = $('stage').classList.contains('brush-mode');
    nib.innerHTML = brush ? '<svg viewBox="0 0 40 90"><path d="M22 5q5-4 6 2l-8 53-8-1Z" fill="#a57250"/><path d="m12 56 9 1-1 11-9-1Z" fill="#c8c8ca"/><path d="M11 66q-9 8-8 21 12-3 17-19" fill="var(--accent)"/></svg>' : '<svg viewBox="0 0 40 90"><path d="M18 7 28 9 16 73 7 87 6 71Z" fill="#f2c64c" stroke="#66513c" stroke-width="1"/><path d="m18 7 1-5q6-3 10 2l-1 5" fill="#eda3ad"/><path d="m6 71 10 2-9 14Z" fill="#eddbbd"/><path d="m7 87 4-7-4-1Z" fill="#34303a"/></svg>';
    slide.append(nib);
  }
  function underlineTranscript(transcript) {
    const spoken = new Set(words(transcript).map(w => w.text)); if (!spoken.size) return;
    const slide = $('slide-host').querySelector('.slide:not(.exit-forward):not(.exit-back)'); if (!slide) return;
    if (!layer?.isConnected) createLayer(slide);
    const walker = document.createTreeWalker(slide.querySelector('.slide-body'), NodeFilter.SHOW_TEXT), rect = slide.getBoundingClientRect();
    let occurrence = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement.closest('svg,pre,code,.render-error')) continue;
      for (const word of words(node.textContent)) {
        const key = `${occurrence++}:${word.text}`;
        if (!spoken.has(word.text) || marked.has(key)) continue;
        const range = document.createRange(); range.setStart(node, word.offset); range.setEnd(node, word.offset + word.length);
        const boxes = [...range.getClientRects()].filter(r => r.width > 0);
        if (!boxes.length) continue; marked.add(key);
        for (const box of boxes) {
          const x = box.left - rect.left + slide.scrollLeft, y = box.bottom - rect.top + slide.scrollTop - 1, w = box.width;
          const path = document.createElementNS(ns, 'path');
          path.setAttribute('d', `M${x} ${y} Q${x+w*.3} ${y+2.2} ${x+w*.62} ${y+.3} T${x+w} ${y+1}`);
          path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'var(--accent)'); path.setAttribute('stroke-width', $('stage').classList.contains('brush-mode') ? '3.5' : '1.7'); path.setAttribute('stroke-linecap', 'round');
          layer.append(path); const length = path.getTotalLength(); path.style.strokeDasharray = `${length} ${length+1}`; path.style.strokeDashoffset = String(length); path.style.visibility = 'hidden';
          queue.push({ path, length, duration: Math.min(1100, Math.max(380, w*7)) });
        }
      }
    }
    if (!drawing && queue.length) { drawing = true; underlineFrame = requestAnimationFrame(drawUnderlines); }
  }
  function drawUnderlines(now) {
    if (!layer?.isConnected) { drawing = false; return; }
    const motion = !document.body.classList.contains('motion-off');
    if (!current) { current = queue.shift(); if (!current) { nib.style.opacity = '0'; drawing = false; return; } current.start = now; }
    const progress = motion ? Math.min(1, (now-current.start)/current.duration) : 1;
    current.path.style.visibility = 'visible'; current.path.style.strokeDashoffset = String(current.length*(1-progress));
    const p = current.path.getPointAtLength(current.length*progress);
    nib.style.left = `${p.x-7}px`; nib.style.top = `${p.y-86}px`; nib.style.opacity = motion ? '.95' : '0';
    if (progress === 1) current = null;
    underlineFrame = requestAnimationFrame(drawUnderlines);
  }
  function updateMeter() {
    if (!active || !analyser) return;
    const canvas = $('voice-meter'), ctx = canvas.getContext('2d'), samples = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(samples); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = getComputedStyle($('stage')).getPropertyValue('--accent').trim() || '#7b51e8'; ctx.lineWidth = 1.7; ctx.beginPath();
    samples.forEach((value, i) => { const x = i/(samples.length-1)*canvas.width, y = canvas.height/2+(value-128)/128*canvas.height*.8; i ? ctx.lineTo(x,y) : ctx.moveTo(x,y); }); ctx.stroke();
    meterFrame = requestAnimationFrame(updateMeter);
  }
  function stop(message = 'Mic off. Your words stay on the slide.') {
    session++; active = false; starting = false; clearTimeout(restartTimer); cancelAnimationFrame(meterFrame);
    if (recognition) { recognition.onend = null; recognition.abort(); recognition = null; }
    stream?.getTracks().forEach(track => track.stop()); stream = null; source?.disconnect(); source = null; analyser = null;
    if (audio) audio.close().catch(() => {}); audio = null;
    const canvas = $('voice-meter'); canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    $('presenter-mic').textContent = '🎙 Talk & transcribe'; $('presenter-mic').setAttribute('aria-pressed','false'); $('presenter-mic').disabled = false;
    $('header-mic').textContent = '🎙 Talk & transcribe'; $('header-mic').setAttribute('aria-pressed','false'); $('header-mic').disabled = false;
    $('speech-language').disabled = false; $('live-caption-panel').hidden = true; status(message);
  }
  async function start() {
    if (active || starting) return;
    if (!Recognition) { status('Live speech recognition is unavailable here. Try Chrome or Edge.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { status('Microphone access needs HTTPS or localhost.'); return; }
    document.dispatchEvent(new Event('spectacle:speech-start'));
    starting = true; const attempt = ++session; $('presenter-mic').disabled = true; $('header-mic').disabled = true; status('Requesting microphone access…');
    try {
      const mic = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
      if (attempt !== session) { mic.getTracks().forEach(track => track.stop()); return; }
      stream = mic; audio = new (window.AudioContext || window.webkitAudioContext)(); await audio.resume();
      if (attempt !== session) return;
      source = audio.createMediaStreamSource(stream); analyser = audio.createAnalyser(); analyser.fftSize = 256; source.connect(analyser);
      // The mic is analyzed, never connected to speakers, avoiding feedback.
      recognition = new Recognition(); recognition.lang = $('speech-language').value; recognition.continuous = true; recognition.interimResults = true;
      recognition.onresult = event => {
        if (!active || attempt !== session) return;
        let caption = '';
        for (let i=event.resultIndex; i<event.results.length; i++) {
          const text = event.results[i][0].transcript; caption += text + ' ';
          if (event.results[i].isFinal) {
            if(drawingCommand(text))continue;
            const live=$('slide-host').querySelector('.slide[data-live="true"]:not(.exit-forward):not(.exit-back)');
            if(live)document.dispatchEvent(new CustomEvent('spectacle:transcript',{detail:{text}}));
            else underlineTranscript(text);
          }
        }
        $('live-captions').textContent = caption.trim().slice(-500);
      };
      recognition.onerror = event => {
        if (attempt !== session) return;
        if (event.error === 'no-speech') { status('Listening… say a few words from your slide.'); return; }
        const messages = {'not-allowed':'Microphone or speech permission was denied.','service-not-allowed':'Speech recognition is disabled in this browser.','audio-capture':'No available microphone.','network':'Speech service connection failed. Check your connection.','language-not-supported':'This speech language is unavailable.'};
        stop(messages[event.error] || `Speech recognition stopped: ${event.error}.`);
      };
      recognition.onend = () => { if (!active || attempt !== session) return; restartTimer = setTimeout(() => { if (active && attempt === session) { try { recognition.start(); } catch { stop('Speech recognition stopped. Start the mic to try again.'); } } }, 350); };
      active = true; starting = false; recognition.start();
      $('presenter-mic').disabled = false; $('presenter-mic').textContent = '● Listening · Stop mic'; $('presenter-mic').setAttribute('aria-pressed','true'); $('speech-language').disabled = true;
      $('header-mic').disabled = false; $('header-mic').textContent = '● Stop mic'; $('header-mic').setAttribute('aria-pressed','true');
      $('live-caption-panel').hidden = false; $('live-captions').textContent = 'Listening for your story…'; status('Live captions on · matching words get underlined.'); updateMeter();
    } catch (error) { if (attempt === session) stop(error.name === 'NotAllowedError' ? 'Microphone permission was denied.' : 'Could not start the microphone. Check your browser permissions.'); }
  }
  $('presenter-mic').addEventListener('click', () => active ? stop() : start());
  $('presenter-mic').textContent='🎙 Talk & transcribe';
  const dock=document.createElement('div');dock.className='audio-controls';
  const speechStrip=document.querySelector('.presenter-strip');speechStrip.before(dock);dock.append(speechStrip,document.querySelector('.music-strip'));
  $('header-mic').addEventListener('click', () => active ? stop() : start());
  $('stop-presenter-mic').addEventListener('click', () => stop());
  document.addEventListener('spectacle:music-start',()=>stop('Music mode on · speech captions paused.'));
  document.addEventListener('spectacle:slide', () => { resetUnderlines(); if (active) $('live-captions').textContent = 'A new slide. Keep telling your story…'; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (active || starting)) stop('Mic paused while the tab is hidden.'); });
  window.addEventListener('pagehide', () => stop());
  if (!Recognition) status('Live speech recognition needs a supported browser, such as Chrome.');
})();
