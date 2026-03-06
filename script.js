/* ============================================================
   TUG OF WAR — MATH GAME  |  script.js  — FINAL PRODUCTION
   All features: Canvas rope, sounds, i18n, pause/resume,
   winner overlay (FIXED fullscreen), confetti
   ============================================================ */
   'use strict';

   /* ============================================================
      SOUND MANAGER
      ============================================================ */
   class SoundManager {
     constructor() {
       this.ctx = null;
       try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(_) {}
     }
     _r() { if (this.ctx?.state === 'suspended') this.ctx.resume().catch(()=>{}); }
     _t(freq, dur, type='sine', vol=0.38, t=0) {
       if (!this.ctx) return;
       this._r();
       const o=this.ctx.createOscillator(), g=this.ctx.createGain();
       o.connect(g); g.connect(this.ctx.destination);
       o.type = type;
       const now = this.ctx.currentTime + t;
       o.frequency.setValueAtTime(freq, now);
       g.gain.setValueAtTime(0, now);
       g.gain.linearRampToValueAtTime(vol, now+.012);
       g.gain.exponentialRampToValueAtTime(.001, now+dur);
       o.start(now); o.stop(now+dur+.05);
     }
     correct() { [523,659,784,1047].forEach((f,i)=>this._t(f,.18,'sine',.34,i*.1)); }
     wrong()   { this._t(280,.15,'sawtooth',.32,0); this._t(190,.28,'sawtooth',.3,.16); }
     win()     { const n=[523,523,523,415,523,659,698],d=[.12,.12,.12,.09,.15,.3,.45]; let t=0; n.forEach((f,i)=>{this._t(f,d[i],'sine',.4,t);t+=d[i]+.03;}); }
     tick3()   { [0,.18,.36].forEach(t=>this._t(660,.12,'sine',.38,t)); }
     tick2()   { [0,.22].forEach(t=>this._t(550,.14,'sine',.38,t)); }
     tick1()   { this._t(440,.28,'sine',.4,0); }
     go()      { this._t(784,.1,'sine',.44,0); this._t(1047,.32,'sine',.44,.12); }
     pause()   { this._t(330,.2,'sine',.3,0); this._t(277,.3,'sine',.25,.22); }
     resume()  { this._t(440,.15,'sine',.35,0); this._t(550,.15,'sine',.35,.15); this._t(660,.25,'sine',.38,.3); }
   }
   
   /* ============================================================
      CANVAS ROPE RENDERER
      ============================================================ */
   class RopeRenderer {
     constructor(canvas) {
       this.cv  = canvas;
       this.cx  = canvas.getContext('2d');
       this.pos = 0;
       this.tgt = 0;
       this.t   = 0;
       this.raf = null;
       this.active = false;
       this._onResize = () => this._resize();
       window.addEventListener('resize', this._onResize);
       this._resize();
     }
   
     _resize() {
       const p = this.cv.parentElement;
       this.cv.width  = p.clientWidth  || 600;
       this.cv.height = p.clientHeight || 220;
       this._draw();
     }
   
     start()  { this.active = true;  this._loop(); }
     stop()   { this.active = false; if(this.raf){ cancelAnimationFrame(this.raf); this.raf=null; } }
     destroy(){ this.stop(); window.removeEventListener('resize', this._onResize); }
   
     setTarget(v) { this.tgt = Math.max(-290, Math.min(290, v)); }
   
     _loop() {
       if (!this.active) return;
       this.pos += (this.tgt - this.pos) * 0.1;
       this.t   += 0.04;
       this._draw();
       this.raf = requestAnimationFrame(()=>this._loop());
     }
   
     _draw() {
       const cv=this.cv, cx=this.cx;
       const W=cv.width, H=cv.height;
       cx.clearRect(0,0,W,H);
       const groundY = H*0.68, ropeY = H*0.40;
       const maxPx   = W*0.26;
       const shift   = (this.pos/290)*maxPx;
       this._sky(cx,W,H,groundY);
       this._clouds(cx,W,H);
       this._ground(cx,W,H,groundY);
       this._mudpit(cx,W,groundY);
       this._centerLine(cx,W,H);
       this._rope(cx,W,ropeY,shift);
       this._team(cx,W,H,groundY,ropeY,'blue',shift);
       this._team(cx,W,H,groundY,ropeY,'red', shift);
       this._flag(cx,W/2+shift*0.5,ropeY-20);
     }
   
     _sky(cx,W,H,groundY) {
       const g=cx.createLinearGradient(0,0,0,groundY);
       g.addColorStop(0,'#64b5f6'); g.addColorStop(1,'#bbdefb');
       cx.fillStyle=g; cx.fillRect(0,0,W,groundY);
     }
   
     _clouds(cx,W,H) {
       const clouds=[{x:W*.12,y:H*.08,r:18},{x:W*.28,y:H*.05,r:14},{x:W*.72,y:H*.07,r:20},{x:W*.88,y:H*.04,r:15}];
       cx.fillStyle='rgba(255,255,255,0.82)';
       clouds.forEach(c=>{
         const ox=Math.sin(this.t*0.15+c.x)*4;
         cx.beginPath();
         cx.arc(c.x+ox,c.y,c.r,0,Math.PI*2);
         cx.arc(c.x+ox+c.r*.7,c.y-c.r*.3,c.r*.7,0,Math.PI*2);
         cx.arc(c.x+ox-c.r*.6,c.y-c.r*.2,c.r*.6,0,Math.PI*2);
         cx.fill();
       });
     }
   
     _ground(cx,W,H,groundY) {
       const g=cx.createLinearGradient(0,groundY,0,H);
       g.addColorStop(0,'#66bb6a'); g.addColorStop(.5,'#43a047'); g.addColorStop(1,'#2e7d32');
       cx.fillStyle=g;
       cx.beginPath(); cx.moveTo(0,groundY);
       for(let x=0;x<=W;x+=16){ cx.lineTo(x,Math.sin(x*.025+this.t*.2)*2.5+groundY); }
       cx.lineTo(W,H); cx.lineTo(0,H); cx.closePath(); cx.fill();
       cx.lineWidth=1.4;
       for(let x=8;x<W;x+=15){
         const sw=Math.sin(x*.18+this.t*.6)*2;
         cx.strokeStyle=`rgba(27,94,32,${.4+Math.random()*.3})`;
         cx.beginPath(); cx.moveTo(x,groundY); cx.quadraticCurveTo(x+sw-3,groundY-7,x+sw-2,groundY-10); cx.stroke();
         cx.beginPath(); cx.moveTo(x+5,groundY); cx.quadraticCurveTo(x+5+sw+3,groundY-6,x+5+sw+2,groundY-9); cx.stroke();
       }
     }
   
     _mudpit(cx,W,groundY) {
       const mw=W*.13,mh=14; cx.save();
       cx.globalAlpha=.55; cx.fillStyle='#6d4c41';
       cx.beginPath(); cx.ellipse(W/2,groundY,mw/2,mh/2,0,0,Math.PI*2); cx.fill();
       cx.globalAlpha=.25; cx.fillStyle='#a1887f';
       cx.beginPath(); cx.ellipse(W/2-mw*.08,groundY-2,mw*.18,3,-.3,0,Math.PI*2); cx.fill();
       cx.globalAlpha=.7; cx.fillStyle='#fff8e1';
       cx.font=`bold ${Math.max(8,W*.018)}px Nunito,sans-serif`;
       cx.textAlign='center'; cx.fillText('MUD',W/2,groundY+4); cx.restore();
     }
   
     _centerLine(cx,W,H) {
       cx.save(); cx.setLineDash([7,6]);
       cx.strokeStyle='rgba(25,25,112,.22)'; cx.lineWidth=1.5;
       cx.beginPath(); cx.moveTo(W/2,0); cx.lineTo(W/2,H); cx.stroke();
       cx.setLineDash([]); cx.restore();
     }
   
     _rope(cx,W,ropeY,shift) {
       const x1=W*.16+shift*.32, x2=W*.84+shift*.32;
       const mid=(x1+x2)/2;
       const sag=5+Math.abs(shift)/(W*.26)*8+Math.sin(this.t)*1.2;
       cx.save();
       cx.strokeStyle='rgba(0,0,0,.15)'; cx.lineWidth=10; cx.lineCap='round';
       cx.beginPath(); cx.moveTo(x1,ropeY+3); cx.quadraticCurveTo(mid,ropeY+sag+3,x2,ropeY+3); cx.stroke();
       cx.strokeStyle='#5d4037'; cx.lineWidth=9;
       cx.beginPath(); cx.moveTo(x1,ropeY); cx.quadraticCurveTo(mid,ropeY+sag,x2,ropeY); cx.stroke();
       cx.strokeStyle='#8d6e63'; cx.lineWidth=4;
       cx.beginPath(); cx.moveTo(x1,ropeY-1); cx.quadraticCurveTo(mid,ropeY+sag-1,x2,ropeY-1); cx.stroke();
       cx.strokeStyle='#ffcc02'; cx.lineWidth=2.5;
       cx.setLineDash([14,18]); cx.lineDashOffset=-this.t*5;
       cx.beginPath(); cx.moveTo(x1,ropeY); cx.quadraticCurveTo(mid,ropeY+sag,x2,ropeY); cx.stroke();
       cx.setLineDash([]);
       for(let i=1;i<5;i++){
         const tt=i/5;
         const kx=x1+(x2-x1)*tt;
         const ky=ropeY+4*tt*(1-tt)*sag+Math.sin(this.t*1.5+i)*1;
         cx.fillStyle='#4e342e'; cx.beginPath(); cx.ellipse(kx,ky,5,3.5,-.1,0,Math.PI*2); cx.fill();
       }
       cx.restore();
     }
   
     _flag(cx,x,y) {
       cx.save();
       cx.strokeStyle='#37474f'; cx.lineWidth=2.5; cx.lineCap='round';
       cx.beginPath(); cx.moveTo(x,y); cx.lineTo(x,y+32); cx.stroke();
       const wave=Math.sin(this.t*2.2)*4;
       cx.fillStyle='#ffb300'; cx.strokeStyle='#e65100'; cx.lineWidth=1;
       cx.beginPath();
       cx.moveTo(x,y); cx.lineTo(x+20+wave,y+7); cx.quadraticCurveTo(x+16+wave,y+11,x,y+14);
       cx.closePath(); cx.fill(); cx.stroke();
       cx.fillStyle='#e53935'; cx.globalAlpha=.6;
       cx.beginPath(); cx.moveTo(x,y+5); cx.lineTo(x+20+wave,y+9); cx.lineTo(x+20+wave,y+12); cx.lineTo(x,y+9);
       cx.closePath(); cx.fill(); cx.restore();
     }
   
     _team(cx,W,H,groundY,ropeY,color,shift) {
       const isBlue=color==='blue';
       const baseX=isBlue?W*.09+shift*.28:W*.91+shift*.28;
       const dir=isBlue?1:-1;
       const pulling=isBlue?(shift<-5):(shift>5);
       const leanA=pulling?dir*.22:dir*.06;
       const bodyC=isBlue?'#1565c0':'#c62828';
       const bodyC2=isBlue?'#0d47a1':'#b71c1c';
       const helmC=isBlue?'#0d47a1':'#b71c1c';
       const skin='#ffe0b2', spacing=W*.07;
       [-spacing,0,spacing].forEach((dx,idx)=>{
         const cx2=baseX+dx*dir, cy=groundY;
         const legSw=Math.sin(this.t*2.8+(idx*.9))*(pulling?4:1.5);
         const armSw=Math.sin(this.t*2.8+(idx*.9)+Math.PI)*(pulling?3:1);
         const breathe=Math.sin(this.t*1.5+idx)*.5;
         cx.save(); cx.translate(cx2,cy); cx.rotate(leanA+breathe*.01);
         cx.fillStyle='rgba(0,0,0,.1)';
         cx.beginPath(); cx.ellipse(0,2,9,3.5,0,0,Math.PI*2); cx.fill();
         cx.strokeStyle=bodyC2; cx.lineWidth=4.5; cx.lineCap='round';
         cx.beginPath(); cx.moveTo(-2,-12); cx.lineTo(-7+legSw,0); cx.stroke();
         cx.beginPath(); cx.moveTo(2,-12);  cx.lineTo(7-legSw,0);  cx.stroke();
         cx.fillStyle='#212121';
         [[-7+legSw,0],[7-legSw,0]].forEach(([sx,sy])=>{
           cx.beginPath(); cx.ellipse(sx+dir*2,sy+1,5,3,0,0,Math.PI*2); cx.fill();
         });
         cx.fillStyle=bodyC;
         cx.beginPath(); cx.roundRect(-6.5,-32,13,20,4); cx.fill();
         cx.fillStyle='rgba(255,255,255,.7)';
         cx.font=`bold ${Math.max(6,W*.012)}px Fredoka One,Nunito,sans-serif`;
         cx.textAlign='center'; cx.fillText(idx+1,0,-22);
         cx.strokeStyle=bodyC; cx.lineWidth=4; cx.lineCap='round';
         cx.beginPath(); cx.moveTo(dir*5,-27);  cx.lineTo(dir*14+armSw,-22); cx.stroke();
         cx.beginPath(); cx.moveTo(-dir*4,-27); cx.lineTo(-dir*11+armSw,-23); cx.stroke();
         cx.fillStyle=skin;
         cx.beginPath(); cx.arc(0,-38+breathe,8.5,0,Math.PI*2); cx.fill();
         cx.strokeStyle='#ffccbc'; cx.lineWidth=1; cx.stroke();
         cx.fillStyle=helmC;
         cx.beginPath(); cx.arc(0,-42+breathe,8.5,Math.PI,0); cx.fill();
         cx.fillRect(-9,-43+breathe,18,5);
         cx.fillStyle='#4e342e';
         cx.beginPath(); cx.arc(dir*2.5,-38+breathe,1.8,0,Math.PI*2); cx.fill();
         if(pulling){
           cx.strokeStyle='#e53935'; cx.lineWidth=1.2;
           cx.beginPath(); cx.arc(0,-35+breathe,3,.1,Math.PI-.1); cx.stroke();
         } else {
           cx.strokeStyle='#4e342e'; cx.lineWidth=1.2;
           cx.beginPath(); cx.arc(0,-37+breathe,3,0,Math.PI); cx.stroke();
         }
         if(pulling && Math.sin(this.t+idx)>0.4){
           cx.fillStyle='rgba(100,181,246,.85)';
           cx.beginPath(); cx.arc(-dir*12,-40+breathe,2.5,0,Math.PI*2); cx.fill();
         }
         cx.restore();
       });
       const labelX=isBlue?W*.09+shift*.15:W*.91+shift*.15;
       cx.save();
       cx.font=`bold ${Math.max(9,W*.016)}px Fredoka One,Nunito,sans-serif`;
       cx.textAlign='center'; cx.fillStyle=isBlue?'#1565c0':'#c62828'; cx.globalAlpha=.9;
       cx.fillText(isBlue?'🔵 BLUE':'RED 🔴',labelX,groundY-H*.30); cx.restore();
     }
   
     flashGreen() { this._flash('rgba(76,175,80,0.38)'); }
     flashRed()   { this._flash('rgba(229,57,53,0.32)'); }
     _flash(color) {
       let a=1;
       const step=()=>{
         a-=.07; if(a<=0) return;
         this.cx.save(); this.cx.globalAlpha=a;
         this.cx.fillStyle=color;
         this.cx.fillRect(0,0,this.cv.width,this.cv.height);
         this.cx.restore(); requestAnimationFrame(step);
       };
       step();
     }
   
     winBurst(side) {
       const W=this.cv.width,H=this.cv.height;
       const ox=side==='left'?W*.12:W*.88, oy=H*.4;
       const colors=['#ffb300','#ef5350','#66bb6a','#42a5f5','#ab47bc'];
       const pts=Array.from({length:36},()=>({
         x:ox,y:oy,vx:(Math.random()-.5)*10,vy:(Math.random()-1.6)*7,
         r:Math.random()*5+2,c:colors[~~(Math.random()*colors.length)],life:1
       }));
       const cx=this.cx;
       const burst=()=>{
         pts.forEach(p=>{ p.x+=p.vx; p.y+=p.vy; p.vy+=.35; p.life-=.022; if(p.life<=0)return;
           cx.save(); cx.globalAlpha=p.life; cx.fillStyle=p.c;
           cx.beginPath(); cx.arc(p.x,p.y,p.r,0,Math.PI*2); cx.fill(); cx.restore(); });
         if(pts.some(p=>p.life>0)) requestAnimationFrame(burst);
       };
       burst();
     }
   
     drawPauseOverlay(lang) {
       const cx=this.cx,cv=this.cv,W=cv.width,H=cv.height;
       cx.save();
       cx.fillStyle='rgba(10,20,50,0.62)'; cx.fillRect(0,0,W,H);
       cx.fillStyle='rgba(255,255,255,0.92)';
       cx.font=`bold ${Math.max(28,W*.06)}px Fredoka One,Nunito,sans-serif`;
       cx.textAlign='center'; cx.textBaseline='middle';
       cx.fillText('⏸ PAUSED',W/2,H/2);
       cx.font=`${Math.max(13,W*.025)}px Nunito,sans-serif`;
       cx.fillStyle='rgba(255,255,255,0.65)';
       const t=LANG[lang||'en'];
       cx.fillText(`Press ▶ to ${t?.resumeBtnText||'RESUME'}`,W/2,H/2+Math.max(30,W*.055));
       cx.restore();
     }
   }
   
   /* ============================================================
      TRANSLATIONS
      ============================================================ */
   const LANG = {
     hi:{
       pageTitle:'रस्साकशी: गणित का खेल',gameTitle:'रस्साकशी: गणित का खेल',
       modalTitle:'अपनी टीम तैयार करें',stepOperations:'संक्रियाएं',
       stepDifficulty:'कठिनाई',stepTeams:'टीमें',operationLabel:'संक्रियाएं',
       operationHint:'एक या अधिक संक्रियाएं चुनें',
       opAddText:'जोड़',opSubText:'घटाव',opMulText:'गुणा',opDivText:'भाग',
       backBtnText:'पीछे',nextBtnText:'आगे',difficultyLabel:'कठिनाई स्तर',
       easyText:'आसान',mediumText:'मध्यम',hardText:'कठिन',
       team1Label:'टीम 1 (नीला)',team2Label:'टीम 2 (लाल)',teamPlaceholder:'टीम का नाम',
       startBtnText:'खेल शुरू करें',homeBtnText:'होम',
       leftTeamDefault:'टीम 1',rightTeamDefault:'टीम 2',
       winnerMessage:'⚡ विजेता! ⚡',correctAnswersLabel:'सही जवाब',timeLabel:'समय',
       playAgainText:'फिर से खेलें',authorText:'डेवलपर:',devMsg:'डेवलपर टूल्स बंद!',
       pauseBtnText:'रुकें',resumeBtnText:'जारी रखें',
       cd:{3:'३',2:'२',1:'१',go:'शुरू!'}
     },
     en:{
       pageTitle:'Tug of War: Math Game',gameTitle:'TUG OF WAR: MATH GAME',
       modalTitle:'PREPARE YOUR TEAMS',stepOperations:'Operations',
       stepDifficulty:'Difficulty',stepTeams:'Teams',operationLabel:'Operations',
       operationHint:'Select one or more operations',
       opAddText:'Addition',opSubText:'Subtraction',opMulText:'Multiplication',opDivText:'Division',
       backBtnText:'BACK',nextBtnText:'NEXT',difficultyLabel:'Difficulty Level',
       easyText:'Easy',mediumText:'Medium',hardText:'Hard',
       team1Label:'TEAM 1 (BLUE)',team2Label:'TEAM 2 (RED)',teamPlaceholder:'Team name',
       startBtnText:'START GAME',homeBtnText:'HOME',
       leftTeamDefault:'Team 1',rightTeamDefault:'Team 2',
       winnerMessage:'⚡ WINNER! ⚡',correctAnswersLabel:'CORRECT ANSWERS',timeLabel:'TIME',
       playAgainText:'PLAY AGAIN',authorText:'Developer:',devMsg:'Dev tools detected!',
       pauseBtnText:'PAUSE',resumeBtnText:'RESUME',
       cd:{3:'3',2:'2',1:'1',go:'GO!'}
     },
     mr:{
       pageTitle:'दोरयुद्ध: गणित खेळ',gameTitle:'दोरयुद्ध: गणित खेळ',
       modalTitle:'तुमचे संघ तयार करा',stepOperations:'क्रिया',
       stepDifficulty:'कठीणता',stepTeams:'संघ',operationLabel:'क्रिया',
       operationHint:'एक किंवा अधिक क्रिया निवडा',
       opAddText:'बेरीज',opSubText:'वजाबाकी',opMulText:'गुणाकार',opDivText:'भागाकार',
       backBtnText:'मागे',nextBtnText:'पुढे',difficultyLabel:'कठीणता पातळी',
       easyText:'सोपे',mediumText:'मध्यम',hardText:'कठीण',
       team1Label:'संघ १ (निळा)',team2Label:'संघ २ (लाल)',teamPlaceholder:'संघाचे नाव',
       startBtnText:'खेळ सुरू करा',homeBtnText:'मुख्यपृष्ठ',
       leftTeamDefault:'संघ १',rightTeamDefault:'संघ २',
       winnerMessage:'⚡ विजेता! ⚡',correctAnswersLabel:'बरोबर उत्तरे',timeLabel:'वेळ',
       playAgainText:'पुन्हा खेळा',authorText:'विकासक:',devMsg:'डेव्हलपर टूल्स बंद!',
       pauseBtnText:'थांबा',resumeBtnText:'सुरू ठेवा',
       cd:{3:'३',2:'२',1:'१',go:'सुरू!'}
     }
   };
   
   /* ============================================================
      I18N
      ============================================================ */
   class I18n {
     constructor(){
       this.lang = localStorage.getItem('tugLang') || 'en';
       this._setup();
       this.apply(this.lang);
     }
     _setup(){
       this.btns   = [...document.querySelectorAll('.lang-btn')];
       this.toggle = document.getElementById('langToggle');
       this.flag   = document.getElementById('langToggleFlag');
       this.code   = document.getElementById('langToggleText');
       this.sel    = document.getElementById('languageSelector');
       this.btns.forEach(b=>b.addEventListener('click',()=>{ this.apply(b.dataset.lang); this._close(); }));
       this.toggle?.addEventListener('click',e=>{ e.stopPropagation(); this.sel.classList.toggle('open'); });
       document.addEventListener('click',()=>this._close());
       document.addEventListener('keydown',e=>{ if(e.key==='Escape') this._close(); });
     }
     _close(){ this.sel?.classList.remove('open'); }
     apply(lang){
       if(!LANG[lang]) return;
       this.lang = lang;
       localStorage.setItem('tugLang', lang);
       document.documentElement.lang = lang;
       this.btns.forEach(b=>b.classList.toggle('active', b.dataset.lang===lang));
       const btn = this.btns.find(b=>b.dataset.lang===lang);
       if(btn){ this.code.textContent=btn.dataset.short; this.flag.src=btn.querySelector('img').src; }
       this._tr();
       document.dispatchEvent(new CustomEvent('langChanged', {detail:{lang}}));
     }
     _tr(){
       const t = LANG[this.lang];
       document.title = t.pageTitle;
       const s  = (id,v,up=false)=>{ const e=document.getElementById(id); if(e&&v!=null) e.textContent=up?String(v).toUpperCase():String(v); };
       const ph = (id,v)=>{ const e=document.getElementById(id); if(e) e.placeholder=v; };
       s('gameTitle',t.gameTitle,true); s('modalTitle',t.modalTitle);
       s('stepOperations',t.stepOperations); s('stepDifficulty',t.stepDifficulty); s('stepTeams',t.stepTeams);
       s('operationLabel',t.operationLabel); s('operationHint',t.operationHint);
       s('opAddText',t.opAddText); s('opSubText',t.opSubText); s('opMulText',t.opMulText); s('opDivText',t.opDivText);
       s('backBtnText',t.backBtnText,true); s('nextBtnText',t.nextBtnText,true);
       s('difficultyLabel',t.difficultyLabel);
       s('easyText',t.easyText); s('mediumText',t.mediumText); s('hardText',t.hardText);
       s('team1Label',t.team1Label); s('team2Label',t.team2Label);
       s('startBtnText',t.startBtnText,true); s('homeBtnText',t.homeBtnText,true);
       s('winnerMessage',t.winnerMessage);
       s('correctAnswersLabel',t.correctAnswersLabel); s('timeLabel',t.timeLabel);
       s('playAgainText',t.playAgainText,true); s('authorText',t.authorText);
       ph('teamLeftName',t.teamPlaceholder); ph('teamRightName',t.teamPlaceholder);
     }
     t(k)  { return LANG[this.lang]?.[k] ?? k; }
     cd(n) { return LANG[this.lang]?.cd?.[n] ?? String(n); }
   }
   
   /* ============================================================
      GAME
      ============================================================ */
   class TugOfWarGame {
     constructor(){
       this.cfg = {
         step:50, winLimit:290, winByScore:10,
         wrongFactor:1/3, maxInput:6, cdFrom:3
       };
       this.st = {
         pos:0, active:false, paused:false, diff:'easy',
         ops:new Set(['+']), step:0,
         lName:'', rName:'',
         ans:{left:0,right:0}, scores:{left:0,right:0},
         locks:{left:false,right:false},
         t0:null, elapsed:0, pausedAt:0,
         zoom:this._loadZoom(), zoomMin:55, zoomMax:150,
         devtools:false
       };
       this.el     = {};
       this.ticker = null;
       this.snd    = new SoundManager();
       this.rope   = null;
       this.pauseBtn = null;
     }
   
     /* ── INIT ── */
     init(){
       this._cache();
       this._injectPauseBtn();
       this._events();
       this._security();
       this._initZoom();
       this._showStep(0);
       this._syncScores();
       this._setSides();
       this._fit();
       const canvas = document.getElementById('ropeCanvas');
       if(canvas) this.rope = new RopeRenderer(canvas);
     }
   
     /* ── INJECT PAUSE BUTTON (into timer-col in scoreboard) ── */
     _injectPauseBtn(){
       const col = document.querySelector('.timer-col');
       if(!col) return;
       const pb = document.createElement('button');
       pb.id        = 'pauseBtn';
       pb.type      = 'button';
       pb.className = 'pause-btn';
       pb.innerHTML = '<i class="fas fa-pause"></i><span>PAUSE</span>';
       pb.addEventListener('click', ()=>this._togglePause());
       col.appendChild(pb);
       this.pauseBtn = pb;
     }
   
     /* ── PAUSE / RESUME ── */
     _togglePause(){
       if(!this.st.active && !this.st.paused) return;
       this.st.paused ? this._resumeGame() : this._pauseGame();
     }
     _pauseGame(){
       this.st.paused  = true;
       this.st.active  = false;
       this.st.pausedAt = Date.now();
       if(this.ticker){ clearInterval(this.ticker); this.ticker=null; }
       if(this.rope){ this.rope.stop(); this.rope.drawPauseOverlay(window.i18n?.lang||'en'); }
       this._setSides(); this._updatePauseBtn(); this.snd.pause();
     }
     _resumeGame(){
       this.st.paused = false;
       this.st.active = true;
       // Adjust t0 so elapsed doesn't count paused duration
       const pausedMs = Date.now() - this.st.pausedAt;
       this.st.t0 = Date.now() - this.st.elapsed;
       this._startTicker();
       if(this.rope) this.rope.start();
       this._setSides(); this._updatePauseBtn(); this.snd.resume();
     }
     _updatePauseBtn(){
       if(!this.pauseBtn) return;
       const lang = window.i18n?.lang || 'en';
       const t    = LANG[lang];
       const isPaused = this.st.paused;
       this.pauseBtn.classList.toggle('paused', isPaused);
       const icon = isPaused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
       const txt  = isPaused ? (t?.resumeBtnText||'RESUME') : (t?.pauseBtnText||'PAUSE');
       this.pauseBtn.innerHTML = `${icon}<span>${txt}</span>`;
     }
   
     /* ── CACHE DOM ── */
     _cache(){
       const ids=[
         'startScreen','startGameBtn','countdown','homeBtn',
         'zoomOutBtn','zoomInBtn','zoomLabel','fullscreenBtn',
         'setupBackBtn','setupNextBtn',
         'teamLeftName','teamRightName',
         'leftTeamHeader','rightTeamHeader','leftTeamName','rightTeamName',
         'leftProblemText','rightProblemText','leftProblem','rightProblem',
         'leftInput','rightInput','leftScore','rightScore',
         'leftCorrectCount','rightCorrectCount',
         'winnerDisplay','winnerName','winnerCorrectAnswers',
         'winnerTime','winnerMessage','gameTimer',
         'gameStage','gameBoard','arenaBox','modalContent'
       ];
       this.el = {};
       ids.forEach(id=>{ const e=document.getElementById(id); if(e) this.el[id]=e; });
       this.el.gameShell = document.querySelector('.game-shell');
       this.el.stepEls   = [...document.querySelectorAll('.setup-step')];
       this.el.stepDots  = [...document.querySelectorAll('.stepper-item')];
       this.el.opBtns    = [...document.querySelectorAll('.operation-btn')];
     }
   
     /* ── STEPPER ── */
     _showStep(n){
       n = Math.max(0,Math.min(2,n)); this.st.step = n;
       this.el.stepEls.forEach(s=>s.classList.toggle('active',+s.dataset.step===n));
       this.el.stepDots.forEach(d=>{
         d.classList.toggle('active',+d.dataset.step===n);
         d.classList.toggle('done',  +d.dataset.step<n);
       });
       this.el.setupBackBtn.disabled = (n===0);
       const last = n===2;
       this.el.setupNextBtn.style.display = last?'none':'inline-flex';
       this.el.startGameBtn.style.display = last?'inline-flex':'none';
       this._navState();
     }
     _navState(){
       if(this.el.setupNextBtn)
         this.el.setupNextBtn.disabled = (this.st.step===0 && this.st.ops.size===0);
     }
     _toggleOp(e){
       const btn=e.currentTarget, op=btn.dataset.op; if(!op) return;
       btn.classList.toggle('active');
       btn.classList.contains('active') ? this.st.ops.add(op) : this.st.ops.delete(op);
       this._navState();
     }
     _selDiff(e){
       document.querySelectorAll('.difficulty-btn').forEach(b=>b.classList.remove('active'));
       e.currentTarget.classList.add('active');
       this.st.diff = e.currentTarget.dataset.level || 'easy';
     }
   
     /* ── START GAME ── */
     startGame(){
       if(!this.st.ops.size){
         this.st.ops.add('+');
         document.querySelector('.operation-btn[data-op="+"]')?.classList.add('active');
       }
       const i = window.i18n;
       this.st.lName = this.el.teamLeftName?.value.trim()  || i?.t('leftTeamDefault')  || 'Team 1';
       this.st.rName = this.el.teamRightName?.value.trim() || i?.t('rightTeamDefault') || 'Team 2';
       ['leftTeamHeader','leftTeamName'].forEach(id=>{  if(this.el[id]) this.el[id].textContent=this.st.lName; });
       ['rightTeamHeader','rightTeamName'].forEach(id=>{ if(this.el[id]) this.el[id].textContent=this.st.rName; });
       this.el.startScreen.style.display  = 'none';
       this.el.winnerDisplay.style.display = 'none';
       this._reset();
       this._countdown();
     }
   
     _reset(){
       this.st.pos=0; this.st.active=false; this.st.paused=false;
       this.st.scores={left:0,right:0}; this.st.ans={left:0,right:0};
       this.st.locks={left:false,right:false};
       this.st.t0=null; this.st.elapsed=0; this.st.pausedAt=0;
       if(this.el.leftInput)  this.el.leftInput.value='';
       if(this.el.rightInput) this.el.rightInput.value='';
       this._syncScores(); this._timerUI(true); this._setSides();
       if(this.ticker){ clearInterval(this.ticker); this.ticker=null; }
       // Remove existing confetti
       document.querySelectorAll('.confetti').forEach(c=>c.remove());
       if(this.rope){ this.rope.pos=0; this.rope.tgt=0; }
       // Hide pause button
       if(this.pauseBtn){ this.pauseBtn.classList.remove('visible','paused'); }
     }
   
     _countdown(){
       let n = this.cfg.cdFrom;
       const cd = this.el.countdown;
       if(cd){ cd.style.display='flex'; cd.classList.remove('go'); }
       const tick=()=>{
         if(!cd) return;
         if(n>0){
           cd.textContent = window.i18n?.cd(n)||n;
           if(n===3) this.snd.tick3();
           else if(n===2) this.snd.tick2();
           else this.snd.tick1();
           n--; setTimeout(tick,1000); return;
         }
         cd.textContent = window.i18n?.cd('go')||'GO!';
         cd.classList.add('go'); this.snd.go();
         setTimeout(()=>{
           cd.style.display='none';
           this.st.active=true; this.st.paused=false; this.st.t0=Date.now();
           this._setSides(); this._startTicker();
           this._genProblem('left'); this._genProblem('right');
           if(this.rope) this.rope.start();
           // Show pause button
           if(this.pauseBtn){ this.pauseBtn.classList.add('visible'); this._updatePauseBtn(); }
         }, 800);
       };
       tick();
     }
   
     _startTicker(){
       this.ticker = setInterval(()=>{
         if(this.st.active && this.st.t0){
           this.st.elapsed = Date.now() - this.st.t0;
           this._timerUI();
         }
       }, 100);
     }
     _timerUI(zero=false){
       const e = zero ? 0 : this.st.elapsed;
       const s=Math.floor(e/1000), m=Math.floor(s/60), r=s%60;
       if(this.el.gameTimer)
         this.el.gameTimer.textContent = `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
     }
   
     /* ── PROBLEM GENERATION ── */
     _range(){ return ({easy:{min:1,max:10},medium:{min:10,max:50},hard:{min:30,max:100}})[this.st.diff]||{min:1,max:10}; }
     _randOp(){ const a=[...this.st.ops]; return a[~~(Math.random()*a.length)]||'+'; }
     _rnd(a,b){ return ~~(Math.random()*(b-a+1))+a; }
   
     _genProblem(side){
       const {min,max}=this._range(), op=this._randOp();
       let a,b,ans,txt;
       if(op==='+'){  a=this._rnd(min,max); b=this._rnd(min,max); ans=a+b; txt=`${a} + ${b}`; }
       else if(op==='-'){ a=this._rnd(min,max); b=this._rnd(min,max); if(b>a)[a,b]=[b,a]; ans=a-b; txt=`${a} - ${b}`; }
       else if(op==='*'){ a=this._rnd(min,max); b=this._rnd(min,max); ans=a*b; txt=`${a} × ${b}`; }
       else { b=this._rnd(min,max); const q=this._rnd(1,Math.max(1,~~(max/b))); a=b*q; ans=q; txt=`${a} ÷ ${b}`; }
       this.st.ans[side] = ans;
       const el = this.el[`${side}ProblemText`];
       if(el) el.textContent = `${txt} = ?`;
       this._fitProblem(side);
     }
   
     /* ── INPUT ── */
     _key(side,val){
       if(!this.st.active||this.st.locks[side]||this.st.paused) return;
       const inp = this.el[`${side}Input`]; if(!inp) return;
       if(inp.value.length < this.cfg.maxInput) inp.value += val;
     }
     _clear(side){
       if(!this.st.active||this.st.locks[side]||this.st.paused) return;
       const inp = this.el[`${side}Input`]; if(inp) inp.value='';
     }
     _submit(side){
       if(!this.st.active||this.st.locks[side]||this.st.paused) return;
       const inp = this.el[`${side}Input`]; if(!inp) return;
       const raw  = inp.value.trim();
       const user = raw==='' ? NaN : parseInt(raw,10);
       const ok   = !isNaN(user) && user===this.st.ans[side];
       this.st.locks[side] = true; this._setSides();
       ok ? this._onCorrect(side,inp) : this._onWrong(side,inp);
     }
   
     _onCorrect(side,inp){
       inp.classList.add('correct'); this.snd.correct();
       if(this.rope) this.rope.flashGreen();
       this.st.scores[side]++;
       this.st.pos += side==='left' ? -this.cfg.step : this.cfg.step;
       this._syncScores();
       if(this.rope) this.rope.setTarget(this.st.pos);
       // Animate badge + count
       const badge = this.el[side==='left'?'leftScore':'rightScore'];
       if(badge){ badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
       const cnt = this.el[`${side}CorrectCount`];
       if(cnt){ cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); }
       setTimeout(()=>{
         inp.classList.remove('correct'); inp.value='';
         this.st.locks[side]=false; this._setSides();
         this._checkWin();
         if(this.st.active) this._genProblem(side);
       }, 400);
     }
   
     _onWrong(side,inp){
       inp.classList.add('incorrect','shake'); this.snd.wrong();
       if(this.rope) this.rope.flashRed();
       const back = this.cfg.step * this.cfg.wrongFactor;
       this.st.pos += side==='left' ? back : -back;
       if(this.rope) this.rope.setTarget(this.st.pos);
       setTimeout(()=>{
         inp.classList.remove('incorrect','shake'); inp.value='';
         this.st.locks[side]=false; this._setSides(); this._checkWin();
       }, 500);
     }
   
     _setSides(){
       ['left','right'].forEach(s=>{
         const on = this.st.active && !this.st.locks[s] && !this.st.paused;
         document.querySelectorAll(`.key-btn[data-side="${s}"]`).forEach(b=>b.disabled=!on);
         const inp = this.el[`${s}Input`];
         if(inp){ inp.disabled=!this.st.active||this.st.paused; inp.placeholder=this.st.active&&!this.st.paused?'0':'—'; }
       });
     }
   
     /* ── WIN CHECK ── */
     _syncScores(){
       ['left','right'].forEach(s=>{
         const v = String(this.st.scores[s]);
         if(this.el[`${s}Score`])        this.el[`${s}Score`].textContent = v;
         if(this.el[`${s}CorrectCount`]) this.el[`${s}CorrectCount`].textContent = v;
       });
     }
     _checkWin(){
       if(Math.abs(this.st.pos)>=this.cfg.winLimit ||
          this.st.scores.left>=this.cfg.winByScore ||
          this.st.scores.right>=this.cfg.winByScore) this._endGame();
     }
   
     /* ── END GAME ── */
     _endGame(){
       this.st.active=false; this.st.paused=false; this._setSides();
       if(this.ticker){ clearInterval(this.ticker); this.ticker=null; }
       if(this.pauseBtn){ this.pauseBtn.classList.remove('visible','paused'); }
   
       // Determine winner
       let ws;
       if(this.st.scores.left>=this.cfg.winByScore)        ws='left';
       else if(this.st.scores.right>=this.cfg.winByScore)  ws='right';
       else ws = this.st.pos<0 ? 'left' : 'right';
   
       const wName  = ws==='left' ? this.st.lName : this.st.rName;
       const wScore = this.st.scores[ws];
       const emoji  = ws==='left' ? '🔵' : '🔴';
   
       // Populate winner card
       if(this.el.winnerName)
         this.el.winnerName.innerHTML = `${emoji} ${wName} ${emoji}`;
       if(this.el.winnerCorrectAnswers)
         this.el.winnerCorrectAnswers.textContent = String(wScore);
       if(this.el.winnerTime)
         this.el.winnerTime.textContent = this.el.gameTimer?.textContent || '00:00';
       if(this.el.winnerMessage)
         this.el.winnerMessage.textContent = window.i18n?.t('winnerMessage') || '⚡ WINNER! ⚡';
   
       // Canvas burst + sound
       if(this.rope){ this.rope.stop(); this.rope.winBurst(ws); }
       this.snd.win();
   
       // Show winner overlay (FIXED fullscreen)
       setTimeout(()=>{
         if(this.el.winnerDisplay){
           this.el.winnerDisplay.style.display = 'flex';
           this.el.winnerDisplay.focus?.();
         }
         // Multiple confetti bursts
         this._confetti();
         setTimeout(()=>this._confetti(), 250);
         setTimeout(()=>this._confetti(), 500);
       }, 500);
     }
   
     /* ── CONFETTI (position:fixed, covers full viewport) ── */
     _confetti(){
       const cols = [
         '#1565c0','#c62828','#f9a825','#2e7d32',
         '#6a1b9a','#e91e63','#ffb300','#43a047',
         '#42a5f5','#ffa726','#ab47bc','#ef5350'
       ];
       const count = 55;
       for(let i=0;i<count;i++){
         setTimeout(()=>{
           const c = document.createElement('div');
           c.className = 'confetti';
           const size   = Math.random()*9+4;
           const shapes = ['2px','50%','50% 0 50% 0','0'];
           const br     = shapes[~~(Math.random()*shapes.length)];
           const left   = Math.random()*100;
           const dur    = (Math.random()*2+2.5).toFixed(2);
           const delay  = (Math.random()*.4).toFixed(2);
           c.style.cssText=`
             left:${left}%;top:-20px;
             width:${size}px;height:${size}px;
             background:${cols[~~(Math.random()*cols.length)]};
             border-radius:${br};
             animation-duration:${dur}s;
             animation-delay:${delay}s;
             opacity:${(Math.random()*.4+.6).toFixed(2)};
             transform:rotate(${~~(Math.random()*360)}deg);
           `;
           document.body.appendChild(c);       // ← appended to body, not arena
           setTimeout(()=>c.remove(), 5500);
         }, i*18);
       }
     }
   
     /* ── ZOOM ── */
     _loadZoom(){
       const v = parseInt(localStorage.getItem('tugZoom2')||'',10);
       return isFinite(v) ? Math.max(55,Math.min(150,v)) : 100;
     }
     _initZoom(){
       this.el.zoomOutBtn?.addEventListener('click',()=>this._zoom(-10));
       this.el.zoomInBtn?.addEventListener('click', ()=>this._zoom(10));
       this.el.zoomLabel?.addEventListener('dblclick',()=>this._setZoom(100));
       this.el.fullscreenBtn?.addEventListener('click',()=>this._fs());
       this._zoomUI(); this._fsIcon();
     }
     _zoom(d){ this._setZoom(this.st.zoom+d); }
     _setZoom(v){
       const n = Math.max(this.st.zoomMin, Math.min(this.st.zoomMax, v));
       if(n===this.st.zoom){ this._zoomUI(); return; }
       this.st.zoom=n; localStorage.setItem('tugZoom2',String(n)); this._fit();
     }
     _zoomUI(){
       if(this.el.zoomLabel)  this.el.zoomLabel.textContent  = `${this.st.zoom}%`;
       if(this.el.zoomOutBtn) this.el.zoomOutBtn.disabled    = this.st.zoom<=this.st.zoomMin;
       if(this.el.zoomInBtn)  this.el.zoomInBtn.disabled     = this.st.zoom>=this.st.zoomMax;
     }
     async _fs(){
       try{ !document.fullscreenElement ? await document.documentElement.requestFullscreen() : await document.exitFullscreen(); }catch(_){}
       this._fsIcon(); this._fit();
     }
     _fsIcon(){
       const btn=this.el.fullscreenBtn; if(!btn) return;
       const ic=btn.querySelector('i'); if(!ic) return;
       const fs=!!document.fullscreenElement;
       ic.classList.toggle('fa-expand', !fs); ic.classList.toggle('fa-compress', fs);
     }
   
     _fit(){
       const {gameStage,gameBoard,gameShell} = this.el;
       if(!gameStage||!gameBoard||!gameShell) return;
       gameStage.style.setProperty('--game-scale','1');
       const cs = window.getComputedStyle(gameShell);
       const px = parseFloat(cs.paddingLeft||0)+parseFloat(cs.paddingRight||0);
       const py = parseFloat(cs.paddingTop||0)+parseFloat(cs.paddingBottom||0);
       const aw = Math.max(1,gameShell.clientWidth-px);
       const ah = Math.max(1,gameShell.clientHeight-py);
       const bw = gameBoard.offsetWidth||1, bh=gameBoard.offsetHeight||1;
       const fit  = Math.min(aw/bw, ah/bh, 1);
       const mxf  = Math.min(aw/bw, ah/bh);
       const bMax = Math.max(55, Math.floor((mxf/Math.max(fit,.001))*100));
       this.st.zoomMax = Math.min(150, bMax);
       this.st.zoom    = Math.max(this.st.zoomMin, Math.min(this.st.zoomMax, this.st.zoom));
       localStorage.setItem('tugZoom2', String(this.st.zoom));
       gameStage.style.setProperty('--game-scale', (fit*(this.st.zoom/100)).toFixed(4));
       this._zoomUI();
       this._fitProblem('left'); this._fitProblem('right');
       if(this.rope) setTimeout(()=>this.rope._resize(), 60);
     }
   
     _fitProblem(side){
       const txt=this.el[`${side}ProblemText`], box=this.el[`${side}Problem`];
       if(!txt||!box) return;
       txt.style.fontSize=''; let sz=32; txt.style.fontSize=sz+'px';
       while(txt.scrollWidth>box.clientWidth && sz>13){ sz-=2; txt.style.fontSize=sz+'px'; }
     }
   
     /* ── SECURITY ── */
     _security(){
       document.addEventListener('contextmenu',e=>e.preventDefault());
       ['copy','cut','paste'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault()));
       document.addEventListener('selectstart',e=>{ if(e.target.tagName!=='INPUT') e.preventDefault(); });
       document.body.style.userSelect='none';
       document.addEventListener('keydown',e=>{
         const k=String(e.key||'').toLowerCase();
         if(e.key==='F12'||(e.ctrlKey&&e.shiftKey&&'ijc'.includes(k))||(e.ctrlKey&&'us'.includes(k))){
           e.preventDefault(); e.stopPropagation(); this._devtools(); return false;
         }
         // Space bar = pause/resume during game
         if(e.key===' ' && (this.st.active||this.st.paused)){
           e.preventDefault(); this._togglePause();
         }
       },true);
     }
     _devtools(){
       if(this.st.devtools) return;
       this.st.devtools=true;
       if(this.st.active){ this.st.active=false; this._setSides(); }
       const msg = window.i18n?.t('devMsg')||'Dev tools detected!';
       const cd  = this.el.countdown;
       if(cd){ cd.style.display='flex'; cd.classList.remove('go'); cd.textContent=msg; }
       try{ alert(msg); }catch(_){}
       setTimeout(()=>{ this.st.devtools=false; if(cd&&!this.st.active) cd.style.display='none'; },1500);
     }
   
     /* ── EVENTS ── */
     _events(){
       this.el.setupNextBtn?.addEventListener('click',()=>{
         if(this.st.step===0&&!this.st.ops.size){
           this.el.opBtns.forEach(b=>{ b.classList.add('shake'); setTimeout(()=>b.classList.remove('shake'),350); });
           return;
         }
         this._showStep(this.st.step+1);
       });
       this.el.setupBackBtn?.addEventListener('click',()=>this._showStep(this.st.step-1));
       this.el.startGameBtn?.addEventListener('click',()=>this.startGame());
       this.el.homeBtn?.addEventListener('click',()=>{ location.reload(); });
   
       this.el.opBtns.forEach(b=>b.addEventListener('click',e=>this._toggleOp(e)));
       document.querySelectorAll('.difficulty-btn').forEach(b=>b.addEventListener('click',e=>this._selDiff(e)));
   
       document.querySelectorAll('.key-btn').forEach(btn=>{
         const side=btn.dataset.side, val=btn.dataset.value, act=btn.dataset.action;
         const h=()=>{
           if(!this.st.active||!side||this.st.locks[side]||this.st.paused) return;
           if(act==='clear')       this._clear(side);
           else if(act==='submit') this._submit(side);
           else if(val)            this._key(side,val);
         };
         btn.addEventListener('click',h);
         btn.addEventListener('touchend',e=>{ e.preventDefault(); h(); });
       });
   
       ['left','right'].forEach(s=>{
         this.el[`${s}Input`]?.addEventListener('keypress',e=>{ if(e.key==='Enter') this._submit(s); });
       });
   
       window.addEventListener('resize',()=>this._fit());
       window.addEventListener('orientationchange',()=>setTimeout(()=>this._fit(),200));
       document.addEventListener('fullscreenchange',()=>this._fsIcon());
       document.addEventListener('langChanged',()=>{
         if(this.pauseBtn?.classList.contains('visible')) this._updatePauseBtn();
       });
     }
   }
   
   /* ── BOOT ── */
   document.addEventListener('DOMContentLoaded',()=>{
     window.i18n = new I18n();
     new TugOfWarGame().init();
   });
   