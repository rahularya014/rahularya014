'use strict';
(() => {
  const field = document.querySelector('#field');
  const canvas = document.querySelector('#cloud');
  const frost = document.querySelector('#snow');
  const ctx = frost.getContext('2d');
  const toggle = document.querySelector('#motion');
  const tilt = document.querySelector('#tilt');
  const hint = document.querySelector('#interaction-hint');
  const status = document.querySelector('#sensor-status');
  const query = media => window.matchMedia(media);
  const reduced = query('(prefers-reduced-motion: reduce)');
  const touch = query('(pointer: coarse)').matches;
  const canTilt = touch && window.isSecureContext && 'DeviceOrientationEvent' in window;
  let running = !reduced.matches;
  let visible = true, raf = 0, time = 0, previous = 0;
  let px = 0, py = 0, rx = 0, ry = 0, width = 0, height = 0, dpr = 1;
  let paintCloud = null;
  let tiltOn = false, sensorSeen = false, sensorTimer, baseline;
  const coordinates = [document.querySelector('#coordX'), document.querySelector('#coordY')];
  const flakes = Array.from({length:50}, (_, i) => ({
    x: ((i * .61803 + .07) % 1), y: ((i * .75488 + .13) % 1),
    speed: .015 + (i%7)*.0024, size: i%6 === 0 ? 3.4 + (i%4)*.6 : .45 + (i%4)*.2,
    phase: i*2.4
  }));
  function setHint() {
    hint.textContent = tiltOn && sensorSeen ? 'Tilt to steer the field' : touch ? 'Drag to interact' : 'Move cursor to interact';
  }
  function showMotion() {
    document.documentElement.dataset.motion = running ? 'on' : 'off';
    toggle.setAttribute('aria-pressed', String(running));
    document.querySelector('#motion-label').textContent = running ? 'Motion on' : 'Motion off';
  }
  function updatePointer(x,y) {
    px = Math.max(-1,Math.min(1,x));
    py = Math.max(-1,Math.min(1,y));
    coordinates[0].textContent = px.toFixed(2);
    coordinates[1].textContent = (-py).toFixed(2);
  }
  function pointer(event) {
    if (!running || tiltOn) return;
    const bounds = field.getBoundingClientRect();
    updatePointer((event.clientX-bounds.left)/bounds.width*2-1,(event.clientY-bounds.top)/bounds.height*2-1);
  }
  field.addEventListener('pointermove', pointer);
  field.addEventListener('pointerdown', pointer);
  field.addEventListener('pointerleave', () => { if (running && !tiltOn) updatePointer(0,0); });
  function drawSnow() {
    if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    // These elliptical traces share the sculpture's centre as it turns.
    const orbitRadius = Math.min(width * .445, height * .61);
    const orbitHeight = orbitRadius * .34;
    ctx.save();
    ctx.translate(width * .5 + rx * 5, height * .5 + ry * 3);
    ctx.rotate(-.36 + ry * .035);
    ctx.lineWidth = .8;
    ctx.strokeStyle = 'rgba(220,160,117,.26)';
    ctx.beginPath();
    ctx.ellipse(0,0,orbitRadius,orbitHeight,0,0,Math.PI*2);
    ctx.stroke();
    const angle = time * .136 + 2.72;
    const nodeX = Math.cos(angle) * orbitRadius;
    const nodeY = Math.sin(angle) * orbitHeight;
    const glow = ctx.createRadialGradient(nodeX,nodeY,0,nodeX,nodeY,9);
    glow.addColorStop(0,'rgba(255,162,102,.58)');
    glow.addColorStop(1,'rgba(255,125,68,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(nodeX-9,nodeY-9,18,18);
    ctx.fillStyle = '#ffd6a6';
    ctx.beginPath();
    ctx.arc(nodeX,nodeY,1.65,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
    flakes.forEach((flake,i) => {
      const x = (flake.x*width + Math.sin(time*.19+flake.phase)*6 + rx*(13+i%23) + width) % width;
      const y = ((flake.y+time*flake.speed)%1)*height + ry*4;
      ctx.fillStyle = i%4 === 0 ? '#ea9161' : '#d6d7cb';
      ctx.globalAlpha = .20 + (i%5)*.08;
      if (flake.size > 2) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = .75;
        ctx.beginPath();
        for(let arm=0;arm<6;arm++){
          const angle=arm*Math.PI/3 + flake.phase + time*.07;
          const dx=Math.cos(angle)*flake.size, dy=Math.sin(angle)*flake.size;
          ctx.moveTo(x,y); ctx.lineTo(x+dx,y+dy);
          const forkX=x+.57*dx, forkY=y+.57*dy;
          ctx.moveTo(forkX+.12*dx-.22*dy,forkY+.12*dy+.22*dx);
          ctx.lineTo(forkX,forkY);
          ctx.lineTo(forkX+.12*dx+.22*dy,forkY+.12*dy-.22*dx);
        }
        ctx.stroke();
      } else {
        ctx.fillRect(x,y,flake.size,flake.size);
      }
    });
    ctx.globalAlpha=1;
  }
  function draw() {
    drawSnow();
    if (paintCloud) paintCloud();
    else {
      field.style.setProperty('--ry', rx*10+'deg');
      field.style.setProperty('--rx', -ry*8+'deg');
    }
  }
  function frame(now) {
    raf = 0;
    if (!running || !visible || document.hidden) return;
    if (!previous || now - previous >= 1000/60 - 1) {
      const step = previous ? Math.min((now-previous)/1000,.07) : 0;
      previous = now;
      time += step;
      const follow = 1 - Math.exp(-6.5 * step);
      rx += (px-rx)*follow;
      ry += (py-ry)*follow;
      draw();
    }
    raf = requestAnimationFrame(frame);
  }
  function schedule() {
    if (raf) cancelAnimationFrame(raf);
    previous = 0;
    raf = running && visible && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  function resize() {
    width = field.clientWidth;
    height = field.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1,2);
    for(const layer of [frost,canvas]){
      layer.width = Math.max(1,Math.round(width*dpr));
      layer.height = Math.max(1,Math.round(height*dpr));
    }
    draw();
  }
  function stopSensor(message='') {
    clearTimeout(sensorTimer);
    window.removeEventListener('deviceorientation',sensorEvent);
    tiltOn = sensorSeen = false;
    baseline = null;
    tilt.textContent = 'Enable tilt';
    tilt.setAttribute('aria-pressed','false');
    updatePointer(0,0);
    status.textContent = message;
    setHint();
    if(message) hint.textContent=message;
  }
  function sensorEvent(event) {
    if (!tiltOn || typeof event.beta !== 'number' || typeof event.gamma !== 'number') return;
    clearTimeout(sensorTimer);
    if (!baseline) baseline = [event.gamma,event.beta];
    sensorSeen = true;
    const dx=(event.gamma-baseline[0])/25,dy=(event.beta-baseline[1])/25;
    const angle = (screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180;
    updatePointer(dx*Math.cos(angle)+dy*Math.sin(angle),dy*Math.cos(angle)-dx*Math.sin(angle));
    setHint();
  }
  tilt.hidden = !canTilt;
  tilt.addEventListener('click',async () => {
    if (tiltOn) { stopSensor(); return; }
    tilt.disabled=true;
    try {
      const api = window.DeviceOrientationEvent;
      if (typeof api.requestPermission === 'function' && await api.requestPermission() !== 'granted') {
        stopSensor('Tilt unavailable. Drag to interact.');return;
      }
      if (!running) setRunning(true);
      tiltOn=true; sensorSeen=false; baseline=null;
      tilt.setAttribute('aria-pressed','true'); tilt.textContent='Tilt on';
      window.addEventListener('deviceorientation',sensorEvent,{passive:true});
      hint.textContent='Listening for tilt…';
      sensorTimer=setTimeout(() => {if (!sensorSeen) stopSensor('Tilt unavailable. Drag to interact.');},3500);
    } catch { stopSensor('Tilt unavailable. Drag to interact.'); }
    finally { tilt.disabled=false; }
  });
  function setRunning(on) {
    running = on;
    if (!on && tiltOn) stopSensor();
    showMotion();
    schedule();
  }
  toggle.addEventListener('click',() => setRunning(!running));
  reduced.addEventListener?.('change',e => setRunning(!e.matches));
  document.addEventListener('visibilitychange',schedule);
  new IntersectionObserver(entries => { visible=entries[0].isIntersecting;schedule(); }).observe(field);
  new ResizeObserver(resize).observe(field);
  const vertex = `
    attribute vec3 pos; attribute vec4 shade;
    uniform vec2 frameSize; uniform vec2 drift; uniform float zoom; uniform float clock; uniform float pixel;
    varying vec3 color;
    void main(){
      vec3 p=pos*.0001;
      float a=drift.x*.22+.055*sin(clock*.22);
      float b=drift.y*.16+.035*sin(clock*.18);
      p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
      p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;
      float lens=5.8/(5.8-p.z*.32);
      gl_Position=vec4(p.xy*lens*zoom*2.0/frameSize,-p.z*.23,1.0);
      gl_PointSize=clamp((shade.w*255.0/110.0)*pixel*zoom*.0133*lens,.78,5.8);
      float sheen=.5+.5*cos(p.x*1.8-p.y*1.25+drift.x*.7-clock*.24);
      color=shade.rgb*(.98+.14*pow(sheen,5.0));
    }`;
  const fragment = `
    precision mediump float;
    varying vec3 color;
    void main(){
      float r=length(gl_PointCoord-vec2(.5));
      if(r>.5) discard;
      gl_FragColor=vec4(color,1.0-smoothstep(.22,.51,r));
    }`;
  async function initCloud() {
    field.classList.add('static-shift');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'low-power'});
    if (!gl) return;
    function shader(type,src) {
      const s=gl.createShader(type);
      gl.shaderSource(s,src);gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error('Field shader unavailable');
      return s;
    }
    const response=await fetch('assets/field.bin');
    if (!response.ok) return;
    const data=await response.arrayBuffer();
    if (data.byteLength%10!==0 || data.byteLength===0) return;
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'pos'),shade=gl.getAttribLocation(program,'shade');
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.SHORT,false,10,0);
    gl.enableVertexAttribArray(shade);gl.vertexAttribPointer(shade,4,gl.UNSIGNED_BYTE,true,10,6);
    const uniforms=Object.fromEntries(['frameSize','drift','zoom','clock','pixel'].map(key=>[key,gl.getUniformLocation(program,key)]));
    gl.clearColor(0,0,0,0);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    paintCloud=() => {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniforms.frameSize,width,height);
      gl.uniform2f(uniforms.drift,rx,ry);
      gl.uniform1f(uniforms.clock,time);gl.uniform1f(uniforms.pixel,dpr);
      gl.uniform1f(uniforms.zoom,Math.min(width/5.18,(height-46)/3.80));
      gl.drawArrays(gl.POINTS,0,data.byteLength/10);
    };
    paintCloud();
    field.classList.add('live');
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();paintCloud=null;field.classList.remove('live');
    },{once:true});
  }
  setHint();showMotion();resize();schedule();
  initCloud().catch(()=>field.classList.remove('live'));
})();
