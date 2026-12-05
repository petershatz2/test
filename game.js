(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const overlay = document.querySelector('#overlay');
  const startButton = document.querySelector('#start-button');
  const scoreEls = [document.querySelector('#score-one'), document.querySelector('#score-two')];
  const keys = new Set();
  const targetScore = 7;
  const world = { w: 1000, h: 500, running: false, last: 0, serveTimer: 0, winner: -1, shake: 0 };
  const game = {
    paddles: [{ y: 0, h: 92, speed: 440 }, { y: 0, h: 92, speed: 440 }],
    ball: { x: 0, y: 0, vx: 0, vy: 0, r: 9 }, scores: [0, 0], particles: [], stars: []
  };
  let width = 0, height = 0, dpr = 1, scale = 1;

  for (let i = 0; i < 90; i++) game.stars.push({ x: Math.random(), y: Math.random(), a: .12 + Math.random() * .5, s: Math.random() < .15 ? 2 : 1 });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    scale = Math.min(width / world.w, height / world.h);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game.paddles.forEach(p => { if (!p.y) p.y = world.h / 2; });
    draw();
  }
  const sx = x => x * width / world.w;
  const sy = y => y * height / world.h;
  function poly(points, fill, stroke, line = 1) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line * scale; ctx.stroke(); }
  }
  function glow(x, y, radius, color, blur) {
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur * scale; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(sx(x), sy(y), radius * scale, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const grad = ctx.createLinearGradient(0, 0, 0, height); grad.addColorStop(0, '#10152a'); grad.addColorStop(.55, '#0a1022'); grad.addColorStop(1, '#080b18'); ctx.fillStyle = grad; ctx.fillRect(0, 0, width, height);
    // Distant polygonal sky and stars.
    poly([[0,0],[1000,0],[1000,190],[770,215],[550,195],[330,219],[0,185]], '#111a33');
    for (const s of game.stars) { ctx.globalAlpha = s.a; ctx.fillStyle = '#d4dcff'; ctx.fillRect(s.x * width, s.y * height * .43, s.s, s.s); } ctx.globalAlpha = 1;
    // Horizon silhouettes, deliberately chunky like a 90s console backdrop.
    const skyline = [[0,170],[30,170],[30,142],[57,142],[57,162],[86,162],[86,126],[116,126],[116,150],[151,150],[151,133],[177,133],[177,164],[213,164],[213,145],[245,145],[245,169],[278,169],[278,137],[316,137],[316,158],[355,158],[355,125],[389,125],[389,161],[430,161],[430,145],[465,145],[465,169],[508,169],[508,137],[541,137],[541,158],[581,158],[581,130],[612,130],[612,161],[653,161],[653,142],[687,142],[687,166],[724,166],[724,133],[757,133],[757,153],[795,153],[795,125],[829,125],[829,159],[868,159],[868,140],[899,140],[899,166],[934,166],[934,132],[963,132],[963,169],[1000,169],[1000,220],[0,220]];
    poly(skyline, '#151b32');
    for(let i=0;i<32;i++){ const x=20+(i*71)%950, y=145+(i*37)%55; ctx.fillStyle=i%3?'#536084':'#ff5caf';ctx.globalAlpha=.24;ctx.fillRect(sx(x),sy(y),Math.max(1,scale*2),Math.max(1,scale*2)); } ctx.globalAlpha=1;
    // Perspective arena with an extruded, faceted side wall.
    poly([[132,109],[868,109],[965,389],[35,389]], '#151a2d', '#555d82', 1.5);
    poly([[132,109],[868,109],[868,128],[132,128]], '#252c45');
    poly([[868,109],[965,389],[965,404],[868,128]], '#26223d');
    poly([[35,389],[965,389],[965,404],[35,404]], '#201d35');
    poly([[132,109],[35,389],[35,404],[132,128]], '#172139');
    poly([[153,132],[847,132],[932,369],[68,369]], '#0a1123', '#2b3a5c', 1);
    // Receding floor tiles.
    for (let i=0;i<=8;i++){const t=i/8;const y=132+t*t*237;ctx.beginPath();ctx.moveTo(sx(153-t*85),sy(y));ctx.lineTo(sx(847+t*85),sy(y));ctx.strokeStyle=i===8?'#435273':'#202b46';ctx.lineWidth=(i===8?1.5:1)*scale;ctx.stroke();}
    for (let i=0;i<=12;i++){const t=i/12;ctx.beginPath();ctx.moveTo(sx(153+(847-153)*t),sy(132));ctx.lineTo(sx(68+(932-68)*t),sy(369));ctx.strokeStyle='#1a2944';ctx.lineWidth=scale;ctx.stroke();}
    // Glowing sidelines and center stripe.
    ctx.save(); ctx.shadowColor='#68dfff'; ctx.shadowBlur=13*scale; ctx.strokeStyle='#54d8f5'; ctx.lineWidth=2*scale; ctx.beginPath();ctx.moveTo(sx(153),sy(132));ctx.lineTo(sx(68),sy(369));ctx.moveTo(sx(847),sy(132));ctx.lineTo(sx(932),sy(369));ctx.stroke();ctx.restore();
    ctx.setLineDash([7*scale,8*scale]);ctx.strokeStyle='#53617d';ctx.lineWidth=scale;ctx.beginPath();ctx.moveTo(sx(500),sy(132));ctx.lineTo(sx(500),sy(369));ctx.stroke();ctx.setLineDash([]);
    // Back wall light panels.
    poly([[132,109],[868,109],[847,132],[153,132]], '#11182b', '#49617e', 1);
    for(let i=0;i<12;i++){const x=160+i*61;ctx.fillStyle=i%2?'#233653':'#294765';ctx.globalAlpha=.8;ctx.fillRect(sx(x),sy(114),sx(25),sy(4));}ctx.globalAlpha=1;
    // Moving paddles with chunky extrusion and floor-shadow.
    const p1=game.paddles[0], p2=game.paddles[1];
    drawPaddle(107,p1.y,p1.h,'#5be9ff','#236b9a',false); drawPaddle(893,p2.y,p2.h,'#ff55ad','#8d326e',true);
    // Ball, shadow and pixel tail.
    const b=game.ball; const bx=sx(b.x), by=sy(b.y); const trailLen=8;
    for(let i=trailLen;i>0;i--){const f=i/trailLen;ctx.globalAlpha=.04+(1-f)*.19;ctx.fillStyle=b.vx<0?'#6bf0ff':'#ff63b2';ctx.fillRect(bx-b.vx/22*f*scale,by-b.vy/22*f*scale,Math.max(1,13*scale*(1-f*.75)),Math.max(1,13*scale*(1-f*.75)));}ctx.globalAlpha=1;
    glow(b.x,b.y,b.r,'#fff8da',28);ctx.fillStyle='#fffde8';ctx.fillRect(bx-b.r*scale/2,by-b.r*scale/2,b.r*scale,b.r*scale);
    // Sparks and point particles.
    game.particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.fillRect(sx(p.x),sy(p.y),Math.max(1,p.size*scale),Math.max(1,p.size*scale));});ctx.globalAlpha=1;
  }
  function drawPaddle(x,y,h,color,dark,right){
    const perspective=1-((y-132)/237)*.22, ph=h*perspective, pw=15*perspective, py=y-ph/2;
    const x2=right?x-pw:x; const thick=6*perspective;
    poly([[x2,py],[x2+pw,py],[x2+pw+thick,py-4*perspective],[x2+thick,py-4*perspective]],color);
    poly([[x2+pw,py],[x2+pw+thick,py-4*perspective],[x2+pw+thick,py+ph-4*perspective],[x2+pw,py+ph]],dark);
    ctx.save();ctx.shadowColor=color;ctx.shadowBlur=17*scale;ctx.fillStyle=color;ctx.fillRect(sx(x2),sy(py),sx(pw),sy(ph));ctx.restore();
    ctx.fillStyle='#fff';ctx.globalAlpha=.5;ctx.fillRect(sx(x2+3),sy(py+3),Math.max(1,2*scale),sy(ph-6));ctx.globalAlpha=1;
    glow(x,Math.min(369,y+ph/2+8),4,color,10);
  }
  function serve(direction= Math.random()<.5?-1:1){const b=game.ball;b.x=500;b.y=250;b.vx=direction*330;b.vy=(Math.random()*2-1)*170;world.serveTimer=.75;}
  function start(){ if(world.winner>=0){game.scores=[0,0];updateScore();world.winner=-1;} world.running=true;overlay.classList.add('hidden');serve();world.last=performance.now(); }
  function updateScore(){scoreEls.forEach((el,i)=>el.textContent=String(game.scores[i]).padStart(2,'0'));}
  function burst(x,y,color){for(let i=0;i<24;i++){const a=Math.random()*Math.PI*2,s=45+Math.random()*220;game.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.4+Math.random()*.7,max:.4+Math.random()*.7,size:2+Math.random()*5,color});}}
  function score(player){game.scores[player]++;updateScore();world.shake=8;burst(game.ball.x,game.ball.y,player?'#ff55ad':'#5be9ff');if(game.scores[player]>=targetScore){world.winner=player;world.running=false;overlay.querySelector('.eyebrow').innerHTML=`<span>◆</span> PLAYER 0${player+1} WINS`;
      overlay.querySelector('h1').innerHTML=player===0?'BLUE<br><em>SHIFT</em>':'HOT<br><em>PINK</em>';overlay.querySelector('.overlay-card p').textContent='THE RALLY IS YOURS.';startButton.innerHTML='<span>↻</span> PLAY AGAIN';overlay.classList.remove('hidden');return;}
    serve(player===0?1:-1);
  }
  function frame(now){const dt=Math.min((now-world.last)/1000,.033)||0;world.last=now;
    if(world.running){const [a,c]=game.paddles;const step=p=>p.speed*dt;
      if(keys.has('w'))a.y-=step(a);if(keys.has('s'))a.y+=step(a);if(keys.has('arrowup'))c.y-=step(c);if(keys.has('arrowdown'))c.y+=step(c);
      a.y=Math.max(153+a.h*.18,Math.min(348-a.h*.18,a.y));c.y=Math.max(153+c.h*.18,Math.min(348-c.h*.18,c.y));
      if(world.serveTimer>0)world.serveTimer-=dt;else {const b=game.ball, br=b.r/2;b.x+=b.vx*dt;b.y+=b.vy*dt;
        if(b.y-br<134||b.y+br>367){b.vy*=-1;b.y=Math.max(134+br,Math.min(367-br,b.y));burst(b.x,b.y,'#a4eaff');}
        if(b.vx<0&&b.x-br<120&&b.x>95&&Math.abs(b.y-a.y)<a.h*.52){b.x=120+br;b.vx=Math.min(680,Math.abs(b.vx)*1.055);b.vy+=(b.y-a.y)*3.7;burst(b.x,b.y,'#5be9ff');}
        if(b.vx>0&&b.x+br>880&&b.x<905&&Math.abs(b.y-c.y)<c.h*.52){b.x=880-br;b.vx=-Math.min(680,Math.abs(b.vx)*1.055);b.vy+=(b.y-c.y)*3.7;burst(b.x,b.y,'#ff55ad');}
        if(b.x<-20)score(1);if(b.x>1020)score(0);
      }
    }
    game.particles=game.particles.filter(p=>p.life>0);game.particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;p.vx*=.98;p.vy*=.98;});
    if(world.shake>0)world.shake=Math.max(0,world.shake-30*dt);
    draw();requestAnimationFrame(frame);
  }
  startButton.addEventListener('click',start);
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','w','s',' '].includes(k))e.preventDefault();keys.add(k);if((k===' '||k==='enter')&&!world.running)start();});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
  new ResizeObserver(resize).observe(canvas);resize();requestAnimationFrame(frame);
})();
