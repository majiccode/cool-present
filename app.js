(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const themes = { cream: ['#f4f1e8','#7b51e8','#2c2b32'], lilac: ['#eee8f8','#7850c9','#30263e'], mint: ['#e6efe4','#3d8269','#263d33'], peach: ['#f8e7dc','#da7051','#45312c'], night: ['#272a3d','#c9b0fc','#fff4df'] };
  let slides = [], index = -1, motion = !matchMedia('(prefers-reduced-motion: reduce)').matches, sound = false, playing = false;
  let playTimer, idleTimer, drawFrame, particleFrame, toastTimer, audioContext, slideGeneration = 0, previousSignature = '';
  let atmosphere='garden', inkTip=null, particleBurst=false;
  let localDeck=false, localAssets=new Map(), localObjectURLs=[], localFolderName='', loadingFolder=false;
  let renderOverride='slide';
  Object.assign(themes,{ocean:['#e5eef4','#286da0','#253749'],rose:['#f5e6ec','#ab4d79','#432c38'],mono:['#eceae5','#55545c','#29292e']});
  let colorSettings={base:'slide',background:null,accent:null},currentColors=themes.cream;
  try{const saved=JSON.parse(localStorage.getItem('spectacle-colors')||'null');if(saved)colorSettings={base:saved.base==='slide'||themes[saved.base]?saved.base:'slide',background:validColor(saved.background),accent:validColor(saved.accent)};}catch{}
  function validColor(value){return typeof value==='string'&&/^#[\da-f]{6}$/i.test(value)?value.toLowerCase():null;}
  function readableInk(bg){const rgb=bg.slice(1).match(/../g).map(n=>{const v=parseInt(n,16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.36?'#292a30':'#fff4df';}
  function slideColors(slide){
    const palette=themes[colorSettings.base==='slide'?(slide?.theme||'cream'):colorSettings.base]||themes.cream;
    const bg=colorSettings.background||validColor(slide?.meta.background)||palette[0],accent=colorSettings.accent||validColor(slide?.meta.accent)||palette[1];
    return [bg,accent,bg!==palette[0]?readableInk(bg):palette[2]];
  }
  function syncColorControls(){
    $('base-palette').value=colorSettings.base;
    for(const field of ['background','accent']){const color=colorSettings[field]||currentColors[field==='background'?0:1];$(`custom-${field}-enabled`).checked=!!colorSettings[field];$(`custom-${field}`).value=color;$(`${field}-value`).textContent=color;}
    const preview=$('palette-preview');preview.style.background=currentColors[0];preview.style.color=currentColors[2];preview.style.setProperty('--preview-accent',currentColors[1]);
  }
  function updateColors(){
    try{localStorage.setItem('spectacle-colors',JSON.stringify(colorSettings));}catch{}
    if(index>=0){rebuildNavigation();showSlide(index,1,true);}else{currentColors=slideColors();syncColorControls();}
  }
  let doodleTimer, doodleFrame;
  let requestedDoodles=[],doodleRunning=false;
  let lightningFrame;
  function startLightning(){
    document.querySelectorAll('.lightning-canvas').forEach(el=>el.remove());
    cancelAnimationFrame(lightningFrame);
    const generation=slideGeneration,canvas=document.createElement('canvas');canvas.className='lightning-canvas';canvas.setAttribute('aria-hidden','true');$('stage').append(canvas);
    const ctx=canvas.getContext('2d');let width=0,height=0,nextAt=performance.now()+2500+Math.random()*4500,burst=null;
    function resize(){const w=$('stage').clientWidth,h=$('stage').clientHeight;if(w===width&&h===height)return;width=w;height=h;const dpr=Math.min(devicePixelRatio,2);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    function bolt(x,y,endX,endY,steps){const points=[[x,y]];for(let i=1;i<=steps;i++){const t=i/steps;points.push([x+(endX-x)*t+(i===steps?0:(Math.random()-.5)*42),y+(endY-y)*t]);}return points;}
    function frame(now){
      if(generation!==slideGeneration||!motion||document.hidden){canvas.remove();return;}
      resize();ctx.clearRect(0,0,width,height);
      if(now>=nextAt&&!burst){const x=width*(Math.random()<.5?.06:.94),endX=Math.max(15,Math.min(width-15,x+(Math.random()-.5)*width*.25));const main=bolt(x,-10,endX,height*(.35+Math.random()*.45),14),branches=[];
        for(let i=0;i<3;i++){const p=main[4+i*3];branches.push(bolt(p[0],p[1],Math.max(10,Math.min(width-10,p[0]+(Math.random()-.5)*160)),p[1]+40+Math.random()*80,6));}
        const tip=main.at(-1);burst={start:now,main,branches,color:Math.random()<.5?'#b6ceff':'#f9dc9d',sparks:Array.from({length:35},()=>({x:tip[0],y:tip[1],angle:Math.random()*Math.PI*2,speed:35+Math.random()*135}))};nextAt=now+6500+Math.random()*8500;
      }
      if(burst){const age=(now-burst.start)/1000;if(age>1.1){burst=null;}else{
        const flash=Math.max(0,1-age/.28),boltAlpha=Math.max(0,1-age/.6);ctx.save();
        if(flash>0){ctx.globalAlpha=flash*.16;ctx.fillStyle=burst.color;ctx.fillRect(0,0,width,height);const p=burst.main[7],glow=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],width*.7);glow.addColorStop(0,'#fffbe7');glow.addColorStop(1,'transparent');ctx.globalAlpha=flash*.38;ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);}
        ctx.globalAlpha=boltAlpha*.8;ctx.strokeStyle=burst.color;ctx.shadowColor=burst.color;ctx.shadowBlur=20;ctx.lineJoin='round';ctx.lineCap='round';
        [burst.main,...burst.branches].forEach((points,i)=>{ctx.lineWidth=i?1:2;ctx.beginPath();points.forEach(([x,y],n)=>n?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();});
        ctx.strokeStyle='#fffbea';ctx.lineWidth=.7;ctx.shadowBlur=8;ctx.globalAlpha=Math.max(0,1-age/1.1)*.8;
        burst.sparks.forEach(p=>{const x=p.x+Math.cos(p.angle)*p.speed*age,y=p.y+Math.sin(p.angle)*p.speed*age+35*age*age;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(p.angle)*4,y-Math.sin(p.angle)*4);ctx.stroke();});ctx.restore();
      }}lightningFrame=requestAnimationFrame(frame);
    }lightningFrame=requestAnimationFrame(frame);
  }
  const glyphCache=new Map();
  const renderStyles={pencil:'Graphite edges. Warm sketchbook paper.',watercolour:'Translucent pigment. Soft pools of colour.',oil:'Rich pigment. A textured canvas.',pastel:'Velvety chalk. Soft, dusty colour.',calligraphy:'A split ink nib. Flowing letters. A handwritten flourish.'};
  function applyRenderStyle(slide){
    const ownStyle=slide.meta.style||slide.meta.render||'pencil';
    const requested=renderOverride==='occasional'?(index%3===1?'calligraphy':ownStyle):renderOverride==='slide'?ownStyle:renderOverride;
    const style=renderStyles[requested]?requested:'pencil';
    $('stage').dataset.render=style;$('render-description').textContent=renderStyles[style];
    $('stage').classList.toggle('brush-mode',style==='watercolour'||style==='oil'||(style==='pencil'&&slide.meta.effect==='brush'));
  }
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const safeURL = value => {
    const url = String(value).trim();
    if (!localDeck&&url.startsWith('/')&&!url.startsWith('//')) return new URL(url.slice(1),new URL('.',location.href)).href;
    if (/^(https?:\/\/|\/(?!\/)|\.\.?\/|#)/i.test(url)) return url;
    if (!/^[a-z][a-z\d+.-]*:/i.test(url) && !url.startsWith('//') && !/[\\\x00-\x20]/.test(url)) return url;
    return '#';
  };
  function inline(text) {
    const tokens = [];
    const hold = html => `\u0000${tokens.push(html) - 1}\u0000`;
    text = String(text).replace(/`([^`]+)`/g, (_, code) => hold(`<code>${escape(code)}</code>`));
    text = text.replace(/!\[([^\]]*)\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g, (_, alt, url) => hold(`<img src="${escape(safeURL(url))}" alt="${escape(alt)}" loading="eager">`));
    text = text.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_, label, url) => hold(`<a href="${escape(safeURL(url))}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`));
    return escape(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/_([^_]+)_/g, '<em>$1</em>').replace(/~~([^~]+)~~/g, '<del>$1</del>').replace(/\u0000(\d+)\u0000/g, (_, n) => tokens[Number(n)]);
  }
  function parseSlide(file) {
    let markdown = file.markdown.replace(/\r\n?/g, '\n');
    const meta = {};
    if (markdown.startsWith('---\n')) {
      const end = markdown.indexOf('\n---', 4);
      if (end !== -1) {
        markdown.slice(4, end).split('\n').forEach(line => { const match = line.match(/^([\w-]+):\s*(.*)$/); if (match) meta[match[1]] = match[2].replace(/^["']|["']$/g, ''); });
        markdown = markdown.slice(end + 4).trim();
      }
    }
    return { ...file, markdown, meta, title: meta.title || file.name.replace(/^\d+-|\.md$/gi, '').replace(/-/g, ' '), theme: themes[meta.theme] ? meta.theme : 'cream' };
  }
  function resolveLocalImages(section,slide){
    if(!localDeck)return;
    const directory=(slide.relativePath||slide.name).split('/').slice(0,-1);
    section.querySelectorAll('img').forEach(img=>{
      const source=img.getAttribute('src');if(/^(https?:|blob:)/i.test(source))return;
      let decoded;try{decoded=decodeURIComponent(source.split(/[?#]/)[0]);}catch{return;}
      const parts=decoded.startsWith('/')?[]:[...directory];
      decoded.split('/').forEach(part=>{if(part==='..')parts.pop();else if(part&&part!=='.')parts.push(part);});
      const asset=localAssets.get(parts.join('/'));
      if(asset)img.src=asset;
    });
  }
  function closeDeckMenu(){$('deck-menu').hidden=true;$('deck-button').setAttribute('aria-expanded','false');}
  function pickFolder(){closeDeckMenu();$('folder-input').value='';$('folder-input').click();}
  function clearLocalAssets(){localObjectURLs.forEach(url=>URL.revokeObjectURL(url));localObjectURLs=[];localAssets.clear();}
  async function loadFolder(files){
    if(!files.length)return;loadingFolder=true;
    try{
      const markdownFiles=files.filter(file=>/^\d+-.*\.md$/i.test(file.name)).sort((a,b)=>Number(a.name.split('-')[0])-Number(b.name.split('-')[0])||a.name.localeCompare(b.name)||a.webkitRelativePath.localeCompare(b.webkitRelativePath));
      if(!markdownFiles.length){toast('Choose a folder containing numbered files such as 001-my-idea.md.');return;}
      const deck=await Promise.all(markdownFiles.map(async file=>({name:file.name,relativePath:(file.webkitRelativePath||file.name).split('/').slice(file.webkitRelativePath?1:0).join('/'),markdown:await file.text()})));
      stopEffects();clearLocalAssets();localDeck=true;localFolderName=files[0].webkitRelativePath.split('/')[0]||'Local folder';
      files.filter(file=>!file.name.toLowerCase().endsWith('.md')).forEach(file=>{const url=URL.createObjectURL(file);const key=(file.webkitRelativePath||file.name).split('/').slice(file.webkitRelativePath?1:0).join('/');localAssets.set(key,url);localObjectURLs.push(url);});
      slides=deck.map(parseSlide);index=-1;setPlaying(false);rebuildNavigation();showSlide(0,1,true);if($('overview-dialog').open)$('overview-dialog').close();
      $('deck-button').firstChild.textContent=localFolderName+' ';$('deck-source-note').textContent=`Presenting ${slides.length} slides from “${localFolderName}”. Choose the folder again to load edits.`;
      $('refresh-button').textContent='↻ Reload folder';document.querySelector('.folder-tag').childNodes[1].textContent=' '+localFolderName+' ';
      toast(`${slides.length} slides loaded. Welcome to ${localFolderName}.`);
    }catch{toast('Could not read this folder. Please choose it again.');}finally{loadingFolder=false;}
  }
  function chart(source) {
    try {
      const data = JSON.parse(source);
      if (!Array.isArray(data.labels) || !Array.isArray(data.values) || !data.values.length || data.values.length > 24 || data.labels.length !== data.values.length || data.values.some(v => typeof v !== 'number' || !Number.isFinite(v) || v < 0)) throw Error('Use matching labels and nonnegative numeric values (up to 24).');
      const type = data.type || 'bar', values = data.values, labels = data.labels, unit = escape(data.unit || ''), max = Math.max(...values, 1), colors = ['#7b51e8','#9dbb86','#eea876','#aa91d1','#6aa9a0','#df9fac'];
      let svg = '', legend = '';
      if (type === 'donut') {
        const total = values.reduce((a,b) => a+b,0); if (!total) throw Error('Donut charts need a positive total.');
        let offset = 0;
        svg = `<svg viewBox="0 0 700 240" role="img" aria-label="${escape(data.label || 'Donut chart')}"><title>${escape(labels.map((l,i) => `${l}: ${values[i]}${data.unit || ''}`).join(', '))}</title>`;
        values.forEach((v,i) => { const length = v / total * 502.65; svg += `<circle cx="350" cy="115" r="80" style="fill:none;stroke:${colors[i%colors.length]};stroke-width:32;stroke-dasharray:${length} ${502.65-length};stroke-dashoffset:${-offset};transform:rotate(-90deg);transform-origin:350px 115px"/>`; offset += length; });
        svg += `<text x="350" y="120" text-anchor="middle" style="font-size:32px;font-weight:600">${escape(total)}${unit}</text></svg>`;
        legend = '<div class="chart-legend">' + labels.map((l,i) => `<span><i style="background:${colors[i%colors.length]}"></i>${escape(l)} · ${values[i]}${unit}</span>`).join('') + '</div>';
      } else if (type === 'bar' || type === 'line') {
        const width = 850, base = 205, top = 20, step = 760 / values.length;
        svg = `<svg viewBox="0 0 ${width} 245" role="img" aria-label="${escape(data.label || 'Chart')}"><title>${escape(labels.map((l,i) => `${l}: ${values[i]}${data.unit || ''}`).join(', '))}</title>`;
        for (let i=0;i<4;i++) { const y = base - i * (base-top) / 3; svg += `<line class="chart-grid" x1="45" x2="835" y1="${y}" y2="${y}"/><text class="axis-label" x="30" y="${y+4}" text-anchor="end">${Math.round(max*i/3)}</text>`; }
        const points = values.map((v,i) => [45+step*(i+.5),base-v/max*(base-top)]);
        if (type === 'line') svg += `<path class="line-area" d="M${points[0][0]},${base} ${points.map(p => `L${p.join(',')}`).join(' ')} L${points.at(-1)[0]},${base}Z"/><path class="line-path" d="${points.map((p,i) => `${i?'L':'M'}${p.join(',')}`).join(' ')}"/>`;
        values.forEach((v,i) => { const [x,y] = points[i]; svg += type === 'bar' ? `<rect class="bar" x="${x-step*.29}" y="${y}" width="${step*.58}" height="${base-y}" style="animation-delay:${i*.08}s"/>` : `<circle cx="${x}" cy="${y}" r="5"/>`; svg += `<text x="${x}" y="${y-10}" text-anchor="middle" style="font-weight:600">${v}${unit}</text><text class="axis-label" x="${x}" y="232" text-anchor="middle">${escape(labels[i])}</text>`; });
        svg += '</svg>';
      } else throw Error('Choose bar, line, or donut.');
      return `<div class="chart"><div class="chart-label">${escape(data.label || 'The numbers tell a story')}</div>${svg}${legend}</div>`;
    } catch (error) { return `<div class="render-error">Chart: ${escape(error.message)}</div>`; }
  }
  function graph(source) {
    try {
      const data = JSON.parse(source);
      if (!Array.isArray(data.nodes) || !data.nodes.length || data.nodes.length > 8 || data.nodes.some(n => !n || typeof n.id !== 'string' || typeof n.label !== 'string')) throw Error('Provide 1–8 nodes with an id and label.');
      const ids = new Set(data.nodes.map(n => n.id));
      if (ids.size !== data.nodes.length || !Array.isArray(data.edges) || data.edges.some(e => !Array.isArray(e) || e.length !== 2 || e.some(id => !ids.has(id)))) throw Error('Edges must connect existing, unique node ids.');
      // Render a genuine edge-based diagram, including branches and cycles.
      const n = data.nodes.length, w = 900, h = n > 4 ? 300 : 220;
      const points = data.nodes.map((node,i) => n <= 4 ? [90 + i * (720 / Math.max(1,n-1)),h/2] : [450 + Math.cos(i/n*Math.PI*2-Math.PI/2)*310,h/2+Math.sin(i/n*Math.PI*2-Math.PI/2)*100]);
      let svg = `<div class="chart"><svg viewBox="0 0 ${w} ${h}" style="height:clamp(180px,27vh,320px)" role="img" aria-label="${escape(data.nodes.map(n=>n.label).join(' → '))}"><defs><marker id="arrow-${slideGeneration}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10" fill="var(--accent)"/></marker></defs>`;
      data.edges.forEach(([a,b]) => { const p=points[data.nodes.findIndex(n=>n.id===a)], q=points[data.nodes.findIndex(n=>n.id===b)]; const angle=Math.atan2(q[1]-p[1],q[0]-p[0]); if(a===b) svg+=`<path d="M${p[0]-35} ${p[1]-45} C${p[0]-100} ${p[1]-130},${p[0]+100} ${p[1]-130},${p[0]+35} ${p[1]-45}" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#arrow-${slideGeneration})"/>`; else svg+=`<line x1="${p[0]+Math.cos(angle)*69}" y1="${p[1]+Math.sin(angle)*69}" x2="${q[0]-Math.cos(angle)*76}" y2="${q[1]-Math.sin(angle)*76}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 6" marker-end="url(#arrow-${slideGeneration})"/>`; });
      data.nodes.forEach((node,i) => { const [x,y]=points[i]; svg+=`<circle cx="${x}" cy="${y}" r="65" style="fill:#ffffff80;stroke:var(--accent);stroke-opacity:.35;stroke-width:1.5"/><text x="${x}" y="${y-9}" text-anchor="middle" style="fill:var(--accent);font-family:Georgia;font-style:italic;font-size:28px">0${i+1}</text><text x="${x}" y="${y+22}" text-anchor="middle" style="font-size:15px;font-weight:500">${escape(node.label)}</text>`; });
      return svg+'</svg></div>';
    } catch(error) { return `<div class="render-error">Graph: ${escape(error.message)}</div>`; }
  }
  function markdown(source) {
    const lines = source.split('\n'); let html = '', i = 0;
    const isBlock = line => /^(#{1,6}\s|```|>\s?|[-*+]\s|\d+\.\s|\s*$|---\s*$)/.test(line);
    const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }
      if (line.startsWith('```')) { const lang=line.slice(3).trim(); let code=''; i++; while(i<lines.length && !lines[i].startsWith('```')) code+=lines[i++]+'\n'; i++; html += lang==='chart'?chart(code):lang==='graph'?graph(code):`<pre><code>${escape(code.trimEnd())}</code></pre>`; continue; }
      const heading = line.match(/^(#{1,6})\s+(.+)$/); if(heading){ html+=`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`; i++; continue; }
      if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {html+='<hr>';i++;continue;}
      if (line.includes('|') && lines[i+1] && /^\s*\|?\s*:?-{3,}/.test(lines[i+1])) { const headers=cells(line), aligns=cells(lines[i+1]).map(c => c.startsWith(':')&&c.endsWith(':')?'center':c.endsWith(':')?'right':'left'); html+='<table><thead><tr>'+headers.map((c,n)=>`<th style="text-align:${aligns[n]||'left'}">${inline(c)}</th>`).join('')+'</tr></thead><tbody>';i+=2;while(i<lines.length&&lines[i].includes('|')&&lines[i].trim()){html+='<tr>'+cells(lines[i++]).map((c,n)=>`<td style="text-align:${aligns[n]||'left'}">${inline(c)}</td>`).join('')+'</tr>';}html+='</tbody></table>';continue; }
      if (/^>/.test(line)) {let quote=[];while(i<lines.length&&/^>/.test(lines[i]))quote.push(lines[i++].replace(/^>\s?/,''));html+=`<blockquote>${markdown(quote.join('\n'))}</blockquote>`;continue;}
      if (/^\s*([-*+]\s|\d+\.\s)/.test(line)) {const ordered=/^\s*\d+\./.test(line),tag=ordered?'ol':'ul';html+=`<${tag}>`;while(i<lines.length&&/^\s*([-*+]\s|\d+\.\s)/.test(lines[i]))html+=`<li>${inline(lines[i++].replace(/^\s*(?:[-*+]|\d+\.)\s/,''))}</li>`;html+=`</${tag}>`;continue;}
      const paragraph=[line];i++;while(i<lines.length&&!isBlock(lines[i])&&!(lines[i].includes('|')&&lines[i+1]&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])))paragraph.push(lines[i++]);html+=`<p>${paragraph.map(inline).join('<br>')}</p>`;
    }
    return html;
  }
  const coverArt = () => `<svg class="cover-art" viewBox="0 0 440 480" aria-hidden="true"><defs><linearGradient id="blob" x2=".8" y2="1"><stop stop-color="#e0d4f1"/><stop offset="1" stop-color="#c1aceb"/></linearGradient></defs><g class="floating"><path d="M118 126C130 70 254 44 306 95S392 176 360 256 255 387 172 351 54 265 76 203Z" fill="url(#blob)" opacity=".66"/><path class="orbit scribble" d="M55 207C83 101 327 54 375 176S190 390 95 311 121 99 251 113 413 286 278 325 68 258 143 174 319 156 311 244 203 300 170 241 243 164 267 224 201 269 202 212 247 205"/></g><g fill="none" stroke="#7b51e8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path class="scribble" d="M141 187C121 146 144 105 184 105 206 73 253 90 265 119 307 126 318 169 293 199L237 270 230 293 191 295 187 272Z"/><path class="scribble" d="m190 297 41-2m-39 10 37-1m-33 10 29-1m-22 9h13m-15-41-9-74c-19-2-25-26-11-28 14-3 18 28 17 29 15 7 40-2 39-15-1-25-23-10-19 4l-2 84"/><path class="scribble" d="m136 101-13-18m76-10-1-21m74 39 14-17m28 62 22-6m-210 33-25 3m27 56-17 15m184-7 19 12"/></g><g class="art-spark" fill="#7b51e8"><path d="M341 67q4 25 24 29-21 4-24 28-4-23-25-28 23-4 25-29Z"/><path d="M80 312q3 18 18 21-16 3-18 21-3-17-18-21 16-3 18-21Z"/></g><g class="floating-alt"><path d="M343 307q-17 41-62 48m7-13-9 14 20 1" stroke="#8d7bad" fill="none" stroke-width="1.5" stroke-linecap="round"/><text class="art-label" x="267" y="390" transform="rotate(-9 267 390)">a bright idea.</text><path d="m67 101 10-3m-5-5 1 11m286 170 12-3m-7-5 2 13" stroke="#bba0da" stroke-width="2"/><circle cx="105" cy="372" r="4" fill="#c3b4d7"/><circle cx="337" cy="39" r="3" fill="#d2c3e1"/></g></svg>`;
  function toast(message) { $('toast').textContent=message; $('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2500); }
  function applyTheme(slide) {currentColors=slideColors(slide);const [bg,accent,ink]=currentColors;$('stage').style.setProperty('--slide-bg',bg);$('stage').style.setProperty('--accent',accent);$('stage').style.setProperty('--slide-ink',ink);document.body.style.setProperty('--purple',accent);syncColorControls();}
  function stopEffects() {clearTimeout(idleTimer);clearTimeout(doodleTimer);cancelAnimationFrame(lightningFrame);cancelAnimationFrame(doodleFrame);cancelAnimationFrame(drawFrame);cancelAnimationFrame(particleFrame);inkTip=null;$('drawing-tool').style.opacity=0;$('stage').classList.remove('idle');document.querySelectorAll('.lightning-canvas,.slide-transition,.background-doodles,.doodle-pencil').forEach(el=>el.remove());document.querySelectorAll('.ink-writing').forEach(span=>span.replaceWith(...span.childNodes));document.querySelectorAll('.letter-ink').forEach(svg=>svg.remove());const ctx=$('particles').getContext('2d');ctx.clearRect(0,0,$('particles').width,$('particles').height);}
  function scheduleDoodles(){
    requestedDoodles=[];doodleRunning=false;
    clearTimeout(doodleTimer);const generation=slideGeneration;
    doodleTimer=setTimeout(()=>{if(motion&&!document.hidden&&generation===slideGeneration)startDoodles(generation);},10000);
  }
  function startDoodles(generation){
    if(doodleRunning&&document.querySelector('.background-doodles'))return;doodleRunning=true;
    const sketches=[
      {name:'little house',lines:['M18 49 L50 20 L82 49','M25 44 V88 H75 V44','M43 88 V63 H58 V88','M30 53 H39 V62 H30 Z','M66 33 V18 H75 V42','M5 91 Q45 86 95 91']},
      {name:'flower',lines:['M50 88 Q42 65 50 48','M49 70 Q20 46 25 69 Q31 83 49 78','M48 63 Q78 43 75 61 Q66 77 48 70','M50 46 C30 50 24 31 42 29 C32 9 58 6 61 25 C81 15 90 41 68 44 C74 64 47 68 50 46','M48 34 C61 25 68 44 55 47 C43 49 40 38 48 34']},
      {name:'butterfly',lines:['M50 35 Q45 60 50 79','M49 45 C10 3 0 50 35 57 C5 78 31 99 49 65','M51 45 C90 3 100 50 65 57 C95 78 69 99 51 65','M49 38 Q37 17 31 23','M51 38 Q63 17 69 23','M23 38 Q35 28 40 46','M77 38 Q65 28 60 46']},
      {name:'songbird',lines:['M20 57 Q30 31 51 45 Q53 23 72 27 Q86 32 78 46 L93 45 L79 53 Q70 81 41 70 L17 80 L25 64 Z','M39 52 Q65 46 59 63 Q47 70 39 52','M47 71 L45 86 L36 88','M59 72 L62 86 L70 87','M71 35 L72 36','M4 92 Q43 86 96 93']},
      {name:'teacup',lines:['M20 45 H73 L65 77 Q45 91 28 77 Z','M73 48 Q98 43 91 64 Q85 75 68 68','M12 87 Q49 101 83 86','M36 35 Q26 27 37 19 Q45 12 36 5','M55 36 Q45 27 57 19 Q65 12 56 5']},
      {name:'sun and cloud',lines:['M20 55 C3 51 10 32 25 35 C28 15 57 17 60 36 C79 27 93 51 75 58 Z','M66 22 C63 4 91 4 88 23','M77 2 V0','M91 6 L98 1','M94 20 H100','M55 10 L49 4','M31 67 L26 76','M49 67 L44 76','M67 67 L62 76']},
      {name:'mushrooms',lines:['M14 51 Q17 10 46 22 Q66 31 67 51 Z','M31 52 L28 86 Q40 93 49 86 L45 52','M58 66 Q70 34 90 57 L96 68 Z','M73 68 L71 91 H84 L82 69','M27 39 Q23 29 32 29 Q41 34 34 40 Z','M47 38 Q49 29 56 35','M4 95 Q49 87 99 94']},
      {name:'sailing boat',lines:['M14 72 H88 L72 88 H30 Z','M51 71 V11','M46 21 L20 65 H46 Z','M56 28 L79 65 H56 Z','M4 94 Q15 87 26 94 T49 94 T72 94 T96 94']},
      {name:'horse',lines:['M20 47 Q40 34 61 43 L68 25 L78 20 L86 28 L93 39 L87 46 L76 39 L69 58 Q43 72 23 60 Z','M27 60 L25 88 H19 L20 56','M37 65 L42 87 H35 L30 66','M61 62 L65 88 H58 L54 65','M68 57 L77 80 L71 84 L61 64','M21 44 Q5 40 9 68 Q13 59 19 56','M74 23 L72 12 L80 21 M83 23 L87 14 L88 29','M65 35 Q60 45 63 55 M66 32 L72 29 M83 32 L84 33','M5 93 Q45 89 97 94']},
      {name:'cow',lines:['M19 40 Q38 31 64 41 L72 32 L86 34 L90 47 L82 60 L69 54 Q43 68 20 57 Z','M23 58 L22 88 H30 L33 62','M54 62 L55 88 H63 L64 58','M71 54 L72 85 H79 L78 59','M70 35 Q60 28 64 24 L75 32 M84 34 Q94 26 98 32 L87 39','M73 32 L70 21 M83 33 L87 23','M74 47 Q82 43 88 48 L85 55 H75 Z','M76 50 L77 51 M83 50 L84 51 M75 39 L76 40 M83 40 L84 41','M24 41 Q35 36 38 47 Q31 57 24 49 Z','M47 43 Q55 37 61 46 L55 55 L46 51 Z','M19 44 Q8 50 12 72 M9 72 L15 76','M3 94 Q49 89 96 94']},
      {name:'chicken',lines:['M26 54 Q40 36 56 43 Q57 24 72 23 Q87 26 82 42 Q86 68 61 75 Q37 81 26 54 Z','M27 56 L13 38 L18 64 L8 54 L20 74 L34 70','M77 25 Q86 15 77 12 Q72 7 68 15 Q58 7 57 19 L65 25','M82 32 L95 38 L82 42','M77 44 Q88 50 79 57 Q72 57 77 44','M70 32 L71 33','M37 53 Q48 41 64 49 Q67 67 47 69 Q39 63 37 53','M45 76 L42 90 M36 94 L42 90 L49 94','M61 76 L65 90 M58 94 L65 90 L72 94','M2 97 Q47 91 99 97']},
      {name:'rainbow',lines:['M8 76 C8 0 92 0 92 76 L85 76 C85 12 15 12 15 76 Z','M15 76 C15 12 85 12 85 76 L78 76 C78 24 22 24 22 76 Z','M22 76 C22 24 78 24 78 76 L71 76 C71 36 29 36 29 76 Z','M29 76 C29 36 71 36 71 76 L64 76 C64 48 36 48 36 76 Z','M36 76 C36 48 64 48 64 76 L57 76 C57 60 43 60 43 76 Z','M4 80 Q-4 67 8 66 Q13 52 24 64 Q40 61 38 78 Q22 87 4 80 Z','M66 80 Q61 68 74 66 Q81 54 90 67 Q104 63 104 79 Q88 88 66 80 Z']},
      {name:'car',lines:['M10 58 L23 52 L34 30 H66 L79 51 L94 58 V75 H10 Z','M28 52 L38 35 H48 V52 Z','M53 35 H64 L74 52 H53 Z','M23 64 C8 64 8 87 23 87 C38 87 38 64 23 64 Z','M79 64 C64 64 64 87 79 87 C94 87 94 64 79 64 Z','M23 71 C17 71 17 80 23 80 C29 80 29 71 23 71','M79 71 C73 71 73 80 79 80 C85 80 85 71 79 71','M13 59 H20 M85 59 H92 M55 57 H61','M4 92 H99']},
      {name:'truck',lines:['M7 27 H59 V70 H7 Z','M59 42 H77 L94 58 V75 H59 Z','M65 47 H76 L86 58 H65 Z','M8 65 H59','M23 65 C8 65 8 88 23 88 C38 88 38 65 23 65 Z','M79 65 C64 65 64 88 79 88 C94 88 94 65 79 65 Z','M23 72 C17 72 17 81 23 81 C29 81 29 72 23 72','M79 72 C73 72 73 81 79 81 C85 81 85 72 79 72','M17 36 V57 M27 36 V57 M37 36 V57 M47 36 V57','M90 62 H96 M62 63 H68','M2 94 H99']},
      {name:'person',lines:['M50 10 C29 10 29 38 50 38 C71 38 71 10 50 10 Z','M37 42 L63 42 L70 68 H30 Z','M36 45 L19 63 L13 56 L31 39','M64 45 L81 28 L87 34 L70 56','M38 68 L34 92 H43 L49 72','M53 69 L60 92 H69 L62 67','M32 93 H44 M58 93 H72','M40 21 L42 22 M57 21 L59 22 M43 29 Q50 34 57 29','M35 17 Q48 0 65 19','M82 30 L85 20 M85 31 L92 23','M5 99 Q50 93 96 99']}
    ];
    const details={
      'little house':['M23 44 L50 17 L84 44','M35 34 L40 39 M43 27 L48 32 M55 27 L60 32 M63 34 L68 39','M31 54 H38 M34 54 V61','M46 67 H54 M50 67 V82','M28 73 H39 M29 78 H37','M69 17 C60 9 78 8 68 1','M7 85 Q2 65 12 59 Q23 71 16 84 M12 65 V91','M81 87 Q76 70 87 65 Q99 75 92 88 M87 72 V91','M42 91 Q32 101 38 109 M57 91 Q69 103 63 110'],
      flower:['M51 50 Q45 31 50 20 M54 48 Q72 35 74 29 M52 48 Q68 56 68 61','M48 44 Q32 41 31 31 M49 49 Q41 61 45 63','M48 70 L31 65 M49 64 L68 58','M49 85 Q27 75 20 88 Q30 95 48 90','M18 103 Q42 89 74 100','M65 87 Q78 73 85 81 Q81 91 65 87','M12 47 Q3 42 8 34 Q15 27 19 39 Q21 46 12 47'],
      butterfly:['M48 49 C31 17 13 26 25 44 Q31 52 45 54','M52 49 C69 17 87 26 75 44 Q69 52 55 54','M44 62 Q18 64 30 79 Q40 82 46 66','M56 62 Q82 64 70 79 Q60 82 54 66','M28 31 Q37 31 39 43 M72 31 Q63 31 61 43','M20 47 L25 49 M80 47 L75 49 M31 72 L35 73 M69 72 L65 73','M47 46 H52 M47 53 H52 M48 60 H51','M31 22 Q24 17 29 15 Q35 15 31 22 M69 22 Q76 17 71 15 Q65 15 69 22'],
      songbird:['M43 53 Q48 61 56 59 M41 57 Q47 66 54 64','M24 60 L36 64 M21 67 L34 65 M22 73 L33 68','M56 33 Q63 27 70 29','M71 34 C66 29 65 39 71 38','M79 47 L86 47','M44 92 Q23 81 17 89 Q25 98 44 92','M62 93 Q78 80 88 85 Q84 99 62 93','M7 96 Q18 109 10 115 M90 96 Q80 109 90 115'],
      teacup:['M23 50 Q46 58 71 50','M25 72 Q45 84 66 73','M36 62 C38 52 49 60 45 66 C55 54 62 69 45 74 C29 68 32 58 36 62','M76 52 Q90 48 86 61 Q80 68 72 63','M20 89 Q48 98 75 89','M15 98 Q46 108 84 97','M28 37 Q18 30 25 22 M62 31 Q78 18 67 8','M9 72 Q0 60 7 58 Q16 59 9 72'],
      'sun and cloud':['M20 47 Q30 35 39 43 Q50 34 60 43 Q68 38 76 46','M67 17 Q75 10 82 18','M69 26 Q76 32 83 25','M71 19 L72 20 M80 19 L81 20','M34 69 Q31 76 35 79 Q42 78 34 69','M53 78 Q49 85 53 88 Q60 87 53 78','M73 68 Q69 76 73 79 Q80 78 73 68','M9 91 Q31 81 49 92 T89 92'],
      mushrooms:['M17 47 Q40 36 63 48','M28 53 L34 60 M36 53 L39 61 M44 53 L44 61 M51 53 L48 60','M34 64 Q40 71 34 84 M42 63 Q37 76 43 87','M70 60 C65 52 77 48 80 57 C81 63 72 64 70 60','M64 68 L73 74 M88 69 L81 74','M19 94 Q8 82 13 75 Q23 79 19 94','M88 93 Q96 82 95 74','M53 91 Q45 82 48 77 Q57 80 53 91'],
      'sailing boat':['M21 76 H81 M27 82 H74','M48 23 L25 63 M57 33 L74 63','M32 60 Q39 52 44 40','M53 12 Q63 4 75 13 L53 19','M5 100 Q16 93 27 100 T50 100 T73 100 T96 100','M11 32 Q19 22 28 32 Q36 22 45 32','M80 18 Q86 11 92 18 Q98 11 104 18','M80 42 Q86 35 92 42 Q98 35 104 42']
    };
    const flourishes=['M-5 55 C-22 21 6 -8 28 -6 C46 -5 40 13 28 8 C17 4 24 -9 40 -12','M104 54 C123 83 107 112 83 114 C65 116 64 100 76 103 C89 107 81 119 66 120','M-8 66 Q-19 44 -11 34 M-11 45 Q-27 37 -24 31 Q-15 29 -11 45 M-12 53 Q-2 39 3 43 Q5 52 -12 53','M109 63 Q122 80 114 96 M116 83 Q132 76 132 84 Q131 94 116 89 M115 92 Q102 80 101 88 Q103 98 115 96','M12 110 Q36 120 58 113 Q83 107 98 114','M5 9 L5 17 M1 13 H9','M98 96 V106 M93 101 H103'];
    const ns='http://www.w3.org/2000/svg',layer=document.createElementNS(ns,'svg');layer.classList.add('background-doodles');layer.setAttribute('aria-hidden','true');$('stage').prepend(layer);
    const pencil=document.createElement('div');pencil.className='doodle-pencil';pencil.setAttribute('aria-hidden','true');
    pencil.innerHTML='<svg viewBox="0 0 70 110"><path d="m17 83 10-62 14 2-10 62-9 17Z" fill="#f5c34a" stroke="#65513d" stroke-width="1.5"/><path d="m27 21 2-10q1-6 8-5t6 7l-2 10" fill="#e9a3ab" stroke="#65513d"/><path d="m27 22 14 2-1 7-14-2Z" fill="#c5c8c5"/><path d="m17 83 14 2-9 17Z" fill="#f1dbb9"/><path d="m20 96 5 1-3 5Z" fill="#443d34"/></svg>';$('stage').append(pencil);
    let remaining=[],active=null,count=0,nextAt=performance.now();
    const livingDoodles=[];
    function awakenDoodle(doodle,now){
      const {group,paths,fills,name,baseCount}=doodle;
      const parts=[];
      function part(indices,regions,kind,anchor){
        const element=document.createElementNS(ns,'g');element.dataset.motion=kind;group.append(element);
        indices.forEach(i=>{if(paths[i]){element.append(paths[i].echo,paths[i].path);}});
        regions.forEach(i=>{if(fills[i])element.insertBefore(fills[i].region,element.firstChild);});
        parts.push({element,kind,anchor});
      }
      if(name==='butterfly'){
        part([1,5,7,9],[0],'wing-left',[49,54]);part([2,6,8,10],[1],'wing-right',[51,54]);
      }else if(name==='songbird'){
        part([1,baseCount,baseCount+1],[],'bird-wing',[43,53]);
      }else if(name==='teacup'){
        part([3,4],[],'steam',[47,35]);
      }else if(name==='little house'){
        part([baseCount+5],[],'steam',[70,18]);
      }else{
        const indices=paths.map((_,i)=>i).filter(i=>i<baseCount+5);
        part(indices,fills.map((_,i)=>i),name==='sailing boat'?'rock':name==='flower'?'sway':'breathe',[50,name==='flower'?90:65]);
      }
      livingDoodles.push({group,parts,start:now+5500,phase:Math.random()*Math.PI*2});
      group.dataset.finished='true';
    }
    function animateLivingDoodles(now){
      for(let i=livingDoodles.length-1;i>=0;i--){
        const doodle=livingDoodles[i];if(!doodle.group.isConnected){livingDoodles.splice(i,1);continue;}
        if(now<doodle.start)continue;
        doodle.group.dataset.alive='true';const t=(now-doodle.start)/1000,envelope=Math.min(1,t/2),phase=doodle.phase;
        doodle.parts.forEach(({element,kind,anchor:[x,y]})=>{
          let transform='';
          if(kind.startsWith('wing-')){const flap=1-(.5+.5*Math.sin(t*2.2))*envelope*.35;transform=`translate(${x} ${y}) scale(${flap} 1) translate(${-x} ${-y})`;}
          else if(kind==='bird-wing')transform=`rotate(${Math.sin(t*2+phase)*7*envelope} ${x} ${y})`;
          else if(kind==='steam'){transform=`translate(${Math.sin(t*.8+phase)*1.7*envelope} ${-(Math.sin(t*.5)**2)*2.5*envelope})`;}
          else if(kind==='sway')transform=`rotate(${Math.sin(t*.7+phase)*2.2*envelope} ${x} ${y})`;
          else if(kind==='rock')transform=`translate(0 ${Math.sin(t*.9+phase)*1.2*envelope}) rotate(${Math.sin(t*.65+phase)*1.8*envelope} ${x} ${y})`;
          else{const scale=1+Math.sin(t*.8+phase)*.012*envelope;transform=`translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`;}
          element.setAttribute('transform',transform);
        });
      }
    }
    function frame(now){
      if(generation!==slideGeneration||!motion||document.hidden)return;
      if(!active&&(now>=nextAt||requestedDoodles.length)){
        if(!remaining.length){remaining=sketches.map((_,i)=>i).sort(()=>Math.random()-.5);}
        const requested=requestedDoodles.shift();
        const sketch=requested?sketches.find(s=>s.name===requested):sketches[remaining.pop()],w=$('stage').clientWidth,h=$('stage').clientHeight,size=Math.min(w*.82,h*.92,540+Math.random()*240);
        // Roam the entire paper: left, middle, right, and offset compositions.
        const positions=[.08,.5,.92,.3,.7],centerX=requested?w*.5:w*positions[count%positions.length];
        const x=centerX-size*.5,y=(h-size)*(.15+Math.random()*.7),scale=size/100;
        const group=document.createElementNS(ns,'g');group.setAttribute('transform',`translate(${x} ${y}) scale(${scale}) rotate(${Math.random()*16-8} 50 50)`);group.dataset.sketch=sketch.name;
        if(requested){group.dataset.requested='true';group.style.opacity='1';}
        layer.append(group);while(layer.children.length>4)layer.firstElementChild.remove();
        const fillColors=sketch.name==='rainbow'?['#e87783','#e8aa67','#e3cf71','#92bd92','#83aad1','#ad98cf']:['#b399d5','#91b49b','#e2b16d','#da9eaa','#98aaca'];
        const fills=[];
        const enclosed={flower:['M50 46 C30 50 24 31 42 29 C32 9 58 6 61 25 C81 15 90 41 68 44 C74 64 47 68 50 46 Z'],butterfly:['M49 45 C10 3 0 50 35 57 C5 78 31 99 49 65 Z','M51 45 C90 3 100 50 65 57 C95 78 69 99 51 65 Z'],'sun and cloud':['M20 55 C3 51 10 32 25 35 C28 15 57 17 60 36 C79 27 93 51 75 58 Z']};
        (enclosed[sketch.name]||sketch.lines.filter(d=>/z\s*$/i.test(d))).forEach((d,i)=>{
          const region=document.createElementNS(ns,'path');region.setAttribute('d',d);region.setAttribute('fill',fillColors[(i+(sketch.name==='rainbow'?0:count))%fillColors.length]);region.setAttribute('fill-rule','evenodd');region.setAttribute('stroke','none');region.style.opacity='0';region.classList.add('doodle-fill');
          const clip=document.createElementNS(ns,'clipPath'),clipId=`doodle-fill-${generation}-${count}-${i}`;clip.id=clipId;clip.setAttribute('clipPathUnits','userSpaceOnUse');
          const flood=document.createElementNS(ns,'circle');flood.setAttribute('cx','50');flood.setAttribute('cy','58');flood.setAttribute('r','0');clip.append(flood);group.append(clip);region.setAttribute('clip-path',`url(#${clipId})`);group.append(region);fills.push({region,flood});
        });
        const lines=[...sketch.lines,...(details[sketch.name]||[]).slice(0,5),...flourishes.slice(0,2)];
        const paths=lines.map((d,i)=>{const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width',i<sketch.lines.length?'1.05':'.65');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');group.append(path);const length=path.getTotalLength();path.style.strokeDasharray=`${length} ${length+1}`;path.style.strokeDashoffset=String(length);path.style.visibility='hidden';const echo=path.cloneNode();echo.setAttribute('transform','translate(.38 -.28)');echo.setAttribute('stroke-width','.35');echo.setAttribute('opacity','.32');group.insertBefore(echo,path);return {path,echo,length};});
        active={paths,fills,group,name:sketch.name,baseCount:sketch.lines.length,current:0,start:now+650};group.dataset.size=String(Math.round(size));group.dataset.position=String(count%positions.length);count++;
      }
      if(active){
        let stroke=active.paths[active.current],progress=Math.max(0,(now-active.start)/Math.max(1200,stroke.length*32+400));
        if(progress>=1){stroke.path.style.strokeDashoffset='0';stroke.path.style.visibility='visible';stroke.echo.style.strokeDashoffset='0';stroke.echo.style.visibility='visible';active.current++;active.start=now+450;if(active.current===active.paths.length){
          active.fills.forEach(({region,flood},i)=>{region.style.opacity='.55';flood.animate([{r:'0px'},{r:'110px'}],{duration:3200,delay:500+i*400,easing:'cubic-bezier(.2,.6,.2,1)',fill:'forwards'});});
          awakenDoodle(active,now);
          active=null;nextAt=now+9000;pencil.style.opacity='0';
        }else{stroke=active.paths[active.current];progress=0;}}
        if(active){stroke.echo.style.visibility='visible';stroke.echo.style.strokeDashoffset=String(stroke.length*(1-Math.min(progress,1)));}
        if(active){stroke.path.style.visibility='visible';stroke.path.style.strokeDashoffset=String(stroke.length*(1-Math.min(progress,1)));const p=stroke.path.getPointAtLength(stroke.length*Math.min(progress,1)),matrix=stroke.path.getScreenCTM();if(matrix){const tip=new DOMPoint(p.x,p.y).matrixTransform(matrix),r=$('stage').getBoundingClientRect();pencil.style.left=`${tip.x-r.left-2.7}px`;pencil.style.top=`${tip.y-r.top-60.6}px`;pencil.style.opacity='.65';}}
      }
      animateLivingDoodles(now);doodleFrame=requestAnimationFrame(frame);
    }
    doodleFrame=requestAnimationFrame(frame);
  }
  function transitionVeil(direction, previousTheme, nextTheme) {
    const veil=document.createElement('div');veil.className='slide-transition';veil.setAttribute('aria-hidden','true');
    veil.style.setProperty('--travel',direction>0?'1':'-1');
    veil.style.setProperty('--old-glow',previousTheme[1]);veil.style.setProperty('--new-glow',nextTheme[1]);
    const dots=document.createElement('div');dots.className='halftone-veil';veil.append(dots);
    for(let i=0;i<18;i++){
      const orb=document.createElement('i');orb.className='bokeh-orb';
      orb.style.setProperty('--x',`${Math.random()*100}%`);orb.style.setProperty('--y',`${Math.random()*100}%`);
      orb.style.setProperty('--size',`${45+Math.random()*135}px`);orb.style.setProperty('--blur',`${4+Math.random()*10}px`);
      orb.style.setProperty('--lag',`${Math.random()*180}ms`);orb.style.setProperty('--drift',`${25+Math.random()*65}px`);
      orb.style.setProperty('--glow',i%3===0?'#fff4cf':i%2?'var(--old-glow)':'var(--new-glow)');veil.append(orb);
    }
    $('stage').append(veil);setTimeout(()=>veil.remove(),1400);
  }
  function showSlide(next, direction = 1, replay = false) {
    if (!slides.length || next<0 || next>=slides.length || (next===index&&!replay)) return;
    const previousTheme=[...currentColors];
    stopEffects(); slideGeneration++; index=next;
    const slide=slides[index];applyTheme(slide);const host=$('slide-host');
    // Limit transition layers even during very rapid keyboard navigation.
    host.querySelectorAll('.exit-forward,.exit-back').forEach(el=>el.remove());
    const old=host.querySelector('.slide');if(old){if(motion&&!replay){
      const [bg,accent,ink]=previousTheme;old.style.background=bg;old.style.setProperty('--accent',accent);old.style.setProperty('--slide-ink',ink);
      old.classList.remove('enter-forward','enter-back');old.classList.add(`exit-${direction>0?'forward':'back'}`);old.setAttribute('aria-hidden','true');old.inert=true;setTimeout(()=>old.remove(),1100);
    }else old.remove();}
    const section=document.createElement('article');section.className=`slide ${slide.meta.layout==='cover'?'cover':''} ${slide.meta.layout==='image'?'image-layout':''} ${motion&&!replay?`enter-${direction>0?'forward':'back'}`:''}`;
    section.setAttribute('aria-label',slide.title);section.innerHTML=`<div class="eyebrow">${escape(slide.meta.eyebrow||'A NEW POSSIBILITY')}</div><div class="slide-body">${markdown(slide.markdown)}</div>${slide.meta.layout==='cover'?coverArt().replace('202 212 247 205','202 212 247 205 247 205'):''}<div class="slide-stamp">✳ &nbsp; THE POSSIBILITY DECK</div>`;
    if(slide.meta.layout==='live'||!slide.markdown.trim()){
      section.dataset.live='true';section.classList.add('live-slide');
      const hint=document.createElement('div');hint.className='live-slide-hint';hint.innerHTML='<span>✧</span><h2>A blank page.<br>A beautiful beginning.</h2><p>Start the presenter mic, then speak.<br>Your words will be drawn here.</p>';section.append(hint);
    }
    if(slide.meta.layout==='image'){const image=section.querySelector('.slide-body img');if(image){const wrap=document.createElement('div');wrap.className='image-wrap';wrap.append(image);section.append(wrap);const p=section.querySelector('.slide-body p:empty');if(p)p.remove();}}
    resolveLocalImages(section,slide);
    section.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{const note=document.createElement('div');note.className='render-error';note.textContent=`Image unavailable: ${img.alt || img.getAttribute('src')}`;img.replaceWith(note);},{once:true}));
    host.append(section);applyRenderStyle(slide);
    if(old&&motion&&!replay)transitionVeil(direction,previousTheme,currentColors);
    $('current-number').textContent=String(index+1).padStart(2,'0');$('slide-title').textContent=slide.title;$('previous').disabled=index===0;$('next').disabled=index===slides.length-1;
    document.querySelectorAll('.slide-dot').forEach((dot,i)=>{dot.classList.toggle('active',i===index);dot.setAttribute('aria-current',i===index?'step':'false');});
    document.querySelectorAll('.overview-card').forEach((card,i)=>card.classList.toggle('selected',i===index));
    $('announcement').textContent=`Slide ${index+1} of ${slides.length}: ${slide.title}`;
    history.replaceState(null,'',`#${index+1}`);document.title=`${slide.title} — Spectacle`;
    if(motion){animateDrawing(section);particleBurst=true;animateParticles();scheduleDoodles();startLightning();}
    if(sound)chime();if(playing)startPlayTimer();
    document.dispatchEvent(new CustomEvent('spectacle:slide',{detail:{generation:slideGeneration}}));
  }
  function animateDrawing(section, writingBody = section.querySelector('.slide-body')) {
    const tool=$('drawing-tool'), brush=$('stage').classList.contains('brush-mode');
    tool.innerHTML=brush?`<svg viewBox="0 0 70 110"><path d="m24 68 8-57q2-8 7-7t4 9L37 70" fill="#a57250" stroke="#513d34" stroke-width="1.5"/><path d="m24 65 14 2-2 15-14-2Z" fill="#c7c8ca" stroke="#513d34"/><path d="M22 79q-12 9-8 26 15-6 21-24" fill="#7952ce" stroke="#513d34" stroke-width="1.5"/><path d="m24 87-7 13" stroke="#b79bef" stroke-width="2"/></svg>`:`<svg viewBox="0 0 70 110"><path d="m17 83 10-62 14 2-10 62-9 17Z" fill="#f5c34a" stroke="#443d34" stroke-width="1.7"/><path d="m27 21 2-10q1-6 8-5t6 7l-2 10" fill="#f29ba7" stroke="#443d34" stroke-width="1.7"/><path d="m27 22 14 2-1 7-14-2Z" fill="#c5c8c5" stroke="#443d34"/><path d="m17 83 14 2-9 17Z" fill="#f1dbb9"/><path d="m20 96 5 1-3 5Z" fill="#443d34"/><path d="m31 33-7 45" stroke="#fff3ae" stroke-width="3"/></svg>`;
    if($('stage').dataset.render==='pastel')tool.innerHTML='<svg viewBox="0 0 70 110"><path d="m22 20 24 4-13 75-24-4Z" fill="#b394dc" stroke="#715091" stroke-width="1.5"/><path d="m22 20 10-7 14 11-24-4" fill="#d9c2f0"/><path d="m17 45 24 4-5 30-24-4Z" fill="#efe2f5"/><path d="m17 48 24 4m-24 19 20 3" stroke="#bba3d1"/></svg>';
    const calligraphy=$('stage').dataset.render==='calligraphy';
    if(calligraphy)tool.innerHTML='<svg viewBox="0 0 70 110"><defs><linearGradient id="pen-gold" x2="1" y2="0"><stop stop-color="#987041"/><stop offset=".45" stop-color="#f6dfa1"/><stop offset="1" stop-color="#b78a49"/></linearGradient></defs><path d="M30 8q1-6 7-5t5 8l-9 56-13-2Z" fill="#292637" stroke="#161423" stroke-width="1.5"/><path d="m34 12-7 43" stroke="#63576f" stroke-width="2"/><path d="m21 59 14 2-1 8-14-2Z" fill="url(#pen-gold)"/><path d="m20 67 13 2 3 13-14 22-7-25Z" fill="url(#pen-gold)" stroke="#806035" stroke-width="1.2"/><path d="m26 79-4 25" stroke="#493c35" stroke-width="1"/><circle cx="26" cy="79" r="2.2" fill="#292637"/><path d="m22 104 3-5-5-1Z" fill="#252133"/></svg>';
    // Measure real browser-shaped text, then trace rasterized glyph outlines.
    // No font files, vector-font library, or generic left-to-right text wipe.
    const generation=slideGeneration;
    drawFrame=requestAnimationFrame(()=>{
      if(generation!==slideGeneration)return;
      const drawingRoot=section.dataset.live==='true'?writingBody:section;
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.classList.add('letter-ink');svg.setAttribute('aria-hidden','true');
      svg.setAttribute('width',drawingRoot.scrollWidth);svg.setAttribute('height',drawingRoot.scrollHeight);
      const sectionRect=drawingRoot.getBoundingClientRect(), walker=document.createTreeWalker(writingBody,NodeFilter.SHOW_TEXT);
      const nodes=[];while(walker.nextNode())if(walker.currentNode.textContent.trim()&&!walker.currentNode.parentElement.closest('svg,pre,code,.chart,.render-error'))nodes.push(walker.currentNode);
      const glyphs=[], wrappers=[];
      nodes.forEach(node=>{
        const parent=node.parentElement,style=getComputedStyle(parent),fontSize=parseFloat(style.fontSize);
        const font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const range=document.createRange();let offset=0;
        for(const char of node.textContent){
          range.setStart(node,offset);offset+=char.length;range.setEnd(node,offset);
          if(!char.trim())continue;
          const rect=range.getBoundingClientRect();if(!rect.width||!rect.height)continue;
          const traced=traceGlyph(char,font,fontSize,rect.width);
          if(!traced.paths.length)continue;
          const x=rect.left-sectionRect.left+drawingRoot.scrollLeft-traced.pad;
          const y=rect.top-sectionRect.top+drawingRoot.scrollTop+(rect.height-traced.fontHeight)/2-traced.pad;
          const group=document.createElementNS(svg.namespaceURI,'g');group.setAttribute('transform',`translate(${x} ${y})`);
          const mask=document.createElementNS(svg.namespaceURI,'mask'),maskId=`ink-${generation}-${glyphs.length}`;
          mask.id=maskId;mask.setAttribute('maskUnits','userSpaceOnUse');mask.setAttribute('x','0');mask.setAttribute('y','0');mask.setAttribute('width',traced.width);mask.setAttribute('height',traced.height);
          const strokes=traced.strokes.map(stroke=>{
            const path=document.createElementNS(svg.namespaceURI,'path');
            path.setAttribute('d','M'+stroke.points.map(p=>p.join(',')).join('L'));path.setAttribute('fill','none');path.setAttribute('stroke','white');path.setAttribute('stroke-width',stroke.width);path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
            path.style.strokeDasharray=`${stroke.length} ${stroke.length+1}`;path.style.strokeDashoffset=String(stroke.length);path.setAttribute('visibility','hidden');mask.append(path);
            return {...stroke,path};
          });
          group.append(mask);
          const letter=document.createElementNS(svg.namespaceURI,'path');letter.setAttribute('d',traced.paths.map(points=>'M'+points.map(p=>p.join(',')).join('L')+'Z').join(''));letter.setAttribute('fill-rule','evenodd');letter.setAttribute('fill',style.color);letter.setAttribute('mask',`url(#${maskId})`);group.append(letter);svg.append(group);
          glyphs.push({strokes,length:traced.strokeLength,x,y,size:fontSize,color:style.color,activeStroke:0});
        }
        const span=document.createElement('span');span.className='ink-writing';node.replaceWith(span);span.append(node);wrappers.push(span);
      });
      drawingRoot.append(svg);
      const liveWriting=section.dataset.live==='true';
      const totalWeight=glyphs.reduce((sum,g)=>sum+Math.sqrt(g.length),0),duration=liveWriting
        ?Math.min(1800,Math.max(350,glyphs.length*14))
        :Math.min(calligraphy?26000:22000,Math.max(6000,glyphs.length*(calligraphy?110:85)));
      let elapsed=0;glyphs.forEach(g=>{g.start=elapsed;g.duration=Math.sqrt(g.length)/Math.max(1,totalWeight)*duration;elapsed+=g.duration;});
      const start=performance.now()+(liveWriting?0:180);let current=0;
      function frame(now){
        if(generation!==slideGeneration)return;
        const t=now-start;if(t<0){drawFrame=requestAnimationFrame(frame);return;}
        while(current<glyphs.length&&t>=glyphs[current].start+glyphs[current].duration){const g=glyphs[current++];g.strokes.forEach(stroke=>{stroke.path.style.strokeDashoffset='0';stroke.path.setAttribute('visibility','visible');});}
        if(current===glyphs.length){wrappers.forEach(span=>span.replaceWith(...span.childNodes));svg.remove();tool.style.opacity='0';inkTip=null;idleTimer=setTimeout(()=>{$('stage').classList.add('idle');},3000);return;}
        const g=glyphs[current],progress=Math.max(0,Math.min(1,(t-g.start)/g.duration));
        let distance=g.length*progress,stroke=g.strokes[0];
        for(let i=0;i<g.strokes.length;i++){
          stroke=g.strokes[i];if(distance<=stroke.length||i===g.strokes.length-1){g.activeStroke=i;break;}
          stroke.path.style.strokeDashoffset='0';stroke.path.setAttribute('visibility','visible');distance-=stroke.length;
        }
        stroke.path.setAttribute('visibility','visible');stroke.path.style.strokeDashoffset=String(Math.max(0,stroke.length-distance));
        const p=pointOnContours([stroke.points],distance),s=$('stage').getBoundingClientRect(),r=drawingRoot.getBoundingClientRect();
        const rotation=calligraphy?32:brush?16:24,rad=rotation*Math.PI/180;
        // Align the SVG nib, rather than the tool's bounding box, to the ink.
        const pastel=$('stage').dataset.render==='pastel';
        const nibX=calligraphy?22:pastel?21:brush?14:22,nibY=calligraphy?104:pastel?97:brush?105:102,scale=55/70;
        const localX=nibX*scale-27.5,localY=nibY*scale-43.5;
        const tipX=27.5+localX*Math.cos(rad)-localY*Math.sin(rad),tipY=43.5+localX*Math.sin(rad)+localY*Math.cos(rad);
        tool.style.left=`${r.left-s.left+g.x+p[0]-drawingRoot.scrollLeft-tipX}px`;
        tool.style.top=`${r.top-s.top+g.y+p[1]-drawingRoot.scrollTop-tipY}px`;
        tool.style.opacity='.97';tool.style.transform=`rotate(${rotation}deg)`;
        inkTip={x:r.left-s.left+g.x+p[0]-drawingRoot.scrollLeft,y:r.top-s.top+g.y+p[1]-drawingRoot.scrollTop,color:g.color,size:g.size,wet:brush};
        drawFrame=requestAnimationFrame(frame);
      }
      drawFrame=requestAnimationFrame(frame);
    });
  }
  function traceGlyph(char,font,size,width){
    const cacheKey=`${font}|${char}|${width.toFixed(2)}`;if(glyphCache.has(cacheKey))return glyphCache.get(cacheKey);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),pad=5;
    ctx.font=font;const metrics=ctx.measureText(char),ascent=metrics.fontBoundingBoxAscent||size*.9,descent=metrics.fontBoundingBoxDescent||size*.25,fontHeight=ascent+descent;
    canvas.width=Math.ceil(Math.max(width,metrics.width,metrics.actualBoundingBoxRight||0)+pad*3);canvas.height=Math.ceil(fontHeight+pad*2);
    ctx.font=font;ctx.fillText(char,pad,ascent+pad);
    const {data}=ctx.getImageData(0,0,canvas.width,canvas.height),w=canvas.width,h=canvas.height;
    const filled=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&data[(y*w+x)*4+3]>90;
    const edges=new Map();
    const add=(x,y,a,b)=>{const key=x+','+y;const list=edges.get(key)||[];list.push([a,b]);edges.set(key,list);};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(filled(x,y)){
      if(!filled(x,y-1))add(x,y,x+1,y);
      if(!filled(x+1,y))add(x+1,y,x+1,y+1);
      if(!filled(x,y+1))add(x+1,y+1,x,y+1);
      if(!filled(x-1,y))add(x,y+1,x,y);
    }
    const paths=[];let length=0;
    while(edges.size){const key=edges.keys().next().value,start=key.split(',').map(Number),points=[start];let current=start,steps=0;
      do{const k=current.join(','),list=edges.get(k);if(!list?.length)break;const next=list.pop();if(!list.length)edges.delete(k);points.push(next);current=next;steps++;}while(current.join(',')!==key&&steps<20000);
      if(points.length>3){const simple=points.filter((p,i)=>i===0||i===points.length-1||(p[0]-points[i-1][0])*(points[i+1][1]-p[1])!==(p[1]-points[i-1][1])*(points[i+1][0]-p[0]));paths.push(simple);length+=steps;}
    }
    // Thin the real glyph to its medial axis, keeping counters and separate dots.
    // These are writing strokes through the letter, not perimeter outlines.
    const bitmap=new Uint8Array(w*h),radius=new Float32Array(w*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;bitmap[p]=filled(x,y)?1:0;radius[p]=bitmap[p]?10000:0;}
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const p=y*w+x;if(bitmap[p])radius[p]=Math.min(radius[p],radius[p-1]+1,radius[p-w]+1,radius[p-w-1]+Math.SQRT2,radius[p-w+1]+Math.SQRT2);}
    for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){const p=y*w+x;if(bitmap[p])radius[p]=Math.min(radius[p],radius[p+1]+1,radius[p+w]+1,radius[p+w-1]+Math.SQRT2,radius[p+w+1]+Math.SQRT2);}
    let changed=true,round=0;
    while(changed&&round++<Math.max(w,h)){changed=false;
      for(let phase=0;phase<2;phase++){const remove=[];
        for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const p=y*w+x;if(!bitmap[p])continue;
          const n=[bitmap[p-w],bitmap[p-w+1],bitmap[p+1],bitmap[p+w+1],bitmap[p+w],bitmap[p+w-1],bitmap[p-1],bitmap[p-w-1]];
          const count=n.reduce((a,b)=>a+b,0);if(count<2||count>6)continue;
          let transitions=0;for(let j=0;j<8;j++)if(!n[j]&&n[(j+1)%8])transitions++;if(transitions!==1)continue;
          if(phase===0?(n[0]*n[2]*n[4]||n[2]*n[4]*n[6]):(n[0]*n[2]*n[6]||n[0]*n[4]*n[6]))continue;
          remove.push(p);
        }
        remove.forEach(p=>bitmap[p]=0);if(remove.length)changed=true;
      }
    }
    const neighbors=p=>{const x=p%w,y=Math.floor(p/w),result=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy)continue;const q=p+dy*w+dx;if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h||!bitmap[q])continue;
      if(dx&&dy&&(bitmap[p+dx]||bitmap[p+dy*w]))continue;result.push(q);
    }return result;};
    const visited=new Set(),edgeKey=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`,strokes=[];
    const pixels=[];for(let p=0;p<bitmap.length;p++)if(bitmap[p])pixels.push(p);
    pixels.sort((a,b)=>(neighbors(a).length===1?0:1)-(neighbors(b).length===1?0:1)||a-b);
    for(const start of pixels){const available=neighbors(start).filter(q=>!visited.has(edgeKey(start,q)));
      if(!neighbors(start).length){const x=start%w,y=Math.floor(start/w);strokes.push({points:[[x,y],[x+.1,y]],length:.1,width:radius[start]*2+2});continue;}
      for(const first of available){if(visited.has(edgeKey(start,first)))continue;const points=[[start%w,Math.floor(start/w)]];let previous=start,current=first,total=0,maxRadius=radius[start];
        while(true){visited.add(edgeKey(previous,current));const x=current%w,y=Math.floor(current/w);points.push([x,y]);total+=Math.hypot(x-previous%w,y-Math.floor(previous/w));maxRadius=Math.max(maxRadius,radius[current]);
          const choices=neighbors(current).filter(q=>!visited.has(edgeKey(current,q)));if(!choices.length)break;
          const vx=current%w-previous%w,vy=Math.floor(current/w)-Math.floor(previous/w);
          choices.sort((a,b)=>((b%w-x)*vx+(Math.floor(b/w)-y)*vy)-((a%w-x)*vx+(Math.floor(a/w)-y)*vy));previous=current;current=choices[0];
        }
        strokes.push({points,length:total,width:maxRadius*2+2});
      }
    }
    // Small serif corners may vanish during thinning; cover them with short
    // finishing strokes whose reveal still follows the nib, never a fill pop.
    const covered=new Uint8Array(w*h);
    for(const stroke of strokes)for(const [x,y] of stroke.points){const r=stroke.width/2;for(let yy=Math.max(0,Math.floor(y-r));yy<=Math.min(h-1,Math.ceil(y+r));yy++)for(let xx=Math.max(0,Math.floor(x-r));xx<=Math.min(w-1,Math.ceil(x+r));xx++)if(Math.hypot(xx-x,yy-y)<=r)covered[yy*w+xx]=1;}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(filled(x,y)&&!covered[y*w+x]){strokes.push({points:[[x,y],[x+.1,y]],length:.1,width:2.8});covered[y*w+x]=1;}
    const result={paths,length,pad,fontHeight,width:w,height:h,strokes,strokeLength:strokes.reduce((sum,s)=>sum+s.length,0)};
    if(glyphCache.size>600)glyphCache.clear();glyphCache.set(cacheKey,result);return result;
  }
  function pointOnContours(paths,distance){
    for(const points of paths)for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(distance<=length){const t=length?distance/length:0;return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}distance-=length;}
    return paths.at(-1).at(-1);
  }
  function animateParticles() {
    if(!motion||index<0)return;cancelAnimationFrame(particleFrame);const canvas=$('particles'),ctx=canvas.getContext('2d'),s=$('stage').getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);canvas.width=s.width*dpr;canvas.height=s.height*dpr;ctx.scale(dpr,dpr);
    const particles=[],colors=['#a88bfa','#e8a257','#87bfaa','#f08eab','#d8c17d'];let last=performance.now(),spawn=0;
    const paintRuns=[];let nextPaint=performance.now()+1000+Math.random()*1000;
    canvas.dataset.paintRuns='0';
    function drawWetPaint(now,delta){
      if(inkTip?.wet&&now>nextPaint){
        nextPaint=now+1100+Math.random()*1600;
        if(Math.random()<.72&&paintRuns.length<12){
          const size=inkTip.size||30;
          paintRuns.push({x:inkTip.x,y:inkTip.y,color:inkTip.color||currentColors[1],start:now,length:0,max:Math.min(110,18+size*.65+Math.random()*32),width:1.4+Math.random()*2.8,phase:Math.random()*6,drop:null,splash:null});
          canvas.dataset.paintRuns=String(Number(canvas.dataset.paintRuns)+1);
        }
      }
      for(let i=paintRuns.length-1;i>=0;i--){const run=paintRuns[i],age=(now-run.start)/1000;if(age>11){paintRuns.splice(i,1);continue;}
        run.length=Math.min(run.max,run.length+(.25+run.length*.007)*delta);
        const endX=run.x+Math.sin(run.phase+run.length*.022)*2,endY=run.y+run.length,alpha=Math.min(1,age*2)*Math.min(1,(11-age)/3);
        ctx.save();ctx.globalAlpha=alpha*.48;ctx.strokeStyle=run.color;ctx.fillStyle=run.color;ctx.lineCap='round';
        ctx.lineWidth=run.width+2;ctx.globalAlpha=alpha*.12;ctx.beginPath();ctx.moveTo(run.x,run.y);ctx.bezierCurveTo(run.x+1,run.y+run.length*.25,endX-1,endY-run.length*.2,endX,endY);ctx.stroke();
        ctx.globalAlpha=alpha*.5;ctx.lineWidth=run.width;ctx.stroke();
        ctx.beginPath();ctx.ellipse(run.x,run.y,run.width*1.5,run.width*.8,0,0,Math.PI*2);ctx.fill();
        if(!run.drop&&run.length>=run.max){run.drop={x:endX,y:endY,v:0};}
        if(run.drop&&!run.splash){const drop=run.drop;drop.v+=.13*delta;drop.y+=drop.v*delta;
          ctx.globalAlpha=alpha*.65;ctx.beginPath();ctx.ellipse(drop.x,drop.y,run.width*1.2,run.width*1.5+Math.min(drop.v*.35,3),0,0,Math.PI*2);ctx.fill();
          ctx.strokeStyle='#fff5df';ctx.lineWidth=.7;ctx.globalAlpha=alpha*.4;ctx.beginPath();ctx.moveTo(drop.x-.5,drop.y-1);ctx.lineTo(drop.x-.5,drop.y+1);ctx.stroke();
          if(drop.y>=Math.min(s.height-12,run.y+run.max+65)){run.splash={x:drop.x,y:drop.y,start:now};}
        }else if(!run.drop){ctx.globalAlpha=alpha*.7;ctx.beginPath();ctx.ellipse(endX,endY,run.width*1.15,run.width*1.7,0,0,Math.PI*2);ctx.fill();}
        if(run.splash){const splash=run.splash,t=(now-splash.start)/1000;ctx.fillStyle=run.color;ctx.globalAlpha=alpha*.25;ctx.beginPath();ctx.ellipse(splash.x,splash.y,run.width*2.5,run.width*.9,0,0,Math.PI*2);ctx.fill();if(t<.6){ctx.globalAlpha=alpha*(1-t/.6)*.6;for(let k=0;k<5;k++){const a=k/5*Math.PI+Math.PI;ctx.beginPath();ctx.arc(splash.x+Math.cos(a)*t*22,splash.y+Math.sin(a)*t*22+t*t*20,.8,0,Math.PI*2);ctx.fill();}}}
        ctx.restore();
      }
    }
    const butterflies=Array.from({length:5},(_,i)=>({x:i%2?-30:s.width+30,y:s.height*(.15+i*.13),target:null,state:'flying',timer:180+i*70,phase:i*2.7,color:['#b697ef','#efad63','#7ebba6','#e78cad','#9bace9'][i],size:9+i%3*2}));
    function landingPoints(){const result=[],stageRect=$('stage').getBoundingClientRect(),heading=$('slide-host').querySelector('.slide:not(.exit-forward):not(.exit-back) .slide-body');if(!heading)return result;const walker=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const node=walker.currentNode;if(!node.parentElement.closest('h1,h2')||node.parentElement.closest('.ink-writing'))continue;const range=document.createRange();for(let i=0;i<node.length;i++){if(!/[a-zA-Z]/.test(node.textContent[i]))continue;range.setStart(node,i);range.setEnd(node,i+1);const r=range.getBoundingClientRect();if(r.top>stageRect.top+15&&r.bottom<stageRect.bottom&&r.width>3)result.push({x:r.left-stageRect.left+r.width*.5,y:r.top-stageRect.top+r.height*.22});}}return result;}
    let perches=[],perchUpdate=0;
    function drawButterflies(now,delta){if(!['wild','butterflies','garden'].includes(atmosphere))return;perchUpdate+=delta;if(perchUpdate>45){perches=landingPoints();perchUpdate=0;}
      butterflies.forEach(b=>{b.timer-=delta;
        if(!b.target||b.timer<=0){if(b.state==='landed'){b.state='leaving';b.target={x:Math.random()*s.width,y:30+Math.random()*s.height*.55};b.timer=150+Math.random()*120;}else if(perches.length&&Math.random()<.8){b.target=perches[Math.floor(Math.random()*perches.length)];b.state='landing';b.timer=260;}else{b.target={x:Math.random()*s.width,y:30+Math.random()*s.height*.75};b.state='flying';b.timer=160+Math.random()*180;}}
        const dx=b.target.x-b.x,dy=b.target.y-b.y,distance=Math.hypot(dx,dy);
        if(b.state==='landing'&&distance<4){b.x=b.target.x;b.y=b.target.y;b.state='landed';b.timer=160+Math.random()*240;}
        if(b.state!=='landed'){const speed=Math.min(distance*.04,1.4)*delta;b.x+=dx/Math.max(1,distance)*speed+Math.sin(now/240+b.phase)*.5*delta;b.y+=dy/Math.max(1,distance)*speed+Math.cos(now/190+b.phase)*.4*delta;}
        const flap=b.state==='landed'?.2+Math.sin(now/950+b.phase)*.1:.2+Math.abs(Math.sin(now/85+b.phase))*.8;
        ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.state==='landed'?.08:Math.sin(now/400+b.phase)*.25);ctx.globalAlpha=.9;
        for(const side of [-1,1]){ctx.save();ctx.scale(side*flap,1);const g=ctx.createLinearGradient(0,-b.size, b.size*1.5,b.size);g.addColorStop(0,b.color);g.addColorStop(1,'#fff0db');ctx.fillStyle=g;ctx.strokeStyle=b.color;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(b.size*.5,-b.size*1.8,b.size*2,-b.size*1.8,b.size*1.35,-b.size*.1);ctx.bezierCurveTo(b.size*1.8,b.size*1.4,b.size*.25,b.size*1.2,0,0);ctx.fill();ctx.stroke();ctx.fillStyle='#fff5e6';ctx.beginPath();ctx.arc(b.size*.9,-b.size*.65,b.size*.16,0,Math.PI*2);ctx.arc(b.size*.75,b.size*.5,b.size*.11,0,Math.PI*2);ctx.fill();ctx.restore();}
        ctx.strokeStyle='#51405e';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(0,6);ctx.moveTo(0,-3);ctx.quadraticCurveTo(-3,-9,-5,-8);ctx.moveTo(0,-3);ctx.quadraticCurveTo(3,-9,5,-8);ctx.stroke();if(b.state==='landed'){ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(-3,7);ctx.moveTo(0,4);ctx.lineTo(3,7);ctx.stroke();}ctx.restore();
      });
    }
    const flowers=Array.from({length:Math.max(12,Math.floor(s.width/45))},(_,i)=>({x:i/(Math.max(12,Math.floor(s.width/45))-1)*s.width,height:15+Math.random()*35,phase:Math.random()*6,color:['#b697ef','#efad63','#fff2cd','#e78cad'][i%4],bloom:i%3===0,size:3+Math.random()*3}));
    const birds=Array.from({length:4},(_,i)=>({x:Math.random()*s.width,y:22+Math.random()*s.height*.19,speed:.45+i*.18,size:6+i*1.7,phase:i*2}));
    const flies=Array.from({length:10},(_,i)=>({x:Math.random()*s.width,y:Math.random()*s.height,phase:i*3.14,homeX:Math.random()*s.width,homeY:s.height*(.15+Math.random()*.7),timer:100+Math.random()*200}));
    function drawGarden(now,delta){if(atmosphere!=='garden')return;const t=now/1000;
      ctx.save();ctx.globalAlpha=.65;
      flowers.forEach(f=>{const sway=Math.sin(t*.7+f.phase)*4,tipX=f.x+sway,tipY=s.height-f.height;ctx.strokeStyle='#8ca77c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(f.x,s.height);ctx.quadraticCurveTo(f.x-4,s.height-f.height*.5,tipX,tipY);ctx.stroke();ctx.fillStyle='#9bb986';ctx.beginPath();ctx.ellipse(f.x+4,s.height-f.height*.35,6,2,-.6,0,Math.PI*2);ctx.fill();if(f.bloom){ctx.fillStyle=f.color;for(let k=0;k<5;k++){const a=k/5*Math.PI*2+t*.03;ctx.beginPath();ctx.ellipse(tipX+Math.cos(a)*f.size,tipY+Math.sin(a)*f.size,f.size*.8,f.size*.55,a,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#e6bb67';ctx.beginPath();ctx.arc(tipX,tipY,1.8,0,Math.PI*2);ctx.fill();}});
      birds.forEach(b=>{b.x+=b.speed*delta;if(b.x>s.width+30){b.x=-30;b.y=20+Math.random()*s.height*.16;}const y=b.y+Math.sin(t*.5+b.phase)*9,flap=Math.sin(t*3+b.phase)*b.size*.6;ctx.globalAlpha=.3;ctx.strokeStyle=themes[slides[index].theme][2];ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(b.x-b.size,y-flap);ctx.quadraticCurveTo(b.x-b.size*.5,y-3,b.x,y);ctx.quadraticCurveTo(b.x+b.size*.5,y-3,b.x+b.size,y-flap);ctx.stroke();});
      flies.forEach(f=>{f.timer-=delta;if(f.timer<0){f.homeX=Math.random()*s.width;f.homeY=s.height*(.15+Math.random()*.7);f.timer=120+Math.random()*220;}const targetX=f.homeX+Math.sin(t*2.1+f.phase)*35,targetY=f.homeY+Math.sin(t*3.3+f.phase)*22;f.x+=(targetX-f.x)*.025*delta;f.y+=(targetY-f.y)*.025*delta;ctx.globalAlpha=.25;ctx.fillStyle=themes[slides[index].theme][2];ctx.beginPath();ctx.ellipse(f.x,f.y,1.4,.9,Math.sin(t+f.phase),0,Math.PI*2);ctx.fill();ctx.fillStyle='#b6c5bd';ctx.globalAlpha=.4;const wing=.6+Math.abs(Math.sin(now*.07+f.phase))*2;ctx.beginPath();ctx.ellipse(f.x-1,f.y-1.5,wing,1,-.5,0,Math.PI*2);ctx.ellipse(f.x+1,f.y-1.5,wing,1,.5,0,Math.PI*2);ctx.fill();});ctx.restore();
    }
    function emit(kind,x,y,burst=false){if(particles.length>220)return;const angle=Math.random()*Math.PI*2,speed=burst?2+Math.random()*6:.4+Math.random()*1.3;particles.push({kind,x,y,px:x,py:y,vx:Math.cos(angle)*speed,vy:kind==='smoke'?-.3-Math.random()*.4:kind==='fire'?-1-Math.random()*2:Math.sin(angle)*speed-(burst?1:0),life:kind==='smoke'?180:kind==='fire'?65:kind==='confetti'?150:45+Math.random()*50,max:kind==='smoke'?180:kind==='fire'?65:kind==='confetti'?150:95,size:kind==='smoke'?12+Math.random()*20:kind==='fire'?4+Math.random()*9:2+Math.random()*3,color:colors[Math.floor(Math.random()*colors.length)],rotation:Math.random()*6,spin:(Math.random()-.5)*.15});}
    if(particleBurst&&!['garden','butterflies'].includes(atmosphere)){for(let i=0;i<75;i++)emit(atmosphere==='wild'?(i%3?'spark':'confetti'):atmosphere,s.width*.78,s.height*.45,true);}particleBurst=false;
    function frame(now){const delta=Math.min(2,(now-last)/16.67);last=now;ctx.clearRect(0,0,s.width,s.height);spawn+=delta;const idle=$('stage').classList.contains('idle');
      drawGarden(now,delta);
      if(inkTip&&spawn>2&&['garden','butterflies'].includes(atmosphere)){emit('spark',inkTip.x,inkTip.y);spawn=0;}
      if(spawn>2&&!['garden','butterflies'].includes(atmosphere)){spawn=0;const kind=atmosphere==='wild'?['spark','smoke','fire','confetti'][Math.floor(Math.random()*4)]:atmosphere;
        if(inkTip){emit('spark',inkTip.x,inkTip.y);if(atmosphere==='fire'||atmosphere==='wild')emit('fire',inkTip.x,inkTip.y+6);if(atmosphere==='smoke'||atmosphere==='wild')emit('smoke',inkTip.x,inkTip.y);}
        const edge=Math.random()<.5?Math.random()*s.width*.13:s.width*(.87+Math.random()*.13);emit(kind,kind==='confetti'?Math.random()*s.width:edge,kind==='confetti'?-10:s.height+10);
        if(idle){emit(kind,edge,s.height+5);if(Math.random()<.025){for(let i=0;i<25;i++)emit('spark',edge,Math.random()*s.height*.7,true);}}
      }
      for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=delta;if(p.life<=0){particles.splice(i,1);continue;}p.px=p.x;p.py=p.y;p.x+=p.vx*delta;p.y+=p.vy*delta;p.rotation+=p.spin*delta;
        if(p.kind==='spark'){p.vy+=.025*delta;p.vx*=.99;}if(p.kind==='confetti'){p.vy+=.025*delta;p.vx+=Math.sin(now/700+p.rotation)*.015;}if(p.kind==='smoke'){p.size+=.16*delta;p.vx*=.99;}
        const alpha=Math.min(1,p.life/25);ctx.save();
        if(p.kind==='smoke'){ctx.globalAlpha=alpha*.08;const gradient=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size);gradient.addColorStop(0,slides[index].theme==='night'?'#d9c5ee':'#9c83b9');gradient.addColorStop(1,'transparent');ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();}
        else if(p.kind==='fire'){ctx.globalAlpha=alpha*.45;const gradient=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size);gradient.addColorStop(0,'#fff1ad');gradient.addColorStop(.3,'#ffc15b');gradient.addColorStop(.7,'#ff744233');gradient.addColorStop(1,'transparent');ctx.fillStyle=gradient;ctx.beginPath();ctx.ellipse(p.x,p.y,p.size,p.size*1.5,0,0,Math.PI*2);ctx.fill();}
        else if(p.kind==='confetti'){ctx.globalAlpha=alpha*.65;ctx.fillStyle=p.color;ctx.translate(p.x,p.y);ctx.rotate(p.rotation);ctx.fillRect(-p.size,-p.size/2,p.size*2,p.size*Math.cos(p.rotation));}
        else{ctx.globalAlpha=alpha*.75;ctx.strokeStyle=p.color;ctx.lineWidth=1.5;ctx.shadowColor=p.color;ctx.shadowBlur=7;ctx.beginPath();ctx.moveTo(p.px,p.py);ctx.lineTo(p.x+p.vx*2,p.y+p.vy*2);ctx.stroke();if(p.life>50){ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(p.x-p.size,p.y);ctx.lineTo(p.x+p.size,p.y);ctx.moveTo(p.x,p.y-p.size);ctx.lineTo(p.x,p.y+p.size);ctx.stroke();}}
        ctx.restore();
      }drawWetPaint(now,delta);drawButterflies(now,delta);particleFrame=requestAnimationFrame(frame);
    }particleFrame=requestAnimationFrame(frame);
  }
  function chime(){try{audioContext ||= new (window.AudioContext||window.webkitAudioContext)();audioContext.resume();const time=audioContext.currentTime;[261.63,329.63,392].forEach((hz,i)=>{const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();oscillator.type='sine';oscillator.frequency.value=hz;gain.gain.setValueAtTime(0,time+i*.05);gain.gain.linearRampToValueAtTime(.035,time+i*.05+.02);gain.gain.exponentialRampToValueAtTime(.001,time+.6);oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(time+i*.05);oscillator.stop(time+.65);});}catch{sound=false;updateSound();toast('Audio is unavailable in this browser.');}}
  function rebuildNavigation() {
    $('total-number').textContent=String(slides.length).padStart(2,'0');$('file-count').textContent=`${slides.length} files`;
    $('overview-dialog').querySelector('h2').textContent=`A story in ${slides.length} chapters.`;
    $('slide-dots').replaceChildren();$('overview-grid').replaceChildren();
    slides.forEach((slide,i)=>{const dot=document.createElement('button');dot.className='slide-dot';dot.setAttribute('aria-label',`Slide ${i+1}: ${slide.title}`);dot.title=slide.title;dot.addEventListener('click',()=>showSlide(i,i>index?1:-1));$('slide-dots').append(dot);
      const card=document.createElement('button');card.className='overview-card';const [bg,accent,ink]=slideColors(slide);card.style.background=bg;card.style.setProperty('--accent',accent);card.style.setProperty('--slide-ink',ink);const title=slide.markdown.match(/^#\s+(.+)$/m)?.[1]||slide.title;card.innerHTML=`<span class="mini-number">${String(i+1).padStart(2,'0')} / ${escape(slide.meta.effect||'pencil')}</span><h3>${inline(title)}</h3><span class="mini-file">${escape(slide.name)}</span>`;card.setAttribute('aria-label',`Go to slide ${i+1}: ${slide.title}`);card.addEventListener('click',()=>{$('overview-dialog').close();showSlide(i,i>index?1:-1);});$('overview-grid').append(card);});
  }
  async function loadSlides(manual=false) {
    if(localDeck||loadingFolder)return;
    try { const response=await fetch(document.documentElement.dataset.static==='true'?'slides.json':'api/slides',{cache:'no-store'});if(!response.ok)throw Error('Unable to discover slide files');const files=await response.json();if(localDeck||loadingFolder)return;if(!Array.isArray(files))throw Error('Invalid slide manifest');const signature=JSON.stringify(files);
      if(signature===previousSignature){if(manual)toast('Your deck is up to date.');return;}
      const currentName=slides[index]?.name,oldContent=slides[index]?.markdown,oldMeta=JSON.stringify(slides[index]?.meta);slides=files.map(parseSlide);previousSignature=signature;rebuildNavigation();
      if(!slides.length){stopEffects();setPlaying(false);index=-1;$('slide-host').innerHTML='<article class="slide"><div class="eyebrow">A BLANK PAGE. A NEW POSSIBILITY.</div><div class="slide-body"><h1>Your story starts <em>here.</em></h1><p>Add a file like <code>001-my-idea.md</code> to <code>/sides</code>.<br>Your slides will appear automatically.</p></div></article>';$('current-number').textContent='00';$('slide-title').textContent='Waiting for your first idea';$('previous').disabled=true;$('next').disabled=true;return;}
      let target=currentName?slides.findIndex(s=>s.name===currentName):Math.max(0,Number(location.hash.slice(1)||1)-1);target=Math.min(Math.max(target,0),slides.length-1);
      if(index!==target||oldContent!==slides[target].markdown||oldMeta!==JSON.stringify(slides[target].meta)||!currentName)showSlide(target,1,true);else{document.querySelectorAll('.slide-dot').forEach((dot,i)=>{dot.classList.toggle('active',i===index);dot.setAttribute('aria-current',i===index?'step':'false');});$('previous').disabled=index===0;$('next').disabled=index===slides.length-1;document.querySelectorAll('.overview-card').forEach((c,i)=>c.classList.toggle('selected',i===index));}
      if(manual)toast('Fresh ideas, freshly loaded.');
    }catch(error){if(index<0){$('slide-host').innerHTML='<article class="slide"><div class="eyebrow">LET’S GET YOU STARTED</div><div class="slide-body"><h1>A little setup.<br><em>A lot of magic.</em></h1><p>Start the local server with <code>npm start</code>, then open <code>http://localhost:3000</code>.</p></div></article>';}$('announcement').textContent=error.message;if(manual)toast('Could not refresh. Check that the server is running.');}
  }
  function setPlaying(value){playing=value&&slides.length>1;document.body.classList.toggle('playing',playing);$('autoplay-button').textContent=playing?'Pause autoplay':'Start autoplay';clearTimeout(playTimer);if(playing)startPlayTimer();}
  function startPlayTimer(){clearTimeout(playTimer);$('autoplay-progress').style.animation='none';void $('autoplay-progress').offsetWidth;$('autoplay-progress').style.animation='';if(!document.hidden)playTimer=setTimeout(()=>showSlide((index+1)%slides.length),12000);}
  function updateMotion(){document.body.classList.toggle('motion-off',!motion);document.body.classList.toggle('motion-enabled',motion);$('motion-button').classList.toggle('active',motion);$('motion-button').setAttribute('aria-pressed',String(motion));$('motion-button').setAttribute('aria-label',motion?'Disable motion':'Enable motion');}
  function updateSound(){$('sound-button').classList.toggle('active',sound);$('sound-button').setAttribute('aria-pressed',String(sound));$('sound-button').setAttribute('aria-label',sound?'Disable sound':'Enable sound');$('sound-button').innerHTML=`<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4Z${sound?'m4-11q4 4 0 8m3-11q7 7 0 14':'m5-10 5 6m0-6-5 6'}"/></svg>`;}
  async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.body.requestFullscreen();}catch{toast('Fullscreen is unavailable. Try expanding your browser window.');}}
  function openDialog(id){if(!$(id).open)$(id).showModal();}
  $('next').addEventListener('click',()=>showSlide(index+1));$('previous').addEventListener('click',()=>showSlide(index-1,-1));
  $('overview-button').addEventListener('click',()=>openDialog('overview-dialog'));$('deck-button').addEventListener('click',()=>{const open=$('deck-menu').hidden;$('deck-menu').hidden=!open;$('deck-button').setAttribute('aria-expanded',String(open));});$('help-button').addEventListener('click',()=>openDialog('help-dialog'));
  $('menu-overview').addEventListener('click',()=>{closeDeckMenu();openDialog('overview-dialog');});$('load-folder-button').addEventListener('click',pickFolder);$('overview-load-folder').addEventListener('click',pickFolder);
  $('folder-input').addEventListener('change',event=>loadFolder([...event.target.files]));
  $('render-style').addEventListener('change',event=>{renderOverride=event.target.value;if(index>=0)showSlide(index,1,true);});
  document.addEventListener('spectacle:draw',event=>{
    const subject=event.detail?.subject;
    if(!['butterfly','flower','little house','songbird','teacup','sun and cloud','mushrooms','sailing boat','horse','cow','chicken','rainbow','car','truck','person'].includes(subject)||index<0)return;
    if(!motion){toast('Enable motion to watch the pencil draw.');return;}
    if(requestedDoodles.length>=3){toast('The pencil has a few drawings queued.');return;}
    requestedDoodles.push(subject);clearTimeout(doodleTimer);startDoodles(slideGeneration);
    toast(`Pencil request: ${subject}. ${requestedDoodles.length>1?'Added to the drawing queue.':'Let’s draw it.'}`);
  });
  document.addEventListener('spectacle:transcript',event=>{
    const section=$('slide-host').querySelector('.slide[data-live="true"]:not(.exit-forward):not(.exit-back)');
    const text=String(event.detail?.text||'').trim();if(!section||!text)return;
    cancelAnimationFrame(drawFrame);section.querySelectorAll('.ink-writing').forEach(span=>span.replaceWith(...span.childNodes));section.querySelectorAll('.letter-ink').forEach(svg=>svg.remove());
    section.querySelector('.live-slide-hint')?.remove();
    const body=section.querySelector('.slide-body'),phrase=document.createElement('div');phrase.className='live-phrase';
    const heading=document.createElement('h2');heading.textContent=text.slice(0,500);phrase.append(heading);body.append(phrase);
    while(body.children.length>10)body.firstElementChild.remove();
    // Settle layout and glyph overlays before following the newest phrase.
    // Instant follow avoids competing smooth scrolls during continuous speech.
    followLiveWords(body);
    if(motion)animateDrawing(section,phrase);
  });
  const colorsButton=document.createElement('button');colorsButton.id='colors-button';colorsButton.textContent='◉ Colors & palette';$('deck-menu').insertBefore(colorsButton,$('server-deck-button'));colorsButton.addEventListener('click',()=>{closeDeckMenu();syncColorControls();openDialog('colors-dialog');});
  const quickColors=document.createElement('button');quickColors.className='colors-quick-button';quickColors.textContent='◉ Colors & palette';quickColors.addEventListener('click',()=>{syncColorControls();openDialog('colors-dialog');});document.querySelector('.render-strip').append(quickColors);
  $('base-palette').addEventListener('change',event=>{colorSettings.base=event.target.value;updateColors();});
  for(const field of ['background','accent']){
    $(`custom-${field}-enabled`).addEventListener('change',event=>{colorSettings[field]=event.target.checked?$(`custom-${field}`).value:null;updateColors();});
    $(`custom-${field}`).addEventListener('input',event=>{colorSettings[field]=event.target.value;updateColors();});
  }
  $('reset-colors').addEventListener('click',()=>{colorSettings={base:'slide',background:null,accent:null};updateColors();});
  $('server-deck-button').addEventListener('click',()=>{closeDeckMenu();localDeck=false;previousSignature='';index=-1;setPlaying(false);stopEffects();$('slide-host').replaceChildren();clearLocalAssets();$('deck-button').firstChild.textContent='The possibility deck ';$('deck-source-note').textContent='Add numbered .md files to /sides. Watch your ideas come alive.';$('refresh-button').textContent='↻ Refresh deck';document.querySelector('.folder-tag').childNodes[1].textContent=' /sides ';loadSlides(true);});
  document.addEventListener('click',event=>{if(!event.target.closest('.deck-menu-wrap'))closeDeckMenu();});
  $('present-button').addEventListener('click',fullscreen);$('motion-button').addEventListener('click',()=>{motion=!motion;updateMotion();if(index>=0)showSlide(index,1,true);toast(motion?'A little magic, switched on.':'Motion paused. Let the words do the talking.');});
  $('sound-button').addEventListener('click',()=>{sound=!sound;updateSound();if(sound)chime();toast(sound?'Sound on. A little harmony.':'Sound off.');});
  $('autoplay-button').addEventListener('click',()=>{setPlaying(!playing);toast(playing?'Autoplay on · a new slide every 12 seconds.':'Autoplay paused.');});$('refresh-button').addEventListener('click',()=>localDeck?pickFolder():loadSlides(true));
  $('effect-choices').addEventListener('click',event=>{const button=event.target.closest('[data-effect]');if(!button)return;atmosphere=button.dataset.effect;document.querySelectorAll('[data-effect]').forEach(el=>{const active=el===button;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));});if(motion){particleBurst=true;animateParticles();}toast(atmosphere==='wild'?'Sparks. Fire. Smoke. Confetti. Let’s go wild.':atmosphere==='garden'?'Welcome to the garden. Stay a little while.':`${atmosphere[0].toUpperCase()+atmosphere.slice(1)} atmosphere on.`);});
  document.querySelectorAll('.close-dialog').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}}));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')closeDeckMenu();
    if(event.ctrlKey||event.metaKey||event.altKey||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)||event.target.isContentEditable)return;
    if(document.querySelector('dialog[open]'))return;
    const key=event.key.toLowerCase();
    if(['arrowright','arrowleft',' ','home','end','o','f','p','r','?'].includes(key))event.preventDefault();
    if(key==='arrowright'||key===' ')showSlide(index+1);if(key==='arrowleft')showSlide(index-1,-1);if(key==='home')showSlide(0,-1);if(key==='end')showSlide(slides.length-1);if(key==='o')openDialog('overview-dialog');if(key==='f')fullscreen();if(key==='p'){setPlaying(!playing);toast(playing?'Autoplay on · 12 seconds per slide.':'Autoplay paused.');}if(key==='r')showSlide(index,1,true);if(key==='?')openDialog('help-dialog');
  });
  let touchX,touchY;$('stage').addEventListener('touchstart',event=>{touchX=event.changedTouches[0].clientX;touchY=event.changedTouches[0].clientY;},{passive:true});$('stage').addEventListener('touchend',event=>{const dx=event.changedTouches[0].clientX-touchX,dy=event.changedTouches[0].clientY-touchY;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)showSlide(index+(dx<0?1:-1),dx<0?1:-1);},{passive:true});
  window.addEventListener('hashchange',()=>{const n=Number(location.hash.slice(1))-1;if(Number.isInteger(n))showSlide(n,n>index?1:-1);});
  function followLiveWords(body){
    body.scrollTop=body.scrollHeight;
    requestAnimationFrame(()=>{if(body.isConnected){body.scrollTop=body.scrollHeight;requestAnimationFrame(()=>{if(body.isConnected)body.scrollTop=body.scrollHeight;});}});
  }
  function keepLiveWordsVisible(){const body=$('slide-host').querySelector('.live-slide .slide-body');if(body)followLiveWords(body);}
  new ResizeObserver(keepLiveWordsVisible).observe($('stage'));
  document.addEventListener('fullscreenchange',()=>{$('present-button').querySelector('span').textContent=document.fullscreenElement?'Exit fullscreen':'Present';requestAnimationFrame(keepLiveWordsVisible);});
  window.addEventListener('resize',()=>requestAnimationFrame(keepLiveWordsVisible));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopEffects();clearTimeout(playTimer);}else{if(playing)startPlayTimer();if(motion&&index>=0){scheduleDoodles();startLightning();idleTimer=setTimeout(()=>{$('stage').classList.add('idle');animateParticles();},3000);}loadSlides();}});
  let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if($('stage').classList.contains('idle')){cancelAnimationFrame(particleFrame);animateParticles();}},200);});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',event=>{motion=!event.matches;updateMotion();if(index>=0)showSlide(index,1,true);});
  updateMotion();loadSlides();setInterval(()=>{if(!document.hidden)loadSlides();},5000);
})();
