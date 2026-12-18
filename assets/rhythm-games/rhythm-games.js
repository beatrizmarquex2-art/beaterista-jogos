
/* ===== Beater Rhythm Games — pacote independente (Palco, Piano Tiles, Beatstar, Setinhas, Figuras rítmicas) =====
   Uso:  BeaterRhythm.mount(elemento, { storageKey, onXp(n,why), onScore(info), game:'hero'|'tiles'|'beat'|'setas'|'figuras' })
         BeaterRhythm.unmount()
   Não depende de nenhum outro script. Gerado do app bm. */
(function(global){'use strict';
var ROOT=null,ACTIVE=false,MODE='rz',OPTS={};
/* Modo Aventura (patch Beaterista): com opts.mission a partida vem pronta (jogo/teclas/dificuldade/duração/música), NADA do modo livre é gravado
   (preferências, recordes, ranking, ★ de figurinhas) e o fim real da música avisa opts.onResult UMA vez. Sem opts.mission nada muda. */
var MISSION=null,MSNAP=null,MDONE=false,ADV_SEEN=false;
var setSongs=function(list){MEXT=(list||[]).filter(function(x){return x&&x.arr&&x.arr.mel&&x.arr.drums});if(typeof mergeImp==='function') mergeImp()};
/* patch Beaterista: RM (movimento reduzido) era usado no acerto do Palco sem estar definido no pacote */
var RM=(global.matchMedia&&global.matchMedia('(prefers-reduced-motion: reduce)'))||{matches:false};
var $=function(s){return ROOT?ROOT.querySelector(s):null},$$=function(s){return ROOT?Array.prototype.slice.call(ROOT.querySelectorAll(s)):[]};
var VIEW=function(){return ROOT.querySelector('.bmr-stage')};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var hash=function(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
var normTxt=function(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')};
var nowIso=function(){return new Date().toISOString()};
var MT={freq:function(m){return 440*Math.pow(2,(m-69)/12)}};
var route=function(){return ACTIVE&&MODE==='rz'?'ritmo':''};
/* armazenamento (localStorage com fallback em memória) */
var state={},SKEY='beater-rhythm-v1',saveT=0;
function load(){try{var j=localStorage.getItem(SKEY);if(j) state=JSON.parse(j)||{}}catch(e){}}
function save(){clearTimeout(saveT);if(MISSION) return;try{localStorage.setItem(SKEY,JSON.stringify(state))}catch(e){}}
function saveSoon(){clearTimeout(saveT);if(MISSION) return;saveT=setTimeout(save,400)}
function ensureRitmo(){var R=state.ritmo&&typeof state.ritmo==='object'?state.ritmo:(state.ritmo={});if(!R.best||typeof R.best!=='object') R.best={};R.plays=R.plays||0;return R}
function ensureHero(){var R=ensureRitmo();R.hero=Object.assign({best:{},plays:0,notes:0,perfect:0,offset:0,treino:{},diag:[],partitura:false},R.hero||{});if(!R.hero.best||typeof R.hero.best!=='object') R.hero.best={};return R.hero}
function toast(msg){if(!ROOT) return;var t=ROOT.querySelector('.bmr-toast');if(!t){t=document.createElement('div');t.className='bmr-toast';ROOT.appendChild(t)}t.textContent=msg;t.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(function(){t.classList.remove('on')},3200)}
function xpGain(n,why){if(OPTS.onXp) OPTS.onXp(n,why)}
function sfx(){}

/* ===== áudio ===== */
function rzFx(n){try{if(rzMuted()||!window.__bfx) return;window.__bfx('beat',n)}catch(e){}} /* sons próprios do Beat Hero (arcade), vêm de js/jogos/efeitos.js */
/* KIT visual do Hero Drum (js/jogos/kit-hero-drum.js liga window.__kitHD): só desenha por cima; tempo, notas, pontos e regras são os de sempre */
function KH(){var k=window.__kitHD;return k&&k.on&&k.on()&&RZ.game==='beat'&&!MISSION&&!RZ.tr?k:null} /* o treino livre (Hero Drum 2.0) segue com a tela original */
function rzMuted(){try{return localStorage.getItem('bt-mute')==='1'}catch(e){return false}}
const AE={
  ctx:null,master:null,rev:null,noise:null,wave:null,voices:new Map(),sustained:new Set(),sustain:false,plucks:new Map(),openHat:null,comp:null,ir:null,timers:new Set(),all:new Set(),
  get(){if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});this.build()}return this.ctx},
  build(){
    const c=this.ctx;const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=6;comp.ratio.value=14;comp.attack.value=.002;comp.release.value=.15;
    const og=c.createGain();og.gain.value=rzMuted()?0:.85;og.connect(c.destination);comp.connect(og);this.outG=og;this.comp=comp;window.addEventListener('bt-mute',()=>{og.gain.value=rzMuted()?0:.85});
    const len=Math.floor(c.sampleRate*2.2),ir=c.createBuffer(2,len,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
    this.ir=ir;this.bus();
    const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;this.noise=nb;
    const amps=[0,1,.55,.3,.2,.12,.08,.05,.035,.02,.014,.01];this.wave=c.createPeriodicWave(new Float32Array(amps.length),new Float32Array(amps));
  },
  /* "bus" = a saída de UMA execução (música, prévia, calibração): tudo que toca nasce ligado nela.
     hush() troca o bus por um novo e derruba o antigo, então o que já estava agendado (bateria, guitarra, notas com cauda) some junto. */
  bus(){const c=this.ctx;const m=c.createGain();m.gain.value=.85;m.connect(this.comp);const cv=c.createConvolver();cv.buffer=this.ir;const rev=c.createGain();rev.gain.value=.2;rev.connect(cv);cv.connect(m);
    this.master=m;this.rev=rev;this._cv=cv},
  hush(){const c=this.ctx;this.timers.forEach(clearTimeout);this.timers.clear();if(c) this.all.forEach(v=>{try{this.release(v,c.currentTime,.01)}catch(e){}});this.all.clear();this.voices.clear();this.sustained.clear();this.sustain=false;this.openHat=null;
    if(!c||!this.master) return;const old=this.master,oldCv=this._cv,oldRev=this.rev,t=c.currentTime;
    try{old.gain.cancelScheduledValues(t);old.gain.setValueAtTime(old.gain.value,t);old.gain.linearRampToValueAtTime(0,t+.025)}catch(e){}
    setTimeout(()=>{try{old.disconnect()}catch(e){}try{oldCv.disconnect()}catch(e){}try{oldRev.disconnect()}catch(e){}},80);
    this.bus()},
  /* timer que morre junto com o bus (noteOff de nota da fase anterior não pode cortar nota da fase nova) */
  later(fn,ms){const id=setTimeout(()=>{this.timers.delete(id);fn()},ms);this.timers.add(id);return id},
  running(){return !!this.ctx&&this.ctx.state==='running'},
  unlock(){
    try{if(navigator.audioSession&&navigator.audioSession.type!=='playback') navigator.audioSession.type='playback'}catch(e){}
    try{if(!this._keep){const n=800,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,t)=>{for(let i=0;i<t.length;i++)b.setUint8(o+i,t.charCodeAt(i))};w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,16000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);this._keep=new Audio(URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'})));this._keep.loop=true;this._keep.volume=.01}if(this._keep.paused)this._keep.play().catch(()=>{})}catch(e){}
    const c=this.get();
    if(c.state!=='running') c.resume().catch(()=>{});
    if(!this._primed){try{const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0);this._primed=true}catch(e){}}
  },
  lat(){const c=this.get();return (c.outputLatency||c.baseLatency||0)},
  env(g,t,peak,dur,att){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+(att||.003));g.gain.exponentialRampToValueAtTime(.0001,t+dur)},
  noiseSrc(t,dur){const s=this.ctx.createBufferSource();s.buffer=this.noise;s.start(t,Math.random()*1.5,dur+.05);return s},
  filt(type,f,q){const b=this.ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null) b.Q.value=q;return b},
  /* piano */
  noteOn(m,vel,t){
    const c=this.get();t=t||c.currentTime;vel=vel==null?.8:vel;this.kill(m,t);
    const f=MT.freq(m),g=c.createGain(),peak=vel*.3*(m<52?1.15:1);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.006);g.gain.setTargetAtTime(peak*.2,t+.01,.35+Math.max(0,84-m)*.014);
    const lp=this.filt('lowpass',Math.min(15000,f*10),.4);lp.frequency.setTargetAtTime(Math.min(8000,f*3.2),t,.45);
    const o1=c.createOscillator(),o2=c.createOscillator(),o2g=c.createGain();o1.setPeriodicWave(this.wave);o2.setPeriodicWave(this.wave);
    o1.frequency.value=f;o2.frequency.value=f;o2.detune.value=5;o2g.gain.value=.45;
    o1.connect(lp);o2.connect(o2g);o2g.connect(lp);lp.connect(g);g.connect(this.master);g.connect(this.rev);
    o1.start(t);o2.start(t);o1.stop(t+10);o2.stop(t+10);
    const v={g,o:[o1,o2]};this.voices.set(m,v);this.all.add(v);o1.onended=()=>{this.all.delete(v);if(this.voices.get(m)===v) this.voices.delete(m);try{g.disconnect()}catch(e){}};
    return v;
  },
  release(v,t,tau){const p=v.g.gain;if(p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);else{p.cancelScheduledValues(t);p.setValueAtTime(p.value,t)}
    p.setTargetAtTime(.0001,t,tau);v.o.forEach(o=>{try{o.stop(t+tau*8)}catch(e){}})},
  kill(m,t){const v=this.voices.get(m);if(!v) return;this.voices.delete(m);this.sustained.delete(m);this.release(v,t||this.ctx.currentTime,.012)},
  noteOff(m,t){const v=this.voices.get(m);if(!v) return;if(this.sustain){this.sustained.add(m);return}
    this.voices.delete(m);this.release(v,t||this.ctx.currentTime,.09)},
  setSustain(on){this.sustain=on;if(!on){const list=Array.from(this.sustained);this.sustained.clear();list.forEach(m=>{this.noteOff(m)})}},
  allOff(){this.hush()},
  /* violão: Karplus-Strong */
  ks(m){const c=this.ctx,sr=c.sampleRate,f=MT.freq(m),N=Math.max(2,Math.round(sr/f-.5)),len=Math.floor(sr*2.4);
    const buf=c.createBuffer(1,len,sr),d=buf.getChannelData(0),ring=new Float32Array(N);
    for(let i=0;i<N;i++) ring[i]=Math.random()*2-1;for(let k=0;k<2;k++) for(let i=0;i<N;i++) ring[i]=(ring[i]+ring[(i+1)%N])*.5;
    let p=0,mx=0;for(let i=0;i<len;i++){const a=ring[p],b=ring[(p+1)%N];d[i]=a;ring[p]=(a+b)*.5*.9985;p=(p+1)%N;if(Math.abs(a)>mx) mx=Math.abs(a)}
    const s=.8/(mx||1);for(let i=0;i<len;i++) d[i]*=s;return buf},
  pluck(m,t,vel){const c=this.get();t=t||c.currentTime;let b=this.plucks.get(m);if(!b){b=this.ks(m);this.plucks.set(m,b)}
    const s=c.createBufferSource(),g=c.createGain(),lp=this.filt('lowpass',4200,.5);s.buffer=b;g.gain.value=(vel||.7)*.8;
    s.connect(lp);lp.connect(g);g.connect(this.master);g.connect(this.rev);s.start(t);s.stop(t+2.4)},
  strum(ms,dir,gap){const c=this.get();const t=c.currentTime+.02;const list=dir==='up'?ms.slice().reverse():ms;list.forEach((m,i)=>this.pluck(m,t+i*(gap||.035),.75))},
  /* bateria sintetizada */
  metal(t,fund,dur,peak,bpF,hpF,dest){const c=this.ctx,bp=this.filt('bandpass',bpF,.9),hp=this.filt('highpass',hpF),g=c.createGain();
    [2,3,4.16,5.43,6.79,8.21].forEach(r=>{const o=c.createOscillator();o.type='square';o.frequency.value=fund*r;o.connect(bp);o.start(t);o.stop(t+dur+.05)});
    bp.connect(hp);hp.connect(g);this.env(g,t,peak,dur,.002);g.connect(dest);return g},
  tom(t,f0,f1,dur,out){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur*.6);
    this.env(g,t,.95,dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.05);
    const o2=c.createOscillator(),g2=c.createGain();o2.type='triangle';o2.frequency.setValueAtTime(f0*1.6,t);o2.frequency.exponentialRampToValueAtTime(f1*1.5,t+dur*.4);this.env(g2,t,.25,dur*.5);o2.connect(g2);g2.connect(out);o2.start(t);o2.stop(t+dur);
    const n=this.noiseSrc(t,.06),nf=this.filt('bandpass',1500,1),ng=c.createGain();this.env(ng,t,.18,.05);n.connect(nf);nf.connect(ng);ng.connect(out)},
  drum(name,t,vel){
    const c=this.get();t=t||c.currentTime;vel=vel==null?.9:vel;const out=c.createGain();out.gain.value=vel;out.connect(this.master);
    if(name!=='kick'){const s=c.createGain();s.gain.value=.35;out.connect(s);s.connect(this.rev)}
    if(AE.onDrum) try{AE.onDrum(name,t)}catch(e){}
    switch(name){
      case 'kick':{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(46,t+.13);
        this.env(g,t,1.15,.5,.003);o.connect(g);g.connect(out);o.start(t);o.stop(t+.55);
        const n=this.noiseSrc(t,.03),hp=this.filt('highpass',1800),ng=c.createGain();this.env(ng,t,.3,.025,.001);n.connect(hp);hp.connect(ng);ng.connect(out);break}
      case 'snare':{const n=this.noiseSrc(t,.25),hp=this.filt('highpass',900),bp=this.filt('bandpass',2600,.7),g=c.createGain();this.env(g,t,.8,.21,.001);n.connect(hp);hp.connect(bp);bp.connect(g);g.connect(out);
        [[185,.55,.12],[330,.22,.07]].forEach(([f,p,d])=>{const o=c.createOscillator(),og=c.createGain();o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.85,t+d);this.env(og,t,p,d);o.connect(og);og.connect(out);o.start(t);o.stop(t+d+.05)});break}
      case 'hhc':{if(this.openHat){const p=this.openHat.gain;if(p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);else p.cancelScheduledValues(t);p.setTargetAtTime(.0001,t,.008);this.openHat=null}
        this.metal(t,40,.07,.6,10000,7000,out);break}
      case 'hho':{this.openHat=this.metal(t,40,.5,.5,10000,7000,out);break}
      case 'ride':{this.metal(t,52,1.4,.26,4600,2400,out);const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=1180;this.env(g,t,.07,.7);o.connect(g);g.connect(out);o.start(t);o.stop(t+.75);
        const n=this.noiseSrc(t,.4),hp=this.filt('highpass',6500),ng=c.createGain();this.env(ng,t,.06,.35);n.connect(hp);hp.connect(ng);ng.connect(out);break}
      case 'crash':{const n=this.noiseSrc(t,1.8),hp=this.filt('highpass',3800),g=c.createGain();this.env(g,t,.5,1.7,.002);n.connect(hp);hp.connect(g);g.connect(out);this.metal(t,46,1.5,.22,7000,3200,out);break}
      case 'tom1':this.tom(t,250,175,.45,out);break;
      case 'tom2':this.tom(t,185,128,.55,out);break;
      case 'floor':this.tom(t,120,80,.8,out);break;
      case 'click':{const o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=vel>.95?2000:1350;out.gain.value=.5;this.env(g,t,.32,.035,.001);o.connect(g);g.connect(out);o.start(t);o.stop(t+.05);break}
      case 'wood':{const o=c.createOscillator(),g=c.createGain(),bp=this.filt('bandpass',900,3);o.type='triangle';o.frequency.value=880;this.env(g,t,.9,.08,.001);o.connect(bp);bp.connect(g);g.connect(out);o.start(t);o.stop(t+.1);break}
      case 'buzz':{const o=c.createOscillator(),g=c.createGain();o.type='sawtooth';o.frequency.value=98;out.gain.value=.35;this.env(g,t,.35,.22,.005);o.connect(g);g.connect(out);o.start(t);o.stop(t+.25);break}
    }
  }
};
/* música some devagar no fim (a saída principal desce até zero) */
AE._drum0=AE.drum;AE.drum=function(name,t,vel){const c=this.get();t=t||c.currentTime;vel=vel==null?.9:vel;if(name==='clap') return rkClap(t,vel);if(name==='rim') return rkRim(t,vel);if(name==='cow') return rkRide('cowbell',t,vel);if(name==='semi') return rkRide('semi',t,vel);{const kt=(RZ.song&&RZ.song.kit)||RK_SND.kit;if(kt!=='rock'&&name!=='click'&&RZ.song&&RZ.song.rkStyle) return rkKitDrum(kt,name,t,vel)}return this._drum0(name,t,vel)};
AE.fadeOut=function(sec){try{const m=this.master,c=this.ctx;if(!m||!c) return;const t=c.currentTime;m.gain.cancelScheduledValues(t);m.gain.setValueAtTime(m.gain.value,t);m.gain.linearRampToValueAtTime(.0001,t+sec)}catch(e){}};
/* ===== gerador de músicas e arranjos ===== */
function hgRng(seed){let a=seed>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const RS_STYLES=[];/* lote 3: sem músicas prontas, só as importadas */
const RS_BUILTIN=[['rock','Rock','#d92031'],['pop','Pop','#c56f87'],['reggaeton','Reggaeton','#e8c07a'],['blues','Blues','#5b8dd6'],['baiao','Baião','#3fae5a']];
/* patch Beaterista: aba "Importados" com músicas prontas (vindas de MIDI); o site passa a lista por opts.songs ou BeaterRhythm.setSongs() */
var IMP=[];RS_STYLES.push(['imp','Importados','#f3eee4']);
function rsBuiltin(on){var has=RS_STYLES.some(function(x){return x[0]==='rock'});if(on&&!has) RS_BUILTIN.slice().reverse().forEach(function(x){RS_STYLES.unshift(x)});if(!on&&has) for(var i=RS_STYLES.length-1;i>=0;i--) if(RS_BUILTIN.some(function(b){return b[0]===RS_STYLES[i][0]})) RS_STYLES.splice(i,1)}
const RS_NAMES={rock:[['Estrada','Garagem','Trovão','Faísca','Asfalto','Motor','Vinil','Tempestade','Rádio','Corrente'],['Elétrica','Sem Freio','de Fogo','Distorcida','da Meia-Noite']],
  pop:[['Coração','Neon','Verão','Janela','Mensagem','Cometa','Domingo','Espelho','Glitter','Satélite'],['Brilhante','Pra Dançar','em Câmera Lenta','Cor-de-Rosa','de Madrugada']],
  reggaeton:[['Perreo','Calor','Noche','Fuego','Bahía','Madrugada','Luna','Ritmo','Party','Dembow'],['Lento','de Verano','Sin Parar','Bajo la Luna','Caliente']],
  balada:[['Saudade','Abraço','Lua','Varanda','Ternura','Chuva','Porto','Aurora','Carta','Silêncio'],['Devagar','de Domingo','no Escuro','sem Pressa','pra Você']],
  lofi:[['Café','Biblioteca','Janela','Fita','Estudo','Neblina','Vinil','Gatinho','Sono','Fones'],['de Chuva','às 3h','em Loop','sem Pressa','Cinzento']],
  bossa:[['Praia','Violão','Ipanema','Brisa','Sorriso','Varanda','Maré','Jardim','Cafezinho','Tarde'],['Mansa','de Verão','em Sol','Suave','Azul']]};
const RS_MAJ=[0,2,4,5,7,9,11],RS_MIN=[0,2,3,5,7,8,10];
const RS_PROG={rock:{M:[[0,7,9,5],[0,10,5,0],[9,5,0,7],[0,5,7,5],[0,5,0,7]],m:[[0,8,3,10],[0,10,8,10],[0,5,8,7]]},pop:{M:[[0,7,9,5],[9,5,0,7],[0,9,5,7],[5,0,7,9],[0,4,9,5]],m:[[0,8,3,10],[0,5,8,7]]},reggaeton:{M:[[9,5,0,7]],m:[[0,8,3,10],[0,5,8,7],[0,10,8,10],[0,3,8,10]]},balada:{M:[[0,9,5,7],[0,7,9,5],[5,7,0,9],[0,5,9,7]],m:[[0,8,3,10],[0,5,8,7],[5,3,8,7]]},lofi:{M:[[5,4,9,0],[0,9,5,7],[2,7,0,0]],m:[[0,5,8,10],[0,8,3,10],[5,0,10,8]]},bossa:{M:[[2,7,0,9],[0,9,2,7],[5,10,0,0]],m:[[2,7,0,8],[0,5,10,8],[0,2,7,0]]}};
function rsQual(deg,minor){const M={0:'',2:'m',4:'m',5:'',7:'',9:'m',10:'',8:'',3:''},m={0:'m',3:'',5:'m',7:'m',8:'',10:'',2:'dim'};return (minor?m:M)[deg]||''}
/* 3 músicas por estilo, cada uma mais rápida que a anterior */
const RZ_STAR_BPM=105;const RS_TIER_BPM={rock:[100,120,140],pop:[90,104,118],reggaeton:[86,94,102],balada:[60,70,80],lofi:[70,80,90],bossa:[80,94,108]},RS_TIER_N=['calminha','devagar','médio','rápido','turbo'];
function rsSong(style,i){if(style==='imp') return IMP[i]?Object.assign({},IMP[i],{i:i}):null;if(RK_STY[style]) return rkStyleSong(style,i%rkN(style));const seed=hash('rs-'+style+'-'+i);const r=hgRng(seed);const N=RS_NAMES[style];const name=N[0][i%10]+' '+N[1][Math.floor(i/10)%5];
  const minor=style==='balada'?r()<.5:style==='lofi'?r()<.6:style==='bossa'?r()<.4:style==='reggaeton'?r()<.9:style==='rock'?r()<.35:r()<.2;const bpm=(r(),(RS_TIER_BPM[style]||[90,100,110])[i%3]);
  const key=[0,2,4,5,7,9,10][Math.floor(r()*7)];const P=RS_PROG[style][minor?'m':'M'];const pick=()=>P[Math.floor(r()*P.length)];
  return {id:style+'-'+i,style,i,name,bpm,root:48+key,minor,seed,pv:pick(),pc:pick(),pb:pick()}}
function rsAll(style){if(style==='imp') return IMP.map(function(x,i){return Object.assign({},x,{i:i})});return Array.from({length:rkN(style)},(_,i)=>i).map(i=>rsSong(style,i))}
/* arranjo: seções, bateria, baixo, acordes e melodia */
function rsArrange(S,short,minSec){if(S.rkStyle) return rkArrange(S,short,minSec);const r=hgRng(S.seed^0x9e3779b9);const st=60/S.bpm/4;const scale=S.minor?RS_MIN:RS_MAJ;
  let secs;if(minSec&&!short){secs=[['intro',2]];let tot=2;const cyc=[['verso',8],['refrao',8],['verso',8],['refrao',8],['ponte',4],['refrao',8]];for(let k=0;tot*16*st<minSec;k++){const c=cyc[k%cyc.length];secs.push(c);tot+=c[1]}secs.push(['fim',2])}
  else secs=short?[['intro',2],['verso',8],['refrao',8],['refrao',8],['fim',2]]:[['intro',2],['verso',8],['refrao',8],['verso',8],['refrao',8],['ponte',4],['refrao',8],['fim',2]];
  const ev=[],mel=[],drums=[],chords=[];let bar=0;const lead=1;const T=(b,s)=>(lead+b)*16*st+s*st;
  const motifs={};const mkMotif=(kind)=>{const dens=kind==='refrao'?.62:kind==='ponte'?.4:.48;const on=[];for(let s=0;s<32;s++){const strong=s%4===0,mid=s%2===0;let p=strong?dens+.25:mid?dens-.05:dens*.35;if(S.style==='reggaeton'&&[3,6,11,14,19,22,27,30].includes(s)) p+=.25;if(r()<p) on.push(s)}if(!on.length) on.push(0);
    let idx=kind==='refrao'?7:4;const steps=on.map(()=>{idx+=[-2,-1,-1,0,1,1,2][Math.floor(r()*7)];idx=Math.max(kind==='refrao'?5:2,Math.min(kind==='refrao'?11:8,idx));return idx});return {on,steps}};
  ['verso','refrao','ponte'].forEach(k=>{motifs[k]=[mkMotif(k),mkMotif(k)]});
  const pitchOf=(idx)=>S.root+12+scale[((idx%7)+7)%7]+12*Math.floor(idx/7);
  const chordPcs=deg=>{const q=rsQual(deg,S.minor);const third=q==='m'||q==='dim'?3:4;const fifth=q==='dim'?6:7;return [deg,deg+third,deg+fifth].map(x=>((x%12)+12)%12)};
  const snapIdx=(idx,deg)=>{const pcs=chordPcs(deg);for(let d=0;d<4;d++){for(const s of [idx-d,idx+d]){if(pcs.includes(((S.root+12+scale[((s%7)+7)%7])%12+12-S.root%12)%12)) return s}}return idx};
  secs.forEach(([kind,n],si)=>{const prog=kind==='refrao'?S.pc:kind==='ponte'?S.pb:S.pv;
    for(let b=0;b<n;b++){const deg=kind==='intro'||kind==='fim'?0:prog[b%4];const rootM=S.root+deg;const B=bar+b;const sectionStart=b===0,last=b===n-1;
      const q=rsQual(deg,S.minor);const tri=[0,q==='m'||q==='dim'?3:4,q==='dim'?6:7].map(x=>rootM+12+x);chords.push({t:T(B,0),ms:tri,d:16*st,deg,bar:B,kind});
      /* bateria */
      const D=(s,l,snd,v)=>drums.push({t:T(B,s),lane:l,snd,v:v||1,bar:B,kind});
      if(kind==='fim'){if(b===0){D(0,0,'kick');D(0,2,'crash')}continue}
      if(sectionStart&&si>0) D(0,2,'crash');
      if(S.style==='rock'){const ch=kind==='refrao';[0,8].forEach(s=>D(s,0,'kick'));if(ch||r()<.4) D(10,0,'kick');if(ch&&r()<.5) D(6,0,'kick');[4,12].forEach(s=>D(s,1,'snare'));
        if(last&&kind!=='intro'){[[8,'tom1'],[10,'tom2'],[12,'tom2'],[14,'floor']].forEach(([s,n])=>D(s,3,n));}else for(let s=0;s<16;s+=2) if(!(sectionStart&&si>0&&s===0)) D(s,2,ch?'ride':'hhc',s%4?.6:1)}
      else if(S.style==='pop'){const ch=kind==='refrao';(ch?[0,4,8,12]:[0,10]).forEach(s=>D(s,0,'kick'));[4,12].forEach(s=>D(s,1,'snare'));
        if(last&&kind!=='intro'){[[10,'tom1'],[12,'tom2'],[14,'floor']].forEach(([s,n])=>D(s,3,n))}else (ch?[2,6,10,14]:[0,2,4,6,8,10,12,14]).forEach(s=>{if(!(sectionStart&&si>0&&s===0)) D(s,2,ch?'hho':'hhc',ch?.8:.6)})}
      else if(S.style==='balada'){const ch=kind==='refrao';D(0,0,'kick');if(ch) D(8,0,'kick');D(8,1,'snare',.7);if(ch) D(12,1,'snare',.5);
        if(last&&kind!=='intro') D(14,3,'tom2',.7);else (ch?[0,4,8,12]:[0,8]).forEach(s=>{if(!(sectionStart&&si>0&&s===0)) D(s,2,'hhc',.5)})}
      else if(S.style==='lofi'){const ch=kind==='refrao';[0,10].forEach(s=>D(s,0,'kick',.9));if(ch) D(6,0,'kick',.7);[4,12].forEach(s=>D(s,1,'snare',.7));
        if(last&&kind!=='intro') D(15,1,'snare',.5);else [0,3,6,8,11,14].forEach(s=>{if(!(sectionStart&&si>0&&s===0)) D(s,2,'hhc',.4)})}
      else if(S.style==='bossa'){[0,6,8,14].forEach(s=>D(s,0,'kick',.8));if(kind!=='intro') [2,5,8,11,14].forEach(s=>D(s,1,'snare',.45));
        if(last&&kind!=='intro') D(14,3,'tom1',.6);else [0,2,4,6,8,10,12,14].forEach(s=>{if(!(sectionStart&&si>0&&s===0)) D(s,2,'hhc',.35)})}
      else{const ch=kind!=='intro';(ch&&kind!=='ponte'?[0,4,8,12]:[0,8]).forEach(s=>D(s,0,'kick'));(kind==='intro'?[]:[3,6,11,14]).forEach(s=>D(s,1,'snare',.85));
        if(last&&kind!=='intro'){[[10,'tom1'],[12,'tom2'],[14,'floor']].forEach(([s,n])=>D(s,3,n))}else [2,6,10,14].forEach(s=>D(s,2,'hhc',.5))}
      /* baixo */
      const bassSteps=S.style==='rock'?[0,2,4,6,8,10,12,14]:S.style==='pop'?[0,6,8,14]:S.style==='balada'?[0,8]:S.style==='lofi'?[0,6,10]:S.style==='bossa'?[0,6,8,14]:[0,3,6,8,11,14];bassSteps.forEach(s=>ev.push({t:T(B,s),k:'bass',m:rootM-12+(S.style!=='rock'&&(s===6||s===14)?7:0),d:st*1.8}));
      ev.push({t:T(B,0),k:'chord',ms:tri,d:16*st*.95,sty:S.style});
      if(S.style==='reggaeton') [3,6,11,14].forEach(s=>ev.push({t:T(B,s),k:'stab',ms:tri,d:st*1.2}));
      if(S.style==='rock'&&kind!=='intro') [0,2,4,6,8,10,12,14].forEach(s=>ev.push({t:T(B,s),k:'pchord',m:rootM,d:st*1.6,v:kind==='refrao'?.55:.4}))}
    /* melodia por frases de 2 compassos */
    if(kind==='verso'||kind==='refrao'||kind==='ponte'){for(let p=0;p<n;p+=2){const M=motifs[kind][(p/2)%4===2?1:0];const shift=(p/2)%4===1?1:0;const cad=p+2>=n;
        M.on.forEach((s,k)=>{const b2=bar+p+Math.floor(s/16),s2=s%16;const deg=prog[(p+Math.floor(s/16))%4];let idx=M.steps[k]+shift;if(s2%8===0) idx=snapIdx(idx,deg);if(cad&&k===M.on.length-1) idx=kind==='refrao'?7:0+7;
          const nxt=k+1<M.on.length?M.on[k+1]:32;const durSteps=Math.min(cad&&k===M.on.length-1?12:8,nxt-s);mel.push({t:T(b2,s2),m:pitchOf(idx),idx,d:durSteps*st,ds:durSteps,bar:b2,step:s2,kind})})}}
    bar+=n});
  mel.sort((a,b)=>a.t-b.t);drums.sort((a,b)=>a.t-b.t);ev.sort((a,b)=>a.t-b.t);
  const pre=[];for(let s=0;s<4;s++) pre.push({t:s*4*st,k:'click',v:s?.6:1});
  return {st,mel,drums,ev:pre.concat(ev),chords,dur:T(bar,0)+1.5,bars:bar,lead}}
/* ===== MÚSICAS ESCRITAS À MÃO (v3): rock, pop, reggaeton, blues e lo-fi, 5 músicas de cada =====
   Cada estilo tem 2 "grooves" (bateria, baixo e acompanhamento em padrões de 16 passos) e um banco de melodias escritas em graus RELATIVOS ao acorde
   ([passo:grau:duração], compassos separados por |; grau 0 = fundamental, 2 = terça, 4 = quinta, 7 = oitava). No blues a melodia é em semitons a partir da tônica (escala de blues). */
const RK_SC={min:[0,2,3,5,7,8,10],maj:[0,2,4,5,7,9,11],mix:[0,2,4,5,7,9,10]};
const mt=s=>s.split('|').map(b=>b.trim()==='-'?[]:b.trim().split(/\s+/).map(n=>n.split(':').map(Number)));
const RK_STY={
 rock:{kit:'rock',sw:0,bt:'elec',sec:{verso:8,refrao:8,ponte:4},tiers:[92,108,122,138,152],
  g:[{ci:'gtr',drum:{intro:['x.......x.......|........|x.x.x.x.x.x.x.x.'],verso:['x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.x.','x.......x.x...x.|....s.......s...|x.x.x.x.x.x.x.xo'],refrao:['x.x.....x.x.....|....s.......s...|r.r.r.r.r.r.r.r.','x.x...x.x.x.....|....s.......s...|r.r.r.r.r.r.r.r.'],ponte:['x.....x...x.....|........s.......|r...r...r...r...']},
    bass:{intro:'0.0.0.0.0.0.0.0.',verso:'0.0.0.0.0.0.0.n.',refrao:'0.0.c.0.0.0.c.0.',ponte:'0.......0.......'},ch:{intro:'M.m.m.m.M.m.m.m.',verso:'M.m.m.m.M.m.m.m.',refrao:'o.......o.o.o...',ponte:'o...............'}},
   {ci:'gtr',drum:{intro:['x.......x.......|........|x.x.x.x.x.x.x.x.'],verso:['x.....x.x.x.....|....s.......s...|x.x.x.x.x.x.x.x.','x.....x.x.x...x.|....s.......s...|x.x.x.x.x.x.x.xo'],refrao:['x.x...x.x.x...x.|....s.......s...|r.r.r.r.r.r.r.r.','x.xx..x.x.x...x.|....s.......s...|r.r.r.r.r.r.r.r.'],ponte:['x.....x...x.....|........s.......|x.x.x.x.x.x.x.x.']},
    bass:{intro:'0.0.0.0.0.0.0.0.',verso:'0..0..0.0..0..7.',refrao:'0.0.0.0.0.0.0.n.',ponte:'0.0.0.0.0.0.0.0.'},ch:{intro:'M.m.M.m.m.m.M.m.',verso:'M.m.M.m.m.m.M.m.',refrao:'o.o.o.o.o.o.o.o.',ponte:'m.m.m.m.m.m.m.m.'}}],
  V:['0:4:3 4:2:2 6:4:2 8:7:6|0:4:3 4:2:2 6:4:2 8:0:6|0:4:2 2:2:2 4:0:4 8:2:4 12:4:2|0:4:6 8:7:8','0:0:2 2:2:2 4:4:4 10:2:2 12:0:4|0:0:2 2:2:2 4:4:4 10:5:2 12:4:4|0:4:2 2:5:2 4:7:4 10:5:2 12:4:4|0:2:4 4:4:4 8:2:8',
   '0:4:2 2:4:2 4:5:2 6:4:2 8:2:4 12:4:4|0:4:2 2:4:2 4:5:2 6:4:2 8:2:4 12:0:4|0:2:2 2:2:2 4:4:2 6:2:2 8:0:4 12:2:4|0:4:4 4:2:4 8:0:8','0:7:4 6:5:2 8:4:4 12:5:4|0:7:4 6:5:2 8:4:4 12:2:4|0:7:4 6:9:2 8:7:4 12:5:4|0:4:8 8:7:8','2:4:2 4:4:2 6:5:2 8:7:4 12:5:4|2:4:2 4:4:2 6:5:2 8:7:4 12:4:4|2:2:2 4:2:2 6:4:2 8:5:4 12:4:4|0:2:6 8:0:8'],
  C:['0:4:4 4:7:4 8:9:6 14:7:2|0:7:4 4:7:2 6:4:2 8:2:8|0:4:4 4:7:4 8:9:6 14:9:2|0:9:4 4:7:4 8:7:8','0:7:4 4:7:2 6:9:2 8:7:4 12:4:4|0:7:4 4:6:2 6:7:2 8:9:8|0:7:4 4:7:2 6:9:2 8:9:4 12:7:4|0:7:4 4:4:4 8:0:8',
   '0:7:4 4:9:4 8:9:4 12:7:4|0:7:4 4:7:2 6:9:2 8:7:8|0:9:4 4:9:4 8:9:4 12:7:4|0:7:4 4:4:4 8:0:8','0:9:2 2:7:2 4:9:6 12:7:2 14:4:2|0:9:2 2:7:2 4:9:6 12:11:2 14:9:2|0:7:2 2:9:2 4:7:6 12:4:2 14:7:2|0:7:12','0:4:2 2:7:2 4:9:4 8:7:2 10:4:2 12:7:4|0:4:2 2:7:2 4:9:4 8:7:2 10:4:2 12:5:4|0:4:2 2:7:2 4:9:4 8:11:2 10:9:2 12:7:4|0:7:4 4:4:4 8:0:8'],
  S:[{n:'Estrada Sem Freio',key:4,g:0,mv:0,mc:0,p:{v:[0,6,5,6],c:[0,5,2,6],b:[5,5,6,6]},lead:'8bit',sc:'min'},
     {n:'Trovão de Garagem',key:9,g:1,mv:1,mc:1,p:{v:[0,0,5,6],c:[5,6,0,0],b:[3,3,6,6]},lead:'flauta',sc:'min'},
     {n:'Faísca no Palco',key:7,g:0,mv:2,mc:2,p:{v:[0,3,5,6],c:[0,5,6,0],b:[3,3,4,4]},lead:'8bit',sc:'min'},
     {n:'Motor de Fogo',key:2,g:1,mv:3,mc:3,p:{v:[0,0,6,5],c:[0,3,5,6],b:[3,3,6,6]},lead:'8bit',sc:'min'},
     {n:'Guitarra Rebelde',key:4,g:1,mv:4,mc:4,p:{v:[0,2,6,5],c:[5,6,0,0],b:[5,5,6,6]},lead:'flauta',sc:'min'}]},
 pop:{kit:'pop',sw:0,bt:'synth',sec:{verso:8,refrao:8,ponte:4},tiers:[96,104,112,120,128],
  g:[{ci:'piano',drum:{intro:['x.......x.......|........|x.x.x.x.x.x.x.x.'],verso:['x.....x.x.......|....c.......c...|x.x.x.x.x.x.x.x.','x.....x.x.....x.|....c.......c...|x.x.x.x.x.x.x.x.'],refrao:['x.x...x.x.x...x.|....c.......c...|x.o.x.o.x.o.x.o.','x.x...x.x.x.....|....c.......c...|x.o.x.o.x.o.x.o.'],ponte:['x...............|........c.......|x...x...x...x...']},
    bass:{intro:'0...............',verso:'0.....0.0.....0.',refrao:'0.0...0.0.0...0.',ponte:'0...............'},ch:{intro:'o.......o.......',verso:'o.......o.......',refrao:'o...x.x.o...x.x.',ponte:'o...............'}},
   {ci:'epiano',drum:{intro:['x...............|........|x...x...x...x...'],verso:['x.....x.x.......|....c.......c...|x.x.x.x.x.x.x.x.','x.....x.x.x.....|....c.......c...|x.x.x.x.x.x.x.x.'],refrao:['x.x...x.x.x...x.|....c.......c...|x.o.x.o.x.o.x.o.','x.x.x.x.x.x...x.|....c.......c...|x.o.x.o.x.o.x.o.'],ponte:['x.......x.......|........c.......|x...x...x...x...']},
    bass:{intro:'0...............',verso:'0..0..0.0..0..0.',refrao:'0.0.0.0.0.0.0.0.',ponte:'0.......0.......'},ch:{intro:'o.......o.......',verso:'a.a.a.a.a.a.a.a.',refrao:'a.a.a.a.a.a.a.a.',ponte:'o...............'}}],
  V:['0:4:2 2:4:2 4:5:2 6:4:2 8:2:6|0:2:2 2:2:2 4:4:2 6:2:2 8:0:6|0:4:2 2:4:2 4:5:2 6:7:2 8:5:6|0:4:4 4:2:4 8:0:8','2:2:2 4:4:4 10:4:2 12:5:4|2:2:2 4:4:4 10:2:2 12:4:4|2:4:2 4:5:4 10:7:2 12:5:4|0:4:8 8:2:8',
   '0:7:3 4:5:2 6:4:2 8:5:4 12:4:4|0:5:3 4:4:2 6:2:2 8:4:4 12:2:4|0:7:3 4:5:2 6:4:2 8:5:4 12:7:4|0:4:6 8:2:8','0:4:2 4:4:2 8:5:2 12:4:2|0:2:2 4:2:2 8:4:2 12:2:2|0:4:2 4:4:2 8:5:2 12:7:2|0:5:4 4:4:4 8:2:8','0:2:4 4:4:4 8:5:4 12:4:4|0:0:4 4:2:4 8:4:8|0:2:4 4:4:4 8:5:4 12:7:4|0:4:8 8:2:8'],
  C:['0:7:4 4:7:2 6:5:2 8:4:4 12:5:4|0:7:4 4:7:2 6:5:2 8:4:4 12:2:4|0:5:2 2:7:2 4:9:4 8:7:4 12:5:4|0:7:8 8:4:8','0:4:2 2:5:2 4:7:6 12:5:2 14:4:2|0:4:2 2:5:2 4:7:6 12:9:2 14:7:2|0:7:2 2:9:2 4:9:6 12:7:2 14:5:2|0:7:12',
   '0:5:4 4:7:4 8:9:4 12:7:4|0:5:4 4:7:4 8:7:2 10:5:2 12:4:4|0:5:4 4:7:4 8:9:4 12:9:2 14:7:2|0:7:16','0:7:2 2:7:2 4:9:4 8:7:2 10:5:2 12:4:4|0:7:2 2:7:2 4:9:4 8:7:2 10:5:2 12:2:4|0:5:2 2:7:2 4:9:2 6:7:2 8:5:4 12:4:4|0:4:6 6:2:2 8:0:8','4:4:2 6:5:2 8:7:6|4:4:2 6:5:2 8:9:6|4:5:2 6:7:2 8:9:6|4:7:2 6:5:2 8:4:8'],
  S:[{n:'Coração de Neon',key:0,g:0,mv:0,mc:0,p:{v:[0,4,5,3],c:[3,0,4,5],b:[5,3,5,4]},lead:'flauta',sc:'maj'},
     {n:'Verão Eterno',key:7,g:1,mv:1,mc:1,p:{v:[5,3,0,4],c:[0,4,5,3],b:[3,3,4,4]},lead:'8bit',sc:'maj'},
     {n:'Glitter na Pista',key:2,g:0,mv:2,mc:2,p:{v:[0,5,3,4],c:[3,4,0,5],b:[5,4,5,4]},lead:'flauta',sc:'maj'},
     {n:'Estrela Pop',key:9,g:1,mv:3,mc:3,p:{v:[0,3,4,3],c:[0,4,5,3],b:[3,4,3,4]},lead:'8bit',sc:'maj'},
     {n:'Brilha Mais',key:5,g:0,mv:4,mc:4,p:{v:[3,4,2,5],c:[0,4,5,3],b:[1,4,0,0]},lead:'flauta',sc:'maj'}]},
 reggaeton:{kit:'dembow',sw:0,bt:'sub',sec:{verso:8,refrao:8,ponte:4},tiers:[88,92,96,100,104],
  g:[{ci:'stab',drum:{intro:['x...x...x...x...|...m..m.|x.x.x.x.x.x.x.x.'],verso:['x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.x.','x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.xo'],refrao:['x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.x.','x...x...x...x...|...m..m....m.mm.|x.x.x.x.x.x.x.xo'],ponte:['x.......x.......|...m..m....m..m.|x.x.x.x.x.x.x.x.']},
    bass:{intro:'0...............',verso:'0..0..0.0..0..0.',refrao:'0..0..0.0..0..7.',ponte:'0.......0.......'},ch:{intro:'................',verso:'...x..x...x..x..',refrao:'x..x..x.x..x..x.',ponte:'o...............'}},
   {ci:'epiano',drum:{intro:['x...x...x...x...|...m..m.|x.x.x.x.x.x.x.x.'],verso:['x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.x.','x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.xo'],refrao:['x...x...x...x...|...c..c....c..c.|x.x.x.x.x.x.x.x.','x...x...x...x...|...c..c....c.cc.|x.x.x.x.x.x.x.xo'],ponte:['x.......x.......|...m..m....m..m.|x.x.x.x.x.x.x.x.']},
    bass:{intro:'0...............',verso:'0...0.....0..0..',refrao:'0..0..0.0..0..0.',ponte:'0.......0.......'},ch:{intro:'................',verso:'o.......o.......',refrao:'o..x..x.o..x..x.',ponte:'o...............'}}],
  V:['0:4:2 3:4:1 6:2:2 8:4:2 11:2:1 14:0:2|0:4:2 3:4:1 6:2:2 8:0:4|0:4:2 3:4:1 6:5:2 8:4:2 11:2:1 14:0:2|0:2:2 6:0:2 8:2:6','0:2:4 6:4:2 8:2:2 11:0:1 14:2:2|0:2:4 6:4:2 8:5:2 11:4:1 14:2:2|0:2:4 6:4:2 8:2:2 11:0:1 14:2:2|0:2:2 6:0:2 8:0:8',
   '0:4:2 6:4:2 8:5:2 11:4:1 14:2:2|0:4:2 6:4:2 8:2:4|0:4:2 6:5:2 8:7:2 11:5:1 14:4:2|0:2:2 6:0:2 8:0:8','0:7:2 3:5:1 6:4:2 8:5:2 14:4:2|0:7:2 3:5:1 6:4:2 8:2:4|0:7:2 3:9:1 6:7:2 8:5:2 14:4:2|0:4:4 6:2:2 8:0:8','0:4:4 6:2:2 8:4:4 14:5:2|0:4:4 6:2:2 8:0:6|0:5:4 6:4:2 8:5:4 14:7:2|0:4:4 6:2:2 8:0:8'],
  C:['0:7:2 3:7:1 6:9:2 8:7:2 11:5:1 14:4:2|0:7:2 3:7:1 6:9:2 8:7:2 11:5:1 14:2:2|0:5:2 3:7:1 6:9:2 8:11:2 11:9:1 14:7:2|0:7:8 8:4:8','0:7:4 6:9:2 8:7:4 14:5:2|0:7:4 6:9:2 8:7:4 14:4:2|0:7:4 6:9:2 8:11:4 14:9:2|0:7:12',
   '0:4:2 3:7:1 6:9:2 8:7:2 14:4:2|0:4:2 3:7:1 6:9:2 8:7:2 14:5:2|0:4:2 3:7:1 6:9:2 8:11:2 14:9:2|0:7:4 6:4:2 8:0:8','0:9:2 3:9:1 6:7:2 8:9:2 11:7:1 14:5:2|0:9:2 3:9:1 6:7:2 8:5:4|0:9:2 3:9:1 6:7:2 8:9:2 11:11:1 14:9:2|0:7:4 6:4:2 8:0:8','0:7:2 6:7:2 8:9:2 11:7:1 14:5:2|0:7:2 6:7:2 8:9:2 11:7:1 14:4:2|0:7:2 6:9:2 8:11:2 11:9:1 14:7:2|0:9:4 6:7:2 8:7:8'],
  S:[{n:'Dembow da Noite',key:9,g:0,mv:0,mc:0,p:{v:[0,6,5,6],c:[0,6,5,6],b:[5,5,6,6]},lead:'8bit',sc:'min'},
     {n:'Calor de Verão',key:4,g:1,mv:1,mc:1,p:{v:[0,5,2,6],c:[0,5,2,6],b:[3,3,6,6]},lead:'flauta',sc:'min'},
     {n:'Fuego Lento',key:0,g:0,mv:2,mc:2,p:{v:[0,3,5,4],c:[0,3,5,4],b:[5,5,4,4]},lead:'8bit',sc:'min'},
     {n:'Perreo Intenso',key:2,g:1,mv:3,mc:3,p:{v:[0,6,5,4],c:[0,6,5,4],b:[3,3,4,4]},lead:'flauta',sc:'min'},
     {n:'Fiesta Total',key:7,g:0,mv:4,mc:4,p:{v:[0,0,5,6],c:[5,6,0,0],b:[3,3,6,6]},lead:'8bit',sc:'min'}]},
 blues:{kit:'rock',sw:.667,bt:'upright',sec:{verso:12,refrao:12,ponte:4},tiers:[70,78,86,94,102],abs:true,q:'dom7',
  g:[{ci:'organ',drum:{intro:['x.......x.......|........|x.x.x.x.x.x.x.x.'],verso:['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],refrao:['x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.x.','x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],ponte:['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.']},
    bass:{intro:'0...4...7...9...',verso:'0...4...7...9...',refrao:'0...4...7...a...',ponte:'0.......7.......'},ch:{intro:'o...............',verso:'o...............',refrao:'o.......x.x.....',ponte:'o...............'}},
   {ci:'piano',drum:{intro:['x.......x.......|........|x.x.x.x.x.x.x.x.'],verso:['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],refrao:['x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.x.'],ponte:['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.']},
    bass:{intro:'0...4...7...9...',verso:'0...4...7...a...',refrao:'0...4...7...9...',ponte:'0.......7.......'},ch:{intro:'x.....x.x.....x.',verso:'x.....x.x.....x.',refrao:'x.....x.x.x...x.',ponte:'o...............'}}],
  V:['0:7:2 2:10:2 4:12:4 10:10:2 12:7:4|0:5:2 2:7:2 4:10:4 8:7:4 12:5:4|0:3:2 2:5:2 4:7:4 8:10:4 12:7:4|0:7:8 8:0:8','0:12:4 4:10:2 6:7:2 8:10:4 12:7:4|0:12:4 4:10:2 6:7:2 8:5:4 12:3:4|0:7:2 2:10:2 4:12:4 8:10:4 12:7:4|0:7:4 4:5:4 8:0:8',
   '0:7:4 4:10:4 8:12:4 12:10:4|0:7:4 4:10:4 8:7:4 12:5:4|0:3:4 4:5:4 8:6:4 12:7:4|0:7:8 8:0:8','0:10:2 2:12:2 4:15:4 8:12:2 10:10:2 12:7:4|0:10:2 2:12:2 4:15:4 8:12:2 10:10:2 12:5:4|0:7:2 2:10:2 4:12:4 8:10:2 10:7:2 12:5:4|0:3:4 4:5:4 8:0:8','0:7:6 6:10:2 8:12:6 14:10:2|0:7:6 6:10:2 8:7:6 14:5:2|0:5:4 4:6:4 8:7:8|0:7:4 4:3:4 8:0:8'],
  C:['0:12:2 2:15:2 4:17:4 8:15:2 10:12:2 12:10:4|0:12:2 2:15:2 4:17:4 8:15:2 10:12:2 12:7:4|0:10:2 2:12:2 4:15:4 8:12:2 10:10:2 12:7:4|0:12:12','0:19:4 4:17:2 6:15:2 8:12:4 12:10:4|0:19:4 4:17:2 6:15:2 8:12:4 12:7:4|0:15:4 4:12:4 8:10:4 12:7:4|0:12:12',
   '0:12:4 4:15:4 8:17:4 12:15:4|0:12:4 4:15:4 8:12:4 12:10:4|0:12:4 4:15:4 8:17:4 12:19:4|0:12:12','0:15:2 2:17:2 4:19:4 8:17:2 10:15:2 12:12:4|0:15:2 2:17:2 4:19:4 8:17:2 10:15:2 12:10:4|0:12:2 2:15:2 4:17:4 8:15:2 10:12:2 12:10:4|0:12:8 8:7:8','0:12:6 6:15:2 8:17:6 14:15:2|0:12:6 6:15:2 8:12:6 14:10:2|0:10:4 4:12:4 8:15:8|0:12:12'],
  S:[{n:'Blues da Chuva',key:9,g:0,mv:0,mc:0,p:{v:[0,0,0,0,3,3,0,0,4,3,0,4],c:[0,3,0,0,3,3,0,0,4,3,0,4],b:[4,3,0,4]},lead:'flauta',sc:'mix'},
     {n:'Café Azul',key:4,g:1,mv:1,mc:1,p:{v:[0,0,0,0,3,3,0,0,4,3,0,4],c:[0,3,0,0,3,3,0,0,4,3,0,4],b:[4,3,0,4]},lead:'flauta',sc:'mix'},
     {n:'Estrada de Terra',key:7,g:0,mv:2,mc:2,p:{v:[0,0,0,0,3,3,0,0,4,3,0,4],c:[0,3,0,0,3,3,0,0,4,3,0,4],b:[4,3,0,4]},lead:'8bit',sc:'mix'},
     {n:'Boogie do Domingo',key:0,g:1,mv:3,mc:3,p:{v:[0,0,0,0,3,3,0,0,4,3,0,4],c:[0,3,0,0,3,3,0,0,4,3,0,4],b:[4,3,0,4]},lead:'flauta',sc:'mix'},
     {n:'Blues Elétrico',key:2,g:0,mv:4,mc:4,p:{v:[0,0,0,0,3,3,0,0,4,3,0,4],c:[0,3,0,0,3,3,0,0,4,3,0,4],b:[4,3,0,4]},lead:'8bit',sc:'mix'}]},
 lofi:{kit:'lofi',sw:.45,bt:'upright',sec:{verso:8,refrao:8,ponte:4},tiers:[70,76,82,88,94],q:'dia7',
  g:[{ci:'epiano',drum:{intro:['x.......x.......|........|x.x.x.x.x.x.x.x.'],verso:['x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.x.','x.......x.x...x.|....s.......s...|x.x.x.x.x.x.x.x.'],refrao:['x.....x.x.x.....|....s.......s...|x.x.x.x.x.x.x.x.','x.....x.x.x...x.|....s.......s...|x.x.x.x.x.x.x.x.'],ponte:['x...............|........s.......|x...x...x...x...']},
    bass:{intro:'0...............',verso:'0.......0...7...',refrao:'0.....0...7...0.',ponte:'0...............'},ch:{intro:'o.......o.......',verso:'o.....x.o.....x.',refrao:'o.....x.o...x...',ponte:'o...............'}},
   {ci:'epiano',drum:{intro:['x...............|........|x...x...x...x...'],verso:['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],refrao:['x.....x.x.......|....s.......s...|x.x.x.x.x.x.x.x.','x.....x.x.x.....|....s.......s...|x.x.x.x.x.x.x.x.'],ponte:['x...............|........s.......|x...x...x...x...']},
    bass:{intro:'0...............',verso:'0...0.......7...',refrao:'0.....0.....0.7.',ponte:'0...............'},ch:{intro:'o.......o.......',verso:'a...a...a...a...',refrao:'a.a.a.a.a.a.a.a.',ponte:'o...............'}}],
  V:['0:4:4 6:6:4 12:4:4|0:2:4 6:4:4 12:2:4|0:4:4 6:6:4 12:7:4|0:6:8 8:4:8','2:4:6 8:6:6|2:2:6 8:4:6|2:4:6 8:7:6|0:6:8 8:4:8','0:6:6 8:4:4 12:2:4|0:4:6 8:2:4 12:0:4|0:6:6 8:4:4 12:7:4|0:4:16','4:6:4 8:7:4 12:6:4|4:4:4 8:6:4 12:4:4|4:6:4 8:7:4 12:9:4|0:7:16','0:2:4 4:4:4 8:6:8|0:2:4 4:4:4 8:2:8|0:4:4 4:6:4 8:7:8|0:6:16'],
  C:['0:7:4 4:6:4 8:4:4 12:6:4|0:7:4 4:6:4 8:4:4 12:2:4|0:6:4 4:7:4 8:9:4 12:7:4|0:6:16','0:6:6 8:7:6 14:6:2|0:4:6 8:6:6 14:4:2|0:6:6 8:7:6 14:9:2|0:7:16','0:7:2 2:9:2 4:7:4 8:6:4 12:4:4|0:7:2 2:9:2 4:7:4 8:6:4 12:2:4|0:6:2 2:7:2 4:9:4 8:7:4 12:6:4|0:7:16','0:9:4 4:7:4 8:6:8|0:7:4 4:6:4 8:4:8|0:9:4 4:7:4 8:11:8|0:9:16','2:6:4 6:7:2 8:9:8|2:4:4 6:6:2 8:7:8|2:6:4 6:7:2 8:9:8|0:7:16'],
  S:[{n:'Fita Cassete',key:0,g:0,mv:0,mc:0,p:{v:[1,4,0,0],c:[0,5,1,4],b:[3,3,4,4]},lead:'flauta',sc:'maj'},
     {n:'Chuva na Janela',key:9,g:1,mv:1,mc:1,p:{v:[0,3,5,4],c:[5,3,0,4],b:[1,1,4,4]},lead:'flauta',sc:'min'},
     {n:'Café com Livro',key:5,g:0,mv:2,mc:2,p:{v:[0,5,1,4],c:[3,4,0,0],b:[1,4,0,0]},lead:'flauta',sc:'maj'},
     {n:'Sono de Gato',key:2,g:1,mv:3,mc:3,p:{v:[0,3,5,4],c:[0,2,3,4],b:[5,5,4,4]},lead:'8bit',sc:'min'},
     {n:'Madrugada Calma',key:7,g:0,mv:4,mc:4,p:{v:[5,1,4,0],c:[0,5,1,4],b:[3,3,4,4]},lead:'flauta',sc:'maj'}]}
};
/* ===== mais 5 músicas por estilo (6 a 10): melodias novas + novas combinações de tom, acordes, groove e andamento ===== */
(function(){const A=(st,o)=>{const Y=RK_STY[st];if(o.V) Y.V.push(...o.V);if(o.C) Y.C.push(...o.C);Y.tiers=o.tiers;Y.S.push(...o.S)};
 const M='min',J='maj',X='mix',P=(v,c,b)=>({v,c,b});
 A('rock',{tiers:[88,96,104,112,120,128,136,144,152,160],
  V:['0:4:2 2:4:2 4:7:2 6:4:2 8:5:4 12:4:4|0:4:2 2:4:2 4:7:2 6:4:2 8:5:4 12:2:4|0:2:2 2:2:2 4:4:2 6:2:2 8:4:4 12:5:4|0:4:6 8:2:2 10:0:6','0:0:2 4:2:2 8:4:2 12:2:2|0:0:2 4:2:2 8:4:2 12:5:2|0:2:2 4:4:2 8:5:2 12:4:2|0:4:4 4:2:4 8:0:8'],
  C:['0:9:2 2:7:2 4:9:2 6:11:2 8:9:4 12:7:4|0:9:2 2:7:2 4:9:2 6:11:2 8:9:4 12:5:4|0:7:2 2:9:2 4:7:2 6:5:2 8:7:4 12:4:4|0:7:4 4:4:4 8:0:8','0:7:2 4:7:2 8:9:4 12:7:4|0:7:2 4:7:2 8:5:4 12:4:4|0:9:2 4:9:2 8:11:4 12:9:4|0:9:4 4:7:4 8:7:8'],
  S:[{n:'Asfalto Quente',key:9,g:0,mv:5,mc:5,sh:0,p:P([0,5,6,0],[0,6,5,6],[3,3,4,4]),sc:M},{n:'Relâmpago',key:4,g:1,mv:6,mc:6,sh:0,p:P([0,0,3,4],[0,3,0,4],[5,6,5,6]),sc:M},
     {n:'Noite de Show',key:7,g:0,mv:0,mc:3,sh:1,p:P([0,2,5,6],[3,4,0,0],[3,3,6,6]),sc:M},{n:'Pedal no Fundo',key:2,g:1,mv:2,mc:5,sh:0,p:P([0,6,3,5],[5,6,0,0],[3,3,6,6]),sc:M},
     {n:'Amplificador no Dez',key:0,g:1,mv:4,mc:6,sh:-1,p:P([0,5,2,6],[0,5,6,3],[5,6,5,6]),sc:M}]});
 A('pop',{tiers:[92,98,104,110,116,122,128,134,140,146],
  V:['0:2:2 2:4:2 4:5:4 8:4:2 10:2:2 12:4:4|0:2:2 2:4:2 4:5:4 8:4:2 10:2:2 12:0:4|0:4:2 2:5:2 4:7:4 8:5:2 10:4:2 12:5:4|0:4:6 8:2:8','4:4:4 8:5:2 10:4:2 12:2:4|4:2:4 8:4:2 10:2:2 12:0:4|4:4:4 8:5:2 10:4:2 12:7:4|0:5:4 4:4:4 8:2:8'],
  C:['0:7:2 2:9:2 4:7:2 6:5:2 8:4:4 12:7:4|0:7:2 2:9:2 4:7:2 6:5:2 8:4:4 12:2:4|0:5:2 2:7:2 4:9:2 6:7:2 8:5:4 12:4:4|0:7:12','0:9:4 4:7:2 6:5:2 8:7:4 12:4:4|0:9:4 4:7:2 6:5:2 8:7:4 12:2:4|0:9:4 4:11:2 6:9:2 8:7:4 12:5:4|0:7:4 4:5:4 8:4:8'],
  S:[{n:'Sorriso de Verão',key:5,g:1,mv:5,mc:5,sh:0,p:P([0,4,5,3],[3,0,4,0],[5,3,5,4]),sc:J},{n:'Dança Comigo',key:10,g:0,mv:6,mc:6,sh:0,p:P([5,3,0,4],[0,4,5,3],[3,4,3,4]),sc:J},
     {n:'Luz do Palco',key:4,g:1,mv:0,mc:4,sh:1,p:P([0,5,3,4],[3,4,0,5],[1,4,0,0]),sc:J},{n:'Refrão Grudento',key:9,g:0,mv:3,mc:5,sh:0,p:P([0,3,5,4],[0,4,5,3],[5,4,5,4]),sc:J},
     {n:'Hit do Verão',key:2,g:1,mv:5,mc:2,sh:-1,p:P([0,4,3,3],[3,4,5,0],[3,4,3,4]),sc:J}]});
 A('reggaeton',{tiers:[84,88,92,96,100,104,108,112,116,120],
  V:['0:2:2 3:4:1 6:5:2 8:4:2 11:2:1 14:0:2|0:2:2 3:4:1 6:5:2 8:4:4|0:4:2 3:5:1 6:7:2 8:5:2 11:4:1 14:2:2|0:4:4 6:2:2 8:0:8','0:0:2 6:2:2 8:4:2 14:2:2|0:0:2 6:2:2 8:4:2 14:5:2|0:2:2 6:4:2 8:5:2 14:4:2|0:4:2 6:2:2 8:0:8'],
  C:['0:9:2 3:7:1 6:9:2 8:7:2 11:5:1 14:7:2|0:9:2 3:7:1 6:9:2 8:7:2 11:5:1 14:4:2|0:9:2 3:11:1 6:9:2 8:7:2 11:9:1 14:7:2|0:7:8 8:4:8','0:7:2 6:9:2 8:7:2 14:5:2|0:7:2 6:9:2 8:7:2 14:4:2|0:9:2 6:11:2 8:9:2 14:7:2|0:7:4 6:4:2 8:0:8'],
  S:[{n:'Calle Caliente',key:2,g:1,mv:5,mc:5,sh:0,p:P([0,6,5,6],[0,6,5,4],[3,3,6,6]),sc:M},{n:'Luna Llena',key:7,g:0,mv:6,mc:6,sh:0,p:P([0,3,5,4],[0,5,2,6],[5,5,4,4]),sc:M},
     {n:'Baile Funk Sol',key:9,g:1,mv:0,mc:2,sh:1,p:P([0,5,6,6],[0,3,6,5],[3,3,4,4]),sc:M},{n:'Noche de Fuego',key:4,g:0,mv:2,mc:5,sh:0,p:P([0,6,5,4],[0,6,5,6],[5,5,6,6]),sc:M},
     {n:'Reggaeton Total',key:0,g:1,mv:4,mc:6,sh:-1,p:P([0,5,2,6],[0,3,5,4],[3,3,6,6]),sc:M}]});
 A('blues',{tiers:[64,70,76,82,88,94,100,106,112,118],
  V:['0:10:2 2:12:2 4:10:4 8:7:4 12:10:4|0:10:2 2:12:2 4:10:4 8:7:4 12:5:4|0:7:2 2:10:2 4:7:4 8:5:4 12:3:4|0:7:8 8:0:8','0:12:6 6:10:2 8:7:4 12:10:4|0:12:6 6:10:2 8:7:4 12:5:4|0:10:4 4:7:4 8:5:4 12:3:4|0:7:4 4:5:4 8:0:8'],
  C:['0:15:2 2:12:2 4:15:4 8:17:4 12:15:4|0:15:2 2:12:2 4:15:4 8:12:4 12:10:4|0:12:2 2:15:2 4:17:4 8:15:4 12:12:4|0:12:12','0:19:6 6:17:2 8:15:4 12:12:4|0:19:6 6:17:2 8:15:4 12:10:4|0:15:4 4:17:4 8:15:4 12:12:4|0:12:12'],
  S:[{n:'Trem das Onze',key:4,g:0,mv:5,mc:5,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:X},{n:'Whisky e Chuva',key:9,g:1,mv:6,mc:6,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:X},
     {n:'Slow Blues',key:7,g:0,mv:0,mc:4,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:X},{n:'Gaita na Estrada',key:0,g:1,mv:2,mc:5,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:X},
     {n:'Meia-Noite no Bar',key:2,g:0,mv:4,mc:6,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:X}]});
 A('lofi',{tiers:[66,70,74,78,82,86,90,94,98,102],
  V:['0:4:6 8:6:4 12:4:4|0:2:6 8:4:4 12:2:4|0:4:6 8:6:4 12:7:4|0:6:16','2:6:4 8:7:4 12:6:4|2:4:4 8:6:4 12:4:4|2:6:4 8:7:4 12:9:4|0:7:16'],
  C:['0:7:4 4:9:4 8:7:8|0:6:4 4:7:4 8:6:8|0:7:4 4:9:4 8:11:8|0:9:16','0:6:2 2:7:2 4:9:6 12:7:4|0:4:2 2:6:2 4:7:6 12:6:4|0:6:2 2:7:2 4:9:6 12:11:4|0:9:16'],
  S:[{n:'Fone de Ouvido',key:2,g:1,mv:5,mc:5,sh:0,p:P([1,4,0,5],[0,5,1,4],[3,3,4,4]),sc:J},{n:'Janela Embaçada',key:9,g:0,mv:6,mc:6,sh:0,p:P([0,5,3,4],[0,3,5,4],[1,1,4,4]),sc:M},
     {n:'Chá de Camomila',key:7,g:1,mv:0,mc:2,sh:1,p:P([0,5,1,4],[3,4,0,0],[1,4,0,0]),sc:J},{n:'Livro Velho',key:4,g:0,mv:3,mc:5,sh:0,p:P([0,3,5,4],[0,2,3,4],[5,5,4,4]),sc:M},
     {n:'Última Fita',key:0,g:1,mv:4,mc:6,sh:-1,p:P([5,1,4,0],[0,5,1,4],[3,3,4,4]),sc:J}]});
})();
/* a Bea tirou do rock a 2, 5, 8 e 9: ficam as 1, 3, 4, 6, 7 e 10 (o som de flauta/8-bit de cada uma continua o da posição original) */
(function(){const DROP={rock:[1,4,7,8],pop:[0,1,2,6,8],reggaeton:[1,4,7,8],blues:[0,2,4,7,8],lofi:[1,2,3,7,9]};Object.keys(RK_STY).forEach(k=>{const Y=RK_STY[k];Y.S.forEach((d,i)=>{d.lead=i%2?'8bit':'flauta';d.bpm=Y.tiers[i]});const dr=DROP[k]||[];Y.S=Y.S.filter((d,i)=>dr.indexOf(i)<0);Y.tiers=Y.S.map(d=>d.bpm)})})();

/* ===== Baião (pedido da Bea): zabumba (grave no 1 e na 4ª semicolcheia), bacalhau no contratempo, triângulo, melodia em mixolídio com gaita (sanfona) e flauta (pífano) ===== */
(function(){const P=(v,c,b)=>({v,c,b});const IN='x..x....x..x....|........|x.x.x.x.x.x.x.x.';
 RK_STY.baiao={kit:'seca',sw:0,bt:'upright',sec:{verso:8,refrao:8,ponte:4},tiers:[],abs:true,q:'dom7',
  g:[{ci:'organ',drum:{intro:[IN],verso:['x..x....x..x....|......m.......m.|x.x.x.x.x.x.x.x.','x..x....x..x..x.|......m.......m.|x.x.x.x.x.x.x.xo'],refrao:['x..x..x.x..x..x.|......m.......m.|x.xox.xox.xox.xo','x..x..x.x..x..x.|......m..g....m.|x.xox.xox.xox.xo'],ponte:['x.......x.......|......m.......m.|x...x...x...x...']},
    bass:{intro:'0...............',verso:'0..0..7.0..0..7.',refrao:'0..0..7.0..7..0.',ponte:'0.......7.......'},ch:{intro:'o...............',verso:'o..x..x.o..x..x.',refrao:'o..x..x.o..x.xx.',ponte:'o...............'}},
   {ci:'organ',drum:{intro:[IN],verso:['x..x....x..x....|......m.......m.|x.xxx.xxx.xxx.xx','x..x..x.x..x....|......m.....g.m.|x.xxx.xxx.xxx.xo'],refrao:['x..x..x.x..x..x.|......m..g....m.|x.xox.xox.xox.xo','x..xx.x.x..xx.x.|......m..g....m.|x.xox.xox.xox.xo'],ponte:['x..x....x..x....|........m.......|x.x.x.x.x.x.x.x.']},
    bass:{intro:'0...............',verso:'0..0..0.7..7..7.',refrao:'0..0..7.0..0..7.',ponte:'0...0...7...7...'},ch:{intro:'o...............',verso:'o.....x.o.....x.',refrao:'x..x..x.x..x..x.',ponte:'o.......o.......'}}],
  V:['0:7:2 2:9:2 4:10:2 6:9:2 8:7:4 12:4:4|0:7:2 2:9:2 4:10:2 6:9:2 8:7:4 12:5:4|0:4:2 2:5:2 4:7:2 6:5:2 8:4:4 12:2:4|0:4:6 6:2:2 8:0:8',
     '0:0:3 3:2:3 6:4:2 8:7:4 12:4:4|0:0:3 3:2:3 6:4:2 8:5:4 12:2:4|0:4:3 3:5:3 6:7:2 8:10:4 12:7:4|0:9:4 4:7:4 8:4:8',
     '0:12:2 2:10:2 4:9:2 6:7:2 8:9:4 12:7:4|0:10:2 2:9:2 4:7:2 6:5:2 8:7:4 12:4:4|0:12:2 2:10:2 4:9:2 6:7:2 8:9:4 12:10:4|0:7:6 6:5:2 8:4:8',
     '0:4:2 3:4:1 4:5:2 6:7:2 8:9:6|0:4:2 3:4:1 4:5:2 6:7:2 8:5:6|0:7:2 3:7:1 4:9:2 6:10:2 8:9:6|0:7:4 4:4:4 8:0:8'],
  C:['0:12:3 3:12:3 6:10:2 8:9:4 12:7:4|0:12:3 3:12:3 6:10:2 8:9:4 12:10:4|0:14:3 3:12:3 6:10:2 8:9:4 12:7:4|0:9:4 4:10:4 8:12:8',
     '0:7:2 2:9:2 4:10:4 8:12:4 12:10:4|0:7:2 2:9:2 4:10:4 8:9:4 12:7:4|0:9:2 2:10:2 4:12:4 8:14:4 12:12:4|0:12:12',
     '0:16:3 3:14:3 6:12:2 8:10:4 12:12:4|0:14:3 3:12:3 6:10:2 8:9:4 12:10:4|0:16:3 3:14:3 6:12:2 8:10:4 12:9:4|0:7:8 8:12:8',
     '0:12:2 2:12:2 4:14:2 6:12:2 8:10:2 10:9:2 12:7:4|0:12:2 2:12:2 4:14:2 6:12:2 8:10:2 10:9:2 12:10:4|0:9:2 2:10:2 4:12:2 6:10:2 8:9:2 10:7:2 12:9:4|0:12:6 8:7:8'],
  S:[{n:'Xote da Manhã',key:7,bpm:84,g:0,mv:1,mc:1},{n:'Zabumba no Pé',key:2,bpm:90,g:0,mv:0,mc:0},{n:'Sanfona Feliz',key:9,bpm:96,g:1,mv:3,mc:1},{n:'Forró do Paul',key:4,bpm:102,g:0,mv:2,mc:3},
     {n:'Triângulo Dourado',key:0,bpm:108,g:1,mv:0,mc:2},{n:'Festa Junina',key:7,bpm:114,g:1,mv:3,mc:0},{n:'Asa do Sertão',key:2,bpm:120,g:0,mv:2,mc:2},{n:'Baião Arretado',key:9,bpm:128,g:1,mv:1,mc:3}]};
 const Y=RK_STY.baiao;Y.S.forEach((d,i)=>{d.sh=0;d.sc='mix';d.lead=i%2?'flauta':'gaita';d.p=i%2?P([0,0,3,0],[3,0,4,0],[3,3,0,0]):P([0,3,0,0],[0,3,4,0],[4,3,0,0])});Y.tiers=Y.S.map(d=>d.bpm)})();

function rkThird(m,root){const T={0:4,2:3,4:3,5:4,7:4,9:3,11:3};return T[(((m-root)%12)+12)%12]||3}
function rkN(style){return RK_STY[style]?RK_STY[style].S.length:3}
/* ===== 3 músicas COMPLEXAS por estilo (semicolcheias, caixa fantasma, bumbo sincopado, baixo e guitarra em 16 passos) =====
   Na pista do jogo a mesma tecla nunca toca duas semicolcheias seguidas e no difícil no máximo 2 peças juntas; o que não cabe na pista continua soando no fundo. */
(function(){const P=(v,c,b)=>({v,c,b});const add=(st,gs,songs)=>{const Y=RK_STY[st];Y.g.push(...gs);songs.forEach((d,k)=>{d.g=Y.g.length-gs.length+(d.g||0);d.cx=1;d.lead=d.lead||(k%2?'8bit':'flauta');Y.S.push(d);Y.tiers.push(d.bpm)})};
 const IN='x.......x.......|........|x.x.x.x.x.x.x.x.';
 add('rock',[
  {ci:'gtr',drum:{intro:[IN],verso:['x.x...x.x.x...x.|....s..g...gs..g|xxxxxxxxxxxxxxxx','x.x..xx.x.x...x.|....s..g...gs..g|xxxxxxxxxxxxxxxo'],refrao:['x.xx....x.xx..x.|....s..g....s..g|r.r.r.r.r.r.r.r.','x.xx..x.x.xx..x.|....s..g....s..g|r.r.r.r.r.r.r.r.'],ponte:['x.......x.......|....s.......s.g.|xxxxxxxxxxxxxxxx']},
   bass:{intro:'0.0.0.0.0.0.0.0.',verso:'0.00.0.00.00.0.n.',refrao:'0.0.c.0.0.0.c.0c',ponte:'0...0...0...0...'},ch:{intro:'M.mmM.mmM.mmM.mm',verso:'M.mmM.mmM.mmM.mm',refrao:'o...o.o.o...o.o.',ponte:'o.......o.......'}},
  {ci:'gtr',drum:{intro:[IN],verso:['x.x.....x.x.x.x.|....s.g.....s.g.|x.x.x.x.x.x.x.xo','x.x.....x.x.x.xx|....s.g.....s.g.|xxxxxxxxxxxxxxxx'],refrao:['x.x.x...x.x.x...|....s.gg....s.g.|r.r.r.r.r.r.r.r.','x.xxx.x.x.xxx.x.|....s.g.....s.g.|r.r.r.r.r.r.r.r.'],ponte:['x...............|........s.......|x...x...x...x...']},
   bass:{intro:'0.0.0.0.0.0.0.0.',verso:'0.0.0.0.0.0.0.0.',refrao:'0.0.0.0.0.0.0.n.',ponte:'0...............'},ch:{intro:'M.m.M.m.M.m.M.m.',verso:'M.mmM.mmM.mmM.mm',refrao:'o.o.o.o.o.o.o.o.',ponte:'m.m.m.m.m.m.m.m.'}}],
  [{n:'Solo no Escuro',key:4,bpm:118,g:0,mv:0,mc:3,sh:0,p:P([0,6,5,6],[0,5,2,6],[5,5,6,6]),sc:'min',lead:'guitarra'},
   {n:'Tempestade Elétrica',key:9,bpm:132,g:1,mv:3,mc:1,sh:1,p:P([0,0,5,6],[5,6,0,0],[3,3,6,6]),sc:'min',lead:'8bit'},
   {n:'Fúria do Palco',key:2,bpm:146,g:1,mv:6,mc:4,sh:0,p:P([0,5,6,0],[0,3,5,6],[3,3,4,4]),sc:'min',lead:'flauta'}]);
 add('pop',[
  {ci:'piano+violao',drum:{intro:[IN],verso:['x.....x.x.x.....|....c..g..g.c...|xxxxxxxxxxxxxxxx','x.....x.x.x...x.|....c..g..g.c..g|xxxxxxxxxxxxxxxo'],refrao:['x.x...x.x.x...x.|....c..g....c..g|x.o.x.o.x.o.x.o.','x.xx..x.x.xx..x.|....c..g....c..g|x.o.x.o.x.o.x.o.'],ponte:['x...............|........c.......|x.x.x.x.x.x.x.x.']},
   bass:{intro:'0...............',verso:'0..0.0..0.0.0..0',refrao:'0.0..0.00.0.0.0.',ponte:'0.......0.......'},ch:{intro:'o.......o.......',verso:'o...x.x.o...x.x.',refrao:'o.x.x.x.o.x.x.x.',ponte:'o...............'}},
  {ci:'piano+violao',drum:{intro:[IN],verso:['x.x...x.x.......|....c.g.....c.g.|x.xxx.xxx.xxx.xx','x.x...x.x.....x.|....c.g.....c.gg|x.xxx.xxx.xxx.xo'],refrao:['x.xx..x.x.xx..x.|....c.g.....c.g.|xxxxxxxxxxxxxxxx','x.xx..x.x.x.x.x.|....c.g.....c.g.|xxxxxxxxxxxxxxxo'],ponte:['x.......x.......|........c.......|x...x...x...x...']},
   bass:{intro:'0...............',verso:'0.0..0..0.0..0..',refrao:'0.00.0.00.00.0.0',ponte:'0.......0.......'},ch:{intro:'o.......o.......',verso:'o.o...x.o.o...x.',refrao:'x.x.x.x.x.x.x.x.',ponte:'o...............'}}],
  [{n:'Pista Cheia',key:0,bpm:108,g:0,mv:5,mc:5,sh:1,p:P([0,4,5,3],[3,0,4,5],[5,3,5,4]),sc:'maj'},
   {n:'Batida Digital',key:7,bpm:118,g:1,mv:6,mc:6,sh:0,p:P([5,3,0,4],[0,4,5,3],[3,4,3,4]),sc:'maj'},
   {n:'Glitter Remix',key:2,bpm:126,g:0,mv:2,mc:3,sh:-1,p:P([0,5,3,4],[3,4,0,5],[1,4,0,0]),sc:'maj'}]);
 add('reggaeton',[
  {ci:'epiano',drum:{intro:['x...x...x...x...|...m..m.|x.x.x.x.x.x.x.x.'],verso:['x...x...x...x...|...m..m.g..m.gm.|xxxxxxxxxxxxxxxx','x...x...x...x...|...m..m..g.m.gm.|xxxxxxxxxxxxxxxo'],refrao:['x...x...x...x...|...c..c..g.c..cg|xxxxxxxxxxxxxxxx','x...x...x...x...|...c..c..g.c.cc.|xxxxxxxxxxxxxxxo'],ponte:['x.......x.......|...m..m....m..m.|x.x.x.x.x.x.x.x.']},
   bass:{intro:'0...............',verso:'0..0..0.0.0.0..0',refrao:'0..0.00.0..0.0.7',ponte:'0.......0.......'},ch:{intro:'................',verso:'...x..x..x.x..x.',refrao:'x..x..x.x..x.xx.',ponte:'o...............'}},
  {ci:'epiano',drum:{intro:['x...x...x...x...|...m..m.|x.x.x.x.x.x.x.x.'],verso:['x...x...x...x..x|...m..m.g..m.g.|x.xxx.xxx.xxx.xx','x...x...x...x...|...m..m....m..m.|xxxxxxxxxxxxxxxx'],refrao:['x..xx..xx..xx..x|...c..c....c..c.|xxxxxxxxxxxxxxxx','x...x...x...x..x|...c..c..g.c..c.|xxxxxxxxxxxxxxxo'],ponte:['x.......x.......|...m..m....m..m.|x...x...x...x...']},
   bass:{intro:'0...............',verso:'0.0..0..0.0..0..',refrao:'0..00.0.0..00.0.',ponte:'0.......0.......'},ch:{intro:'................',verso:'o..x..x.o..x..x.',refrao:'x.xx..x.x.xx..x.',ponte:'o...............'}}],
  [{n:'Dembow Pesado',key:9,bpm:90,g:0,mv:0,mc:5,sh:0,p:P([0,6,5,6],[0,6,5,4],[5,5,6,6]),sc:'min'},
   {n:'Perreo Complejo',key:4,bpm:96,g:1,mv:5,mc:2,sh:1,p:P([0,5,2,6],[0,5,2,6],[3,3,6,6]),sc:'min'},
   {n:'Fuego Remix',key:0,bpm:102,g:0,mv:6,mc:6,sh:0,p:P([0,3,5,4],[0,6,5,4],[5,5,4,4]),sc:'min'}]);
 add('blues',[
  {ci:'organ',drum:{intro:[IN],verso:['x.......x.x.....|....s..g...gs..g|x.x.x.x.x.x.x.x.'],refrao:['x.x.....x.x...x.|....s..g...gs..g|x.x.x.x.x.x.x.x.'],ponte:['x.......x.......|....s.......s.g.|x.x.x.x.x.x.x.x.']},
   bass:{intro:'0...4...7...9...',verso:'0.0.4.4.7.7.9.9.',refrao:'0.0.4.4.7.7.a.a.',ponte:'0.......7.......'},ch:{intro:'o...............',verso:'o...x...o...x...',refrao:'o.x.x.x.o.x.x.x.',ponte:'o...............'}},
  {ci:'organ',drum:{intro:[IN],verso:['x.......x.......|....s.g.....s.g.|x.x.x.x.x.x.x.x.'],refrao:['x.x...x.x.x.....|....s.g.....s.g.|x.x.x.x.x.x.x.x.'],ponte:['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.']},
   bass:{intro:'0...4...7...9...',verso:'0..0.0..4..4.4..',refrao:'0.0.0.4.4.7.7.9.',ponte:'0.......7.......'},ch:{intro:'o...............',verso:'o.....x.o.....x.',refrao:'x.x.x.x.x.x.x.x.',ponte:'o...............'}}],
  [{n:'Shuffle Complicado',key:9,bpm:84,g:0,mv:5,mc:5,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:'mix'},
   {n:'Blues Veloz',key:4,bpm:104,g:1,mv:6,mc:6,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:'mix'},
   {n:'Boogie Avançado',key:7,bpm:96,g:0,mv:2,mc:3,p:P([0,0,0,0,3,3,0,0,4,3,0,4],[0,3,0,0,3,3,0,0,4,3,0,4],[4,3,0,4]),sc:'mix'}]);
 add('lofi',[
  {ci:'pad',drum:{intro:[IN],verso:['x.......x.x...x.|....s..g...gs..g|xxxxxxxxxxxxxxxx','x.....x.x.x...x.|....s..g...gs.g.|x.x.x.x.x.x.x.xo'],refrao:['x.....x.x.x.....|....s..g...gs..g|xxxxxxxxxxxxxxxx','x.x...x.x.x...x.|....s..g...gs..g|xxxxxxxxxxxxxxxo'],ponte:['x...............|........s.......|x...x...x...x...']},
   bass:{intro:'0...............',verso:'0.....0..0..7...',refrao:'0..0..0...0.7.0.',ponte:'0...............'},ch:{intro:'o.......o.......',verso:'o.....x.o...x...',refrao:'o.x...x.o.x.x...',ponte:'o...............'}},
  {ci:'pad',drum:{intro:[IN],verso:['x.....x.x.x.....|....s.g.....s.g.|x.xx.x.x.xx.x.x.','x.....x.x.x...x.|....s.g.....s.gg|x.xx.x.x.xx.x.xo'],refrao:['x..x..x.x..x....|....s.g.....s.g.|xxxxxxxxxxxxxxxx','x..x..x.x..x..x.|....s.g.....s.g.|xxxxxxxxxxxxxxxo'],ponte:['x...............|........s.......|x...x...x...x...']},
   bass:{intro:'0...............',verso:'0...0..0....7...',refrao:'0.0...0..0..0.7.',ponte:'0...............'},ch:{intro:'o.......o.......',verso:'a...a.a.a...a.a.',refrao:'a.a.a.a.a.a.a.a.',ponte:'o...............'}}],
  [{n:'Batida Quebrada',key:2,bpm:84,g:0,mv:5,mc:6,sh:0,p:P([1,4,0,5],[0,5,1,4],[3,3,4,4]),sc:'maj'},
   {n:'Jazz de Chuva',key:9,bpm:90,g:1,mv:6,mc:5,sh:1,p:P([0,5,3,4],[0,3,5,4],[1,1,4,4]),sc:'min'},
   {n:'Loop Noturno',key:7,bpm:96,g:0,mv:3,mc:2,sh:-1,p:P([5,1,4,0],[0,5,1,4],[3,3,4,4]),sc:'maj'}]);
})();
/* timbre escolhido pela Bea: blues = gaita + órgão + bateria de vassourinha */
(function(){const Y=RK_STY.blues;Y.kit='brush';Y.g.forEach(g=>{g.ci='organ'});Y.S.forEach(d=>{d.lead='gaita'})})();
/* rock: 2 com flauta, 2 com 8-bit e 2 com guitarra elétrica solo */
(function(){RK_STY.rock.S.forEach(d=>{if(d.n==='Relâmpago'||d.n==='Amplificador no Dez') d.lead='guitarra'})})();
/* lo-fi: melodia em flauta e marimba (alternando) com pad no fundo */
(function(){const Y=RK_STY.lofi;Y.g.forEach(g=>{g.ci='pad'});Y.S.forEach(d=>{d.lead=d.lead==='8bit'?'marimba':'flauta'})})();
/* ===== Curadoria (Bea, nov/2026): 5 músicas por ritmo, cada uma com UMA levada de bateria de verdade, da mais simples pra mais difícil.
   O andamento sobe junto. Formato de cada levada: [nome da levada, bpm, verso (2 compassos), refrão (2 compassos), ponte]; cada compasso = 'bumbo|caixa|chimbal' em 16 semicolcheias.
   As melodias, tons e acordes vêm das músicas que já existiam (PICK = quais ficam, pelo lugar na lista por andamento). ===== */
(function(){
 const IN='x.......x.......|........|x...x...x...x...';
 const LEV={
  rock:[
   ['bumbo e caixa',88,['x.......x.......|....s.......s...|x...x...x...x...','x.......x.......|....s.......s...|x...x...x...x...'],['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.','x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],'x.......x.......|........s.......|x...x...x...x...'],
   ['colcheias no chimbal',100,['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.','x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.x.'],['x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.x.','x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.xo'],'x.......x.......|....s.......s...|x...x...x...x...'],
   ['bumbo no "e" do 2',112,['x.....x.x.......|....s.......s...|x.x.x.x.x.x.x.x.','x.....x.x.x.....|....s.......s...|x.x.x.x.x.x.x.x.'],['x.....x.x.x.....|....s.......s...|r.r.r.r.r.r.r.r.','x.....x.x.x...x.|....s.......s...|r.r.r.r.r.r.r.r.'],'x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],
   ['bumbo sincopado',124,['x..x..x.x.......|....s.......s...|x.x.x.x.x.x.x.x.','x..x..x.x.....x.|....s.......s...|x.x.x.x.x.x.x.xo'],['x..x..x.x.x...x.|....s.......s...|r.r.r.r.r.r.r.r.','x..x..x.x.x...x.|....s.......s..g|r.r.r.r.r.r.r.r.'],'x.....x.x.......|....s.......s...|x.x.x.x.x.x.x.x.'],
   ['caixa fantasma e bumbo duplo',132,['x.....x.x.x.....|....s..g....s..g|x.x.x.x.x.x.x.x.','x..x..x.x.x...x.|....s..g....s..g|x.x.x.x.x.x.x.xo'],['x.x...x.x.x.....|....s..g....s..g|r.r.r.r.r.r.r.r.','x.x...x.x.xx..x.|....s..g....s..g|r.r.r.r.r.r.r.r.'],'x.......x.......|....s.......s.g.|x.x.x.x.x.x.x.x.']],
  pop:[
   ['quatro no chão',96,['x...x...x...x...|....c.......c...|x...x...x...x...','x...x...x...x...|....c.......c...|x...x...x...x...'],['x...x...x...x...|....c.......c...|x.x.x.x.x.x.x.x.','x...x...x...x...|....c.......c...|x.x.x.x.x.x.x.x.'],'x.......x.......|....c.......c...|x...x...x...x...'],
   ['chimbal aberto no contratempo',104,['x...x...x...x...|....c.......c...|x.o.x.o.x.o.x.o.','x...x...x...x...|....c.......c...|x.o.x.o.x.o.x.o.'],['x...x...x...x...|....c.......c...|x.o.x.o.x.o.x.o.','x...x...x...x.x.|....c.......c...|x.o.x.o.x.o.x.o.'],'x...x...x...x...|........c.......|x...x...x...x...'],
   ['bumbo antecipado',112,['x.....x.x.......|....c.......c...|x.x.x.x.x.x.x.x.','x.....x.x.....x.|....c.......c...|x.x.x.x.x.x.x.x.'],['x.x...x.x.x...x.|....c.......c...|x.o.x.o.x.o.x.o.','x.x...x.x.x...x.|....c.......c...|x.o.x.o.x.o.x.o.'],'x.......x.......|....c.......c...|x.x.x.x.x.x.x.x.'],
   ['pop dançante',120,['x..x..x.x...x...|....c.......c...|x.x.x.x.x.x.x.x.','x..x..x.x...x.x.|....c.......c...|x.x.x.x.x.x.x.xo'],['x...x..xx...x...|....c.......c...|x.o.x.o.x.o.x.o.','x...x..xx...x.x.|....c.......c..g|x.o.x.o.x.o.x.o.'],'x...x...x...x...|....c.......c...|x.x.x.x.x.x.x.x.'],
   ['caixa fantasma',126,['x.....x.x.......|....c..g....c...|x.x.x.x.x.x.x.x.','x.....x.x.x.....|....c..g....c..g|x.x.x.x.x.x.x.xo'],['x.x...x.x...x...|....c..g....c..g|x.o.x.o.x.o.x.o.','x.x...x.x.x...x.|....c..g....c..g|x.o.x.o.x.o.x.o.'],'x...............|........c.......|x.x.x.x.x.x.x.x.']],
  blues:[
   ['pulso do blues',70,['x.......x.......|....s.......s...|x...x...x...x...'],['x.......x.......|....s.......s...|x...x...x...x...'],'x.......x.......|....s.......s...|x...x...x...x...'],
   ['shuffle no chimbal',80,['x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],['x.......x.x.....|....s.......s...|x.x.x.x.x.x.x.x.'],'x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],
   ['shuffle com bumbo duplo',90,['x.....x.x.......|....s.......s...|x.x.x.x.x.x.x.x.'],['x.....x.x.....x.|....s.......s...|x.x.x.x.x.x.x.x.'],'x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],
   ['shuffle com caixa fantasma',100,['x.......x.x.....|....s.g.....s.g.|x.x.x.x.x.x.x.x.'],['x.x.....x.x...x.|....s.g.....s.g.|x.x.x.x.x.x.x.x.'],'x.......x.......|....s.......s...|x.x.x.x.x.x.x.x.'],
   ['boogie',110,['x.x...x.x.x...x.|....s.g...g.s.g.|x.x.x.x.x.x.x.x.'],['x.x...x.x.x.x.x.|....s.g...g.s.g.|x.x.x.x.x.x.x.x.'],'x.......x.......|....s.......s.g.|x.x.x.x.x.x.x.x.']],
  reggaeton:[
   ['bumbo no tempo',84,['x...x...x...x...|......m.......m.|x...x...x...x...','x...x...x...x...|......m.......m.|x...x...x...x...'],['x...x...x...x...|...m..m.......m.|x...x...x...x...','x...x...x...x...|...m..m.......m.|x...x...x...x...'],'x.......x.......|......m.......m.|x...x...x...x...'],
   ['dembow',90,['x...x...x...x...|...m..m....m..m.|x...x...x...x...','x...x...x...x...|...m..m....m..m.|x...x...x...x...'],['x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.x.','x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.x.'],'x.......x.......|...m..m....m..m.|x...x...x...x...'],
   ['dembow com chimbal',96,['x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.x.','x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.xo'],['x...x...x...x...|...c..c....c..c.|x.x.x.x.x.x.x.x.','x...x...x...x...|...c..c....c.cc.|x.x.x.x.x.x.x.xo'],'x.......x.......|...m..m....m..m.|x.x.x.x.x.x.x.x.'],
   ['dembow com variação',102,['x...x...x...x...|...m..m....m.mm.|x.x.x.x.x.x.x.x.','x...x..xx...x...|...m..m....m..m.|x.x.x.x.x.x.x.xo'],['x...x..xx...x...|...c..c....c..c.|x.o.x.o.x.o.x.o.','x...x..xx...x.x.|...c..c....c.cc.|x.o.x.o.x.o.x.o.'],'x...x...x...x...|...m..m....m..m.|x.x.x.x.x.x.x.x.'],
   ['perreo',108,['x...x..xx...x...|...m..m..g.m..m.|x.x.x.x.x.x.x.x.','x...x..xx...x.x.|...m..m..g.m.mm.|x.x.x.x.x.x.x.xo'],['x..xx...x..xx...|...c..c....c..c.|x.o.x.o.x.o.x.o.','x..xx..xx..xx...|...c..c..g.c.cc.|x.o.x.o.x.o.x.o.'],'x.......x.......|...m..m....m..m.|x.x.x.x.x.x.x.x.']],
  baiao:[
   ['zabumba',84,['x..x....x..x....|........|x...x...x...x...','x..x....x..x....|........|x...x...x...x...'],['x..x....x..x....|......m.......m.|x...x...x...x...','x..x....x..x....|......m.......m.|x...x...x...x...'],'x.......x.......|......m.......m.|x...x...x...x...'],
   ['zabumba com bacalhau',92,['x..x....x..x....|......m.......m.|x...x...x...x...','x..x....x..x....|......m.......m.|x...x...x...x...'],['x..x....x..x....|......m.......m.|x.x.x.x.x.x.x.x.','x..x....x..x..x.|......m.......m.|x.x.x.x.x.x.x.x.'],'x..x....x..x....|........m.......|x...x...x...x...'],
   ['baião com triângulo',100,['x..x....x..x....|......m.......m.|x.x.x.x.x.x.x.x.','x..x....x..x..x.|......m.......m.|x.x.x.x.x.x.x.xo'],['x..x..x.x..x..x.|......m.......m.|x.x.x.x.x.x.x.x.','x..x..x.x..x..x.|......m.......m.|x.x.x.x.x.x.x.xo'],'x.......x.......|......m.......m.|x...x...x...x...'],
   ['baião cheio',110,['x..x..x.x..x..x.|......m.......m.|x.x.x.x.x.x.x.x.','x..x..x.x..x..x.|......m..g....m.|x.x.x.x.x.x.x.xo'],['x..x..x.x..x..x.|......m..g....m.|x.xox.xox.xox.xo','x..x..x.x..x..x.|......m..g....m.|x.xox.xox.xox.xo'],'x..x....x..x....|........m.......|x.x.x.x.x.x.x.x.'],
   ['forró arretado',120,['x..x..x.x..x..x.|......m..g....m.|x.xox.xox.xox.xo','x..xx.x.x..xx.x.|......m..g....m.|x.xox.xox.xox.xo'],['x..xx.x.x..xx.x.|......m..g..g.m.|x.xox.xox.xox.xo','x..xx.x.x..xx.x.|......m.gg....m.|x.xox.xox.xox.xo'],'x..x....x..x....|......m.......m.|x.x.x.x.x.x.x.x.']]};
 /* quais melodias ficam: mede cada música antiga (notas, notas fora do tempo, alturas diferentes) e pega 5, da mais simples pra mais cheia. Assim o Piano Hero e o Beat Hero também sobem de dificuldade. */
 const peso=function(Y,d){const ns=mt(Y.V[d.mv]).concat(mt(Y.C[d.mc])).reduce(function(a,b){return a.concat(b)},[]);const alt=new Set(ns.map(function(n){return n[1]})).size;return ns.length+ns.filter(function(n){return n[0]%4!==0}).length*1.5+ns.filter(function(n){return n[0]%2!==0}).length*3+alt*1.5};
 Object.keys(LEV).forEach(function(st){const Y=RK_STY[st];if(!Y) return;const base=Y.g[0],alt=Y.g[1]||Y.g[0];
  const ord=Y.S.map(function(d,i){return {d:d,b:peso(Y,d),i:i}}).sort(function(a,b){return a.b-b.b||a.i-b.i});const N=ord.length,PK=[0,1,2,3,4].map(function(k){return Math.round(k*(N-1)/4)});
  Y.g=LEV[st].map(function(L,k){const src=k%2?alt:base;return {ci:src.ci,lev:L[0],drum:{intro:[IN],verso:L[2],refrao:L[3],ponte:[L[4]]},bass:src.bass,ch:src.ch}});
  Y.S=LEV[st].map(function(L,k){const o=ord[PK[k]];const d=Object.assign({},o.d);d.g=k;d.bpm=L[1];d.lev=L[0];delete d.cx;return d});
  Y.tiers=Y.S.map(function(d){return d.bpm})});
})();

/* pop: melodia no sinte com piano dobrando, acompanhamento de piano + violão */
(function(){const Y=RK_STY.pop;Y.g.forEach(g=>{g.ci='piano+violao'});Y.S.forEach(d=>{d.lead='sinte';d.lead2=[{k:'piano',off:0,v:1}]})})();
/* reggaeton: 3 conjuntos de instrumentos (flauta, steel drum, pluck, sempre com piano elétrico) e 2 baterias (seca e apertada, congas) alternando */
(function(){const Y=RK_STY.reggaeton,sets=[['flauta','epiano'],['steeldrum','epiano'],['pluck','epiano']];Y.S.forEach((d,i)=>{d.lead=sets[i%3][0];d.ci=sets[i%3][1];d.kit=['seca','conga'][i%2]})})();
const RK_TIER_NAMES=['calminha','devagar','médio','rápido','turbo'];
function rkStyleSong(style,i){const Y=RK_STY[style],D=Y.S[i%Y.S.length],G=Y.g[D.g];return {id:style+'-'+i,style,i,name:D.n,lev:D.lev||'',bpm:Y.tiers[i%Y.S.length],root:48+D.key,minor:D.sc==='min'||style==='blues',seed:hash('rk-'+style+i),rk:i,rkStyle:style,kit:D.kit||Y.kit,lead:D.lead,lead2:D.lead2,pv:D.p.v,pc:D.p.c,pb:D.p.b}}
/* arranjo: devolve o mesmo formato de rsArrange ({st,mel,drums,ev,chords,dur,bars,lead}) */
const RK_OVR={};
function rkArrange(S,short,minSec){const Y=RK_STY[S.rkStyle],D=Y.S[S.rk%Y.S.length],G=Object.assign({},Y.g[D.g],D.ci?{ci:D.ci}:{},RK_OVR.ci?{ci:RK_OVR.ci}:{});const st=60/S.bpm/4;const sc=RK_SC[D.sc];const SEC=Y.sec;const sw=Y.sw||0;
  let secs;const cyc=[['verso',SEC.verso],['refrao',SEC.refrao],['verso',SEC.verso],['refrao',SEC.refrao],['ponte',SEC.ponte],['refrao',SEC.refrao]];
  if(minSec&&!short){secs=[['intro',2]];let tot=2;for(let k=0;tot*16*st<minSec;k++){const c=cyc[k%cyc.length];secs.push(c);tot+=c[1]}secs.push(['fim',2])}
  else secs=short?[['intro',2],['verso',SEC.verso],['refrao',SEC.refrao],['fim',2]]:[['intro',2]].concat(cyc).concat([['fim',2]]);
  const ev=[],mel=[],drums=[],chords=[];let bar=0;const lead=1;const T=(b,s)=>(lead+b)*16*st+s*st+(sw&&s%4===2?sw*st:0);
  const toneAt=i=>S.root+sc[((i%7)+7)%7]+12*Math.floor(i/7);
  const gtrRoot=semi=>40+((((S.root+semi)-40)%12)+12)%12;
  const pitchOf=semi=>S.root+12+semi;
  const IV={'0':0,'3':3,'4':4,'5':5,'7':7,'9':9,'a':10,'b':11,'c':12};
  const mP={verso:mt(Y.V[D.mv]),refrao:mt(Y.C[D.mc])};mP.ponte=mP.refrao.map(b=>{const k=b.filter(n=>n[0]%8===0);return k.length?k:b.slice(0,1)});
  const seen={};
  secs.forEach(([kind,n],si)=>{const kd=kind==='fim'?'verso':kind;const pk=kind==='intro'||kind==='fim'?'v':kind==='verso'?'v':kind==='refrao'?'c':'b';const prog=D.p[pk];
    for(let b=0;b<n;b++){const di=kind==='intro'||kind==='fim'?prog[0]:prog[b%prog.length];const nxt=(b+1<n)?(kind==='intro'?prog[0]:prog[(b+1)%prog.length]):di;const B=bar+b;const sectionStart=b===0,last=b===n-1;
      const rootSemi=sc[((di%7)+7)%7],nextSemi=sc[((nxt%7)+7)%7];
      let tones;if(Y.q==='dom7') tones=[0,4,7,10].map(x=>S.root+12+rootSemi+x);else{const k=Y.q==='dia7'?[0,2,4,6]:[0,2,4];tones=k.map(x=>toneAt(di+x)+12)}
      chords.push({t:T(B,0),ms:tones,d:16*st,deg:rootSemi,bar:B,kind});
      const D1=(s,l,snd,v)=>drums.push({t:T(B,s),lane:l,snd,v:v==null?1:v,bar:B,kind});
      const dk=kind==='fim'?'verso':kind;
      /* ---- bateria ---- */
      if(kind==='fim'){if(b===0){D1(0,0,'kick');D1(0,2,'crash')}}
      else if(kind==='intro'&&b===0){}
      else{const pats=G.drum[dk]||G.drum.verso;const P=pats[b%pats.length].split('|');const Pk=P[0],Ps=P[1]||'',Ph=P[2]||'';const filler=(b===n-1)?'big':(b%4===3&&kind!=='intro')?'small':null;
        for(let s=0;s<16;s++){const kc=Pk[s],sc2=Ps[s],hc=Ph[s];const inFill=filler&&s>=(filler==='big'?8:12);
          if(kc==='x'&&!(inFill&&filler==='big')) D1(s,0,'kick',s%8===0?1:.85);
          if(!inFill){if(sc2==='s') D1(s,1,'snare',1);else if(sc2==='g') D1(s,1,'snare',.38);else if(sc2==='c') D1(s,1,'clap',1);else if(sc2==='m') D1(s,1,'rim',.9)}
          if(inFill) continue;if(sectionStart&&si>0&&s===0) continue;
          if(hc==='x') D1(s,2,'hhc',s%4===0?.85:.55);else if(hc==='o') D1(s,2,'hho',.7);else if(hc==='r') D1(s,2,s%4===0?'cow':'semi',s%4===0?.8:.6)}
        if(sectionStart&&si>0) D1(0,2,'crash',1);
        if(filler==='big'){[[8,1,'snare'],[10,3,'tom1'],[12,3,'tom2'],[14,3,'floor']].forEach(([s,l,sd])=>D1(s,l,sd,.95));D1(15,1,'snare',.7)}
        else if(filler==='small'){[[12,1,'snare'],[14,3,'tom1']].forEach(([s,l,sd])=>D1(s,l,sd,.85))}
        else if(kind==='intro'&&b===1){D1(12,1,'snare',.8);D1(14,1,'snare',.9)}}
      /* ---- baixo ---- */
      if(kind!=='fim'&&!(kind==='intro'&&b===0)){const bp=G.bass[dk]||G.bass.verso;const hits=[];for(let s=0;s<16;s++) if(bp[s]!=='.') hits.push(s);
        hits.forEach((s,hi)=>{const ch=bp[s];let m=S.root+rootSemi-12;if(ch==='n') m=S.root+nextSemi-12;else m+=IV[ch]||0;const nx=hi+1<hits.length?hits[hi+1]:16;const ds=Math.min(nx-s,ch==='n'?2:Y.bt==='sub'?6:8);
          ev.push({t:T(B,s),k:'rkb',m,d:Math.max(.06,ds*st*(ds<=2?.85:.92)),v:s%4===0?1:.85,tm:RK_OVR.bt||Y.bt})})}
      /* ---- guitarra base (rock) ou acompanhamento (teclado, órgão, sintetizador) ---- */
      const cp=(G.ch[dk]||G.ch.verso);
      if(kind==='fim'){if(b===0){if(G.ci==='gtr') ev.push({t:T(B,0),k:'rgp',m:gtrRoot(rootSemi),d:st*14,v:1,mu:false});else ev.push({t:T(B,0),k:'rkc',ms:tones,d:st*14,v:.9,ci:G.ci})}}
      else{const hits=[];for(let s=0;s<16;s++) if(cp[s]!=='.') hits.push(s);let ai=0;
        hits.forEach((s,hi)=>{const ch=cp[s];const nx=hi+1<hits.length?hits[hi+1]:16;
          if(G.ci==='gtr'){const mu=ch==='m'||ch==='M';ev.push({t:T(B,s),k:'rgp',m:gtrRoot(rootSemi),d:Math.max(.08,(nx-s)*st*(mu?.6:1)),v:ch==='M'?1:ch==='m'?.72:.95,mu})}
          else if(ch==='a'){ev.push({t:T(B,s),k:'rkc',ms:[tones[ai%tones.length]+(ai%tones.length===0?0:0)],d:Math.max(.12,(nx-s)*st*1.2),v:.8,ci:G.ci});ai++}
          else ev.push({t:T(B,s),k:'rkc',ms:tones,d:Math.max(.1,(nx-s)*st*(ch==='x'?.7:.95)),v:ch==='x'?.8:.9,ci:G.ci})})}
      /* ---- melodia ---- */
      if(kind==='verso'||kind==='refrao'||kind==='ponte'){const M=mP[kind];const tpl=M[b%M.length]||[];let rootIdx=di;if(rootIdx>3) rootIdx-=7;
        tpl.forEach(([s,rel,ds])=>{let m,idx;if(Y.abs){m=pitchOf(rel);idx=rel}else{idx=rootIdx+rel+(D.sh||0);m=toneAt(idx)+12}
          mel.push({t:T(B,s),m,idx,d:ds*st,ds,bar:B,step:s,kind})})}
    }
    bar+=n});
  mel.sort((a,b)=>a.t-b.t);drums.sort((a,b)=>a.t-b.t);ev.sort((a,b)=>a.t-b.t);
  const pre=[];for(let s=0;s<4;s++) pre.push({t:s*4*st,k:'click',v:s?.6:1});
  return {st,mel,drums,ev:pre.concat(ev),chords,dur:T(bar,0)+1.5,bars:bar,lead}}
/* ===== timbres escolhíveis (rock): melodia, guitarra base e kit de bateria ===== */
const RK_SND={lead:'guitarra',gtr:'distorcida',kit:'rock',ride:'ride'};
const RK_RIDES=[['ride','Prato de condução (ride)'],['hhc','Chimbal fechado'],['semi','Chimbal semiaberto'],['aro','Aro da caixa (side stick)'],['shaker','Ovinho (shaker)'],['cowbell','Cowbell']];
const RK_LEADS=[['flauta','Flauta'],['8bit','8-bit (videogame)']];
try{const l=localStorage.getItem('bt-rz-lead');if(l==='8bit'||l==='flauta') RK_SND.lead=l;else RK_SND.lead='flauta'}catch(e){RK_SND.lead='flauta'}
const RK_GTRS=[['distorcida','Distorcida (rock pesado)'],['crunch','Crunch (rock clássico)'],['limpa','Limpa (com chorus)']];
const RK_KITS=[['rock','Rock (acústica)'],['seca','Seca e apertada'],['eletro','Eletrônica 808'],['lofi','Lo-fi empoeirada']];
function rkNote(m){return 440*Math.pow(2,(m-69)/12)}
function rkLeadX(kind,m,t,d,v){const c=AE.get();d=Math.max(.1,d||.3);v=v||.8;const f=rkNote(m);
  const env=(g,pk,att,dec,sus,rel)=>{att=Math.min(att,.012);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+att);g.gain.setTargetAtTime(pk*sus,t+att,dec);g.gain.setTargetAtTime(0,t+d,rel)};
  const out=(g,rv)=>{g.connect(AE.master);if(rv){const s=c.createGain();s.gain.value=rv;g.connect(s);s.connect(AE.rev)}};
  const osc=(type,fr,det)=>{const o=c.createOscillator();o.type=type;o.frequency.value=fr;if(det) o.detune.value=det;return o};
  const run=(os,end)=>os.forEach(o=>{o.start(t);o.stop(t+end)});
  const vibr=(o,del,dep,rate)=>{const lf=c.createOscillator(),lg=c.createGain();lf.frequency.value=rate||5.2;lg.gain.setValueAtTime(0,t);lg.gain.setValueAtTime(0,t+del);lg.gain.linearRampToValueAtTime(dep,t+del+.25);lf.connect(lg);lg.connect(o.detune);lf.start(t);lf.stop(t+d+.6)};
  const breath=(fq,lvl,dest)=>{const n=AE.noiseSrc(t,Math.min(d+.2,1.5)),bp=AE.filt('bandpass',fq,1.4),ng=c.createGain();ng.gain.setValueAtTime(lvl,t);ng.gain.setTargetAtTime(lvl*.4,t+.05,.2);n.connect(bp);bp.connect(ng);ng.connect(dest)};
  if(kind==='gaita'){const g=c.createGain(),bp=AE.filt('bandpass',1700,1.1),lp=AE.filt('lowpass',3600,.7);env(g,v*.26,.03,.12,.85,.07);const o=osc('sawtooth',f),o2=osc('square',f,9);o.detune.setValueAtTime(-35,t);o.detune.linearRampToValueAtTime(0,t+.07);const og=c.createGain();og.gain.value=.5;o2.connect(og);o.connect(bp);og.connect(bp);bp.connect(lp);lp.connect(g);vibr(o,.2,14,5.6);breath(2600,.05,g);out(g,.22);run([o,o2],d+.5);return}
  if(kind==='sax'){const g=c.createGain(),lp=AE.filt('lowpass',2300,.8),pk=AE.filt('peaking',950,1.6);pk.gain.value=7;env(g,v*.24,.04,.12,.9,.08);const o=osc('sawtooth',f),o2=osc('square',f,-6);const og=c.createGain();og.gain.value=.4;o2.connect(og);o.connect(pk);og.connect(pk);pk.connect(lp);lp.connect(g);vibr(o,.18,16,5);vibr(o2,.18,16,5);breath(3000,.06,g);out(g,.25);run([o,o2],d+.5);return}
  if(kind==='trompete'){const g=c.createGain(),bp=AE.filt('bandpass',1300,2.2),lp=AE.filt('lowpass',3000,.7);env(g,v*.3,.025,.1,.85,.06);const o=osc('sawtooth',f),o2=osc('sawtooth',f,5);o.connect(bp);o2.connect(bp);bp.connect(lp);lp.connect(g);vibr(o,.25,10,5.3);out(g,.2);run([o,o2],d+.5);return}
  if(kind==='vibra'){const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.3,t+.004);g.gain.setTargetAtTime(0,t+.01,Math.min(.9,.3+d*.5));const tr=c.createOscillator(),tg=c.createGain();tr.frequency.value=5;tg.gain.value=.18;tr.connect(tg);tg.connect(g.gain);[[1,1],[3.99,.18],[10,.04]].forEach(([r,a])=>{const o=osc('sine',f*r),og=c.createGain();og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+2)});tr.start(t);tr.stop(t+2);out(g,.3);return}
  if(kind==='marimba'){const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.36,t+.003);g.gain.setTargetAtTime(0,t+.005,.12);[[1,1],[4,.28],[9.2,.06]].forEach(([r,a])=>{const o=osc('sine',f*r),og=c.createGain();og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+.8)});out(g,.2);return}
  if(kind==='violao'){AE.pluck(m,t,v*.9);return}
  if(kind==='steeldrum'){const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.3,t+.003);g.gain.setTargetAtTime(0,t+.01,.22);[[1,1],[2.01,.5],[3.02,.2],[4.1,.08]].forEach(([r,a])=>{const o=osc('sine',f*r),og=c.createGain();og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+1.2)});out(g,.25);return}
  if(kind==='acordeon'){const g=c.createGain(),bp=AE.filt('bandpass',1400,.8),lp=AE.filt('lowpass',3500,.7);env(g,v*.24,.03,.1,.9,.06);const o=osc('sawtooth',f,-8),o2=osc('square',f,8),o3=osc('sawtooth',f*2,0);const og=c.createGain();og.gain.value=.3;o3.connect(og);o.connect(bp);o2.connect(bp);og.connect(bp);bp.connect(lp);lp.connect(g);const tr=c.createOscillator(),tg=c.createGain();tr.frequency.value=6;tg.gain.value=.12;tr.connect(tg);tg.connect(g.gain);tr.start(t);tr.stop(t+d+.6);out(g,.2);run([o,o2,o3],d+.5);return}
  if(kind==='pluck'){const g=c.createGain(),lp=AE.filt('lowpass',500,2);lp.frequency.setValueAtTime(4200,t);lp.frequency.exponentialRampToValueAtTime(500,t+.28);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.3,t+.004);g.gain.setTargetAtTime(0,t+.01,.16);const o=osc('sawtooth',f),o2=osc('square',f,7);o.connect(lp);o2.connect(lp);lp.connect(g);out(g,.3);run([o,o2],1.4);return}
  if(kind==='guitblues'){const g=c.createGain(),ws=c.createWaveShaper(),lp=AE.filt('lowpass',3000,.7),pk=AE.filt('peaking',1500,1.1);pk.gain.value=4;const cu=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cu[i]=Math.tanh(x*2.4)}ws.curve=cu;env(g,v*.22,.006,.35,.55,.1);const o=osc('sawtooth',f),o2=osc('triangle',f*2);const og=c.createGain();og.gain.value=.2;o.detune.setValueAtTime(-90,t);o.detune.linearRampToValueAtTime(0,t+.07);o2.connect(og);const pre=c.createGain();pre.gain.value=.6;o.connect(pre);og.connect(pre);pre.connect(ws);ws.connect(pk);pk.connect(lp);lp.connect(g);vibr(o,.22,15,5.4);out(g,.25);run([o,o2],d+.6);return}
  if(kind==='guitarra') return rkLead(m,t,d,v);
  if(kind==='piano'){AE.noteOn(m,.75,t);AE.noteOff(m,t+d);return}
  if(kind==='sinte'){const g=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=4;lp.frequency.setValueAtTime(5200,t);lp.frequency.exponentialRampToValueAtTime(1300,t+Math.min(d,.5));env(g,v*.13,.01,.25,.7,.09);
    const os=[-12,0,12].map(x=>osc('sawtooth',f,x));os.forEach(o=>o.connect(lp));lp.connect(g);out(g,.2);run(os,d+.7);return}
  if(kind==='epiano'){const g=c.createGain();env(g,v*.3,.004,.5,.1,.15);const car=osc('sine',f),mod=osc('sine',f*14),mg=c.createGain();mg.gain.setValueAtTime(f*2.2,t);mg.gain.exponentialRampToValueAtTime(f*.1,t+.35);mod.connect(mg);mg.connect(car.frequency);
    const car2=osc('sine',f,4),g2=c.createGain();g2.gain.value=.4;car.connect(g);car2.connect(g2);g2.connect(g);out(g,.22);run([car,mod,car2],d+.8);return}
  if(kind==='orgao'){const g=c.createGain();env(g,v*.17,.012,.05,.9,.05);[[1,1],[2,.8],[3,.5],[4,.4],[.5,.6]].forEach(([r,a])=>{const o=osc('sine',f*r),og=c.createGain();og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+d+.4)});
    const lfo=osc('sine',6.5),lg=c.createGain();lg.gain.value=.05;lfo.connect(lg);lg.connect(g.gain);lfo.start(t);lfo.stop(t+d+.4);out(g,.15);return}
  if(kind==='flauta'){const g=c.createGain();env(g,v*.32,.05,.1,.9,.06);const o=osc('sine',f),o2=osc('triangle',f*2);const og=c.createGain();og.gain.value=.12;o2.connect(og);
    const vib=osc('sine',5),vg=c.createGain();vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(7,t+.4);vib.connect(vg);vg.connect(o.detune);
    const n=AE.noiseSrc(t,Math.min(d,1)),bp=AE.filt('bandpass',f*2,3),ng=c.createGain();ng.gain.value=.05;n.connect(bp);bp.connect(ng);ng.connect(g);
    o.connect(g);og.connect(g);out(g,.3);run([o,o2,vib],d+.5);return}
  if(kind==='caixinha'){const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.28,t+.003);g.gain.setTargetAtTime(0,t+.01,.22);
    [[1,1],[2.756,.3],[5.4,.12],[8.9,.05]].forEach(([r,a])=>{const o=osc('sine',f*2*r),og=c.createGain();og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+1.4)});out(g,.4);return}
  if(kind==='8bit'){const g=c.createGain();env(g,v*.14,.003,.05,.8,.03);const o=osc('square',f),o2=osc('square',f*2);const og=c.createGain();og.gain.value=.25;o2.connect(og);o.connect(g);og.connect(g);out(g,.05);run([o,o2],d+.3);return}
  return rkLead(m,t,d,v)}
function rkRide(kind,t,vel){const c=AE.get();const out=c.createGain();out.gain.value=vel;out.connect(AE.master);const rv=c.createGain();rv.gain.value=.12;out.connect(rv);rv.connect(AE.rev);
  if(AE.onDrum) try{AE.onDrum('ride',t)}catch(e){}
  const noise=(type,fq,q,dur,pk)=>{const n=AE.noiseSrc(t,dur),f=AE.filt(type,fq,q),g=c.createGain();AE.env(g,t,pk,dur,.001);n.connect(f);f.connect(g);g.connect(out)};
  if(kind==='hhc') return AE._drum0('hhc',t,vel);
  if(kind==='semi'){AE.metal(t,40,.16,.55,10000,6500,out);return}
  if(kind==='aro'){noise('bandpass',2200,1.5,.05,.8);const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(600,t+.04);AE.env(g,t,.6,.05,.001);o.connect(g);g.connect(out);o.start(t);o.stop(t+.08);return}
  if(kind==='shaker'){noise('highpass',6500,.6,.07,.45);return}
  if(kind==='cowbell'){const bp=AE.filt('bandpass',800,2.5),g=c.createGain();[560,845].forEach(f=>{const o=c.createOscillator();o.type='square';o.frequency.value=f;o.connect(bp);o.start(t);o.stop(t+.3)});bp.connect(g);AE.env(g,t,.5,.22,.001);g.connect(out);return}
  AE._drum0('ride',t,vel)}
/* kits de bateria alternativos: o kit "rock" é o AE.drum original */
function rkKitDrum(kit,name,t,vel){const c=AE.get();const out=c.createGain();out.gain.value=vel;out.connect(AE.master);const rv=c.createGain();rv.gain.value=kit==='lofi'?.3:kit==='seca'?.04:.15;out.connect(rv);rv.connect(AE.rev);
  if(AE.onDrum) try{AE.onDrum(name,t)}catch(e){}
  const tone=(type,f0,f1,dur,pk,dest)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur*.7);AE.env(g,t,pk,dur,.002);o.connect(g);g.connect(dest||out);o.start(t);o.stop(t+dur+.05)};
  const noise=(type,fq,q,dur,pk,dest)=>{const n=AE.noiseSrc(t,dur),f=AE.filt(type,fq,q),g=c.createGain();AE.env(g,t,pk,dur,.001);n.connect(f);f.connect(g);g.connect(dest||out)};
  let dst=out;if(kit==='lofi'){const lp=AE.filt('lowpass',3200,.7);lp.connect(out);dst=lp}
  const T=(f0,f1,dur,pk)=>tone('sine',f0,f1,dur,pk,dst);
  if(kit==='conga'){switch(name){
    case 'kick':T(95,50,.4,1.15);break;
    case 'snare':tone('sine',330,290,.12,.8,dst);noise('bandpass',2500,1,.04,.6);break;
    case 'hhc':noise('highpass',7000,.5,.06,.38);break;case 'hho':noise('highpass',6500,.5,.16,.34);break;
    case 'tom1':T(200,170,.25,1);break;case 'tom2':T(260,225,.2,1);break;case 'floor':T(130,105,.3,1);break;
    default:AE._drum0(name,t,vel)}return}
  if(kit==='claps'){switch(name){
    case 'kick':T(120,38,.85,1.5);break;
    case 'snare':rkClap(t,vel*.95);noise('bandpass',2600,1.4,.04,.35);break;
    case 'hhc':noise('highpass',9500,.6,.03,.5);break;case 'hho':noise('highpass',8500,.6,.22,.42);break;
    case 'tom1':T(240,140,.4,1);break;case 'tom2':T(180,100,.45,1);break;case 'floor':T(125,70,.6,1.1);break;
    default:AE._drum0(name,t,vel)}return}
  if(kit==='brush'){switch(name){
    case 'kick':T(100,48,.35,.9);break;
    case 'snare':{const n=AE.noiseSrc(t,.4),bp=AE.filt('bandpass',3800,.8),g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.35,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+.3);n.connect(bp);bp.connect(g);g.connect(dst);break}
    case 'hhc':noise('highpass',8000,.5,.04,.25);break;case 'hho':noise('highpass',7500,.5,.2,.22);break;
    case 'crash':noise('highpass',4500,.5,1.2,.3);break;
    case 'tom1':T(220,130,.35,.8);break;case 'tom2':T(170,100,.4,.8);break;case 'floor':T(120,70,.5,.9);break;
    default:AE._drum0(name,t,vel)}return}
  if(kit==='pop'){switch(name){
    case 'kick':T(150,46,.4,1.35);noise('highpass',3000,.7,.02,.4);break;
    case 'snare':noise('highpass',1800,.7,.2,.7);tone('triangle',210,170,.1,.6,dst);break;
    case 'hhc':noise('highpass',9500,.6,.04,.5);break;case 'hho':noise('highpass',8500,.6,.28,.42);break;
    case 'crash':noise('highpass',4800,.5,1.3,.5);break;
    case 'tom1':T(240,140,.4,1);break;case 'tom2':T(180,100,.45,1);break;case 'floor':T(125,70,.6,1.1);break;
    default:AE._drum0(name,t,vel)}return}
  if(kit==='dembow'){switch(name){
    case 'kick':T(140,44,.5,1.4);noise('highpass',2800,.7,.02,.4);break;
    case 'snare':noise('bandpass',2000,.9,.14,.85);tone('triangle',340,260,.08,.6,dst);break;
    case 'hhc':noise('highpass',9000,.6,.035,.45);break;case 'hho':noise('highpass',8000,.6,.2,.4);break;
    case 'crash':noise('highpass',4500,.5,1.1,.45);break;
    case 'tom1':T(230,130,.35,1);break;case 'tom2':T(170,95,.4,1);break;case 'floor':T(120,65,.5,1.1);break;
    default:AE._drum0(name,t,vel)}return}
  if(kit==='eletro'){switch(name){
    case 'kick':T(130,38,.9,1.3);break;
    case 'snare':noise('highpass',1500,.7,.28,.75);noise('bandpass',1100,.8,.12,.9);for(let k=0;k<3;k++){const o=0;}break;
    case 'hhc':noise('highpass',8500,.5,.05,.55);break;case 'hho':noise('highpass',8000,.5,.35,.45);break;
    case 'ride':noise('highpass',7000,.5,.5,.3);tone('triangle',1500,1480,.4,.12);break;
    case 'crash':noise('highpass',4500,.5,1.4,.55);break;
    case 'tom1':T(260,120,.5,1);break;case 'tom2':T(190,90,.55,1);break;case 'floor':T(130,60,.7,1.1);break;
    default:AE._drum0(name,t,vel)}return}
  if(kit==='seca'){switch(name){
    case 'kick':T(120,52,.16,1.4);noise('highpass',2500,.7,.02,.45);break;
    case 'snare':noise('bandpass',3000,1.2,.1,.9);tone('triangle',230,200,.07,.8,dst);break;
    case 'hhc':noise('highpass',9000,.6,.03,.6);break;case 'hho':noise('highpass',8500,.6,.16,.5);break;
    case 'ride':noise('highpass',6500,.6,.3,.3);tone('triangle',1700,1650,.2,.1);break;
    case 'crash':noise('highpass',5000,.6,.7,.5);break;
    case 'tom1':T(220,150,.22,1);break;case 'tom2':T(170,110,.26,1);break;case 'floor':T(120,80,.3,1.1);break;
    default:AE._drum0(name,t,vel)}return}
  if(kit==='lofi'){switch(name){
    case 'kick':T(110,48,.38,1.2);noise('lowpass',400,.7,.05,.3);break;
    case 'snare':noise('bandpass',1800,.7,.22,.7);tone('triangle',170,150,.12,.5,dst);break;
    case 'hhc':noise('highpass',6000,.5,.05,.4);break;case 'hho':noise('highpass',5500,.5,.22,.35);break;
    case 'ride':noise('highpass',5000,.5,.4,.22);break;
    case 'crash':noise('highpass',3000,.5,1.2,.4);break;
    case 'tom1':T(210,120,.4,.9);break;case 'tom2':T(160,90,.45,.9);break;case 'floor':T(110,65,.55,1);break;
    default:AE._drum0(name,t,vel)}return}
  AE._drum0(name,t,vel)}
/* ---------- sons do rock ---------- */
let RK_CUR=null;function rkCurve(){if(!RK_CUR){const n=2048,cu=new Float32Array(n);for(let i=0;i<n;i++){const x=i/n*2-1;cu[i]=Math.tanh(x*6.5)*.92+Math.tanh(x*18)*.08}RK_CUR=cu}return RK_CUR}
/* acorde de força (fundamental + quinta + oitava), distorcido, com caixa de som (filtro) e palm mute (curto e seco) */
let RK_ACT=[];function rkPower(root,t,d,v,mute){const c=AE.get();const gk=RK_SND.gtr;RK_ACT=RK_ACT.filter(e=>e>c.currentTime);if(RK_ACT.length>=4) return;RK_ACT.push(t+(mute?.45:Math.max(d,.1)+.5));if(gk==='limpa') return rkClean(root,t,d,v,mute);const out=c.createGain();const pk=c.createBiquadFilter();pk.type='peaking';pk.frequency.value=1700;pk.gain.value=5;pk.Q.value=.9;
  const lo=c.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=180;lo.gain.value=3;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=mute?2300:3300;lp.Q.value=.6;
  const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=85;const ws=c.createWaveShaper();ws.curve=rkCurve();
  const pre=c.createGain();pre.gain.value=gk==='crunch'?.2:.55;const amp=c.createGain();const lvl=(v||.8)*(mute?.30:.26);
  const dur=mute?Math.min(Math.max(d,.07),.13):Math.max(d,.1);
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(lvl,t+.004);
  if(mute){amp.gain.exponentialRampToValueAtTime(lvl*.35,t+.04);amp.gain.setTargetAtTime(0,t+dur*.6,.025)}
  else{amp.gain.setTargetAtTime(lvl*.62,t+.012,.18);amp.gain.setTargetAtTime(0,t+dur,.07)}
  [[0,0],[7,0],[12,0]].forEach(([iv],k)=>{const f=440*Math.pow(2,(root+iv-69)/12);(k===0?[-7,7]:[0]).forEach(dt=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt+(k?0:0);const og=c.createGain();og.gain.value=k===0?1:k===1?.8:.55;o.connect(og);og.connect(pre);o.start(t);o.stop(t+dur+.5)})});
  pre.connect(hp);hp.connect(ws);ws.connect(lo);lo.connect(pk);pk.connect(lp);lp.connect(amp);amp.connect(out);out.connect(AE.master);const s=c.createGain();s.gain.value=mute?.05:.18;amp.connect(s);s.connect(AE.rev)}
/* guitarra solo: serra + vibrato que entra devagar + um pouco de eco (reverb) */
function rkClean(root,t,d,v,mute){const c=AE.get();const amp=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=mute?1800:3800;const lvl=(v||.8)*(mute?.2:.17);const dur=mute?Math.min(Math.max(d,.07),.13):Math.max(d,.1);
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(lvl,t+.004);if(mute) amp.gain.setTargetAtTime(0,t+dur*.5,.03);else{amp.gain.setTargetAtTime(lvl*.5,t+.01,.25);amp.gain.setTargetAtTime(0,t+dur,.09)}
  const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=.8;lg.gain.value=9;lfo.connect(lg);lfo.start(t);lfo.stop(t+dur+.6);
  [0,7,12,16].forEach((iv,k)=>{const f=rkNote(root+iv+(k===3?0:0));[-5,5].forEach(dt=>{const o=c.createOscillator();o.type=k>1?'triangle':'sawtooth';o.frequency.value=f;o.detune.value=dt;lg.connect(o.detune);const og=c.createGain();og.gain.value=k===0?.8:k===3?.2:.5;o.connect(og);og.connect(lp);o.start(t);o.stop(t+dur+.6)})});
  lp.connect(amp);amp.connect(AE.master);const s=c.createGain();s.gain.value=.3;amp.connect(s);s.connect(AE.rev)}
function rkLead(m,t,d,v){const c=AE.get();const f=440*Math.pow(2,(m-69)/12);const o=c.createOscillator(),o2=c.createOscillator();o.type='sawtooth';o2.type='square';o.frequency.value=f;o2.frequency.value=f;o2.detune.value=6;
  const vib=c.createOscillator(),vg=c.createGain();vib.frequency.value=5.4;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(11,t+Math.max(.25,d*.7));vib.connect(vg);vg.connect(o.detune);vg.connect(o2.detune);
  const m2=c.createGain();m2.gain.value=.35;const ws=c.createWaveShaper();ws.curve=rkCurve();const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3600;const pk=c.createBiquadFilter();pk.type='peaking';pk.frequency.value=2400;pk.gain.value=4;pk.Q.value=1.1;
  const pre=c.createGain();pre.gain.value=.5;const g=c.createGain();const lv=(v||.6)*.2,dd=Math.max(.1,d||.3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lv,t+.006);g.gain.setTargetAtTime(lv*.7,t+.04,.3);g.gain.setTargetAtTime(0,t+dd,.07);
  o.connect(pre);o2.connect(m2);m2.connect(pre);pre.connect(ws);ws.connect(pk);pk.connect(lp);lp.connect(g);g.connect(AE.master);const s=c.createGain();s.gain.value=.3;g.connect(s);s.connect(AE.rev);
  [o,o2,vib].forEach(x=>{x.start(t);x.stop(t+dd+.6)})}
/* baixo elétrico: corpo (seno + triângulo) com um "dente" de serra filtrado que cai rápido */
function rkBass(m,t,d,v,tm){const c=AE.get();const f=440*Math.pow(2,(m-69)/12);const g=c.createGain();const lv=(v||.8)*.62,dd=Math.max(.07,d||.2);
  if(tm==='sub'){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lv*1.15,t+.006);g.gain.setTargetAtTime(0,t+Math.min(dd,.55),.1);const o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(f*1.8,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);const o2=c.createOscillator();o2.type='triangle';o2.frequency.value=f*2;const og=c.createGain();og.gain.value=.12;o.connect(g);o2.connect(og);og.connect(g);g.connect(AE.master);[o,o2].forEach(x=>{x.start(t);x.stop(t+dd+.7)});return}
  if(tm==='synth'){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lv*.7,t+.008);g.gain.setTargetAtTime(lv*.5,t+.03,.15);g.gain.setTargetAtTime(0,t+dd,.05);const lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=5;lp.frequency.setValueAtTime(1800,t);lp.frequency.exponentialRampToValueAtTime(320,t+.18);[0,-8].forEach(x=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=x;o.connect(lp);o.start(t);o.stop(t+dd+.4)});const o3=c.createOscillator();o3.type='sine';o3.frequency.value=f;const og=c.createGain();og.gain.value=.5;o3.connect(og);og.connect(g);lp.connect(g);g.connect(AE.master);o3.start(t);o3.stop(t+dd+.4);return}
  if(tm==='upright'){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lv*1.05,t+.004);g.gain.setTargetAtTime(lv*.35,t+.02,.14);g.gain.setTargetAtTime(0,t+dd,.07);const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;const o=c.createOscillator();o.type='triangle';o.frequency.value=f;const o2=c.createOscillator();o2.type='sine';o2.frequency.value=f*2;const og=c.createGain();og.gain.value=.25;const n=AE.noiseSrc(t,.04),nb=AE.filt('bandpass',900,1.2),ng=c.createGain();AE.env(ng,t,.12,.03,.001);n.connect(nb);nb.connect(ng);ng.connect(g);o.connect(lp);o2.connect(og);og.connect(lp);lp.connect(g);g.connect(AE.master);[o,o2].forEach(x=>{x.start(t);x.stop(t+dd+.4)});return}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lv,t+.005);g.gain.setTargetAtTime(lv*.62,t+.03,.12);g.gain.setTargetAtTime(0,t+dd,.05);
  const o=c.createOscillator();o.type='sine';o.frequency.value=f;const o2=c.createOscillator();o2.type='triangle';o2.frequency.value=f*2;const og=c.createGain();og.gain.value=.22;
  const sw=c.createOscillator();sw.type='sawtooth';sw.frequency.value=f;const sf=c.createBiquadFilter();sf.type='lowpass';sf.Q.value=1.2;sf.frequency.setValueAtTime(1500,t);sf.frequency.exponentialRampToValueAtTime(260,t+.12);const sg=c.createGain();sg.gain.value=.34;
  o.connect(g);o2.connect(og);og.connect(g);sw.connect(sf);sf.connect(sg);sg.connect(g);g.connect(AE.master);
  [o,o2,sw].forEach(x=>{x.start(t);x.stop(t+dd+.4)})}
/* acompanhamento (piano, órgão, sintetizador, piano elétrico) */
function rkChord(ci,ms,t,d,v){v=v||.8;d=Math.max(.1,d||.4);
  if(ci==='piano'){ms.forEach((m,k)=>{const mm=m-(k===0?12:0);AE.noteOn(mm,v*.42,t);AE.noteOff(mm,t+d)});return}
  if(ci==='epiano'){ms.forEach(m=>rkLeadX('epiano',m,t,d,v*.55));return}
  if(ci==='organ'){ms.forEach(m=>rkLeadX('orgao',m,t,d,v*.55));return}
  if(ci==='stab'){rzSynth(ms,t,Math.min(d,.22),.75);return}
  if(ci==='piano+violao'){rkChord('piano',ms,t,d,v*.8);rkChord('violao',ms,t,d,v*.9);return}
  if(ci==='clean'){rkClean(ms[0]-12,t,d,v*.9,false);return}
  if(ci==='violao'){ms.forEach((m,k)=>AE.pluck(m-12,t+k*.028,v*.7));return}
  if(ci==='vibra'){ms.forEach(m=>rkLeadX('vibra',m,t,d,v*.5));return}
  ms.forEach(m=>rkLeadX('sinte',m,t,d,v*.5))}
/* palmas e aro (side stick) */
function rkClap(t,vel){const c=AE.get();const out=c.createGain();out.gain.value=vel;out.connect(AE.master);const rv=c.createGain();rv.gain.value=.22;out.connect(rv);rv.connect(AE.rev);if(AE.onDrum) try{AE.onDrum('snare',t)}catch(e){}
  [0,.011,.023].forEach((o,k)=>{const n=AE.noiseSrc(t+o,.14),bp=AE.filt('bandpass',1500,1.1),g=c.createGain();AE.env(g,t+o,k===2?.8:.5,k===2?.16:.03,.001);n.connect(bp);bp.connect(g);g.connect(out)})}
function rkRim(t,vel){const c=AE.get();const out=c.createGain();out.gain.value=vel;out.connect(AE.master);if(AE.onDrum) try{AE.onDrum('snare',t)}catch(e){}
  const n=AE.noiseSrc(t,.05),bp=AE.filt('bandpass',2400,1.6),g=c.createGain();AE.env(g,t,.7,.04,.001);n.connect(bp);bp.connect(g);g.connect(out);
  const o=c.createOscillator(),og=c.createGain();o.type='triangle';o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(520,t+.05);AE.env(og,t,.6,.06,.001);o.connect(og);og.connect(out);o.start(t);o.stop(t+.1)}

/* ---------- som ---------- */
function rzGuitar(m,t,d,v,clean){const c=AE.get();t=t||c.currentTime;const out=c.createGain();out.connect(AE.master);const o=c.createOscillator(),o2=c.createOscillator();o.type='sawtooth';o2.type='square';o.frequency.value=440*Math.pow(2,(m-69)/12);o2.frequency.value=o.frequency.value*1.005;
  const ws=c.createWaveShaper();if(!rzGuitar.curve){const n=1024,cu=new Float32Array(n);for(let i=0;i<n;i++){const x=i/n*2-1;cu[i]=Math.tanh(x*3.2)}rzGuitar.curve=cu}ws.curve=rzGuitar.curve;
  const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=clean?2400:3200;const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((v||.5)*(clean?.18:.12),t+.008);g.gain.setTargetAtTime((v||.5)*(clean?.08:.09),t+.05,.25);g.gain.setTargetAtTime(0,t+Math.max(.08,d||.3),.08);
  const m2=c.createGain();m2.gain.value=.4;o.connect(clean?lp:ws);o2.connect(m2);m2.connect(clean?lp:ws);if(!clean) ws.connect(lp);lp.connect(g);g.connect(out);const s=c.createGain();s.gain.value=.25;g.connect(s);s.connect(AE.rev);o.start(t);o2.start(t);o.stop(t+(d||.3)+.6);o2.stop(t+(d||.3)+.6)}
function rzSynth(ms,t,d,v){const c=AE.get();ms.forEach(m=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=440*Math.pow(2,(m-69)/12);const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((v||.5)*.05,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.08,d));o.connect(lp);lp.connect(g);g.connect(AE.master);o.start(t);o.stop(t+d+.1)})}
function rzVoice(m,t,d,v,pan){const c=AE.get();t=t||c.currentTime;const o=c.createOscillator();o.type='square';o.frequency.value=440*Math.pow(2,(m-69)/12);const f1=c.createBiquadFilter();f1.type='bandpass';f1.frequency.value=900+((m*37)%5)*180;f1.Q.value=2.5;const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((v||.6)*.22,t+.01);g.gain.setTargetAtTime(0,t+Math.max(.06,d||.15),.05);
  let node=g;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan||0;g.connect(p);node=p}o.connect(f1);f1.connect(g);node.connect(AE.master);o.start(t);o.stop(t+(d||.15)+.4)}
function rzPlayEv(e,at,mute){switch(e.k){case 'click':AE.drum('click',at,e.v);break;case 'rgp':rkPower(e.m,at,e.d,e.v,e.mu);break;case 'rkb':rkBass(e.m,at,e.d,e.v,e.tm);break;case 'rkc':rkChord(e.ci,e.ms,at,e.d,e.v);break;case 'bass':AE.noteOn(e.m,.55,at);AE.noteOff(e.m,at+e.d);break;
  case 'chord':if(e.sty==='pop'||e.sty==='balada'||e.sty==='lofi'||e.sty==='bossa'){e.ms.forEach(m=>{AE.noteOn(m,.32,at);AE.noteOff(m,at+e.d)})}else if(e.sty==='reggaeton'){e.ms.forEach(m=>{AE.noteOn(m+12,.18,at);AE.noteOff(m+12,at+e.d*.5)})}break;
  case 'stab':rzSynth(e.ms,at,e.d,.7);break;case 'pchord':if(!mute.guitar) rzGuitar(e.m-12,at,e.d,e.v,false);break;
  case 'drum':AE.drum(e.snd,at,e.v);break;case 'lead':if(RZ.inst==='piano'&&RZ.game==='hero'){AE.noteOn(e.m,.45,at);AE.noteOff(e.m,at+e.d)}else if(RZ.song&&RZ.song.rkStyle){const SG=RZ.song;rkLeadX(SG.lead||RK_SND.lead,e.m,at,e.d,.8*(SG.lv||1));(SG.lead2||[]).forEach(L=>{rkLeadX(L.k,e.m+(L.off==='h3'?rkThird(e.m,SG.root):+L.off),at,e.d,.8*L.v)})}else rzGuitar(e.m,at,e.d,.32,true);break;case 'voice':rzVoice(e.m,at,e.d,.55,-.5);break}}

/* ===== jogos ===== */
/* ================= jogos de ritmo: Palco (guitarra, bateria, piano), Beatstar e Setinhas ================= */
const RZ={acc:null,tier:1,game:'beat',mode:'ritmo',modeEff:'ritmo',keys:4,maxLen:60,inst:'guitarra',diff:'medio',style:'imp',song:null,phase:'menu',chart:[],bg:[],A:null,t0:0,ptr:0,iv:0,raf:0,cv:null,dpr:1,stats:null,held:new Set(),press:new Map(),fx:[],pops:[],flash:{},pauseS:0,health:.5,q:'',fold:'',sel:null,vis:[],tl:null,kn:{bateria:4,piano:7},lives:3,badf:{},cal:null,howFrom:'menu'};
const RZ_GAMES=[['beat','Hero Drum','batidas e percussão da música','#7a1226'],['tiles','Piano Hero','toque a melodia no ritmo da música','#1f5a63'],['setas','Beat Hero','siga as setas e dance com o Paul','#0f2347']];
const RZ_GTR=[['#5fbf6a','A'],['#e2554f','S'],['#f2c14e','D'],['#5b8dd6','F'],['#ff9d4a','G']];
/* cores fixas por peça: bumbo verde, caixa vermelho, chimbal azul, tom roxo, prato dourado */
const RZ_C_BUMBO='#3fae5a',RZ_C_CAIXA='#e2554f',RZ_C_CHIMBAL='#5b8dd6',RZ_C_TOM='#a77bff',RZ_C_PRATO='#e0b043';
const RZ_KITS={3:[[RZ_C_BUMBO,'D','bumbo'],[RZ_C_CAIXA,'F','caixa'],[RZ_C_CHIMBAL,'J','chimbal']],
  4:[[RZ_C_BUMBO,'D','bumbo'],[RZ_C_CAIXA,'F','caixa'],[RZ_C_CHIMBAL,'J','chimbal'],[RZ_C_TOM,'K','tom']],
  5:[[RZ_C_BUMBO,'D','bumbo'],[RZ_C_CAIXA,'F','caixa'],[RZ_C_CHIMBAL,'J','chimbal'],[RZ_C_TOM,'K','tom'],[RZ_C_PRATO,'L','prato']]};
const RZ_KIT_LANE={3:{kick:0,snare:1,hhc:2,hho:2,ride:2,crash:2,tom1:1,tom2:1,floor:1},4:{kick:0,snare:1,hhc:2,hho:2,ride:2,crash:2,tom1:3,tom2:3,floor:3},5:{kick:0,snare:1,hhc:2,hho:2,ride:4,crash:4,tom1:3,tom2:3,floor:3}};
const RZ_KIT_SND={3:['kick','snare','hhc'],4:['kick','snare','hhc','tom1'],5:['kick','snare','hhc','tom1','crash']};
const RZ_KIT_N=[3,4,5],RZ_PIANO_N=[3,4,5,7,8];
const RZ_PKEYS=['A','S','D','F','G','H','J','K'];
const RZ_SOL=['dó','dó♯','ré','mi♭','mi','fá','fá♯','sol','lá♭','lá','si♭','si'];
const RZ_INST={guitarra:{n:'Guitarra'},bateria:{n:'Bateria'},piano:{n:'Teclado'}};
/* temas visuais (colagem, vinil, pôster): cores do fundo e da pista de cada jogo. O tema escolhido fica neste aparelho (bt-rz-theme). */
const RZ_THEMES={
  colagem:{n:'Colagem',bg:['#f1e6d2','#e8d9bf'],hw:['rgba(122,18,38,.62)','rgba(122,18,38,.97)'],line:'rgba(255,255,255,.34)',beat:'rgba(255,255,255,.5)',beat2:'rgba(255,255,255,.2)',txt:'#142036',lane:['rgba(20,32,54,.10)','rgba(20,32,54,.17)'],hit:'#142036',floor:'#7a1226',tile:'#fbf3e6',dots:'rgba(20,32,54,.15)'},
  vinil:{n:'Vinil',bg:['#14121a','#221d2a'],hw:['rgba(44,40,58,.55)','rgba(52,46,66,.97)'],line:'rgba(92,200,255,.34)',beat:'rgba(243,231,212,.22)',beat2:'rgba(243,231,212,.08)',txt:'#f3e7d4',lane:['rgba(255,255,255,.035)','rgba(255,255,255,.055)'],hit:'rgba(255,255,255,.75)',floor:'#1b1620',tile:'#e8e3ef',dots:'rgba(255,255,255,.045)',vinyl:true},
  poster:{n:'Pôster',bg:['#14284b','#0d1b36'],hw:['rgba(8,16,38,.5)','rgba(10,22,52,.97)'],line:'rgba(251,243,230,.4)',beat:'rgba(251,243,230,.3)',beat2:'rgba(251,243,230,.12)',txt:'#fff3d6',lane:['rgba(255,255,255,.04)','rgba(251,243,230,.07)'],hit:'rgba(255,255,255,.8)',floor:'#0d1b36',tile:'#fbf3e6',dots:'rgba(251,243,230,.2)',bands:true}
};
const RZ_THEME_KEY='bt-rz-theme';
/* Beat Hero: SEMPRE o modo Vinil (parece Guitar Hero). Na Batida (piano): estilo Clássico (blocos pretos, fundo claro) ou Colorido (blocos coloridos, fundo escuro). */
const RZ_TILES_KEY='bt-rz-tiles';
function rzTilesStyle(){try{return localStorage.getItem(RZ_TILES_KEY)==='colorido'?'colorido':'classico'}catch(e){return 'classico'}}
function rzThemeId(){if(RZ.game==='beat') return 'vinil';if(RZ.game==='tiles'||RZ.game==='setas') return 'colagem';try{const t=localStorage.getItem(RZ_THEME_KEY);return RZ_THEMES[t]?t:'colagem'}catch(e){return 'colagem'}}
function rzTh(){return RZ_THEMES[rzThemeId()]}
/* cor do aviso (Perfeito, Ótimo, Errou…) que se lê em cima do fundo do tema */
function rzPopCol(res){const light=rzThemeId()==='colagem';return (light?{pp:'#0b6fa8',perfect:'#142036',great:'#1f6b3f',good:'#7a4a10',miss:'#a51a28'}:{pp:'#7fe7ff',perfect:'#F3E7D4',great:'#7fb77e',good:'#e8c07a',miss:'#f0606c'})[res]||'#fff'}
function rzBackdrop(g,W,H,dpr){const id=rzThemeId(),k=id+'|'+W+'|'+H;
  if(!RZ._bgc||RZ._bgk!==k){const T=RZ_THEMES[id],c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
    const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,T.bg[0]);bg.addColorStop(1,T.bg[1]);x.fillStyle=bg;x.fillRect(0,0,W,H);
    if(T.dots){x.fillStyle=T.dots;const st=16*dpr;for(let y=st/2,r=0;y<H;y+=st,r++)for(let xx=(r%2?st:st/2);xx<W;xx+=st){x.beginPath();x.arc(xx,y,1.4*dpr,0,7);x.fill()}}
    if(T.vinyl){const cx=W*.84,cy=H*.9,R=Math.min(W,H)*.62;for(let i=0;i<9;i++){x.strokeStyle='rgba(255,255,255,'+(.05+(i%2)*.035)+')';x.lineWidth=dpr;x.beginPath();x.arc(cx,cy,R*(.32+i*.08),0,7);x.stroke()}x.fillStyle='rgba(217,32,49,.55)';x.beginPath();x.arc(cx,cy,R*.2,0,7);x.fill();x.fillStyle='rgba(243,231,212,.5)';x.beginPath();x.arc(cx,cy,R*.025,0,7);x.fill()}
    if(T.bands){x.fillStyle='rgba(255,209,102,.1)';x.beginPath();x.moveTo(W*.22,0);x.lineTo(W*.36,0);x.lineTo(W*.1,H);x.lineTo(-W*.04,H);x.fill();x.fillStyle='rgba(217,32,49,.14)';x.beginPath();x.moveTo(W*.64,0);x.lineTo(W*.7,0);x.lineTo(W*.52,H);x.lineTo(W*.46,H);x.fill()}
    RZ._bgc=c;RZ._bgk=k}
  g.drawImage(RZ._bgc,0,0)}
/* Estrelas do Beat Hero (jogo livre): terminou com 80% ou mais = 1 no fácil, 2 no médio, 3 no difícil */
const RZ_STAR_MIN=.8,RZ_STAR_N={facil:1,medio:2,dificil:3};function rzStarMax(){return MISSION?3:(RZ_STAR_N[RZ.diff]||1)}
/* folga pedida pela Bea: janelas de acerto maiores em todos os níveis (k multiplica as do Hero Drum; pf/gd são as do Piano Hero e do Beat Hero) */
const RZ_WIN={facil:{pf:.15,gd:.30,spd:.6,k:2,n:'Fácil'},medio:{pf:.12,gd:.24,k:1.75,spd:.85,n:'Médio'},dificil:{pf:.08,gd:.17,spd:1.12,k:1.45,n:'Difícil'}};
/* teclado com 3, 4, 5, 7 ou 8 teclas: 3 a 5 viram acorde/pentatônica, 7 é a escala, 8 fecha a oitava */
function rzPSemis(k,minor){const sc=minor?RS_MIN:RS_MAJ;if(k===7) return sc.slice();if(k===8) return sc.concat([12]);
  return k===3?(minor?[0,3,7]:[0,4,7]):k===4?(minor?[0,3,7,10]:[0,4,7,9]):(minor?[0,3,5,7,10]:[0,2,4,7,9])}
function rzL(inst){inst=inst||RZ.inst;if(inst==='guitarra') return RZ_GTR;if(inst==='bateria') return RZ_KITS[RZ.kn.bateria]||RZ_KITS[4];
  const sm=rzPSemis(RZ.kn.piano,!!(RZ.song&&RZ.song.minor));return sm.map((x,i)=>['#F3E7D4',RZ_PKEYS[i],RZ_SOL[x%12]+(x>=12?'↑':'')])}
function rzInstKey(){if(RZ.game==='beat') return RZ.mode+RZ.keys;return RZ.inst+(RZ.inst==='bateria'&&RZ.kn.bateria!==4?RZ.kn.bateria:RZ.inst==='piano'&&RZ.kn.piano!==7?RZ.kn.piano:'')}
const RZ_ARROW=[['←','#c24bd9','ArrowLeft','a'],['↓','#2fc4e8','ArrowDown','s'],['↑','#3ed16a','ArrowUp','w'],['→','#ef4b59','ArrowRight','d']];
const RZ_NEON=['#ff6ad5','#ffd84a','#5ee0ff','#7fe7a6','#ff9d4a'];
/* pistas do jogo unificado: 3, 4 ou 5 teclas. No modo ritmo cada tecla é uma peça da bateria; na melodia são só cores. */
function rzBeatLanes(){const K=RZ.keys,kit=RZ_KITS[K],kh=KH();return kit.map((x,i)=>RZ.modeEff==='ritmo'?[kh?kh.cor(i):x[0],x[1],x[2]]:[RZ_NEON[i],x[1],''])}

/* ===== Pista do Hero Drum no padrão dos jogos clássicos (Guitar Hero: ~105 / 146 / 206 notas por minuto no fácil / médio / difícil; Beatstar: poucas colunas, notas grandes).
   A levada inteira continua SOANDO; na pista vai só uma "linha" tocável dela:
   fácil = bumbo e caixa só nos tempos, uma nota de cada vez · médio = + contratempos (colcheias) e prato junto com o bumbo · difícil = + chimbal nos tempos livres e algumas semicolcheias.
   Se ainda passar do limite de notas por segundo, sai uma classe inteira de notas por vez (assim o desenho se repete igual em todo compasso e dá pra decorar). ===== */
var RZ_NPS={facil:1.75,medio:2.45,dificil:3.4},RZ_GAP={facil:.36,medio:.24,dificil:.15},RZ_GAPL={facil:.5,medio:.2,dificil:.15};
function rzDrumLine(drums,bg,st,diff,sw){
  const easy=diff==='facil',hard=diff==='dificil';
  const cls=d=>{const x=((Math.round(d.t/st)%4)+4)%4;return x===0?0:((sw?x===3:x===2)?1:2)};
  const typ=d=>d.snd==='kick'?'k':(d.snd==='snare'||d.snd==='clap'||d.snd==='rim')?'s':(d.snd==='tom1'||d.snd==='tom2'||d.snd==='floor')?'t':d.snd==='crash'?'c':d.snd==='hho'?'o':'h';
  const RANK={s:0,k:1,t:2,c:3,o:4,h:5};
  const out=[];const drop=d=>{bg.push({t:d.t,k:'drum',snd:d.snd,v:(d.v==null?1:d.v)*.85})};
  let L=drums.map(d=>({d:d,c:cls(d),y:typ(d)})).sort((a,b)=>a.d.t-b.d.t);
  /* 1) o que cada nível pode ter */
  L=L.filter(x=>{const ghost=x.y==='s'&&x.d.v<.5;let ok;
    if(ghost) ok=false;
    else if(easy) ok=(x.y==='k'||x.y==='s'||x.y==='t'||x.y==='c')&&x.c===0;
    else if(!hard) ok=(x.y==='k'||x.y==='s'||x.y==='t'||x.y==='c'||x.y==='o')&&x.c<=1;
    else ok=x.y!=='h'||x.c===0;
    if(!ok) drop(x.d);return ok});
  /* 2) notas no mesmo instante: fácil 1; médio e difícil só bumbo + prato juntos */
  let i=0,M=[];while(i<L.length){let j=i+1;while(j<L.length&&L[j].d.t-L[i].d.t<.045) j++;const g=L.slice(i,j).sort((a,b)=>RANK[a.y]-RANK[b.y]);
    const keep=[g[0]];{const k=g.find(x=>x.y==='k'),c=g.find(x=>x.y==='c');if(c&&easy){keep.length=0;keep.push(c)}else if(k&&c){keep.length=0;keep.push(k,c)}}
    g.forEach(x=>{if(keep.indexOf(x)<0) drop(x.d)});keep.forEach(x=>M.push(x));i=j}
  /* 3) tira classes inteiras até caber no limite de notas por segundo */
  const nps=A=>{if(A.length<2) return 0;const ts=A.map(x=>x.d.t);return A.length/Math.max(1,ts[ts.length-1]-ts[0])};
  const CUT=[x=>x.c===2&&x.y!=='s',x=>x.c===2,x=>x.y==='h',x=>x.c===1&&x.y==='o',x=>x.c===1&&x.y==='t',x=>x.c===1&&x.y==='k',x=>x.c===1];
  /* primeiro tenta tirar só nos compassos ímpares (o desenho passa a se repetir de 2 em 2 compassos); se não bastar, tira de todos */
  for(let k=0;k<CUT.length&&nps(M)>RZ_NPS[diff];k++){for(let h=0;h<2&&nps(M)>RZ_NPS[diff];h++){M=M.filter(x=>{if(CUT[k](x)&&(h===1||(x.d.bar|0)%2===1)){drop(x.d);return false}return true})}}
  /* 4) distância mínima entre notas (e na mesma tecla): some a menos importante */
  const gap=RZ_GAP[diff],gapL=RZ_GAPL[diff],last={};let prev=null;
  M.forEach(x=>{const same=prev&&x.d.t-prev.d.t<.045;if(prev&&!same&&x.d.t-prev.d.t<gap){drop(x.d);return}const ly=x.y;if(last[ly]!=null&&x.d.t-last[ly]<gapL&&!same){drop(x.d);return}last[ly]=x.d.t;if(!same) prev=x;out.push(x.d)});
  return out}

/* ===== Linha tocável da melodia (Piano Hero e Beat Hero), na mesma ideia do Hero Drum: limite de notas por segundo por nível, distância mínima entre notas
   e sem pulo grande de coluna. A nota que sai da pista continua soando no fundo. Primeiro saem as semicolcheias, depois os contratempos (nos compassos ímpares antes). ===== */
var RZ_MNPS={facil:1.25,medio:1.8,dificil:2.4},RZ_MGAP={facil:.46,medio:.3,dificil:.2};
function rzMelLine(notes,bg,st,diff,nl){
  const drop=n=>{if(n.m!=null) bg.push({t:n.t,k:'lead',m:n.m,d:n.d||st*2})};
  let M=notes.slice().sort((a,b)=>a.t-b.t);const c=n=>{const x=((n.step|0)%4+4)%4;return x===0?0:x===2?1:2};
  const nps=A=>A.length<2?0:A.length/Math.max(1,A[A.length-1].t-A[0].t);
  const CUT=[n=>c(n)===2,n=>c(n)===1&&(n.step|0)%8!==6&&(n.step|0)%8!==2,n=>c(n)===1,n=>(n.step|0)%8===4];
  for(let k=0;k<CUT.length&&nps(M)>RZ_MNPS[diff];k++){for(let h=0;h<2&&nps(M)>RZ_MNPS[diff];h++){M=M.filter(n=>{if(CUT[k](n)&&(h===1||(n.bar|0)%2===1)){drop(n);return false}return true})}}
  const out=[];let prev=null;M.forEach(n=>{if(prev&&n.t-prev.t<RZ_MGAP[diff]){drop(n);return}out.push(n);prev=n});
  /* pulo de no máximo 2 colunas entre notas vizinhas (se a pausa for curta) */
  const mx=diff==='dificil'?2:diff==='medio'?2:1;prev=null;out.forEach(n=>{if(prev&&n.t-prev.t<st*8){const d=n.lane-prev.lane;if(Math.abs(d)>mx) n.lane=Math.max(0,Math.min(nl-1,prev.lane+(d>0?mx:-mx)))}prev=n});
  return out}
/* "só usamos os polegares": nunca mais que `max` notas ao mesmo tempo; as que sobram viram som de fundo */
function rzThumbs(notes,max,bg){notes.sort((a,b)=>a.t-b.t);const pr={kick:0,snare:1,crash:max===1?-1:2,ride:3,hho:3,tom1:3,tom2:3,floor:3,hhc:4};const out=[];let i=0;
  const drop=n=>{if(n.snd) bg.push({t:n.t,k:'drum',snd:n.snd,v:(n.v||.8)*.8})};
  while(i<notes.length){let j=i+1;while(j<notes.length&&notes[j].t-notes[i].t<.045) j++;const seen=new Set();
    const u=notes.slice(i,j).filter(n=>{if(seen.has(n.lane)){drop(n);return false}seen.add(n.lane);return true});
    u.sort((a,b)=>(pr[a.snd]==null?5:pr[a.snd])-(pr[b.snd]==null?5:pr[b.snd]));u.forEach((n,k)=>{if(k<max) out.push(n);else drop(n)});i=j}
  return out}
/* trecho: o do usuário (song.trim, em segundos de música) ou os primeiros `maxLen` segundos. Tudo é deslocado pro começo, mantendo a contagem. */
function rzClip(A,notes,bg,song){const bar=16*A.st,cl=A.lead*bar;let a,b,fin=false;const tr=song.trim;
  if(tr&&tr.b>tr.a){a=cl+Math.floor(tr.a/bar)*bar;b=cl+tr.b}else if(RZ.maxLen>0){a=cl;b=cl+RZ.maxLen;/* termina numa frase inteira (8, 4 ou 2 compassos) em vez de cortar no meio: o fim cai na batida 1 de um compasso, com batida de fechamento */const tot=A.dur-1.5-cl;for(const P of [8,4,2]){const pb=P*bar,cand=Math.round(RZ.maxLen/pb)*pb;if(cand>=RZ.maxLen*.75&&cand<=RZ.maxLen*1.25&&cand<=tot+.01){b=cl+cand;fin=true;break}}}else return{notes,bg};
  if(a<=cl+.01&&b>=A.dur-1.6) return{notes,bg};
  const sh=a-cl,inw=t=>t>=a-.001&&t<b;
  const n2=notes.filter(n=>inw(n.t)).map(n=>Object.assign({},n,{t:n.t-sh}));
  const b2=bg.filter(e=>e.k==='click'||inw(e.t)).map(e=>e.k==='click'?e:Object.assign({},e,{t:e.t-sh}));
  if(fin){b2.push({t:b-sh,k:'drum',snd:'crash',v:.95},{t:b-sh,k:'drum',snd:'kick',v:.95});A.finale=1}
  A.dur=(b-a)+cl+1.5;return{notes:n2,bg:b2}}
function rzKey(){return [RZ.game,(RZ.game==='hero'||RZ.game==='beat')?rzInstKey():'',RZ.diff,RZ.song?RZ.song.id:''].join('|')}
function rzRank(list,val){const u=[...new Set(list)].sort((a,b)=>a-b);return x=>u.length<2?Math.floor(val/2):Math.round(u.indexOf(x)/(u.length-1)*(val-1))}
function rzPhraseLanes(notes,nl,keyFn){const by={};notes.forEach(n=>{const k=keyFn(n);(by[k]=by[k]||[]).push(n)});Object.values(by).forEach(G=>{const f=rzRank(G.map(n=>n.idx),nl);let prev=-1;G.forEach(n=>{let l=f(n.idx);if(l===prev&&G.length>3&&n.idx!==n._pidx) l=Math.max(0,Math.min(nl-1,l+(l>=nl/2?-1:1)));n.lane=l;prev=l})})}
/* mesma linha: duas semicolcheias seguidas na mesma linha não dá pra tocar. Nota de melodia tenta a linha vizinha; bateria (a linha é o instrumento) sai da pista, mas continua soando no fundo. */
function rzNoFast(notes,bg,st,nl,fam){const gap=st*1.95;const last={};const out=[];const FILL={snare:1,tom1:1,tom2:1,floor:1};notes.sort((a,b)=>a.t-b.t);
  const sound=n=>{if(n.snd) bg.push({t:n.t,k:'drum',snd:n.snd,v:(n.v||.8)*.8});else if(n.m!=null) bg.push({t:n.t,k:'lead',m:n.m,d:n.d||.2})};
  notes.forEach(n=>{if(n.cpu||n.lane==null){out.push(n);return}
    const free=l=>last[l]==null||n.t-last[l]>=gap;
    if(!free(n.lane)){let alt=-1;if(n.snd&&fam&&FILL[n.snd]){for(const l of fam){if(l!==n.lane&&free(l)){alt=l;break}}}else if(!n.snd){for(let d=1;d<nl&&alt<0;d++){for(const l of [n.lane-d,n.lane+d]){if(l>=0&&l<nl&&free(l)){alt=l;break}}}}
      if(alt<0){sound(n);return}n.lane=alt}
    last[n.lane]=n.t+(n.sus||0);out.push(n)});return out}
/* começo: se a primeira nota demora (compassos vazios no começo do MIDI), pula os compassos vazios e já começa tocando. A contagem fica. */
/* Beat Hero: nada de notas coladas. Duas notas só ficam perto uma da outra (a distância de uma semicolcheia) numa VIRADA: caixa e tons alternando de tecla, no máximo 4 seguidas.
   Fora disso cada nota precisa de quase uma colcheia de folga. A nota cortada continua soando de fundo (só não vira tecla). */
function rzSpread(notes,bg,st,diff){const gap=st*1.95,FILL={snare:1,tom1:1,tom2:1,floor:1};const multi=diff!=='facil',hard=diff==='dificil';notes.sort((a,b)=>a.t-b.t);const out=[];let lt=-9,lf=false,ll=-1,run=0,gt=-9,gn=0;
  const sound=n=>{if(n.snd) bg.push({t:n.t,k:'drum',snd:n.snd,v:(n.v||.8)*.8});else if(n.m!=null) bg.push({t:n.t,k:'lead',m:n.m,d:n.d||.2})};
  notes.forEach(n=>{if(n.cpu||n.lane==null){out.push(n);return}const d=n.t-lt,fill=!!(n.snd&&FILL[n.snd]);
    if(multi&&n.t-gt<.045&&gn<2){out.push(n);gn++;return}
    if(n.snd==='crash'&&d<gap-1e-4&&d>=.045&&out.length&&!out[out.length-1].cpu){sound(out.pop());out.push(n);lt=n.t;lf=false;ll=n.lane;gt=n.t;gn=1;run=0;return}
    if(d>=gap-1e-4){out.push(n);run=0}
    else if(fill&&lf&&n.lane!==ll&&d>=st*.95&&run<3){out.push(n);run++}
    else if(hard&&n.lane!==ll&&d>=st*.95&&run<2){out.push(n);run++}
    else{sound(n);return}
    lt=n.t;lf=fill;ll=n.lane;gt=n.t;gn=1});return out}
function rzLeadTrim(A,notes,bg,song){if(song.trim||!notes.length) return{notes,bg};const bar=16*A.st,cl=A.lead*bar;
  const first=Math.min.apply(null,notes.map(n=>n.t));const bars=Math.floor((first-cl+1e-6)/bar);if(bars<1) return{notes,bg};
  const sh=bars*bar,a=cl+sh;
  return{notes:notes.map(n=>Object.assign({},n,{t:n.t-sh})),bg:bg.filter(e=>e.k==='click'||e.t>=a-.001).map(e=>e.k==='click'?e:Object.assign({},e,{t:e.t-sh})),shifted:sh}}
function rzSyncKeys(){RZ.keys=(RZ.tr&&RZ.song&&RZ.song.rud)?4:({facil:3,medio:4,dificil:5})[RZ.diff]||4}
function rzBuild(){rzSyncKeys();if(RZ.tr&&HD&&RZ.song&&RZ.song.rud){rzBuildRud();return}const S=RZ.song,dif=RZ.diff==='dificil',easy=RZ.diff==='facil';const A=S.arr?Object.assign({},S.arr,{mel:S.arr.mel.map(n=>Object.assign({},n)),drums:S.arr.drums.map(d=>Object.assign({},d)),ev:S.arr.ev.slice(),chords:(S.arr.chords||[]).slice()}):rsArrange(S,RZ.game!=='hero'&&RZ.game!=='beat'&&RZ.game!=='tiles'&&RZ.game!=='setas',RZ.game==='beat'||RZ.game==='tiles'||RZ.game==='setas'?125:0);RZ.A=A;const st=A.st;let notes=[],bg=A.ev.slice();
  const melF=A.mel.filter(n=>dif||n.step%(easy?4:2)===0).map(n=>Object.assign({},n));
  if(RZ.game==='hero'){
    if(RZ.inst==='guitarra'){notes=melF;rzPhraseLanes(notes,5,n=>Math.floor(n.bar/2));notes.forEach(n=>{if(n.ds>=6) n.sus=n.d*.9});
      if(dif) notes.filter(n=>n.kind==='refrao'&&n.step%8===0).forEach(n=>{const l2=n.lane<=2?n.lane+2:n.lane-2;notes.push({t:n.t,lane:l2,m:n.m-5,idx:n.idx,d:n.d,chord:true})});
      A.drums.forEach(d=>bg.push({t:d.t,k:'drum',snd:d.snd,v:d.v*.85}))}
    else if(RZ.inst==='bateria'){const kk=RZ.kn.bateria,LM=RZ_KIT_LANE[kk];notes=A.drums.filter(d=>easy?(d.lane<=1||d.snd==='crash'):(dif||(d.lane!==2||Math.round(d.t/st)%4===0))).map(d=>({t:d.t,lane:LM[d.snd]!=null?LM[d.snd]:Math.min(d.lane,kk-1),snd:d.snd,v:d.v}));A.mel.forEach(n=>bg.push({t:n.t,k:'lead',m:n.m,d:n.d}))}
    else{const sc=S.minor?RS_MIN:RS_MAJ,K=RZ.kn.piano,sm=rzPSemis(K,S.minor);
      const cd=(a,b)=>{const x=((a-b)%12+12)%12;return Math.min(x,12-x)},sdl=(a,o)=>{const x=((a-o)%12+12)%12;return x>6?x-12:x};
      const near=semi=>{let bi=0,bd=99;sm.forEach((a,i)=>{const d=cd(a%12,semi);if(d<bd){bd=d;bi=i}});return bi};
      let pl=null;notes=melF.map(n=>{const d=((n.idx%7)+7)%7,o=sc[d];let lane;
        if(K>=7){lane=d;if(K===8&&d===0) lane=(pl!=null&&pl>=4)?7:0}
        else{lane=near(o);n.m+=sdl(sm[lane]%12,o)}
        pl=lane;n.lane=lane;return n});notes.forEach(n=>{if(n.ds>=6) n.sus=n.d*.9});
      if(dif) A.chords.forEach(c=>{const cs=((c.deg%12)+12)%12;const li=K>=7?sc.indexOf(cs):near(cs);if(li<0) return;[0,8].forEach(s=>{const t=c.t+s*st;if(!notes.some(n=>Math.abs(n.t-t)<1e-4&&n.lane===li)) notes.push({t,lane:li,m:S.root+(K>=7?c.deg:(sm[li]%12)),lh:true,d:st*6})})});
      A.drums.forEach(d=>bg.push({t:d.t,k:'drum',snd:d.snd,v:d.v*.8}))}
    const seen=new Set();notes=notes.filter(n=>{const k=n.lane+'|'+Math.round(n.t*1000);if(seen.has(k)) return false;seen.add(k);return true})}
  else if(RZ.game==='beat'){const K=RZ.keys;
    let mode=RZ.mode;if(mode==='ritmo'&&A.drums.length<8&&A.mel.length>=8) mode='melodia';else if(mode==='melodia'&&A.mel.length<8&&A.drums.length>=8) mode='ritmo';RZ.modeEff=mode;
    if(mode==='ritmo'){const LM=RZ_KIT_LANE[K];const fast=(S.bpm||0)>=116,q4=d=>Math.round((d.t-A.lead*0)/st)%4===0;
      notes=rzDrumLine(A.drums,bg,st,RZ.diff,(RK_STY[S.rkStyle||S.style]||{}).sw||0).map(d=>({t:d.t,lane:LM[d.snd]!=null?LM[d.snd]:Math.min(d.lane,K-1),snd:d.snd,v:d.v}));RZ._line=1;
      A.mel.forEach(n=>bg.push({t:n.t,k:'lead',m:n.m,d:n.d}))}
    else{notes=melF;rzPhraseLanes(notes,K,n=>Math.floor(n.bar/2));notes.forEach(n=>{if(n.ds>=6) n.sus=n.d*.85});
      A.drums.forEach(d=>bg.push({t:d.t,k:'drum',snd:d.snd,v:d.v*.8}))}
    notes=rzThumbs(notes,RZ.diff==='facil'?1:2,bg)}
  else if(RZ.game==='setas'&&!RZ.duel){notes=melF;rzPhraseLanes(notes,RZ.keys,n=>Math.floor(n.bar/2));notes.forEach(n=>{n.m=(n.m||60)+12});notes=rzMelLine(notes,bg,st,RZ.diff,RZ.keys);if(dif) notes.filter(n=>n.kind==='refrao'&&n.step===0&&(n.bar|0)%2===0).forEach(n=>{notes.push({t:n.t,lane:n.lane>=2?n.lane-2:n.lane+2,m:n.m-5,idx:n.idx,d:n.d,bar:n.bar,step:n.step,kind:n.kind})});A.drums.forEach(d=>bg.push({t:d.t,k:'drum',snd:d.snd,v:d.v*.8}));RZ.health=.5}
  else if(RZ.game==='setas'){const bar=16*st;const groups={};melF.forEach(n=>{const g=Math.floor((n.bar-2)/4);if(g<0) return;(groups[g]=groups[g]||[]).push(n)});
    Object.keys(groups).map(Number).filter(g=>g%2===0).forEach(g=>{const G=groups[g];const f=rzRank(G.map(n=>n.idx),RZ.keys);G.forEach(n=>{const l=f(n.idx);const sus=n.ds>=6?n.d*.8:0;notes.push({t:n.t,lane:l,m:n.m+12,d:Math.min(n.d,.3),sus,cpu:true});notes.push({t:n.t+4*bar,lane:l,m:n.m+12,d:Math.min(n.d,.3),sus})})});
    /* DIFÍCIL = batalha complexa: além da melodia, na vez do jogador entram setas da BATERIA (bumbo na esquerda, caixa na direita), que soam como bateria (menos melódico) */
    if(dif){const lastL={};Object.keys(groups).map(Number).filter(g=>g%2===0).forEach(g=>{const G=groups[g];const t0=Math.min.apply(null,G.map(n=>n.t))+4*bar-.01,t1=Math.max.apply(null,G.map(n=>n.t))+4*bar+.01;
      A.drums.forEach(d=>{if((d.snd!=='kick'&&d.snd!=='snare')||d.t<t0||d.t>t1) return;const l=d.snd==='kick'?0:RZ.keys-1;if(notes.some(n=>Math.abs(n.t-d.t)<st*1.5&&n.lane===l)) return;if(lastL[l]!=null&&d.t-lastL[l]<st*2) return;lastL[l]=d.t;notes.push({t:d.t,lane:l,snd:d.snd,m:48,d:.1,sus:0})})})}
    notes.filter(n=>n.cpu).forEach(n=>bg.push({t:n.t,k:'voice',m:n.m,d:Math.max(.12,n.sus||n.d)}));A.drums.forEach(d=>bg.push({t:d.t,k:'drum',snd:d.snd,v:d.v*.8}));RZ.health=.5}
  else if(RZ.game==='tiles'){notes=melF;rzPhraseLanes(notes,RZ.keys,n=>Math.floor(n.bar/2));notes=rzMelLine(notes,bg,st,RZ.diff,RZ.keys);notes.forEach(n=>{if(n.ds>=6) n.sus=n.d*.9});
    const spd=.5*RZ_WIN[RZ.diff].spd,by=Array.from({length:RZ.keys},()=>[]);notes.forEach(n=>by[n.lane].push(n));
    by.forEach(arr=>arr.forEach((n,i)=>{const nx=arr[i+1];const gap=nx?nx.t-n.t:9;const maxF=Math.max(.05,gap*spd*.88);n.hf=n.sus?Math.min(maxF,n.sus*spd+.05):Math.min(.17,maxF)}));
    A.drums.forEach(d=>bg.push({t:d.t,k:'drum',snd:d.snd,v:d.v*.8}))}
  {const nl=RZ.game==='hero'?(RZ.inst==='guitarra'?5:RZ.kn[RZ.inst]):RZ.game==='beat'||RZ.game==='tiles'||RZ.game==='setas'?RZ.keys:4;const kk=RZ.game==='beat'&&RZ.modeEff==='ritmo'?RZ.keys:RZ.game==='hero'&&RZ.inst==='bateria'?RZ.kn.bateria:0;let fam=null;if(kk){const LM=RZ_KIT_LANE[kk];fam=[LM.snare,LM.tom1].filter((x,i,a)=>a.indexOf(x)===i);if(fam.length<2) fam=null}
   if(!(RZ.game==='beat'&&RZ.modeEff==='ritmo')&&RZ.game!=='tiles'&&!(RZ.game==='setas'&&!RZ.duel)){notes=rzNoFast(notes,bg,st,nl,fam);if(RZ.game==='beat') notes=rzSpread(notes,bg,st,RZ.diff)}
   const lt=rzLeadTrim(A,notes,bg,S);if(lt.shifted){notes=lt.notes;bg=lt.bg;A.dur=Math.max(A.lead*16*st+1.5,A.dur-lt.shifted)}}
  if(RZ.game==='beat'||RZ.game==='tiles'||RZ.game==='setas'){const c2=rzClip(A,notes,bg,S);notes=c2.notes;bg=c2.bg} // Piano Hero também respeita 1 min / 2 min
  if(RZ.game==='beat'||RZ.game==='tiles') rzStars(notes,A,S);
  if(RZ.tr&&RZ.tr.metro&&HD){const cl0=A.lead*16*st;bg=bg.concat(HD.clicks(60/(4*st),A.dur).filter(e=>e.t>=cl0-1e-6))}/* treino: clique em todo tempo, depois da contagem */
  notes.sort((a,b)=>a.t-b.t);notes.forEach(n=>{n.res=null;n.hit=false});RZ.chart=notes;bg.sort((a,b)=>a.t-b.t);RZ.bg=bg}
function rzTime(){var l=AE.lat();if(!isFinite(l)) l=0;var o=Number(ensureHero().offset);if(!isFinite(o)) o=0;return AE.ctx.currentTime-RZ.t0-l-o/1000}
const RZ_MAXV=24,RZ_PRI={click:1,drum:1,bass:1,rkb:1,lead:1,voice:1};
/* conta quantas fontes de som (osciladores e amostras) estão tocando agora neste AudioContext */
function rzContaSons(c){if(c._rzN) return;const N=c._rzN={live:0};['createOscillator','createBufferSource'].forEach(function(nm){const o=c[nm];if(!o) return;c[nm]=function(){const n=o.apply(this,arguments);N.live++;let fim=false;const f=function(){if(!fim){fim=true;N.live--}};try{n.addEventListener('ended',f)}catch(e){fim=true;N.live--}return n}})}
function rzSched(){if(RZ.phase!=='play') return;const c=AE.ctx;const ahead=c.currentTime-RZ.t0+.3;const mute={guitar:RZ.game==='hero'&&RZ.inst==='guitarra'};
  rzContaSons(c);
  while(RZ.ptr<RZ.bg.length&&RZ.bg[RZ.ptr].t<ahead){const e=RZ.bg[RZ.ptr++];const at=RZ.t0+e.t;if(at>=c.currentTime-.02){
    /* limite de 24 sons ao mesmo tempo: aparelhos fracos engasgavam do meio pro fim da música. Bateria, baixo, melodia e clique sempre tocam; acordes e camadas de fundo cedem primeiro */
    if(c._rzN&&c._rzN.live>=RZ_MAXV&&!RZ_PRI[e.k]){RZ._cortados=(RZ._cortados||0)+1;continue}
    try{rzPlayEv(e,Math.max(at,c.currentTime),mute)}catch(x){}}}}
/* patch Beaterista (andamento): o jogador escolhe 50%–150% do andamento antes de começar; vale pra todas as músicas (prontas e MIDI). O id muda
   (id@pct) pra o recorde e o ranking de um andamento não se misturarem com os do andamento original. */
function rzTempo(song){var base=song&&song._base||song;if(!base) return song;var p=RZ.tempoPct||100;if(p===100) return base;var k=100/p;
  var o=Object.assign({},base,{id:base.id+'@'+p,bpm:Math.max(30,Math.round(base.bpm*p/100)),_base:base,_pct:p});
  if(base.arr){var A=base.arr;o.arr=Object.assign({},A,{st:A.st*k,dur:A.dur*k,mel:A.mel.map(function(n){return Object.assign({},n,{t:n.t*k,d:n.d*k})}),drums:A.drums.map(function(d){return Object.assign({},d,{t:d.t*k})}),ev:A.ev.map(function(e){return Object.assign({},e,{t:e.t*k},e.d!=null?{d:e.d*k}:{})}),chords:(A.chords||[]).map(function(c){return Object.assign({},c,{t:c.t*k},c.d!=null?{d:c.d*k}:{})})})}
  return o}
/* com o kit: a tela do jogo abre já (fase 'pre'), roda a contagem 3-2-1 FORA do relógio musical e só quando ela termina começa a música de verdade (rzStart0) */
function rzStart(song){var k=KH();if(!k||RZ._kitGo||RZ.tr||(song&&song.rud)) return rzStart0(song);
  var sg=song||RZ.song;rzPreviewStop();rzStop(true);try{AE.unlock()}catch(e){}
  RZ.song=sg;rzSyncKeys();RZ.stats={pp:0,perfect:0,good:0,great:0,miss:0,stray:0,combo:0,maxCombo:0,score:0,hold:0,holdT:0,dev:[],specials:0};RZ.fx=[];RZ.pops=[];RZ.sp=null;RZ.chart=[];RZ.A=null;RZ.cin=null;RZ.held.clear();RZ.flash={};
  RZ.phase='pre';document.body.classList.add('rz-lock');rzRe();rzBind();
  k.intro({song:sg,start:function(){if(RZ.phase!=='pre') return;RZ._kitGo=true;try{rzStart0(sg)}finally{RZ._kitGo=false}}})}
function rzStart0(song){song=song&&song.rud?song:rzTempo(song||RZ.song);rzPreviewStop();rzStop(true);try{if(OPTS.onPlay&&!RZ.tr) OPTS.onPlay([RZ.game,(RZ.game==='hero'||RZ.game==='beat')?rzInstKey():'',RZ.diff,(song||RZ.song).id].join('|'))}catch(e){}AE.unlock();const c=AE.get();RZ.song=song||RZ.song;rzBuild();rzTrInit();
RZ.hLast=null;
RZ.stats={pp:0,perfect:0,good:0,great:0,miss:0,stray:0,combo:0,maxCombo:0,score:0,hold:0,holdT:0,dev:[],specials:0};RZ.fx=[];RZ.pops=[];RZ.sp=null;RZ.fade=0;RZ.cin=null;RZ.ptr=0;RZ.held.clear();RZ.flash={};RZ.badf={};RZ.lives=3;MDONE=false;
  RZ.t0=c.currentTime+.3;RZ.phase='play';rzPaulReset();rzWake(true);document.body.classList.add('rz-lock');rzRe();rzBind();RZ.iv=setInterval(rzSched,30);rzSched();RZ.raf=requestAnimationFrame(rzFrame)}
/* iPhone/iPad/Samsung: o navegador pode deixar o áudio parado ('suspended'/'interrupted'); o relógio do jogo é o do áudio, então a contagem ficava travada no 4.
   Qualquer toque na tela retoma o áudio e, durante a fase, o jogo tenta retomar sozinho e avisa se não conseguir. */
function rzRetoma(){try{var c=AE.ctx;if(c&&c.state!=='running') c.resume().catch(function(){})}catch(e){}}
['pointerdown','touchend','keydown'].forEach(function(ev){document.addEventListener(ev,rzRetoma,true)});
function rzVigia(){var c=AE.ctx;if(!c) return;if(c.state==='running'){RZ._parado=0;if(RZ._avisou){RZ._avisou=0;var t=ROOT&&ROOT.querySelector('.bmr-toast');if(t) t.classList.remove('on')}return}
  var n=performance.now();if(!RZ._parado) RZ._parado=n;if(!RZ._tent||n-RZ._tent>500){RZ._tent=n;rzRetoma()}
  if(n-RZ._parado>1200&&!RZ._avisou){RZ._avisou=1;toast('o som está pausado pelo aparelho: toque na tela pra liberar')}}
let RZ_WL=null;
async function rzWake(on){try{if(on){if(navigator.wakeLock&&!RZ_WL){RZ_WL=await navigator.wakeLock.request('screen');RZ_WL.addEventListener('release',()=>{RZ_WL=null})}}else if(RZ_WL){await RZ_WL.release();RZ_WL=null}}catch(e){RZ_WL=null}}
window.addEventListener('resize',()=>{if(route()==='ritmo'&&(RZ.phase==='play'||RZ.phase==='pause'||RZ.phase==='pre')) setTimeout(rzBind,80)});
window.addEventListener('orientationchange',()=>{if(route()==='ritmo'&&(RZ.phase==='play'||RZ.phase==='pause'||RZ.phase==='pre')) setTimeout(rzBind,300)});
function rzStop(silent){try{var _k=window.__kitHD;if(_k&&_k.cancela) _k.cancela()}catch(e){}rzWake(false);document.body.classList.remove('rz-lock');clearInterval(RZ.iv);cancelAnimationFrame(RZ.raf);RZ.iv=0;RZ.raf=0;if(!silent&&RZ.phase!=='end') RZ.phase='menu';if(AE.ctx) AE.allOff()}
function rzPause(){if(RZ.phase!=='play') return;RZ.pauseS=AE.ctx.currentTime-RZ.t0;RZ.phase='pause';clearInterval(RZ.iv);AE.allOff();rzHud();rzDraw()}
/* continuar: conta 4 tempos no andamento da música (com as notas paradas na tela) e volta exatamente de onde parou */
function rzResume(){if(RZ.phase!=='pause') return;AE.unlock();const c=AE.ctx;const spb=60/((RZ.song&&RZ.song.bpm)||100),n=4,lead=.25;const tEnd=c.currentTime+lead+n*spb;
  RZ.t0=tEnd-RZ.pauseS+AE.lat();RZ.ptr=RZ.bg.findIndex(e=>e.t>RZ.pauseS-.01);if(RZ.ptr<0) RZ.ptr=RZ.bg.length;RZ.fade=0;
  const now=performance.now();RZ.cin={start:now+lead*1000,spb:spb*1000,n:n,until:now+(lead+n*spb)*1000};
  for(let i=0;i<n;i++){try{AE.drum('click',c.currentTime+lead+i*spb,i?.6:1)}catch(e){}}
  RZ.phase='play';clearInterval(RZ.iv);RZ.iv=setInterval(rzSched,30);rzHud();cancelAnimationFrame(RZ.raf);RZ.raf=requestAnimationFrame(rzFrame)}
function rzSpOn(){if(!RZ.sp) return false;const s=rzSNow();return s>-1&&s<RZ.sp.until}
function rzMult(){return (RZ.game==='hero'?Math.min(4,1+Math.floor(RZ.stats.combo/10)):1)*(rzSpOn()?2:1)}
/* modo especial: de vez em quando cai uma nota dourada ×2 (não é estrela de figurinha: o máximo são 3 ★ por música) (ao menos 12 s entre elas). Acertou: pontos em dobro por 3 compassos. */
function rzStars(notes,A,song){const st=A.st,bar=16*st,cl=A.lead*bar;const r=hgRng(hash('star-'+(song.id||song.name)));let next=cl+9+r()*5;
  notes.filter(n=>!n.cpu&&!n.sus&&n.t>cl+6).sort((a,b)=>a.t-b.t).forEach(n=>{if(n.t<next) return;const k=(n.t-cl)/bar;const onBar=Math.abs(k-Math.round(k))*bar<st*.5;if(onBar||n.t>next+bar){n.star=true;next=n.t+12+r()*8}})}
function rzStarMark(g,x,y,w,h,dpr){g.save();g.shadowColor='#ffd84a';g.shadowBlur=22*dpr;g.strokeStyle='#ffe27a';g.lineWidth=3*dpr;const r=8*dpr;g.beginPath();g.moveTo(x+r,y-h/2);g.arcTo(x+w,y-h/2,x+w,y+h/2,r);g.arcTo(x+w,y+h/2,x,y+h/2,r);g.arcTo(x,y+h/2,x,y-h/2,r);g.arcTo(x,y-h/2,x+w,y-h/2,r);g.closePath();g.stroke();g.shadowBlur=0;g.fillStyle='#fff7d0';g.font='900 '+(Math.min(h*.9,w*.5))+'px system-ui';g.textAlign='center';g.fillText('✦',x+w/2,y+Math.min(h*.9,w*.5)*.34);g.restore()}
/* animação do modo especial: moldura dourada pulsando no tempo da música, faíscas subindo, faixa com o tempo que falta */
function rzSpecialFx(g,W,H,dpr){if(!RZ.sp||RZ.phase==='end') return;const s=rzSNow();if(s<0||s>=RZ.sp.until+.45) return;const A=RZ.A,st=A.st,cl=A.lead*16*st;const on=s<RZ.sp.until;const beat=4*st;const ph=(((s-cl)/beat)%1+1)%1;const calm=!!RM.matches;const pulse=on?(calm?.5:1-ph):Math.max(0,1-(s-RZ.sp.until)/.45);
  /* entrada do especial: raios girando, anel de luz que se abre e o letreiro ESPECIAL! que pula na tela (some em ~1 s) */
  const el=on?s-RZ.sp.from:9;if(on&&el<1.1&&el>=0){g.save();const f=el/1.1,al=1-f;g.translate(W/2,H*.42);
    if(!calm){for(let i=0;i<14;i++){const an=i*Math.PI/7+s*.7;g.rotate(0);g.beginPath();g.moveTo(Math.cos(an)*W*.08,Math.sin(an)*W*.08);g.lineTo(Math.cos(an-.07)*W*(.35+.5*f),Math.sin(an-.07)*W*(.35+.5*f));g.lineTo(Math.cos(an+.07)*W*(.35+.5*f),Math.sin(an+.07)*W*(.35+.5*f));g.closePath();g.fillStyle='rgba(255,222,110,'+(.22*al)+')';g.fill()}
      g.strokeStyle='rgba(255,236,150,'+(.8*al)+')';g.lineWidth=(10-8*f)*dpr;g.beginPath();g.arc(0,0,W*(.05+.75*f),0,7);g.stroke()}
    const pop=calm?1:(f<.18?f/.18*1.25:1.25-.25*Math.min(1,(f-.18)/.2));g.scale(pop,pop);g.textAlign='center';g.font='900 '+(Math.min(W*.17,64*dpr))+'px system-ui';g.lineWidth=9*dpr;g.lineJoin='round';g.strokeStyle='rgba(20,32,54,'+al+')';g.strokeText('ESPECIAL!',0,0);g.fillStyle='rgba(255,226,122,'+al+')';g.shadowColor='#ffb300';g.shadowBlur=30*dpr;g.fillText('ESPECIAL!',0,0);g.restore()}
  g.save();const edge=Math.min(W,H)*(.03+(calm?0:.03)*pulse);g.strokeStyle='rgba(255,208,60,'+(.22+.34*pulse)+')';g.lineWidth=edge;g.strokeRect(edge/2,edge/2,W-edge,H-edge);
  if(on){const k=(RZ.sp.until-s)/RZ.sp.dur;g.textAlign='center';g.font='900 '+(24*dpr*(1+(calm?0:.07)*pulse))+'px system-ui';g.lineWidth=5*dpr;g.strokeStyle='rgba(20,32,54,.9)';g.strokeText('ESPECIAL',W/2,62*dpr);g.fillStyle='#ffe27a';g.fillText('ESPECIAL',W/2,62*dpr);
    g.fillStyle='rgba(20,32,54,.55)';g.fillRect(W*.25,72*dpr,W*.5,6*dpr);g.fillStyle='#ffd84a';g.fillRect(W*.25,72*dpr,W*.5*k,6*dpr);
    if(!calm){g.font=(16*dpr)+'px system-ui';for(let i=0;i<22;i++){const y=H-((s*(90+(i%4)*40)*dpr+i*57*dpr)%H),x=(i+.5)*W/22+Math.sin(s*3+i)*12*dpr;g.globalAlpha=.35+.45*((i*37)%10)/10;g.fillStyle=i%3?'#fff3b0':'#ffc83a';g.fillText(i%3===0?'★':'✦',x,y)}}}
  g.restore()}
/* contagem ao continuar depois da pausa */
function rzCinFx(g,W,H,dpr){const c=RZ.cin;if(!c) return;const now=performance.now();if(now>=c.until){RZ.cin=null;return}const el=now-c.start;g.save();g.fillStyle='rgba(20,32,54,.42)';g.fillRect(0,0,W,H);
  if(el>=0){const i=Math.min(c.n-1,Math.floor(el/c.spb));const f=(el-i*c.spb)/c.spb;g.textAlign='center';g.fillStyle='#fff';g.font='900 '+((92-26*f)*dpr)+'px system-ui';g.fillText(String(c.n-i),W/2,H*.44);g.font='700 '+(18*dpr)+'px system-ui';g.fillText('voltando no tempo da música…',W/2,H*.52)}g.restore()}

/* ---- Paul no palco (sprites em assets/paul/sprites): 3 cenas por música (bateria, cajón, bateria / teclado, microfone, teclado), pose de espera no andamento,
   pose da seta ao acertar (esq, baixo, cima, dir pela coluna) e joelhos dobrados ao errar ---- */
var RZP={until:0,scene:-1,bi:-99};
var RZ_PSETS={beat:['bateria','cajon','bateria'],tiles:['teclado','microfone','teclado']};
var RZ_PCENA={beat:['','agora é no cajón!','de volta na bateria!'],tiles:['','agora é no microfone!','de volta no teclado!'],setas:['','','']};
function rzPaulSets(){if(RZ.game==='setas'){var m=rzMyPaul();return [m,m,m]}return RZ_PSETS[RZ.game]||RZ_PSETS.beat}
function rzRivalImg(f){var el=document.getElementById('rz-paul2');if(!el) return;var k=rzRival()+'-'+f;if(el.dataset.k===k) return;el.dataset.k=k;el.src='assets/paul/sprites/'+k+'.webp'}
function rzRivalReact(lane){rzRivalImg(RZ.game==='setas'?RZ_SPOSE[rzSD(lane)]:['left','down','up','right'][((lane|0)%4+4)%4]);RZP.until2=performance.now()+260}
function rzPaulReset(){RZP.until=0;RZP.scene=-1;RZP.bi=-99}
function rzPaulImg(f){var el=document.getElementById('rz-paul');if(!el) return;var set=rzPaulSets()[Math.max(0,RZP.scene)],k=set+'-'+f;if(el.dataset.k===k) return;el.dataset.k=k;el.src='assets/paul/sprites/'+k+'.webp'}
function rzPaulTick(s){
  var A=RZ.A,dur=(A&&A.dur)||1,sc=s<0?0:Math.min(2,Math.floor(s/dur*3));
  if(sc!==RZP.scene){RZP.scene=sc;RZP.until=0;var c=document.getElementById('rz-cena');if(c){var t=(RZ_PCENA[RZ.game]||RZ_PCENA.beat)[sc];c.textContent=t;c.classList.toggle('on',!!t);clearTimeout(RZP.ct);if(t) RZP.ct=setTimeout(function(){c.classList.remove('on')},2400)}}
  var bpm=(RZ.song&&RZ.song.bpm)||100,bi=Math.floor(s/(60/bpm));
  if(bi!==RZP.bi){RZP.bi=bi;var el=document.getElementById('rz-paul');if(el&&el.animate&&bi>=0&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)) el.animate([{transform:'translateY(0)'},{transform:'translateY(-10px)'},{transform:'translateY(0)'}],{duration:Math.min(360,60000/bpm*.7),easing:'ease-out'})}
  if(performance.now()>=RZP.until) rzPaulImg(bi>=0&&bi%2?'idle_02':'idle_01');
  if(RZ.game==='setas'&&RZ.duel){var vd=document.getElementById('rz-vida');if(vd) vd.style.width=Math.round(RZ.health*100)+'%'}
  if(RZ.game==='setas'&&performance.now()>=(RZP.until2||0)) rzRivalImg(bi>=0&&bi%2?'idle_01':'idle_02');
}
function rzPaulReact(res,lane){rzPaulImg(res==='miss'?'idle_02':RZ.game==='setas'?RZ_SPOSE[rzSD(lane)]:['left','down','up','right'][((lane|0)%4+4)%4]);RZP.until=performance.now()+(res==='miss'?380:260)}
function rzJudge(n,res){const S=RZ.stats;n.res=res;n.at=performance.now();n.hit=res!=='miss';try{rzPaulReact(res,n.lane)}catch(e){}if(res!=='miss'&&n.star){try{const s0=rzTime(),dur=3*16*RZ.A.st;RZ.sp={from:s0,until:s0+dur,dur:dur};S.specials=(S.specials||0)+1;AE.drum('crash',AE.ctx.currentTime,.6);rzFx('nota estrela')}catch(e){}}
  if(res==='miss'){S.miss++;if(S.combo>=5) rzFx('perdeu a nota');S.combo=0;if(RZ.game==='setas') RZ.health=Math.max(0,RZ.health-.05);}
  else{S[res]++;S.combo++;if(S.combo>0&&S.combo%10===0) rzFx('combo');S.maxCombo=Math.max(S.maxCombo,S.combo);const base={pp:100,perfect:90,great:60,good:40}[res];S.score+=base*rzMult()+(RZ.game==='beat'?Math.min(50,S.combo):0)*(rzSpOn()?2:1);if(RZ.game==='setas') RZ.health=Math.min(1,RZ.health+(res==='good'?.012:.025))}
  const txt=res!=='miss'&&n.star?'ESPECIAL!':{pp:'PERFEITO+',perfect:'Perfeito',great:'Ótimo',good:'Bom',miss:'Errou'}[res];RZ.pops.push({lane:n.lane,txt,res,t:performance.now()});if(RZ.pops.length>10) RZ.pops.shift();try{var _k=KH();if(_k) _k.julga(res,n.lane,S,!!n.star,txt)}catch(e){}}
function rzTier(d){const W=RZ_WIN[RZ.diff];if(RZ.game==='beat'){const k=W.k||1;if(d<=.025*k) return 'pp';if(d<=.05*k) return 'perfect';if(d<=.09*k) return 'great';if(d<=.13*k) return 'good';return null}if(d<=W.pf) return 'perfect';if(d<=W.gd) return 'good';return null}
/* toque fora do tempo (ou sem nota): ainda assim soa, uma nota da escala da música na pista tocada (silêncio faz a pessoa perder o fio) */
function rzStray(lane){try{if(!AE.ctx) return;const S=RZ.song||{};const sem=(S.minor?[0,3,5,7,10,12,15,17]:[0,2,4,7,9,12,14,16])[lane%8];const m=(S.root||60)+12+sem;AE.noteOn(m,.5);AE.later(()=>AE.noteOff(m),200)}catch(e){}}
function rzHitSound(n,lane){const c=AE.ctx;
  if(!n&&!(RZ.game==='hero'&&(RZ.inst==='bateria'||RZ.inst==='piano'))&&RZ.game!=='beat'){rzStray(lane);return}
  if(RZ.game==='hero'){
    if(RZ.inst==='bateria') AE.drum(n&&n.snd?n.snd:(RZ_KIT_SND[RZ.kn.bateria]||RZ_KIT_SND[4])[lane],c.currentTime,.95);
    else if(RZ.inst==='piano'){const m=n?n.m:RZ.song.root+12+rzPSemis(RZ.kn.piano,RZ.song.minor)[lane];AE.noteOn(m,.7);AE.later(()=>AE.noteOff(m),n&&n.sus?n.sus*1000:260)}
    else if(n) rzGuitar(n.m,c.currentTime,n.sus||n.d||.25,.6,RZ.song.style!=='rock')}
  else if(RZ.game==='tiles'){if(n){const m=n.m;AE.noteOn(m,.75);AE.later(()=>AE.noteOff(m),n.sus?n.sus*1000:320)}}
  else if(RZ.game==='setas'&&n){if(n.snd) AE.drum(n.snd,c.currentTime,.95);else rzVoice(n.m,c.currentTime,Math.max(.12,n.sus||.15),.6,.5)}else if(RZ.game==='beat'){if(n&&n.snd) AE.drum(n.snd,c.currentTime,.95);else if(n&&n.m!=null){const m=n.m;AE.noteOn(m,.75);AE.later(()=>AE.noteOff(m),n.sus?n.sus*1000:300)}else if(!n) AE.drum('wood',c.currentTime,.3)}}
function rzHit(lane,dir){if(RZ.phase!=='play') return;if(RZ.cin&&performance.now()<RZ.cin.until) return;const s=rzTime();const W=RZ.game==='beat'?.13*(RZ_WIN[RZ.diff].k||1):RZ_WIN[RZ.diff].gd;
  let best=null,bd=9;for(const n of RZ.chart){if(n.res||n.cpu||n.lane!==lane) continue;const d=Math.abs(n.t-s);if(d<bd){bd=d;best=n}if(n.t>s+W) break}
  const tier=best&&bd<=W?rzTier(bd):null;
  if(best&&tier&&best.sw&&dir!==best.sw){RZ.flash[lane]=performance.now();rzStray(lane);return}
  if(best&&tier&&best.sw&&!dir){rzStray(lane);return}
  if(tier){rzJudge(best,tier);if(RZ.stats.dev&&RZ.game==='beat') RZ.stats.dev.push([Math.round((s-best.t)*1000),lane]);if(best.sus){best.holding=true;best.hold0=best.t}rzHitSound(best,lane);const col=rzLaneCol(lane);if(!RM.matches) for(let i=0;i<12;i++) RZ.fx.push({lane,vx:(Math.random()-.5)*5,vy:-2-Math.random()*5,x:0,y:0,life:1,c:col});
    if(RZ.game==='hero'&&RZ.inst==='guitarra') RZ.chart.forEach(o=>{if(o!==best&&!o.res&&o.chord&&Math.abs(o.t-best.t)<.001){}})}
  else{if(RZ.game==='tiles'){if(best&&best.t>s+W&&best.t-s<.55){RZ.flash[lane]=performance.now();rzStray(lane);return}RZ.stats.stray++;RZ.stats.combo=0;RZ.badf[lane]=performance.now();rzStray(lane);rzHud();return}
    RZ.stats.stray++;if(RZ.diff==='dificil'&&RZ.game==='hero') RZ.stats.combo=0;if(RZ.game==='setas') RZ.health=Math.max(0,RZ.health-.01);rzHitSound(null,lane)}
  RZ.flash[lane]=performance.now();rzHud()}
function rzRelease(lane){RZ.chart.forEach(n=>{if(n.holding&&n.lane===lane){n.holding=false}})}
function rzLaneCol(l){if(RZ.game==='hero') return rzL()[l][0];if(RZ.game==='tiles') return '#2fc4e8';if(RZ.game==='setas') return RZ_SCOL[rzSD(l)];if(RZ.game==='beat') return rzBeatLanes()[l][0];return '#141015'}
/* ====== Hero Drum 2.0: treino livre (loop de compassos, rudimentos), diagnóstico adiantado/atrasado e partitura. Lógica pura em hd-logic.js (HDLogic). ====== */
const HD=global.HDLogic||null;
const rzClamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function rzTr(){return Object.assign({mode:'musica',loop:true,a:1,b:4,rb:2,metro:true,rud:'paradiddle',bpm:60},ensureHero().treino||{})}
function rzTrAct(act,a){const T=rzTr(),H=ensureHero(),v=+a.dataset.v||0;/* ensureHero() refaz o objeto a cada chamada: H tem que ser a última */const set=o=>{H.treino=Object.assign({},T,o);save()};
  if(act==='rz-tr-mode') set({mode:a.dataset.v==='rud'?'rud':'musica'});
  else if(act==='rz-tr-loop') set({loop:a.dataset.v==='1'});
  else if(act==='rz-tr-a'){const n=rzClamp(T.a+v,1,32);set({a:n,b:Math.max(n,T.b)})}
  else if(act==='rz-tr-b'){const n=rzClamp(T.b+v,1,32);set({b:n,a:Math.min(n,T.a)})}
  else if(act==='rz-tr-rb') set({rb:rzClamp(T.rb+v,1,8)});
  else if(act==='rz-tr-metro') set({metro:a.dataset.v==='1'});
  else if(act==='rz-tr-rud'){const r=HD.rudiment(a.dataset.v);set({rud:r.id,bpm:r.bpm})}
  else if(act==='rz-tr-bpm') set({bpm:rzClamp(T.bpm+v*5,40,160)});
  else if(act==='rz-tr-part'){H.partitura=a.dataset.v!=null?a.dataset.v==='1':!H.partitura;save()}
  else if(act==='rz-tr-go'){rzTrStart();return}
  if(act!=='rz-tr-part') RZ.acc='treino';rzRe()}
function rzTrStart(){if(!HD) return;const T=rzTr();RZ.game='beat';RZ.mode='ritmo';RZ.acc=null;
  if(T.mode==='rud'){const r=HD.rudiment(T.rud);RZ.tr=Object.assign({},T,{rounds:[],win:null});rzStart({id:'rud-'+r.id+'@'+T.bpm,name:'Rudimento: '+r.nome,bpm:T.bpm,style:'rud',i:0,minor:false,root:60,rud:true});return}
  let sg=null;try{if(rzFreeOk(RZ.style,RZ.tier,RZ.diff)) sg=rsSong(RZ.style,RZ.tier)}catch(e){sg=null}
  if(!sg){toast('escolha uma música na lista antes de treinar');RZ.acc=null;rzRe();return}
  RZ.tr=Object.assign({},T,{rounds:[],win:null});rzStart(sg)}
/* janela do loop depois que a música foi montada (só o treino usa) */
function rzTrInit(){const T=RZ.tr;if(!T||!HD||!RZ.A) return;const A=RZ.A;T.nbars=A.nbars||HD.barsOf(A.dur,A.lead,A.st);T.rounds=[];
  T.win=!T.loop?null:(RZ.song&&RZ.song.rud?HD.loopWin(1,T.nbars,A.lead,A.st,T.nbars):HD.loopWin(T.a,T.b,A.lead,A.st,T.nbars))}
function rzBuildRud(){const S=RZ.song,T=RZ.tr,rud=HD.rudiment(T.rud),bpm=S.bpm,st=60/bpm/4,bars=rzClamp(T.rb||2,1,8);
  const A={st:st,lead:1,nbars:bars,dur:(1+bars)*16*st+1.5,mel:[],drums:[],ev:[],chords:[]};RZ.A=A;RZ.modeEff='ritmo';
  RZ.chart=HD.rudChart(rud,bpm,bars,1).map(n=>Object.assign({},n,{res:null,hit:false}));
  const cl0=16*st;RZ.bg=HD.clicks(bpm,A.dur).filter(e=>e.t>=cl0-1e-6||T.metro!==false&&e.t<cl0)}
/* volta pro começo do trecho: guarda a precisão da rodada, zera as notas, reposiciona o relógio e dá 1 clique de pré-contagem */
function rzLoopBack(){const T=RZ.tr,w=T.win,c=AE.ctx;if(!T||!w||!c) return;
  const inw=RZ.chart.filter(n=>!n.cpu&&HD.inWin(n.t,w));if(inw.length) T.rounds.push({acc:Math.round(HD.accOf(inw)*100),n:inw.length});
  RZ.chart.forEach(n=>{if(n.t>=w.lo-.3&&n.t<w.hi+.3){n.res=null;n.hit=false;n.holding=false;n.at=0}});
  const to=w.lo-4*RZ.A.st;AE.allOff();RZ.t0=c.currentTime-AE.lat()-((ensureHero().offset||0)/1000)-to;
  RZ.ptr=RZ.bg.findIndex(e=>e.t>=to-.001);if(RZ.ptr<0) RZ.ptr=RZ.bg.length;RZ.hLast=to;RZ.held.clear();RZ.fx=[];RZ.pops=[];
  try{AE.drum('click',c.currentTime+.02,1)}catch(e){}}
function rzEndTreino(){rzWake(false);document.body.classList.remove('rz-lock');clearInterval(RZ.iv);cancelAnimationFrame(RZ.raf);RZ.iv=0;RZ.raf=0;RZ.phase='end';if(AE.ctx) AE.allOff();try{sfx('win')}catch(e){}rzRe()}
/* "você toca adiantada ou atrasada?": histograma dos toques + dica. Guarda um resumo (até 8) pra comparar com a próxima vez. */
function rzDiagHTML(){if(!HD) return '';const S=RZ.stats||{};const dg=HD.diagnose(S.dev||[]);
  if(!dg.ok) return '<div class="rz-diag"><b>Seu tempo</b><p class="small muted">toque pelo menos 8 notas pra eu mostrar se você está adiantada ou atrasada.</p></div>';
  const H=ensureHero();if(!S.diagSaved&&dg.n>=20){S.diagSaved=1;S.diagPrev=(H.diag||[]).slice(-1)[0]||null;H.diag=(H.diag||[]).concat([{t:nowIso(),m:dg.median,sd:dg.sd,n:dg.n}]).slice(-8);save()}
  const mx=Math.max.apply(null,dg.bins)||1,mid=(dg.bins.length-1)/2;
  const hist='<div class="rz-hist" role="img" aria-label="Seus toques: '+dg.early+'% adiantados, '+dg.on+'% no ponto, '+dg.late+'% atrasados">'+dg.bins.map((n,i)=>'<i class="'+(i<mid?'e':i>mid?'l':'o')+'" style="height:'+Math.max(n?6:2,Math.round(n/mx*100))+'%"></i>').join('')+'</div><p class="rz-hist-l" aria-hidden="true"><span>cedo</span><span>no ponto</span><span>tarde</span></p>';
  const p=S.diagPrev;const cmp=p&&p.sd!=null?'<p class="small muted">no treino anterior: '+(Math.abs(p.m)<=HD.ON_MS?'no ponto':Math.abs(p.m)+' ms '+(p.m<0?'adiantada':'atrasada'))+', variação ±'+p.sd+' ms'+(dg.sd<p.sd-3?' · agora você está mais constante 👏':dg.sd>p.sd+3?' · hoje variou mais':'')+'</p>':'';
  return '<div class="rz-diag"><b>Seu tempo</b><p>Você tocou <b class="rz-tend-'+dg.tend+'">'+HD.tendText(dg)+'</b> · '+HD.consText(dg.cons)+' (±'+dg.sd+' ms)</p>'+hist
    +'<p class="small">cedo '+dg.early+'% · no ponto '+dg.on+'% · tarde '+dg.late+'%'+(dg.limbs?' · pé '+(dg.limbs.pe>0?'+':'')+dg.limbs.pe+' ms · mãos '+(dg.limbs.maos>0?'+':'')+dg.limbs.maos+' ms':'')+'</p><p class="small">'+esc(dg.tip)+'</p>'+cmp+'</div>'}
function rzTreinoEndView(){const T=RZ.tr,rs=T.rounds||[];const src=(OPTS&&OPTS.paulSrc?OPTS.paulSrc('oculos'):'assets/paul/colorido/paul-oculos.webp');
  const rounds=rs.length?'<div class="rz-rounds" role="img" aria-label="precisão em cada rodada do loop">'+rs.slice(-12).map(r=>'<span class="rz-rd"><i style="height:'+Math.max(4,r.acc)+'%"></i><b>'+r.acc+'%</b></span>').join('')+'</div><p class="small muted">precisão a cada rodada do loop'+(rs.length>=2?' · da primeira pra última: '+rs[0].acc+'% → '+rs[rs.length-1].acc+'%':'')+'</p>':'';
  return '<div class="pl-card rz-end win rz-tr-end" role="status"><img class="pl-paul" src="'+src+'" alt="" aria-hidden="true" draggable="false" onerror="this.style.visibility=\'hidden\'"><h3 class="hand">treino terminado</h3><p class="pl-sub">'+esc(RZ.song.name)+' · <span class="muted">sem pontos nem estrelas</span></p>'+rounds+rzDiagHTML()
    +'<div class="jg-actions pl-act"><button type="button" class="btn primary" data-act="rz-again">Treinar de novo</button><button type="button" class="btn" data-act="rz-menu">Mudar o treino</button></div></div>'}
function rzTreinoBody(){const T=rzTr();const seg=(act,cur,arr)=>'<div class="segtabs rz-big-tabs" role="group">'+arr.map(a=>'<button type="button" data-act="'+act+'" data-v="'+a[0]+'" aria-pressed="'+(String(cur)===String(a[0]))+'">'+a[1]+'</button>').join('')+'</div>';
  const step=(lab,act,val,unit)=>'<div class="rz-row"><span class="rz-lbl">'+lab+'</span><div class="segtabs rz-big-tabs" role="group" aria-label="'+lab+'"><button type="button" data-act="'+act+'" data-v="-1" aria-label="menos">−</button><button type="button" disabled aria-live="polite">'+val+(unit||'')+'</button><button type="button" data-act="'+act+'" data-v="1" aria-label="mais">+</button></div></div>';
  let h='<p class="small muted">sem pontos, sem estrelas e sem ranking. repete o trecho até ficar fácil e, no fim, mostra se você toca adiantada ou atrasada.</p><div class="rz-row"><span class="rz-lbl">O que treinar</span>'+seg('rz-tr-mode',T.mode,[['musica','uma música'],['rud','rudimento']])+'</div>';
  if(T.mode==='rud'){const r=HD.rudiment(T.rud);h+='<div class="rz-pills" role="group" aria-label="Rudimento">'+HD.RUDIMENTS.map(x=>'<button type="button" class="rz-pill'+(T.rud===x.id?' on':'')+'" data-act="rz-tr-rud" data-v="'+x.id+'" aria-pressed="'+(T.rud===x.id)+'">'+esc(x.nome)+'</button>').join('')+'</div><p class="small muted">'+esc(r.dica)+'. a mão esquerda toca na coluna 2 e a direita na coluna 4; a partitura aparece sozinha.</p>'+step('Andamento','rz-tr-bpm',T.bpm,' bpm')+step('Compassos no loop','rz-tr-rb',T.rb)}
  else{let nm='';try{const sg=RZ.style!=='imp'?rsSong(RZ.style,RZ.tier):null;nm=sg?sg.name:''}catch(e){nm=''}
    h+='<p class="small muted">música: <b>'+(nm?esc(nm):'escolha uma na lista de cima')+'</b> · o andamento fica nos Ajustes.</p><div class="rz-row"><span class="rz-lbl">Loop de compassos</span>'+seg('rz-tr-loop',T.loop?'1':'0',[['0','tocar até o fim'],['1','repetir trecho']])+'</div>';
    if(T.loop) h+=step('Do compasso','rz-tr-a',T.a)+step('Até o compasso','rz-tr-b',T.b)}
  h+='<div class="rz-row"><span class="rz-lbl">Clique do metrônomo</span>'+seg('rz-tr-metro',T.metro?'1':'0',[['0','desligado'],['1','ligado']])+'</div>';
  return h+'<p class="actions"><button type="button" class="btn btn-red rz-bigbtn" data-act="rz-tr-go">Começar o treino</button></p>'}
/* ---- partitura da bateria: o compasso atual escrito em pauta, com a barrinha de tempo andando (desenhada no canvas #rz-part) ---- */
function rzPartOn(){return !!(HD&&!MISSION&&RZ.game==='beat'&&RZ.modeEff!=='melodia'&&((RZ.tr&&RZ.song&&RZ.song.rud)||ensureHero().partitura))}
function rzDrawPart(){const cv=RZ.pcv;if(!cv||!HD||!RZ.A||!document.contains(cv)) return;const g=cv.getContext('2d'),W=cv.width,Hh=cv.height,d=RZ.dpr||1;
  const A=RZ.A,st=A.st,bl=16*st,cl=A.lead*bl,s=rzSNow();const cur=s<cl?cl:s;const bar=Math.max(A.lead,Math.floor(cur/bl+1e-9));
  g.clearRect(0,0,W,Hh);g.fillStyle='#fffaf0';g.fillRect(0,0,W,Hh);
  const sp=Hh*.078,yb=Hh*.74,x0=36*d,x1=W-10*d,pad=12*d,wd=x1-x0-pad*2,rx=sp*.62;const Y=p=>yb-p*sp/2,X=k=>x0+pad+k/16*wd;
  g.strokeStyle='#1b2540';g.fillStyle='#1b2540';g.lineWidth=Math.max(1,d*.9);for(let i=0;i<5;i++){const y=Y(i*2);g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke()}
  g.fillRect(x0-20*d,Y(6),4*d,Y(2)-Y(6));g.fillRect(x0-12*d,Y(6),4*d,Y(2)-Y(6));
  g.lineWidth=2*d;g.beginPath();g.moveTo(x0,Y(0));g.lineTo(x0,Y(8));g.moveTo(x1,Y(0));g.lineTo(x1,Y(8));g.stroke();
  g.strokeStyle='rgba(27,37,64,.14)';g.lineWidth=d;for(const k of [4,8,12]){g.beginPath();g.moveTo(X(k)-rx*1.4,Y(-.6));g.lineTo(X(k)-rx*1.4,Y(8.6));g.stroke()}
  const sl=HD.barSlots(RZ.chart,bar,st),by={};sl.forEach(o=>{(by[o.slot]=by[o.slot]||[]).push(o)});const slots=Object.keys(by).map(Number).sort((a,b)=>a-b),beamY=Y(14);
  g.strokeStyle='#1b2540';g.fillStyle='#1b2540';g.lineWidth=1.6*d;
  slots.forEach(k=>{const lo=Math.min.apply(null,by[k].map(o=>o.pos));const x=X(k)+rx*.92;g.beginPath();g.moveTo(x,Y(lo));g.lineTo(x,beamY);g.stroke()});
  for(let b=0;b<4;b++){const gr=slots.filter(k=>Math.floor(k/4)===b);
    if(gr.length>=2){g.lineWidth=sp*.34;g.beginPath();g.moveTo(X(gr[0])+rx*.92,beamY);g.lineTo(X(gr[gr.length-1])+rx*.92,beamY);g.stroke();g.lineWidth=sp*.3;
      for(let i=0;i+1<gr.length;i++) if(gr[i+1]-gr[i]===1){const yy=beamY+sp*.62;g.beginPath();g.moveTo(X(gr[i])+rx*.92,yy);g.lineTo(X(gr[i+1])+rx*.92,yy);g.stroke()}}
    else if(gr.length===1&&gr[0]%4!==0){const x=X(gr[0])+rx*.92;g.lineWidth=sp*.32;g.beginPath();g.moveTo(x,beamY);g.quadraticCurveTo(x+sp*.9,beamY+sp*.7,x+sp*.5,beamY+sp*1.8);g.stroke()}}
  sl.forEach(o=>{const x=X(o.slot),y=Y(o.pos),r=o.ref.res,col=r==='miss'?'#d92031':(r&&r!=='cpu')?'#1f9d55':'#1b2540';g.strokeStyle=g.fillStyle=col;
    if(o.x){g.lineWidth=2*d;g.beginPath();g.moveTo(x-rx*.8,y-rx*.8);g.lineTo(x+rx*.8,y+rx*.8);g.moveTo(x+rx*.8,y-rx*.8);g.lineTo(x-rx*.8,y+rx*.8);g.stroke()}
    else{g.beginPath();g.ellipse(x,y,rx,sp*.46,-.35,0,7);g.fill()}
    if(o.pos>=10){g.strokeStyle='#1b2540';g.lineWidth=1.4*d;for(let p=10;p<=o.pos;p+=2){g.beginPath();g.moveTo(x-rx*1.3,Y(p));g.lineTo(x+rx*1.3,Y(p));g.stroke()}}
    if(o.hand){g.fillStyle='#7a1226';g.font='800 '+(sp*1.35)+'px system-ui,sans-serif';g.textAlign='center';g.fillText(o.hand,x,Y(-2.3))}});
  g.fillStyle='#7a1226';g.font='700 '+(sp*1.05)+'px system-ui,sans-serif';g.textAlign='left';g.fillText(s<cl?'contagem…':'compasso '+(bar-A.lead+1)+(RZ.tr&&RZ.tr.nbars?' de '+RZ.tr.nbars:''),8*d,Hh-6*d);
  if(s>=cl-1e-4){const k=rzClamp((s-bar*bl)/bl,0,1),xp=x0+pad+k*wd;g.fillStyle='rgba(242,169,27,.92)';g.fillRect(xp-1.5*d,Y(11.5),3*d,Y(-1)-Y(11.5))}}

function rzFrame(){if(RZ.phase!=='play'&&RZ.phase!=='pause') return;if(RZ.phase==='play'){try{rzVigia()}catch(e){}try{rzPaulTick(rzTime())}catch(e){}
    {const s=rzTime(),W=RZ.game==='beat'?.13*(RZ_WIN[RZ.diff].k||1):RZ_WIN[RZ.diff].gd;let ch=false;
      for(const n of RZ.chart){if(n.res){if(n.holding){const e=n.t+n.sus;if(HD){const sg=HD.holdSeg(n.t,n.sus,RZ.hLast==null?s:RZ.hLast,s);RZ.stats.score+=HD.holdPoints(sg,rzMult());RZ.stats.holdT=(RZ.stats.holdT||0)+sg;RZ.stats.hold=Math.round(RZ.stats.holdT*60);if(s>=e) n.holding=false}else if(s<e){RZ.stats.score+=2*rzMult();RZ.stats.hold++}else{n.holding=false}}continue}if(n.cpu){if(n.t<=s){n.res='cpu';RZ.flash['c'+n.lane]=performance.now();try{rzRivalReact(n.lane)}catch(e){}}continue}if(RZ.auto&&n.t<=s){rzJudge(n,'perfect');RZ.flash[n.lane]=performance.now();ch=true}else if(n.t<s-W){rzJudge(n,'miss');ch=true}else if(n.t>s+1) break}
      RZ.hLast=s;if(RZ.tr&&RZ.tr.win&&s>=RZ.tr.win.hi){rzLoopBack();ch=true}
      if(ch) rzHud();if((RZ.game==='setas'&&RZ.duel&&RZ.health<=0)){rzEnd(true);return}if(!RZ.fade&&!RZ.A.finale&&s>RZ.A.dur-2.2){RZ.fade=1;AE.fadeOut(Math.max(.6,RZ.A.dur-s))}if(s>RZ.A.dur){rzEnd();return}}}
  rzDraw();RZ.raf=requestAnimationFrame(rzFrame)}
function rzEnd(lost){if(RZ.tr&&HD){rzEndTreino();return}rzWake(false);document.body.classList.remove('rz-lock');clearInterval(RZ.iv);RZ.phase='end';AE.allOff();const S=RZ.stats;const tot=RZ.chart.filter(n=>!n.cpu).length||1;
  let acc;acc=(S.pp+S.perfect+S.great*.9+S.good*.75)/tot;S.acc=acc;S.lost=!!lost;
  if(!lost&&!KH()) rzFx('fim da música');S.grade=lost?'—':acc>=.96&&!S.miss?'S':acc>=.9?'A':acc>=.78?'B':acc>=.6?'C':'D';S.stars=RZ.game==='beat'?(MISSION?(acc>=.95?3:acc>=.85?2:acc>=.65?1:0):(acc>=RZ_STAR_MIN?rzStarMax():0)):0;
  const R=ensureRitmo();const k=rzKey();const prev=R.best[k];const val=S.score;S.record=!MISSION&&!lost&&(!prev||val>prev.score);if(S.record) R.best[k]={score:val,acc:Math.round(acc*100),grade:S.grade,stars:S.stars,at:nowIso()};if(!MISSION){R.plays++;save()}
  S.hallKey=rzKey();S.hallQ=false;S.hallDone=false;if(!MISSION&&!lost&&OPTS.hallTop&&OPTS.autoName&&OPTS.hallAdd&&S.score>0){var an=OPTS.autoName();if(an){var at0=nowIso();OPTS.hallAdd(S.hallKey,{name:an,score:S.score,acc:Math.round(acc*100),grade:S.grade,stars:S.stars,at:at0});S.hallDone=true;S.hallMe=at0+an}}else if(!MISSION&&!lost&&OPTS.hallTop){var ht=OPTS.hallTop(S.hallKey)||[];S.hallQ=S.score>0&&(ht.length<5||S.score>ht[ht.length-1].score)}
  try{sfx(lost||acc<.6?'lose':'win')}catch(e){}try{window.__bfb&&window.__bfb(lost||acc<.6?'lose':acc>=.9?'great':'win')}catch(e){}var played=RZ.A?RZ.A.dur-RZ.A.lead*16*RZ.A.st-1.5:0;S.long=RZ.game==='beat'&&played>=55&&!lost;
  S.fast=(RZ.song.bpm||0)>=RZ_STAR_BPM;if(!MISSION&&!lost&&RZ.game==='beat'&&S.stars>0){try{var Rs=ensureRitmo();Rs.sticker=Object.assign({stars:0,plays:0,best:{}},Rs.sticker||{});Rs.sticker.best=Rs.sticker.best||{};var bk=String(RZ.song.id)+'|'+RZ.diff;if(rzLocked()) throw 0;Rs.sticker.best[bk]=Math.min(3,Math.max(Rs.sticker.best[bk]||0,S.stars));Rs.sticker.stars=Object.keys(Rs.sticker.best).reduce(function(t,k){return t+Rs.sticker.best[k]},0);Rs.sticker.plays++;save();if(OPTS.onStars) OPTS.onStars({stars:S.stars,key:rzKey(),song:RZ.song.name,total:Rs.sticker.stars})}catch(e){}}
  try{xpGain(Math.round((4+acc*16)*(S.long?2:1)),S.long?'jogo de ritmo (música completa)':'jogo de ritmo')}catch(e){}rzRe();try{var _k=KH();if(_k) _k.fim(S,!!lost)}catch(e){}
  if(MISSION&&!MDONE){MDONE=true;try{if(OPTS.onResult) OPTS.onResult({finished:true,lost:!!lost,game:RZ.game,keys:RZ.keys,diff:RZ.diff,maxLen:RZ.maxLen,style:RZ.song.style,tier:RZ.song.i,songId:RZ.song.id,songName:RZ.song.name,bpm:RZ.song.bpm,acc:acc,grade:S.grade,stars5:S.stars,maxCombo:S.maxCombo,total:tot,pp:S.pp,perfect:S.perfect,great:S.great,good:S.good,miss:S.miss,score:S.score,long:!!S.long})}catch(e){}}}
/* ---------- desenho ---------- */
function rzBind(){const cv=$('#rz-cv');RZ.cv=cv;if(!cv) return;const r=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);RZ.dpr=dpr;{const pc=$('#rz-part');RZ.pcv=pc||null;if(pc){const pr=pc.getBoundingClientRect();pc.width=Math.round(pr.width*dpr);pc.height=Math.round(pr.height*dpr)}}rzDraw();}
function rzDraw(){const cv=RZ.cv;if(!cv||!document.contains(cv)) return;const g=cv.getContext('2d');({hero:rzDrawHero,beat:rzDrawBeat,setas:rzDrawSetas,tiles:rzDrawTiles}[RZ.game])(g,cv.width,cv.height,RZ.dpr);rzSpecialFx(g,cv.width,cv.height,RZ.dpr);rzCinFx(g,cv.width,cv.height,RZ.dpr);try{rzDrawPart()}catch(e){}}
function rzSNow(){return RZ.phase==='play'?rzTime():RZ.phase==='pause'?RZ.pauseS-AE.lat():-1}
function rzPopsFx(g,xOf,y,dpr){const now=performance.now();RZ.fx=RZ.fx.filter(p=>p.life>0);RZ.fx.forEach(p=>{p.vy+=.25;p.x+=p.vx;p.y+=p.vy;p.life-=.035;g.globalAlpha=Math.max(0,p.life);g.fillStyle=p.c;g.beginPath();g.arc(xOf(p.lane)+p.x*dpr,y+p.y*dpr,2.2*dpr,0,7);g.fill()});g.globalAlpha=1;
  RZ.pops=RZ.pops.filter(p=>now-p.t<650);if(!KH()) RZ.pops.forEach(p=>{const a=1-(now-p.t)/650;g.globalAlpha=a;g.fillStyle=rzPopCol(p.res);g.font='700 '+(14*dpr)+'px system-ui,sans-serif';g.textAlign='center';g.fillText(p.txt,xOf(p.lane),y-40*dpr-(1-a)*20*dpr)});g.globalAlpha=1}
function rzCountdown(g,W,H,dpr,s){if(s>-1&&RZ.A&&s<RZ.A.lead*16*RZ.A.st){const beat=4*RZ.A.st;const cnt=4-Math.floor(Math.max(0,s)/beat);if(cnt>0&&cnt<=4){g.fillStyle=rzTh().txt;g.font='800 '+(60*dpr)+'px system-ui,sans-serif';g.textAlign='center';g.fillText(String(cnt),W/2,H*.42)}}
  if(RZ.phase==='pause'){g.fillStyle='rgba(13,11,13,.72)';g.fillRect(0,0,W,H);g.fillStyle='#F3E7D4';g.font='800 '+(30*dpr)+'px system-ui,sans-serif';g.textAlign='center';g.fillText('PAUSA',W/2,H*.45)}
  if(s>0&&RZ.A){g.fillStyle='rgba(217,32,49,.9)';g.fillRect(0,0,W*Math.min(1,s/RZ.A.dur),3*dpr)}}
function rzDrawHero(g,W,H,dpr){const T=rzTh();const L=rzL(),n=L.length;const s=rzSNow();const now=performance.now();const hitY=H*.86,hor=H*.06,bw=W*.96,tw=W*.34,cx=W/2;const look=1.7/RZ_WIN[RZ.diff].spd;
  rzBackdrop(g,W,H,dpr);
  const yOf=z=>{const p=1/(1+2.4*z);return hor+(hitY-hor)*((p-1/3.4)/(1-1/3.4))};const half=y=>{const f=(hitY-y)/(hitY-hor);return (bw/2)+(tw/2-bw/2)*f};const xOf=(l,y)=>cx+(l+.5-n/2)*(half(y)*2/n);
  g.beginPath();g.moveTo(cx-tw/2,hor);g.lineTo(cx+tw/2,hor);g.lineTo(cx+bw/2,hitY+30*dpr);g.lineTo(cx-bw/2,hitY+30*dpr);g.closePath();const hw=g.createLinearGradient(0,hor,0,hitY);hw.addColorStop(0,T.hw[0]);hw.addColorStop(1,T.hw[1]);g.fillStyle=hw;g.fill();
  for(let i=0;i<=n;i++){const xt=cx+(i-n/2)*(tw/n),xb=cx+(i-n/2)*(bw/n);g.strokeStyle=T.line;g.lineWidth=dpr;g.beginPath();g.moveTo(xt,hor);g.lineTo(xb,hitY+30*dpr);g.stroke()}
  if(s>-1){const beat=4*RZ.A.st;const first=Math.floor(s/beat);for(let b=first;b<first+20;b++){const z=(b*beat-s)/look;if(z<0||z>1) continue;const y=yOf(z);const hh=half(y);g.fillStyle=b%4===0?T.beat:T.beat2;g.fillRect(cx-hh,y,hh*2,(b%4===0?2:1)*dpr)}}
  for(let i=0;i<n;i++){const x=xOf(i,hitY),r=half(hitY)/n*.62;const held=RZ.held.has(i),fl=RZ.flash[i]&&now-RZ.flash[i]<140;g.lineWidth=3*dpr;g.strokeStyle=L[i][0];g.globalAlpha=held||fl?1:.55;g.beginPath();g.ellipse(x,hitY,r,r*.42,0,0,7);g.stroke();
    if(held||fl){g.fillStyle=L[i][0]+'55';g.fill();const gr=g.createLinearGradient(0,hitY,0,hitY-H*.35);gr.addColorStop(0,L[i][0]+'66');gr.addColorStop(1,L[i][0]+'00');g.fillStyle=gr;g.fillRect(x-r,hitY-H*.35,r*2,H*.35)}g.globalAlpha=1;
    if(L[i][2]){g.fillStyle=T.txt;g.font='600 '+(Math.max(11,Math.min(17,W/dpr/n*.28)))*dpr+'px system-ui';g.textAlign='center';g.fillText(L[i][2],x,hitY+r*.42+18*dpr)}}
  if(s>-1){for(const nt of RZ.chart){const z=(nt.t-s)/look;if(z>1.02) break;if(nt.hit&&!nt.holding) continue;if(nt.sus){const z2=Math.min(1,(nt.t+nt.sus-s)/look);if(z2>0){const zs=Math.max(0,z);const y1=yOf(zs),y2=yOf(z2);const w1=half(y1)/n*.16,w2=half(y2)/n*.16;const x1=xOf(nt.lane,y1),x2=xOf(nt.lane,y2);g.fillStyle=nt.holding?L[nt.lane][0]:L[nt.lane][0]+'99';g.beginPath();g.moveTo(x1-w1,y1);g.lineTo(x2-w2,y2);g.lineTo(x2+w2,y2);g.lineTo(x1+w1,y1);g.closePath();g.fill()}}
      if(nt.hit||z<-.08) continue;const y=yOf(Math.max(0,z));const x=xOf(nt.lane,y);const r=half(y)/n*(n>=7?.7:.56);const col=L[nt.lane][0];g.globalAlpha=nt.res==='miss'?.25:1;
      g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.ellipse(x,y+r*.18,r,r*.42,0,0,7);g.fill();const gg=g.createLinearGradient(0,y-r*.4,0,y+r*.4);gg.addColorStop(0,'#fff');gg.addColorStop(.25,col);gg.addColorStop(1,'#000');g.fillStyle=gg;g.beginPath();g.ellipse(x,y,r,r*.42,0,0,7);g.fill();
      g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(x,y,r*.38,r*.15,0,0,7);g.fill();if(nt.lh){g.strokeStyle='#141015';g.lineWidth=2*dpr;g.beginPath();g.ellipse(x,y,r*.7,r*.28,0,0,7);g.stroke()}g.globalAlpha=1}}
  rzPopsFx(g,l=>xOf(l,hitY),hitY,dpr);
  if(RZ.stats&&RZ.stats.combo>=10){g.fillStyle=T.txt;g.font='800 '+(18*dpr)+'px system-ui';g.textAlign='left';g.fillText('×'+rzMult(),10*dpr,hitY-14*dpr)}rzCountdown(g,W,H,dpr,s)}
function rzDrawBeat(g,W,H,dpr){const T=rzTh();const s=rzSNow();const now=performance.now();const K=RZ.keys,hitY=H*.84,lw=W/K,x0=0;const speed=hitY/({facil:2.1,medio:1.75,dificil:1.45}[RZ.diff]||1.75);const C=rzBeatLanes().map(l=>l[0]);
  const kit=!!KH();if(kit) g.clearRect(0,0,W,H);else rzBackdrop(g,W,H,dpr);
  for(let i=0;i<K;i++){if(kit){g.fillStyle=C[i]+'18';g.fillRect(x0+i*lw+1*dpr,0,lw-2*dpr,H);g.fillStyle=C[i]+'66';g.fillRect(x0+i*lw+lw/2-1*dpr,0,2*dpr,H)}else{g.fillStyle=T.lane[i===1?1:0];g.fillRect(x0+i*lw+2*dpr,0,lw-4*dpr,H)}const fl=RZ.flash[i]&&now-RZ.flash[i]<160;if(fl||RZ.held.has(i)){const gr=g.createLinearGradient(0,hitY,0,hitY-H*.5);gr.addColorStop(0,C[i]+'88');gr.addColorStop(1,C[i]+'00');g.fillStyle=gr;g.fillRect(x0+i*lw+2*dpr,hitY-H*.5,lw-4*dpr,H*.5)}}
  const pl=RZ.pops.length?RZ.pops[RZ.pops.length-1]:null;const lc=pl&&now-pl.t<300?rzPopCol(pl.res):T.hit;g.fillStyle=lc;g.fillRect(x0,hitY-2*dpr,lw*K,4*dpr);g.shadowColor=lc;g.shadowBlur=12*dpr;g.fillRect(x0,hitY-1*dpr,lw*K,2*dpr);g.shadowBlur=0;
  if(s>-1){for(const nt of RZ.chart){const y=hitY-(nt.t-s)*speed;if(y<-60*dpr) break;if(nt.sus){const y2=hitY-(nt.t+nt.sus-s)*speed;if(y2<hitY&&(!nt.hit||nt.holding)){g.fillStyle=C[nt.lane]+(nt.holding?'cc':'66');g.fillRect(x0+nt.lane*lw+lw*.36,Math.max(0,y2),lw*.28,Math.min(hitY,y)-Math.max(0,y2))}}
      if(nt.hit||y>H+20) continue;const x=x0+nt.lane*lw+5*dpr,w=lw-10*dpr,h=Math.max(26*dpr,Math.min(lw*.42,44*dpr));g.globalAlpha=nt.res==='miss'?.25:1;g.shadowColor=C[nt.lane];g.shadowBlur=14*dpr;const r=10*dpr;g.fillStyle=C[nt.lane];g.beginPath();g.moveTo(x+r,y-h/2);g.arcTo(x+w,y-h/2,x+w,y+h/2,r);g.arcTo(x+w,y+h/2,x,y+h/2,r);g.arcTo(x,y+h/2,x,y-h/2,r);g.arcTo(x,y-h/2,x+w,y-h/2,r);g.closePath();g.fill();g.shadowBlur=0;if(kit){g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=2.5*dpr;g.stroke()}
      g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x+r,y-h/2+3*dpr,w-2*r,3*dpr);if(nt.star&&nt.res!=='miss') rzStarMark(g,x,y,w,h,dpr);if(nt.sw){g.fillStyle='#1a0b2e';g.font='800 '+(h*.8)+'px system-ui';g.textAlign='center';g.fillText({u:'⇧',l:'⇦',r:'⇨'}[nt.sw],x+w/2,y+h*.3)}g.globalAlpha=1}}
  for(let i=0;i<K;i++){const cx=x0+i*lw+5*dpr,cw=lw-10*dpr,ch=Math.max(26*dpr,Math.min(lw*.42,44*dpr));g.strokeStyle=C[i];g.globalAlpha=.55;g.lineWidth=3*dpr;g.beginPath();if(g.roundRect) g.roundRect(cx,hitY-ch/2,cw,ch,10*dpr);else g.rect(cx,hitY-ch/2,cw,ch);g.stroke();g.globalAlpha=1}
  rzStarBar(g,W,dpr);
  rzPopsFx(g,l=>x0+l*lw+lw/2,hitY,dpr);if(kit) rzKitImpact(g,lw,x0,hitY,dpr,C);rzCountdown(g,W,H,dpr,s)}
/* impacto do kit: anel que abre na linha de acerto (perfeito/ótimo/bom) e lampejo vermelho na pista quando erra */
function rzKitImpact(g,lw,x0,hitY,dpr,C){const now=performance.now();RZ.pops.forEach(p=>{const a=now-p.t;if(a>260||(RM&&RM.matches)) return;const k=a/260,cx=x0+p.lane*lw+lw/2;g.save();g.globalAlpha=(1-k)*.9;if(p.res==='miss'){g.globalAlpha=(1-k)*.32;g.fillStyle='#ff4d5e';g.fillRect(x0+p.lane*lw+2*dpr,hitY-lw*.6,lw-4*dpr,lw*1.1)}else{g.strokeStyle=p.res==='pp'||p.res==='perfect'?'#fff':C[p.lane];g.lineWidth=(4-2*k)*dpr;g.shadowColor=C[p.lane];g.shadowBlur=14*dpr;g.beginPath();g.ellipse(cx,hitY,(.25+.45*k)*lw,(.12+.22*k)*lw,0,0,7);g.stroke()}g.restore()})}

/* Barra de precisão do Beat Hero: mostra a precisão até agora e as 3 estrelas de verdade (65%, 85% e 95%, as mesmas do fim da música). Antes eram 5 estrelas que viravam 3. */
function rzStarBar(g,W,dpr){const st=RZ.stats;if(!st) return;const judged=st.pp+st.perfect+st.great+st.good+st.miss;const cur=judged?(st.pp+st.perfect+st.great*.9+st.good*.75)/judged:0;
  const bw=Math.min(W*.5,150*dpr),bh=6*dpr,x=W/2-bw/2,y=20*dpr,pos=p=>Math.max(0,Math.min(1,(p-.5)/.5));
  g.save();g.fillStyle='rgba(20,32,54,.82)';g.fillRect(x-3*dpr,y-3*dpr,bw+6*dpr,bh+6*dpr);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x,y,bw,bh);
  const free=!MISSION;g.fillStyle=free?(cur>=RZ_STAR_MIN?'#ffd84a':'#ff6f6f'):(cur>=.95?'#ffd84a':cur>=.85?'#8be05a':cur>=.65?'#4cc3ff':'#ff6f6f');g.fillRect(x,y,bw*pos(cur),bh);
  g.textAlign='center';g.font='900 '+(13*dpr)+'px system-ui';g.lineJoin='round';
  (free?[RZ_STAR_MIN]:[.65,.85,.95]).forEach(p=>{const on=judged>=6&&cur>=p;const px=x+bw*pos(p);const tx=free?'★'.repeat(rzStarMax()):'★';g.fillStyle='rgba(255,255,255,.7)';g.fillRect(px-1*dpr,y-3*dpr,2*dpr,bh+6*dpr);g.lineWidth=4*dpr;g.strokeStyle='rgba(20,32,54,.9)';g.strokeText(tx,px,y-7*dpr);g.fillStyle=on?'#ffd84a':'rgba(255,255,255,.55)';g.fillText(tx,px,y-7*dpr)});
  g.font='800 '+(12*dpr)+'px system-ui';const t=judged?Math.round(cur*100)+'%':'—';g.lineWidth=4*dpr;g.strokeStyle='rgba(20,32,54,.9)';g.strokeText(t,W/2,y+bh+15*dpr);g.fillStyle='#fff';g.fillText(t,W/2,y+bh+15*dpr);g.restore()}

/* ---------- Piano Tiles ---------- */
function rzDrawTiles(g,W,H,dpr){const s=rzSNow(),now=performance.now();const hitY=H*.8,lw=W/RZ.keys,sp=H*.5*RZ_WIN[RZ.diff].spd;const col=rzTilesStyle()==='colorido',AC=i=>col?RZ_NEON[i%RZ_NEON.length]:'#2fc4e8';
  if(col){const bgr=g.createLinearGradient(0,0,0,H);bgr.addColorStop(0,'#1a1040');bgr.addColorStop(1,'#0e2a52');g.fillStyle=bgr;g.fillRect(0,0,W,H)}else{g.fillStyle=rzTh().tile;g.fillRect(0,0,W,H)}
  for(let i=0;i<RZ.keys;i++){g.fillStyle=col?(i%2?'rgba(255,255,255,.03)':'rgba(255,255,255,.075)'):(i%2?'rgba(0,0,0,.035)':'rgba(255,255,255,.35)');g.fillRect(i*lw,0,lw,H)}
  g.strokeStyle=col?'rgba(255,255,255,.14)':'rgba(0,0,0,.14)';g.lineWidth=dpr;for(let i=1;i<RZ.keys;i++){g.beginPath();g.moveTo(i*lw,0);g.lineTo(i*lw,H);g.stroke()}
  g.fillStyle=col?'rgba(255,255,255,.07)':'rgba(47,196,232,.10)';g.fillRect(0,hitY-H*.13,W,H*.22);
  for(let i=0;i<RZ.keys;i++){const fl=RZ.flash[i]&&now-RZ.flash[i]<170;if(fl||RZ.held.has(i)){const gr=g.createLinearGradient(0,hitY+H*.1,0,hitY-H*.45);gr.addColorStop(0,col?AC(i)+'77':'rgba(47,196,232,.38)');gr.addColorStop(1,col?AC(i)+'00':'rgba(47,196,232,0)');g.fillStyle=gr;g.fillRect(i*lw,hitY-H*.45,lw,H*.55)}
    const bd=RZ.badf[i]&&now-RZ.badf[i]<240;if(bd){g.fillStyle='rgba(224,74,85,'+(.4*(1-(now-RZ.badf[i])/240))+')';g.fillRect(i*lw,0,lw,H)}}
  g.fillStyle=col?'#ffffff':'#2fc4e8';if(col){g.shadowColor='#ffffff';g.shadowBlur=10*dpr}g.fillRect(0,hitY-1.5*dpr,W,3*dpr);g.shadowBlur=0;
  g.fillStyle=col?'rgba(255,255,255,.5)':'rgba(23,20,27,.45)';g.font='600 '+(11*dpr)+'px system-ui,sans-serif';g.textAlign='left';g.fillText('LINHA DE TOQUE',8*dpr,hitY+H*.045);
  const rr=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
  if(s>-1){for(const nt of RZ.chart){const yb=hitY-(nt.t-s)*sp;if(yb<0) break;const h=nt.hf*H,yt=yb-h;if(yt>H) continue;const x=nt.lane*lw+3*dpr,w=lw-6*dpr;
      if(nt.hit&&!nt.holding){const k=(now-(nt.at||0))/260;if(k<1){g.globalAlpha=1-k;g.fillStyle=AC(nt.lane);rr(x,yt,w,h,8*dpr);g.fill();g.globalAlpha=1}continue}
      g.globalAlpha=nt.res==='miss'?.45:1;const gr=g.createLinearGradient(0,yt,0,yb);if(col){gr.addColorStop(0,AC(nt.lane));gr.addColorStop(1,AC(nt.lane)+'aa')}else{gr.addColorStop(0,'#2a2530');gr.addColorStop(1,'#0f0c12')}g.fillStyle=nt.res==='miss'?'#e04a55':gr;if(col&&nt.res!=='miss'){g.shadowColor=AC(nt.lane);g.shadowBlur=14*dpr}rr(x,yt,w,h,8*dpr);g.fill();g.shadowBlur=0;
      if(nt.res!=='miss'){if(nt.star){rzStarMark(g,x,yb-Math.min(h,64*dpr)/2,w,Math.min(h,64*dpr),dpr)}g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x+4*dpr,yt+4*dpr,w-8*dpr,3*dpr);if(nt.sus){g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=2*dpr;g.setLineDash([6*dpr,8*dpr]);g.beginPath();g.moveTo(x+w/2,yt+14*dpr);g.lineTo(x+w/2,yb-16*dpr);g.stroke();g.setLineDash([])}
        g.fillStyle=col?'rgba(255,255,255,.85)':'#2fc4e8';g.fillRect(x+6*dpr,yb-7*dpr,w-12*dpr,4*dpr)}
      if(nt.holding&&yb>hitY){g.save();rr(x,yt,w,h,8*dpr);g.clip();g.fillStyle=col?'rgba(255,255,255,.55)':'rgba(47,196,232,.85)';g.fillRect(x,Math.max(yt,hitY),w,yb-Math.max(yt,hitY));g.restore()}
      g.globalAlpha=1}}
  const pl=RZ.pops.length?RZ.pops[RZ.pops.length-1]:null;if(pl&&now-pl.t<600){const a=1-(now-pl.t)/600;g.globalAlpha=a;g.textAlign='center';g.font='800 '+(20*dpr)+'px system-ui,sans-serif';g.lineWidth=4*dpr;g.strokeStyle=col?'rgba(20,10,50,.9)':'rgba(239,233,220,.95)';const tx=pl.lane*lw+lw/2,ty=hitY-H*.16-(1-a)*18*dpr;g.strokeText(pl.txt,tx,ty);g.fillStyle=(col?{pp:'#7fe7ff',perfect:'#ffffff',great:'#7fe7a6',good:'#ffd84a',miss:'#ff7b86'}:{pp:'#13a3c2',perfect:'#13a3c2',great:'#3d8f4a',good:'#a77b14',miss:'#d03846'})[pl.res]||'#222';g.fillText(pl.txt,tx,ty);g.globalAlpha=1}
  if(s>-1&&RZ.A&&s<RZ.A.lead*16*RZ.A.st){const beat=4*RZ.A.st;const cnt=4-Math.floor(Math.max(0,s)/beat);if(cnt>0&&cnt<=4){g.fillStyle=col?'rgba(255,255,255,.9)':'rgba(23,20,27,.82)';g.font='800 '+(70*dpr)+'px system-ui,sans-serif';g.textAlign='center';g.fillText(String(cnt),W/2,H*.42)}}
  if(RZ.phase==='pause'){g.fillStyle='rgba(13,11,13,.72)';g.fillRect(0,0,W,H);g.fillStyle='#F3E7D4';g.font='800 '+(30*dpr)+'px system-ui,sans-serif';g.textAlign='center';g.fillText('PAUSA',W/2,H*.45)}
  if(s>0&&RZ.A){g.fillStyle='rgba(217,32,49,.9)';g.fillRect(0,0,W*Math.min(1,s/RZ.A.dur),3*dpr)}}
function rzArrow(g,x,y,r,lane,col,fill){g.save();g.translate(x,y);g.rotate([Math.PI,Math.PI/2,-Math.PI/2,0][lane]);g.beginPath();g.moveTo(r,0);g.lineTo(0,-r);g.lineTo(0,-r*.45);g.lineTo(-r,-r*.45);g.lineTo(-r,r*.45);g.lineTo(0,r*.45);g.lineTo(0,r);g.closePath();if(fill){g.fillStyle=col;g.fill();g.lineWidth=r*.16;g.strokeStyle='rgba(0,0,0,.6)';g.stroke()}else{g.lineWidth=r*.18;g.strokeStyle=col;g.stroke()}g.restore()}
/* Beat Hero (setas) no visual do protótipo "Dança com o Paul": pista creme, 4 colunas largas, setas em cartões nas cores da marca descendo até a linha de baixo.
   Vez do rival: cartões vazados (só contorno). Sua vez: cartões cheios. */
var RZ_SCOL=['#a8182e','#0f2347','#b07d12','#1f6f78','#16141b'];
/* 3 teclas no fácil (← ↑ →), 4 no médio (← ↓ ↑ →), 5 no difícil (← ↓ ● ↑ →). Cada coluna guarda a sua direção: 0 esq, 1 baixo, 2 cima, 3 dir, 4 centro. */
var RZ_SDIRS={3:[0,2,3],4:[0,1,2,3],5:[0,1,4,2,3]},RZ_SCH=['←','↓','↑','→','●'],RZ_SPOSE=['left','down','up','right','idle_02'],RZ_SKEY=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight',' '],RZ_SKC=['a','s','w','d','x'];
function rzSD(l){return (RZ_SDIRS[RZ.keys]||RZ_SDIRS[4])[l]}
function rzSCard(g,x,y,sz,lane,fill,stroke,alpha,hollow){g.save();g.translate(x,y);g.globalAlpha=alpha==null?1:alpha;var r=sz*.22;g.lineWidth=Math.max(2,sz*.07);g.beginPath();if(g.roundRect) g.roundRect(-sz/2,-sz/2,sz,sz,r);else g.rect(-sz/2,-sz/2,sz,sz);if(!hollow){g.fillStyle=fill;g.fill()}else{g.fillStyle='rgba(255,250,240,.85)';g.fill()}g.strokeStyle=stroke;g.stroke();
  var k=sz*.0075;g.fillStyle=hollow?stroke:'#fffaf0';if(lane===4){g.beginPath();g.arc(0,0,sz*.2,0,7);g.fill();g.restore();return}g.rotate([0,-Math.PI/2,Math.PI/2,Math.PI][lane]);g.beginPath();g.moveTo(-38*k,0);g.lineTo(0,-36*k);g.lineTo(0,-14*k);g.lineTo(38*k,-14*k);g.lineTo(38*k,14*k);g.lineTo(0,14*k);g.lineTo(0,36*k);g.closePath();g.fill();g.restore()}
function rzDrawSetas(g,W,H,dpr){const s=rzSNow();const now=performance.now();const NK=RZ.keys,lw=W/NK,sz=Math.min(lw*.72,70*dpr),hitY=H-sz*.95,speed=H*.5*RZ_WIN[RZ.diff].spd;
  g.fillStyle='#fffaf0';g.fillRect(0,0,W,H);
  for(let l=0;l<NK;l++){if(l%2===0){g.fillStyle='rgba(15,35,71,.05)';g.fillRect(l*lw,0,lw,H)}const fp=RZ.flash[l]&&now-RZ.flash[l]<160,fc=RZ.flash['c'+l]&&now-RZ.flash['c'+l]<160;if(fp||fc||RZ.held.has(l)){g.fillStyle=fc&&!fp?'rgba(15,35,71,.10)':'rgba(232,169,43,.30)';g.fillRect(l*lw,0,lw,H)}}
  g.strokeStyle='rgba(15,35,71,.3)';g.lineWidth=2*dpr;g.setLineDash([6*dpr,8*dpr]);g.beginPath();g.moveTo(0,hitY);g.lineTo(W,hitY);g.stroke();g.setLineDash([]);
  for(let l=0;l<NK;l++) rzSCard(g,l*lw+lw/2,hitY,sz,rzSD(l),'rgba(0,0,0,0)',RZ_SCOL[rzSD(l)],.4,true);
  let turn='';
  if(s>-1){for(const nt of RZ.chart){const y=hitY-(nt.t-s)*speed;if(y<-sz) break;const x=nt.lane*lw+lw/2;if(!turn&&nt.t>s-.2&&!nt.hit&&nt.res!=='cpu') turn=nt.cpu?'rival':'voce';
      if(nt.sus){const y2=hitY-(nt.t+nt.sus-s)*speed;const show=nt.cpu?nt.t+nt.sus>s:(!nt.hit||nt.holding);if(show&&y2<hitY){g.fillStyle=RZ_SCOL[rzSD(nt.lane)]+'88';g.fillRect(x-sz*.14,y2,sz*.28,Math.min(hitY,y)-y2)}}
      if(nt.hit||nt.res==='cpu'||y>H+sz) continue;rzSCard(g,x,y,sz,rzSD(nt.lane),RZ_SCOL[rzSD(nt.lane)],nt.cpu?RZ_SCOL[rzSD(nt.lane)]:'#0f2347',nt.res==='miss'?.25:1,!!nt.cpu)}}
  if(RZ.duel){const by=4*dpr,bh=0;
  if(turn){g.textAlign='center';g.font='400 '+(22*dpr)+"px Anton,Impact,sans-serif";g.fillStyle=turn==='voce'?'#a8182e':'#5a6478';g.fillText(turn==='voce'?'SUA VEZ!':'vez do rival…',W/2,by+bh+40*dpr)}}
  rzPopsFx(g,l=>l*lw+lw/2,hitY-sz*1.3,dpr);rzCountdown(g,W,H,dpr,s)}
function rzHud(){const S=RZ.stats;if(!S) return;const set=(id,v)=>{const e=$(id);if(e) e.textContent=v};if(RZ.tr&&RZ.tr.rounds) set('#rz-rodada',RZ.tr.rounds.length+1);set('#rz-score',S.score.toLocaleString('pt-BR'));set('#rz-combo',S.combo);const judged=S.pp+S.perfect+S.great+S.good+S.miss;set('#rz-acc',judged?Math.round((S.pp+S.perfect+S.great*.9+S.good*.75)/judged*100)+'%':'—');const pb=$('#rz-pause');if(pb) pb.textContent=RZ.phase==='pause'?'Continuar':'Pausar'}
/* ---------- telas ---------- */
function rzFoldHTML(){var fs=(OPTS.folders?OPTS.folders():[]);var n=IMP.length,sem=IMP.filter(function(x){return !x.folder}).length;
  var chip=function(v,l,c){return '<button type="button" class="rz-fc'+((RZ.fold||'__all__')===v?' on':'')+'" data-act="rz-fold" data-v="'+esc(v)+'">'+esc(l)+' <span class="muted">'+c+'</span></button>'};
  return '<div class="rz-row rz-folds" role="group" aria-label="Pastas">'+chip('__all__','todas',n)+fs.map(function(f){return chip(f,'📁 '+f,IMP.filter(function(x){return x.folder===f}).length)}).join('')+(fs.length?chip('__none__','sem pasta',sem):'')+'<button type="button" class="rz-fc rz-fadd" data-act="rz-mfold">+ adicionar pasta</button></div>'}
function rzSelHTML(){var b=function(act,l,cls,v){return '<button type="button" class="rz-fc '+(cls||'')+'" data-act="'+act+'"'+(v!=null?' data-v="'+esc(v)+'"':'')+'>'+l+'</button>'};
  if(RZ.sel) return '<div class="rz-row rz-folds rz-selbar"><b>'+RZ.sel.size+' selecionada(s)</b>'+b('rz-selall','marcar todas as '+RZ.vis.length+' da lista')+b('rz-selnone','limpar')+(RZ.sel.size?b('rz-selmove','mover pra pasta…','rz-fadd'):'')+b('rz-seloff','cancelar')+'</div>';
  var real=RZ.fold&&RZ.fold!=='__none__';
  return '<div class="rz-row rz-folds">'+b('rz-selon','☑ selecionar várias')+(real?b('rz-fren','renomear pasta')+b('rz-fdel','apagar pasta'):'')+'</div>'}
function rzMusicLen(sg){const A=sg.arr;return Math.max(1,Math.round(A.dur-A.lead*16*A.st-1.5))}
function rzDurTxt(sg){const l=sg.trim?Math.round(sg.trim.b-sg.trim.a):Math.min(rzMusicLen(sg),RZ.maxLen||1e9);const m=Math.floor(l/60);return m+':'+String(l%60).padStart(2,'0')+(sg.trim?' ✂':rzMusicLen(sg)>l?' de '+Math.floor(rzMusicLen(sg)/60)+':'+String(rzMusicLen(sg)%60).padStart(2,'0'):'')}
function rzOptsHTML(){const seg=(act,cur,arr)=>'<div class="segtabs rz-big-tabs" role="group">'+arr.map(a=>'<button type="button" data-act="'+act+'" data-v="'+a[0]+'" aria-pressed="'+(String(cur)===String(a[0]))+'">'+a[1]+'</button>').join('')+'</div>';
  return '<div class="rz-row rz-countrow"><span class="rz-lbl">Modo</span>'+seg('rz-mode',RZ.mode,[['ritmo','Ritmo'],['melodia','Melodia']])+'<p class="small muted rz-lanes">'+(RZ.mode==='ritmo'?'você toca o ritmo da bateria da música (bumbo, caixa, chimbal…). se a música não tiver bateria, o app cria um ritmo em cima dela.':'você toca a melodia da música, nota por nota.')+'</p></div>'
   +'<div class="rz-row rz-countrow"><span class="rz-lbl">Teclas</span>'+seg('rz-keys',RZ.keys,[[3,'3'],[4,'4'],[5,'5']])+'<p class="small muted rz-lanes">nunca mais que 2 notas ao mesmo tempo: dá pra jogar só com os polegares.</p></div>'
   +''}
function rzTilesRow(){const cur=rzTilesStyle();const o=[['classico','Clássico','blocos pretos, como o piano tiles','#fbf3e6','#17141b'],['colorido','Colorido','blocos coloridos que brilham','#1a1040','#ff6ad5']];
  return '<div class="rz-cores" role="group" aria-label="Estilo do Na Batida">'+o.map(v=>'<button type="button" class="rz-cor'+(cur===v[0]?' on':'')+'" data-act="rz-theme" data-v="'+v[0]+'" aria-pressed="'+(cur===v[0])+'"><span class="rz-sw" style="background:linear-gradient(135deg,'+v[3]+' 0 50%,'+v[4]+' 50% 100%)"></span><b>'+v[1]+'</b></button>').join('')+'</div>'}
function rzThemeRow(){const cur=rzThemeId();return '<div class="rz-cores" role="group" aria-label="Cores do jogo">'+Object.entries(RZ_THEMES).map(([k,v])=>'<button type="button" class="rz-cor'+(cur===k?' on':'')+'" data-act="rz-theme" data-v="'+k+'" aria-pressed="'+(cur===k)+'"><span class="rz-sw" style="background:linear-gradient(135deg,'+v.bg[0]+' 0 50%,'+v.hw[1]+' 50% 100%)"></span><b>'+v.n+'</b></button>').join('')+'</div>'}
/* seção que abre e fecha pela setinha (menos espaço na tela) */
/* barrinha das músicas já tocadas: o quanto da precisão você já tem */
function rzPBar(b){return b?'<span class="rz-pbar" role="img" aria-label="já tocada, melhor precisão '+(b.acc||0)+'%"><i style="width:'+Math.max(8,Math.min(100,b.acc||0))+'%"></i></span>':''}
/* trava de aluno: sem código, os jogos de ritmo (Beat Hero, Piano Hero e músicas) ficam fechados */
function rzLocked(){return !!(OPTS.gate&&!OPTS.gate.ok())}
function rzLockHTML(){var pend=OPTS.gate&&OPTS.gate.pendente?OPTS.gate.pendente():'';
  return '<section class="rz-lock" aria-live="polite"><span class="rz-lock-i" aria-hidden="true">🔒</span><h2 class="h2">Só pra alunos da Beaterista</h2>'
   +(pend?'<p class="small">seu código</p><div class="rz-lock-code" role="status" aria-label="seu código '+pend.split('').join(' ')+'">'+pend+'</div><p class="rz-lock-tell"><b>informe a professora Bea</b></p><p class="small muted">quando ela cadastrar o seu código, isto libera sozinho.</p><button type="button" class="btn" data-act="rz-code-check">já liberou? conferir</button>'
     :'<button type="button" class="btn btn-red" data-act="rz-code-gen">gerar meu código</button>')
   +'<details class="rz-lock-have"><summary class="small">já tenho um código</summary><div class="rz-lock-row"><input class="field" id="rz-code" type="text" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CÓDIGO" aria-label="Código do aluno"><button type="button" class="btn btn-red" data-act="rz-code">liberar</button></div></details>'
   +'<p class="small rz-lock-msg" id="rz-code-msg" role="status"></p><p class="small muted">com o código de aluno abrem todas as músicas e níveis.</p></section>'}
function rzLockPoll(){clearInterval(RZ.lockT);RZ.lockT=0;if(!(OPTS.gate&&OPTS.gate.pendente&&OPTS.gate.pendente()&&rzLocked())) return;
  RZ.lockT=setInterval(function(){if(!ACTIVE||document.hidden||!rzLocked()){if(!rzLocked()||!ACTIVE){clearInterval(RZ.lockT);RZ.lockT=0}return}OPTS.gate.conferir().then(function(ok){if(ok){clearInterval(RZ.lockT);RZ.lockT=0;toast('liberado! 🎉');rzRe()}}).catch(function(){})},8000)}
function rzCodeSubmit(){var inp=$('#rz-code'),msg=$('#rz-code-msg');var v=inp?inp.value.toUpperCase().replace(/[^A-Z0-9]/g,''):'';if(v.length<4){if(msg) msg.textContent='o código tem de 4 a 12 letras ou números';return}
  if(msg) msg.textContent='conferindo…';OPTS.gate.check(v).then(function(ok){if(ok){toast('liberado! 🎉');rzRe()}else if(msg) msg.textContent='não achei esse código. confira com a sua professora.'}).catch(function(){if(msg) msg.textContent='sem internet agora. tente de novo.'})}
function rzAcc(id,icon,title,summary,body){const open=RZ.acc===id;return '<section class="rz-acc'+(open?' open':'')+'"><button type="button" class="rz-acc-h" data-act="rz-acc" data-v="'+id+'" aria-expanded="'+open+'"><span class="rz-acc-i" aria-hidden="true">'+icon+'</span><span class="rz-acc-t"><b>'+title+'</b><small>'+summary+'</small></span><span class="rz-acc-c" aria-hidden="true">▾</span></button>'+(open?'<div class="rz-acc-b">'+body+'</div>':'')+'</section>'}

/* Sem código de aluno: 2 fases grátis em cada jogo (Rock: a 1ª música no fácil e a 2ª no médio). O resto abre com o código. */
function rzFreeOrder(){return Array.from({length:rkN('rock')},function(_,i){return i}).sort(function(x,y){return rsSong('rock',x).bpm-rsSong('rock',y).bpm||x-y})}
function rzFreeOk(style,tier,diff){if(!rzLocked()) return true;if(style!=='rock') return false;var o=rzFreeOrder();return (diff==='facil'&&tier===o[0])||(diff==='medio'&&tier===o[1])}
function rzFreeHTML(){var o=rzFreeOrder();return '<section class="rz-free" aria-label="fases grátis"><b>2 fases grátis</b><div class="rz-free-b"><button type="button" class="btn btn-sm" data-act="rz-free" data-v="0">'+esc(rsSong('rock',o[0]).name)+' · fácil</button><button type="button" class="btn btn-sm" data-act="rz-free" data-v="1">'+esc(rsSong('rock',o[1]).name)+' · médio</button></div><span class="small">com o código de aluno abrem todas as músicas e níveis.</span></section>'}
/* Beat Hero (setas): qual Paul é o seu; o rival é sempre outro */
var RZ_PAULS=[['danca','dança'],['guitarra','guitarra'],['bateria','bateria'],['cajon','cajón'],['teclado','teclado'],['microfone','microfone']];
function rzMyPaul(){var v='';try{v=localStorage.getItem('bt-rz-paul')||''}catch(e){}return RZ_PAULS.some(function(x){return x[0]===v})?v:'danca'}
function rzRival(){var me=rzMyPaul(),i=RZ_PAULS.findIndex(function(x){return x[0]===me});var k=((RZ.song&&RZ.song.name)||'').length%5;return RZ_PAULS[(i+1+k)%6][0]}
/* quem joga: só os ícones redondos, iguais aos das outras salas (uma pessoa, o Paul, um celular) */
var RZ_IC={um:'<circle class="ac" cx="12" cy="8" r="4"/><path d="M4.500 21c0-4.500 3.300-7 7.500-7s7.500 2.500 7.500 7"/>',paul:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5"/><circle class="fa" cx="12" cy="3.600" r="1.600"/><circle class="fa" cx="9.500" cy="13" r="1.100"/><circle class="fa" cx="14.500" cy="13" r="1.100"/><path d="M9.500 16.500h5"/>',celular:'<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path class="ac" d="M10.500 8l-1 6M13.500 8l-1 6M9 10h6.500M8.500 12.500H15"/>'};
function rzIcBtn(k,act,v,on,lab){return '<button type="button" class="rz-ic'+(on?' on':'')+'" data-act="'+act+'"'+(v!=null?' data-v="'+v+'"':'')+' aria-pressed="'+(!!on)+'" aria-label="'+lab+'" title="'+lab+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+RZ_IC[k]+'</svg></button>'}
function rzPaulPick(){var me=rzMyPaul();return '<div class="rz-ics" role="group" aria-label="Quem joga">'+rzIcBtn('um','rz-duel',0,!RZ.duel,'sozinho: todas as setas são suas')+rzIcBtn('paul','rz-duel',1,!!RZ.duel,'contra o Paul: ele toca, você repete')+(OPTS.onFriend?rzIcBtn('celular','rz-friend',null,false,'com um amigo: código da sala, cada um no seu celular'):'')+'</div><p class="rz-lbl rz-pills-l">escolha o seu Paul</p><div class="rz-pauls" role="group" aria-label="Seu Paul">'+RZ_PAULS.map(function(x){return '<button type="button" class="rz-pp'+(me===x[0]?' on':'')+'" data-act="rz-paul" data-v="'+x[0]+'" aria-pressed="'+(me===x[0])+'" aria-label="Paul '+x[1]+'"><img src="assets/paul/sprites/'+x[0]+'-idle_01.webp" alt="" draggable="false"><span>'+x[1]+'</span></button>'}).join('')+'</div>'}
function rzDifCards(){var beat=RZ.game==='beat';var nt=RZ.game==='setas'?'setas':'notas',tc=RZ.game==='setas'?' setas':' teclas';var T={facil:beat?['3 teclas','poucas notas, uma de cada vez']:['3'+tc,'devagar, poucas '+nt],medio:beat?['4 teclas','já tem notas juntas']:['4'+tc,'normal, mais '+nt],dificil:beat?['5 teclas','mais notas e mais rápido']:['5'+tc,'rápido, todas as '+nt]},C={facil:'#3fae5a',medio:'#e8a92b',dificil:'#d92031'};
  return '<div class="rz-difs" role="group" aria-label="Nível">'+Object.keys(RZ_WIN).map(function(k){var on=RZ.diff===k;return '<button type="button" class="rz-g rz-dif'+(on?' on':'')+'" style="--gc:'+C[k]+'" data-act="rz-diff" data-v="'+k+'" aria-pressed="'+on+'"><b>'+RZ_WIN[k].n+'</b><span class="rz-dif-k">'+T[k][0]+'</span><span>'+T[k][1]+'</span>'+(beat?'<span class="rz-dif-s" aria-label="vale '+RZ_STAR_N[k]+' estrela'+(RZ_STAR_N[k]>1?'s':'')+'">'+'★'.repeat(RZ_STAR_N[k])+'</span>':'')+'</button>'}).join('')+'</div>'+(beat?'<p class="small muted rz-dif-hint">termine com 80% ou mais pra ganhar as ★ do nível.</p>':'')}
function rzAjustesBody(){const seg=(act,cur,arr)=>'<div class="segtabs rz-big-tabs" role="group">'+arr.map(a=>'<button type="button" data-act="'+act+'" data-v="'+a[0]+'" aria-pressed="'+(String(cur)===String(a[0]))+'">'+a[1]+'</button>').join('')+'</div>';
  var h='';
  h+='<div class="rz-row"><span class="rz-lbl">Andamento</span><div class="segtabs rz-big-tabs" role="group" aria-label="Andamento da música"><button type="button" data-act="rz-tempo" data-v="-5" aria-label="mais devagar"'+((RZ.tempoPct||100)<=50?' disabled':'')+'>−</button><button type="button" disabled aria-live="polite">'+(RZ.tempoPct||100)+'%</button><button type="button" data-act="rz-tempo" data-v="5" aria-label="mais rápido"'+((RZ.tempoPct||100)>=150?' disabled':'')+'>+</button></div><p class="small muted">mais devagar pra treinar, mais rápido pra desafiar. vale pra todas as músicas.</p></div>';
  if(RZ.game==='beat'&&HD) h+='<div class="rz-row"><span class="rz-lbl">Partitura</span>'+seg('rz-tr-part',ensureHero().partitura?'1':'0',[['0','desligada'],['1','ligada']])+'<p class="small muted">mostra o compasso da bateria escrito em pauta, com a bolinha de tempo andando.</p></div>';
  return h}
function rzStyleLabel(){const x=RS_STYLES.filter(function(y){return y[0]===RZ.style})[0];return x?x[1]:''}
function rzMenu(){rzSyncKeys();const R=ensureRitmo();const G=RZ_GAMES.find(x=>x[0]===RZ.game)||RZ_GAMES[0];const songs=RZ.style==='imp'?rsAll('imp').filter(s=>!RZ.q||normTxt(s.name).includes(normTxt(RZ.q))).filter(s=>!OPTS.onAddFolder||!RZ.fold||(RZ.fold==='__none__'?!s.folder:s.folder===RZ.fold)):[];
  const styles=RS_STYLES.filter(function(x){return x[0]!=='imp'});/* só as músicas prontas: sem aba de MIDI */const builtin=RZ.style!=='imp'&&RS_BUILTIN.some(function(b){return b[0]===RZ.style});
  let h=OPTS.only?'':'<div class="rz-games rz-two" role="group" aria-label="Jogo">'+RZ_GAMES.map(([k,t,d,c])=>'<button type="button" class="rz-g'+(RZ.game===k?' on':'')+'" style="--gc:'+c+'" data-act="rz-game" data-v="'+k+'" aria-pressed="'+(RZ.game===k)+'"><i class="rz-gi" aria-hidden="true">'+(k==='beat'?'🥁':'🎹')+'</i><b>'+t+'</b><span>'+d+'</span></button>').join('')+'</div>';
  if(rzLocked()) h+=rzFreeHTML();
  if(RZ.game==='setas') h+=rzPaulPick();
  h+=rzDifCards();
  /* ritmos sempre à vista, lado a lado (pílulas coloridas); a lista embaixo é a do ritmo escolhido */
  if(styles.length>1) h+='<p class="rz-lbl rz-pills-l">ritmo</p><div class="rz-pills" role="group" aria-label="Ritmo">'+styles.map(([k,l,c])=>'<button type="button" class="rz-pill'+(RZ.style===k?' on':'')+'" style="--sc:'+c+'" data-act="rz-style" data-v="'+k+'" aria-pressed="'+(RZ.style===k)+'">'+esc(l)+'</button>').join('')+'</div>';
  if(builtin) h+='<p class="small muted rz-tierhint">da mais fácil pra mais difícil'+(RZ.game==='beat'?' · com 80% ou mais cada uma vale '+'★'.repeat(rzStarMax()):'')+':</p><div class="rz-tiers rz-list" style="--sc:'+((RS_BUILTIN.filter(function(q){return q[0]===RZ.style})[0]||[])[2]||'#d92031')+'">'+Array.from({length:rkN(RZ.style)},function(_,i){return i}).sort(function(x,y){return rsSong(RZ.style,x).bpm-rsSong(RZ.style,y).bpm||x-y}).map(function(k,pos){var sg=rsSong(RZ.style,k);var bk=[RZ.game,(RZ.game==='beat')?rzInstKey():'',RZ.diff,sg.id].join('|');var b=R.best[bk];return '<button type="button" class="rz-tier'+(RZ.tier===k?' on':'')+(rzFreeOk(RZ.style,k,RZ.diff)?'':' rz-fechada')+'" data-act="rz-tier" data-v="'+k+'"><span class="rz-lv" aria-hidden="true">'+(pos+1)+'<i>'+''+'</i></span><b>'+(rzFreeOk(RZ.style,k,RZ.diff)?'':'🔒 ')+esc(sg.name)+(RZ.game==='beat'&&sg.lev?'<i class="rz-levn">'+esc(sg.lev)+'</i>':'')+'</b><span class="small">'+sg.bpm+' bpm</span>'+rzPBar(b)+(RZ.game==='beat'?(function(){var mx=rzStarMax(),got=Math.min(mx,((R.sticker&&R.sticker.best)||{})[String(sg.id)+'|'+RZ.diff]||0);return '<span class="rz-b" aria-label="'+got+' de '+mx+' estrelas">'+'★'.repeat(got)+'<span class="rz-off">'+'★'.repeat(mx-got)+'</span></span>'})():(b?'<span class="rz-b">'+b.grade+'</span>':''))+'</button>'}).join('')+'</div>';
  h+=rzAcc('ajustes','⚙','Ajustes','andamento '+(RZ.tempoPct||100)+'%'+((RZ.game==='beat'||RZ.game==='tiles')?' · '+(RZ.maxLen/60)+' min':''),rzAjustesBody());
  if(RZ.game==='beat'&&HD) h+=rzAcc('treino','🎯','Treino livre','sem pontos · loop, rudimentos, partitura',rzTreinoBody());
  if(RZ.game==='tiles') h+=rzAcc('cores','🎨','Estilo',rzTilesStyle()==='colorido'?'Colorido':'Clássico',rzTilesRow());
  if(builtin&&!rzFreeOk(RZ.style,RZ.tier,RZ.diff)) h+=rzLockHTML();else if(builtin){const sg=rsSong(RZ.style,RZ.tier);h+='<button type="button" class="rz-jogar" data-act="rz-play" data-v="'+RZ.tier+'"><span class="rz-jogar-p" aria-hidden="true">▶</span><span><b>JOGAR</b><small>'+esc(sg.name)+' · '+Math.round(sg.bpm*(RZ.tempoPct||100)/100)+' bpm'+((RZ.tempoPct||100)!==100?' ('+RZ.tempoPct+'%)':'')+(RZ.game==='beat'?' · vale '+'★'.repeat(rzStarMax()):'')+'</small></span></button>'}
  if(RZ.game==='tiles') h+='<details class="rz-how2"><summary class="small">como jogar o Piano Hero</summary><section class="panel rz-how"><ol><li>Os blocos descem. Cada bloco é uma nota da melodia.</li><li>Toque na coluna quando o bloco encostar na <b style="color:#2fc4e8">linha azul</b>.</li><li>Bloco comprido: segure até acabar. Deixou passar: o combo zera.</li></ol><button type="button" class="btn btn-sm" data-act="rz-how">Ver com desenho</button></section></details>';
  RZ.vis=songs.map(function(x){return x.id});
  if(RZ.style==='imp'&&midiOn()) h+='<div class="rz-row rz-imp"><button type="button" class="btn btn-sm btn-red" data-act="rz-midi">+ importar MIDI</button><span class="small muted">.mid, .midi ou um .zip com vários</span></div>';

  if(RZ.style==='imp'&&OPTS.onAddFolder) h+=rzFoldHTML()+rzSelHTML();
  if(RZ.style==='imp'&&rzLocked()){h+=rzLockHTML()}
  else if(RZ.style==='imp'){h+='<label class="sr-only" for="rz-q">Buscar música</label><input class="field rz-q" id="rz-q" type="search" placeholder="buscar música…" value="'+esc(RZ.q)+'">';
  h+='<ol class="rz-songs">'+songs.map(s=>{const bk=[RZ.game,(RZ.game==='hero'||RZ.game==='beat')?rzInstKey():'',RZ.diff,s.id].join('|');const b=R.best[bk];const hb=OPTS.hallTop?(OPTS.hallTop(bk)||[])[0]:null;return '<li class="rz-li">'+(RZ.sel?'':'<button type="button" class="rz-prev" data-act="rz-prev" data-v="'+esc(s.id)+'" aria-label="Ouvir prévia de '+esc(s.name)+'">▶</button>')+'<button type="button" class="rz-song'+(RZ.sel&&RZ.sel.has(s.id)?' sel':'')+(b?' played':'')+'" data-act="'+(RZ.sel?'rz-selt':'rz-play')+'" data-v="'+(RZ.sel?esc(s.id):s.i)+'"><span class="rz-n">'+(RZ.sel?(RZ.sel.has(s.id)?'✓':'○'):(s.i+1))+'</span><b>'+esc(s.name)+'</b><span class="small muted">'+(s.arr?rzDurTxt(s)+' · ':'')+s.bpm+' bpm · '+(s.minor?'menor':'maior')+(s.folder&&!RZ.fold?' · 📁 '+esc(s.folder):'')+(hb?' · 👑 '+esc(hb.name):'')+'</span>'+(b&&!RZ.sel?rzPBar(b):'')+(b?'<span class="rz-b">'+(RZ.game==='beat'?'★'.repeat(b.stars||0):b.grade)+'</span>':'')+'</button>'+(s.hid&&!RZ.sel&&!OPTS.readonly?'<span class="rz-macts"><button type="button" class="rz-mact" data-act="rz-mren" data-v="'+esc(s.id)+'">renomear</button><button type="button" class="rz-mact" data-act="rz-mmov" data-v="'+esc(s.id)+'">pasta</button><button type="button" class="rz-mact" data-act="rz-mtrim" data-v="'+esc(s.id)+'">cortar'+(s.trim?' ✂':'')+'</button></span>':'')+(s.local&&!RZ.sel?'<button type="button" class="rz-mdel" data-act="rz-mdel" data-v="'+esc(s.id)+'" aria-label="Apagar '+esc(s.name)+'">×</button>':'')+'</li>'}).join('')+'</ol>'+(RZ.style==='imp'&&!songs.length?'<p class="small muted rz-empty">'+(IMP.length?'nenhuma música com esse nome.':OPTS.impLabel?'a professora ainda não liberou músicas MIDI. quando ela liberar, elas aparecem aqui.':'nenhuma música importada ainda.')+'</p>':'')}
  if(RZ.cal) h+=rzCalHTML();
  h+='<details class="panel"><summary class="small">Calibrar atraso do som</summary><div class="rz-calrow"><button type="button" class="btn btn-sm btn-red" data-act="rz-cal">Calibrar tocando (10 s)</button><span class="small muted">Toque junto com 8 cliques e eu acerto o atraso pra você.</span></div><div class="ctl-row"><input class="range" type="range" id="rz-off" min="-150" max="150" step="5" value="'+(ensureHero().offset||0)+'"><span class="est" id="rz-off-v">'+(ensureHero().offset||0)+' ms</span></div><p class="small muted">Se você acerta sempre um pouco atrasada, aumente. Fones bluetooth costumam pedir de 60 a 140 ms.</p></details>';
  if(RZ.style==='imp'&&OPTS.impLabel) h+='<p class="small muted">Músicas MIDI escolhidas pela professora pra você jogar.</p>';else if(RZ.style==='imp') h+='<p class="small muted">Importados: arquivos MIDI seus. '+(midiOn()?'Ficam guardados só neste navegador (não vão pra internet).':'O site guarda as suas músicas.')+' Use só arquivos que você tem direito de usar.</p>';
  h+='<p class="small muted">Teclado: '+(RZ.game==='hero'?rzL().map(l=>l[1]).join(' '):RZ.game==='beat'?rzBeatLanes().map(l=>l[1]).join(' ')+' (segure a tecla nas notas longas)':RZ.game==='setas'?'setas ou A S W D':'A S D F G')+' · espaço pausa. No toque, vale tocar em qualquer lugar da pista.</p>';return h}
function rzPlayView(){var _k=KH();if(_k) return _k.playHTML({nome:RZ.song.name,lanes:rzBeatLanes(),diff:RZ_WIN[RZ.diff].n,estrelas:rzStarMax(),minimo:RZ_STAR_MIN,esc:esc,part:rzPartOn()});const L=RZ.game==='hero'?rzL():RZ.game==='beat'?rzBeatLanes():RZ.game==='setas'?(RZ_SDIRS[RZ.keys]||RZ_SDIRS[4]).map(d=>[RZ_SCOL[d],RZ_SCH[d]]):[];
  let pads='';if(RZ.game==='hero') pads='<div class="rz-pads rz-'+RZ.inst+' rz-n'+L.length+'" style="--n:'+L.length+'">'+L.map((l,i)=>'<button type="button" class="rz-pad" data-rl="'+i+'" style="--c:'+l[0]+'"><span>'+(l[2]||'')+'</span></button>').join('')+'</div>';
  else if(RZ.game==='beat') pads='<div class="rz-pads rz-beat" style="--n:'+L.length+'">'+L.map((l,i)=>'<button type="button" class="rz-pad" data-rl="'+i+'" style="--c:'+l[0]+'"><span>'+(l[2]||'')+'</span></button>').join('')+'</div>';
  else if(RZ.game==='setas') pads='<div class="rz-pads rz-setas" style="--n:'+L.length+'">'+L.map((l,i)=>'<button type="button" class="rz-pad" data-rl="'+i+'" style="--c:'+l[0]+';background:'+l[0]+'"><b>'+l[1]+'</b></button>').join('')+'</div>';
  return '<div class="rz-hud"><span>'+esc(RZ.song.name)+'</span>'+(RZ.tr?'<span>Rodada <b id="rz-rodada">1</b>'+(RZ.tr.win?' · compassos '+RZ.tr.win.a+(RZ.tr.win.b>RZ.tr.win.a?'–'+RZ.tr.win.b:''):'')+'</span><span class="sr-only">Pontos <b id="rz-score">0</b></span>':'<span>Pontos <b id="rz-score">0</b></span>')+'<span>Combo <b id="rz-combo">0</b></span><span>Precisão <b id="rz-acc">—</b></span>'+'<button type="button" class="btn btn-sm" id="rz-pause" data-act="rz-pause">Pausar</button><button type="button" class="btn btn-sm btn-ghost" data-act="rz-quit">'+(RZ.tr?'Terminar':'Sair')+'</button></div>'
    +'<div class="rz-palco'+(RZ.game==='setas'&&RZ.duel?' rz-duelo':'')+'" aria-hidden="true"><span class="rz-cena" id="rz-cena"></span>'+(RZ.game==='setas'&&RZ.duel?'<div class="rz-vida"><span>rival</span><div class="rz-vida-b"><i id="rz-vida" style="width:50%"></i></div><span>você</span></div><img id="rz-paul2" class="rz-paul rz-rival" src="assets/paul/sprites/'+rzRival()+'-idle_01.webp" alt="" draggable="false"><b class="rz-vs">VS</b>':'')+'<img id="rz-paul" class="rz-paul" src="assets/paul/sprites/'+rzPaulSets()[0]+'-idle_01.webp" alt="" draggable="false"></div>'
    +(rzPartOn()?'<canvas id="rz-part" class="rz-part" role="img" aria-label="Partitura do compasso atual"></canvas>':'')
    +'<div class="rz-stage rz-st-'+RZ.game+'"><canvas id="rz-cv" role="img" aria-label="Pista do jogo de ritmo"></canvas></div>'+pads}
/* ---- Modo Aventura: menu e fim de partida simplificados (nenhuma música é trancada; a missão só diz qual jogo/ajuste usar) ---- */
function rzMissionMenu(){var M=MISSION;var G=RZ_GAMES.find(function(x){return x[0]===RZ.game})||RZ_GAMES[0];var picks=M.songs||[];
  var h='<section class="panel rz-mmenu"><span class="tag">'+esc(G[1])+(RZ.game==='beat'?' · '+RZ.keys+' teclas':'')+' · '+RZ_WIN[RZ.diff].n+((RZ.game==='beat'||RZ.game==='tiles')?' · '+(RZ.maxLen/60)+' min':'')+'</span>';
  h+='<h2 class="h2">'+(picks.length>1?'Escolha a música':'Pronto pra tocar?')+'</h2>';
  h+=picks.map(function(p){var sg=rsSong(p[0],p[1]);var st=RS_BUILTIN.filter(function(b){return b[0]===p[0]})[0];return '<button type="button" class="rz-jogar" data-act="rz-mplay" data-s="'+p[0]+'" data-v="'+p[1]+'"><span class="rz-jogar-p" aria-hidden="true">▶</span><span><b>'+(picks.length>1?esc(sg.name):'JOGAR')+'</b><small>'+(picks.length>1?esc(st?st[1]:p[0])+' · '+RS_TIER_N[p[1]]+' · ':esc(sg.name)+' · ')+sg.bpm+' bpm</small></span></button>'}).join('');
  if(RZ.game==='tiles') h+='<p class="actions"><button type="button" class="btn btn-ghost" data-act="rz-how">como jogar o Piano Hero</button></p>';
  return h+'</section>'}
function rzMissionEnd(){var S=RZ.stats;var G=RZ_GAMES.find(function(x){return x[0]===RZ.game});
  return '<section class="panel rz-end"><span class="tag">'+esc(G[1])+' · '+RZ_WIN[RZ.diff].n+'</span><h2 class="h2">'+esc(RZ.song.name)+'</h2>'
  +(S.lost?'<p class="rz-big">'+(RZ.game==='tiles'?'Acabaram os corações':'Tecla errada!')+'</p>':'<p class="rz-big">'+(RZ.game==='beat'?'★'.repeat(S.stars)+'<span class="rz-off">'+'★'.repeat(Math.max(0,rzStarMax()-S.stars))+'</span>':S.grade)+'</p>')
  +'<p>'+S.score.toLocaleString('pt-BR')+' pontos · precisão '+Math.round(S.acc*100)+'% · combo máximo '+S.maxCombo+'</p>'
  +'<p class="small muted">'+(RZ.game==='beat'?'Perfeito+: '+S.pp+' · ':'')+'Perfeito: '+S.perfect+' · '+(RZ.game==='beat'?'Ótimo: '+S.great+' · ':'')+'Bom: '+S.good+' · Errou: '+S.miss+'</p></section>'}
function rzTilesHowto(){const fromStart=RZ.howFrom==='start';
  const svg='<svg class="rz-howsvg" viewBox="0 0 200 150" aria-hidden="true"><rect width="200" height="150" fill="#efe9dc"/>'+[1,2,3].map(i=>'<line x1="'+i*50+'" y1="0" x2="'+i*50+'" y2="150" stroke="rgba(0,0,0,.15)"/>').join('')
    +'<rect x="104" y="6" width="42" height="34" rx="6" fill="#17141b"/><rect x="4" y="46" width="42" height="34" rx="6" fill="#17141b"/><rect x="154" y="56" width="42" height="64" rx="6" fill="#17141b"/><rect x="60" y="84" width="30" height="0" fill="#17141b"/><rect x="54" y="84" width="42" height="34" rx="6" fill="#17141b"/>'
    +'<rect x="60" y="111" width="30" height="4" fill="#2fc4e8"/><rect x="0" y="118" width="200" height="3" fill="#2fc4e8"/><rect x="0" y="100" width="200" height="30" fill="rgba(47,196,232,.12)"/>'
    +'<text x="100" y="142" text-anchor="middle" font-size="9" fill="#17141b" font-family="system-ui">linha de toque</text><text x="75" y="80" text-anchor="middle" font-size="30">👆</text><path d="M75 82 v-1" stroke="#17141b"/>'
    +'<text x="175" y="132" text-anchor="middle" font-size="8" fill="#fff" font-family="system-ui">segure</text></svg>';
  /* tela curta: o botão vem primeiro, cabe tudo sem rolar */
  return '<section class="panel rz-howto rz-howto-c"><h2 class="h2">Como jogar</h2>'
    +'<div class="actions">'+(fromStart?'<button type="button" class="btn btn-red rz-bigbtn" data-act="rz-go">Entendi, bora tocar</button>':'')+'<button type="button" class="btn btn-ghost" data-act="rz-menu">'+(fromStart?'Voltar':'Voltar ao menu')+'</button></div>'
    +svg
    +'<ol class="rz-steps"><li><b>Toque na coluna</b> quando o bloco encostar na <b style="color:#12a3c2">linha azul</b>.</li>'
    +'<li><b>Bloco comprido:</b> segure até acabar.</li>'
    +'<li><b>Deixou passar:</b> o combo zera.</li></ol></section>'}
function rzCalHTML(){const C=RZ.cal;return '<section class="panel rz-cal"><b>Calibrar o atraso</b><p class="small">Ouça os cliques e toque no botão <b>junto com cada um</b>. Os 4 primeiros são só pra ouvir; depois valem 8.</p><button type="button" class="rz-calpad" id="rz-calpad">TOQUE NO CLIQUE</button><p class="small" id="rz-calmsg">'+(C.msg||'Começando…')+'</p><div class="actions"><button type="button" class="btn btn-sm btn-ghost" data-act="rz-calx">Cancelar</button></div></section>'}
function rzCalStart(){AE.unlock();const c=AE.get();const bpm=100,spb=60/bpm,N=12,t0=c.currentTime+.9;RZ.cal={t0,spb,N,taps:[],msg:'Escute os 4 primeiros cliques…'};for(let i=0;i<N;i++) AE.drum('click',t0+i*spb,i%4===0?1:.7);
  clearTimeout(RZ.calT);RZ.calT=setTimeout(rzCalDone,(.9+N*spb+.7)*1000);rzRe()}
function rzCalTap(ev){const C=RZ.cal;if(!C) return;const c=AE.ctx;const tc=c.currentTime-Math.max(0,(performance.now()-ev.timeStamp)/1000);const i=Math.round((tc-C.t0)/C.spb);
  if(i>=4&&i<C.N&&Math.abs(tc-(C.t0+i*C.spb))<C.spb/2){C.taps.push(tc-(C.t0+i*C.spb));C.msg=C.taps.length+' de 8 toques'}else C.msg='Esse toque ficou longe do clique; tenta de novo.';
  const m=$('#rz-calmsg');if(m) m.textContent=C.msg}
function rzCalDone(){const C=RZ.cal;if(!C) return;RZ.cal=null;const t=C.taps.slice().sort((a,b)=>a-b);
  if(t.length<4){toast('Poucos toques. Tente de novo, bem junto com os cliques.');rzRe();return}
  const med=t[Math.floor(t.length/2)];const ms=Math.max(-150,Math.min(150,Math.round((med-AE.lat())*1000/5)*5));ensureHero().offset=ms;save();
  toast('Pronto: atraso ajustado para '+ms+' ms (você tocou em média '+Math.round(med*1000)+' ms depois do clique).');rzRe()}
function rzHallHTML(){if(!OPTS.hallTop) return '';var S=RZ.stats;var top=OPTS.hallTop(S.hallKey)||[];var h='';
  if(S.hallQ&&!S.hallDone) h+='<div class="rz-hall-new"><b>🏆 NOVO RECORDE! Entre pro ranking</b><div class="rz-hall-form"><input id="rz-hn" class="field" type="text" maxlength="40" autocomplete="name" placeholder="seu nome completo" value="'+esc(ensureRitmo().lastName||'')+'"><button type="button" class="btn btn-red" data-act="rz-hall">Gravar</button></div></div>';
  if(top.length) h+='<div class="rz-hall"><b class="rz-hall-t">🏆 Ranking desta música</b><ol>'+top.slice(0,5).map(function(e,i){return '<li class="'+(S.hallMe===e.at+e.name?'me':'')+'"><span class="rz-hp">'+(i+1)+'º</span><span class="rz-hn">'+esc(e.name)+'</span><b>'+Number(e.score).toLocaleString('pt-BR')+'</b><span class="muted">'+esc(e.grade||'')+'</span></li>'}).join('')+'</ol></div>';
  return h}
function rzEndView(){if(RZ.tr&&HD) return rzTreinoEndView();const S=RZ.stats;const G=RZ_GAMES.find(x=>x[0]===RZ.game);const beat=RZ.game==='beat';const mx=rzStarMax();
  const tag=esc(G[1])+(RZ.game==='hero'?' · '+RZ_INST[RZ.inst].n+(RZ.inst==='bateria'?' '+RZ.kn.bateria+' peças':RZ.inst==='piano'?' '+RZ.kn.piano+' teclas':''):'')+' · '+RZ_WIN[RZ.diff].n;
  const pose=S.lost||S.acc<.6?'estudando':S.acc>=.9?'baquetas-pra-cima':'oculos';
  const src=(OPTS&&OPTS.paulSrc?OPTS.paulSrc(pose):'assets/paul/colorido/paul-'+pose+'.webp');
  const titulo=S.lost?(RZ.game==='setas'?'O rival venceu essa':RZ.game==='tiles'?'Acabaram os corações':'Tecla errada!'):(beat?(S.stars>=mx?'show de bola!':S.stars>=1?'mandou bem!':'quase lá!'):(S.acc>=.9?'arrasou! nota '+S.grade:'boa! nota '+S.grade));
  const q=(n,l,w)=>'<div'+(w?' class="w"':'')+'><b'+(String(n).length>3?' class="m"':'')+'>'+n+'</b><small>'+l+'</small></div>';
  const quadros=q(S.score.toLocaleString('pt-BR'),'pontos',true)+q(Math.round(S.acc*100)+'%','precisão')+q(S.maxCombo,'combo máx.');
  const estr=beat&&!S.lost?'<p class="rz-big">'+'★'.repeat(S.stars)+'<span class="rz-off">'+'★'.repeat(Math.max(0,mx-S.stars))+'</span></p>':'';
  const info=(S.record?'<p class="pl-st">recorde!</p>':'')+(S.specials?'<p class="small">✦ especiais: '+S.specials+'</p>':'')+(beat&&!S.lost?(S.stars>0?'<p class="small"><b>★ valendo pras figurinhas</b> (fácil 1 · médio 2 · difícil 3)</p>':'<p class="small muted">termine com 80% ou mais pra ganhar ★ (fácil 1 · médio 2 · difícil 3).</p>'):'');
  return '<div class="pl-card rz-end '+(S.lost||S.acc<.6?'lose':'win')+'" role="status"><img class="pl-paul" src="'+src+'" alt="" aria-hidden="true" draggable="false">'
  +'<h3 class="hand">'+titulo+'</h3><p class="pl-sub">'+esc(RZ.song.name)+' · <span class="muted">'+tag+'</span></p>'+estr
  +'<div class="pl-q">'+quadros+'</div>'+info+rzHallHTML()
  +(beat&&!S.lost?rzDiagHTML(true):'')+'<div class="pl-sync"><span>sincronia do som: <b>'+(ensureHero().offset||0)+' ms</b><br><small>o som tá atrasado? aperte +. adiantado? aperte −</small></span><button type="button" class="btn" data-act="rz-sync" data-v="-20" aria-label="menos 20 milissegundos">−</button><button type="button" class="btn" data-act="rz-sync" data-v="20" aria-label="mais 20 milissegundos">+</button></div>'
  +'<p class="small muted">'+(beat?'Perfeito+: '+S.pp+' · ':'')+'Perfeito: '+S.perfect+' · '+(beat?'Ótimo: '+S.great+' · ':'')+'Bom: '+S.good+' · Errou: '+S.miss+'</p>'
  +'<div class="jg-actions pl-act"><button type="button" class="btn primary" data-act="rz-again">Jogar de novo</button><button type="button" class="btn" data-act="rz-next">Próxima música</button><button type="button" class="btn" data-act="rz-menu">Escolher música</button></div></div>'}
function viewRitmo(){try{RZ.duel=localStorage.getItem('bt-rz-duelo')==='1'}catch(e){RZ.duel=false}if(MISSION&&MISSION.duel) RZ.duel=false;/* duelo com amigo: os dois celulares tocam a MESMA fase de setas, sem rival de mentira */if(OPTS.only&&RZ.game!==OPTS.only){RZ.game=OPTS.only;if(RZ.game==='beat') RZ.mode='ritmo'}if(OPTS.builtin&&RZ.style!=='imp'&&!RS_BUILTIN.some(function(b){return b[0]===RZ.style})){RZ.style='rock';RZ.tier=rzFreeOrder()[0]}const G=RZ_GAMES.find(x=>x[0]===RZ.game);const playing=RZ.phase==='play'||RZ.phase==='pause'||RZ.phase==='pre';const kt=KH()&&RZ.phase!=='menu'&&RZ.phase!=='howto'?' kit kit-hd '+(RZ.phase==='end'?'hd-end':'hd'):'';return '<div class="view rzv rz-'+RZ.game+'-v'+(playing?' rz-playing':'')+kt+'">'+(RZ.phase==='menu'?(MISSION?rzMissionMenu():rzMenu()):RZ.phase==='howto'?rzTilesHowto():RZ.phase==='end'?(MISSION?rzMissionEnd():rzEndView()):rzPlayView())+'</div>'}
function rzApplyTheme(){const id=rzThemeId();try{ROOT.setAttribute('data-rz-theme',id);const h=ROOT.closest&&ROOT.closest('.rg-host');if(h) h.setAttribute('data-rz-theme',id)}catch(e){}}
function rzRe(){if(route()!=='ritmo') return;rzPreviewStop();setTimeout(rzLockPoll,0);const y=window.scrollY;VIEW().innerHTML=viewRitmo();rzApplyTheme();setPlaying();if(RZ.phase==='play'||RZ.phase==='pause'||RZ.phase==='pre'){rzBind();rzHud()}else window.scrollTo(0,y)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&RZ.phase==='play') rzPause();else if(!document.hidden&&(RZ.phase==='play'||RZ.phase==='pause')) rzWake(true)});
document.addEventListener('click',ev=>{const a=ev.target.closest('[data-act^="rz-"]');if(!a||route()!=='ritmo') return;const act=a.dataset.act;if(act&&act.indexOf('rz-tr-')===0){rzTrAct(act,a);return}if(act==='rz-code'){rzCodeSubmit();return}if(act==='rz-code-gen'){OPTS.gate.pedir();rzRe();return}if(act==='rz-code-check'){var cm=$('#rz-code-msg');if(cm) cm.textContent='conferindo…';OPTS.gate.conferir().then(function(ok){if(ok){toast('liberado! 🎉');rzRe()}else if(cm) cm.textContent='ainda não liberou. fala o código pra professora Bea.'}).catch(function(){if(cm) cm.textContent='sem internet agora. tente de novo.'});return}if(act==='rz-prev'){rzPreviewToggle(a);return}if(act==='rz-mtrim'){rzTrimSheet(a.dataset.v);return}if(act==='rz-fig'){rzPreviewStop();showFiguras();return}if(act==='rz-midi'){mPick();return}if(act==='rz-mdel'){mDel(a.dataset.v);return}if(act==='rz-mren'){if(OPTS.onRename) OPTS.onRename(a.dataset.v);return}if(act==='rz-mmov'){if(OPTS.onMove) OPTS.onMove(a.dataset.v);return}if(act==='rz-hall'){var hn=$('#rz-hn'),nm=hn?hn.value.replace(/\s+/g,' ').trim():'';if(!nm){if(hn) hn.focus();return}var S2=RZ.stats,R2=ensureRitmo();R2.lastName=nm;save();var at=nowIso();if(OPTS.hallAdd) OPTS.hallAdd(S2.hallKey,{name:nm,score:S2.score,acc:Math.round(S2.acc*100),grade:S2.grade,stars:S2.stars,at:at});S2.hallDone=true;S2.hallMe=at+nm;rzRe();return}if(act==='rz-mfold'){if(OPTS.onAddFolder) OPTS.onAddFolder();return}if(act==='rz-selt'&&RZ.sel){var sid=a.dataset.v;if(RZ.sel.has(sid)) RZ.sel.delete(sid);else RZ.sel.add(sid);var son=RZ.sel.has(sid);a.classList.toggle('sel',son);var snn=a.querySelector('.rz-n');if(snn) snn.textContent=son?'✓':'○';var sbb=document.querySelector('.rz-selbar b');if(sbb) sbb.textContent=RZ.sel.size+' selecionada(s)';if(!!RZ.sel.size!==!!document.querySelector('[data-act="rz-selmove"]')) rzRe();return}if(act==='rz-selmove'){if(OPTS.onMoveMany&&RZ.sel&&RZ.sel.size) OPTS.onMoveMany([...RZ.sel],function(ok){if(ok){RZ.sel=null;rzRe()}});return}if(act==='rz-fren'){if(OPTS.onRenameFolder) OPTS.onRenameFolder(RZ.fold,function(nn){RZ.fold=nn;rzRe()});return}if(act==='rz-fdel'){if(OPTS.onDelFolder) OPTS.onDelFolder(RZ.fold,function(ok){if(ok){RZ.fold='';rzRe()}});return}
  if(act==='rz-lead'){RK_SND.lead=a.dataset.v==='8bit'?'8bit':'flauta';try{localStorage.setItem('bt-rz-lead',RK_SND.lead)}catch(e){}}else if(act==='rz-theme'){try{if(RZ.game==='tiles') localStorage.setItem(RZ_TILES_KEY,a.dataset.v==='colorido'?'colorido':'classico');else localStorage.setItem(RZ_THEME_KEY,RZ_THEMES[a.dataset.v]?a.dataset.v:'colagem')}catch(e){}RZ._bgc=null}else if(act==='rz-game'){RZ.game=a.dataset.v;if(RZ.game==='beat'){RZ.mode='ritmo'}RZ.acc=null;rzSaveOpts()}else if(act==='rz-acc'){RZ.acc=RZ.acc===a.dataset.v?null:a.dataset.v}else if(act==='rz-tier'){RZ.tier=Math.max(0,Math.min(rkN(RZ.style)-1,+a.dataset.v||0));RZ.acc=null;rzSaveOpts()}else if(act==='rz-mode'){RZ.mode=a.dataset.v==='melodia'?'melodia':'ritmo';rzSaveOpts()}else if(act==='rz-keys'){RZ.keys=[3,4,5].indexOf(+a.dataset.v)>=0?+a.dataset.v:4;rzSaveOpts()}else if(act==='rz-len'){RZ.maxLen=[0,60,90,120].indexOf(+a.dataset.v)>=0?+a.dataset.v:120;rzSaveOpts()}else if(act==='rz-inst'){RZ.inst=a.dataset.v}else if(act==='rz-kn'){RZ.kn[RZ.inst]=+a.dataset.v;const R=ensureRitmo();R.kn=Object.assign({},RZ.kn);saveSoon()}
  else if(act==='rz-how'){RZ.howFrom='menu';RZ.phase='howto'}else if(act==='rz-go'){const R=ensureRitmo();R.tilesSeen=1;if(MISSION) ADV_SEEN=true;save();rzStart(RZ.song);return}
  else if(act==='rz-sync'){const H=ensureHero();H.offset=Math.max(-300,Math.min(300,(H.offset||0)+(+a.dataset.v||0)));save();rzRe();return}else if(act==='rz-cal'){rzCalStart();return}else if(act==='rz-calx'){clearTimeout(RZ.calT);RZ.cal=null;AE.hush()}else if(act==='rz-diff'){RZ.diff=a.dataset.v;rzSaveOpts()}else if(act==='rz-free'){var fo=rzFreeOrder();RZ.style='rock';RZ.diff=a.dataset.v==='1'?'medio':'facil';RZ.tier=fo[a.dataset.v==='1'?1:0];rzSaveOpts()}else if(act==='rz-friend'){if(OPTS.onFriend) OPTS.onFriend();return}else if(act==='rz-duel'){try{localStorage.setItem('bt-rz-duelo',a.dataset.v==='1'?'1':'0')}catch(e){}}else if(act==='rz-paul'){try{localStorage.setItem('bt-rz-paul',a.dataset.v)}catch(e){}}else if(act==='rz-fold'){RZ.fold=a.dataset.v==='__all__'?'':a.dataset.v}else if(act==='rz-selon'){RZ.sel=new Set()}else if(act==='rz-seloff'){RZ.sel=null}else if(act==='rz-selnone'){RZ.sel=new Set()}else if(act==='rz-selall'){RZ.vis.forEach(function(i){RZ.sel.add(i)})}else if(act==='rz-selt'){if(RZ.sel.has(a.dataset.v)) RZ.sel.delete(a.dataset.v);else RZ.sel.add(a.dataset.v)}else if(act==='rz-style'){RZ.style=a.dataset.v;if(RZ.style==='imp') RZ.acc=null;rzSaveOpts()}
  else if(act==='rz-mplay'&&MISSION){RZ.style=a.dataset.s;RZ.tier=Math.max(0,Math.min(rkN(RZ.style)-1,+a.dataset.v||0));const sg=rsSong(RZ.style,RZ.tier);if(RZ.game==='tiles'&&!ensureRitmo().tilesSeen&&!ADV_SEEN){RZ.song=sg;RZ.howFrom='start';RZ.phase='howto';rzRe();window.scrollTo(0,0);return}rzStart(sg);return}
  else if(act==='rz-tempo'){RZ.tempoPct=Math.max(50,Math.min(150,(RZ.tempoPct||100)+(+a.dataset.v||0)));rzRe();return}else if(act==='rz-play'){RZ.tr=null;if(!rzFreeOk(RZ.style,+a.dataset.v,RZ.diff)){rzRe();return}const sg=rsSong(RZ.style,+a.dataset.v);if(RZ.game==='tiles'&&!ensureRitmo().tilesSeen){RZ.song=sg;RZ.howFrom='start';RZ.phase='howto';rzRe();window.scrollTo(0,0);return}rzStart(sg);return}else if(act==='rz-again'){rzStart(RZ.song);return}else if(act==='rz-next'){rzStart(rsSong(RZ.song.style,(RZ.song.i+1)%(RZ.song.style==='imp'?Math.max(1,IMP.length):50)));return}
  else if(act==='rz-quit'&&RZ.tr&&HD&&RZ.stats&&(RZ.phase==='play'||RZ.phase==='pause')){rzEndTreino();return}else if(act==='rz-menu'||act==='rz-quit'){rzStop();RZ.tr=null;RZ.phase='menu'}else if(act==='rz-pause'){if(RZ.phase==='play') rzPause();else rzResume();return}
  rzRe()});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target&&ev.target.id==='rz-code'){rzCodeSubmit();return}if(ev.key==='Enter'&&ev.target&&ev.target.id==='rz-hn'){var b=document.querySelector('[data-act="rz-hall"]');if(b) b.click()}});
document.addEventListener('input',ev=>{if(ev.target.id==='rz-q'){RZ.q=ev.target.value;const pos=ev.target.selectionStart;clearTimeout(RZ.qt);RZ.qt=setTimeout(function(){if(!ROOT) return;const y=window.scrollY;VIEW().innerHTML=viewRitmo();const i=$('#rz-q');if(i){i.focus();try{i.setSelectionRange(pos,pos)}catch(e){}}window.scrollTo(0,y)},180)}else if(ev.target.id==='rz-off'){ensureHero().offset=+ev.target.value;const v=$('#rz-off-v');if(v) v.textContent=ev.target.value+' ms';saveSoon()}});
/* toque: pads com segurar e deslizar */
function rzLaneAtX(x,r){const u=(x-r.left)/r.width;const n=RZ.game==='hero'?rzL().length:RZ.game==='beat'||RZ.game==='tiles'||RZ.game==='setas'?RZ.keys:4;
  let v=RZ.game==='hero'?(u-.02)/.96:RZ.game==='beat'?(u-.1)/.8:u;return Math.max(0,Math.min(n-1,Math.floor(v*n)))}
function rzDown(ev,lane){ev.preventDefault();RZ.press.set(ev.pointerId,{lane,x:ev.clientX,y:ev.clientY,sw:false});RZ.held.add(lane);$$('[data-rl="'+lane+'"]').forEach(e=>e.classList.add('on'));
  const s=RZ.phase==='play'?rzTime():0;const next=RZ.chart.find(n=>!n.res&&!n.cpu&&n.lane===lane&&Math.abs(n.t-s)<.15);if(!(next&&next.sw)) rzHit(lane)}
document.addEventListener('pointerdown',ev=>{if(route()!=='ritmo') return;if(ev.target.closest('#rz-calpad')){ev.preventDefault();rzCalTap(ev);return}
  const p=ev.target.closest('[data-rl]');if(p){rzDown(ev,+p.dataset.rl);return}
  const cv=ev.target.closest('#rz-cv');if(cv&&RZ.phase==='play'){rzDown(ev,rzLaneAtX(ev.clientX,cv.getBoundingClientRect()))}});
document.addEventListener('pointermove',ev=>{const P=RZ.press.get(ev.pointerId);if(!P||P.sw) return;const dx=ev.clientX-P.x,dy=ev.clientY-P.y;if(Math.hypot(dx,dy)>28){P.sw=true;const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy<0?'u':'d');rzHit(P.lane,dir)}});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,ev=>{const P=RZ.press.get(ev.pointerId);if(!P) return;RZ.press.delete(ev.pointerId);RZ.held.delete(P.lane);rzRelease(P.lane);$$('[data-rl="'+P.lane+'"]').forEach(e=>e.classList.remove('on'))}));
const RZ_KEYS=()=>RZ.game==='hero'?rzL().map(l=>l[1].toLowerCase()):RZ.game==='beat'?rzBeatLanes().map(l=>l[1].toLowerCase()):RZ.game==='setas'?(RZ_SDIRS[RZ.keys]||RZ_SDIRS[4]).map(d=>RZ_SKC[d]):RZ.game==='tiles'?['a','s','d','f','g'].slice(0,RZ.keys):[];
document.addEventListener('keydown',ev=>{if(route()!=='ritmo'||ev.metaKey||ev.ctrlKey||/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
  if(ev.key===' '||ev.key==='Escape'){if(RZ.phase==='play'){ev.preventDefault();rzPause()}else if(RZ.phase==='pause'){ev.preventDefault();rzResume()}return}if(ev.repeat||RZ.phase!=='play') return;
  let lane=RZ_KEYS().indexOf(ev.key.toLowerCase());let dir=null;if(RZ.game==='setas'&&lane<0) lane=(RZ_SDIRS[RZ.keys]||RZ_SDIRS[4]).indexOf(RZ_SKEY.indexOf(ev.key));
  if(RZ.game==='beat'&&/^Arrow/.test(ev.key)){dir={ArrowUp:'u',ArrowLeft:'l',ArrowRight:'r'}[ev.key];const s=rzTime();const n=RZ.chart.find(x=>!x.res&&x.sw&&Math.abs(x.t-s)<.15);if(n&&dir){rzHit(n.lane,dir);ev.preventDefault()}return}
  if(lane<0) return;ev.preventDefault();RZ.held.add(lane);rzHit(lane,dir)});
document.addEventListener('keyup',ev=>{if(route()!=='ritmo') return;let lane=RZ_KEYS().indexOf(ev.key.toLowerCase());if(RZ.game==='setas'&&lane<0) lane=(RZ_SDIRS[RZ.keys]||RZ_SDIRS[4]).indexOf(RZ_SKEY.indexOf(ev.key));if(lane<0) return;RZ.held.delete(lane);rzRelease(lane)});

/* ===== prévia de áudio e corte de trecho (lote 3) ===== */
var PREV={id:null,timers:[],btn:null};
function rzSaveOpts(){if(MISSION) return;var R=ensureRitmo();R.opts={mode:RZ.mode,keys:RZ.keys,maxLen:RZ.maxLen,game:RZ.game,tier:RZ.tier,diff:RZ.diff,style:RZ.style==='imp'?'':RZ.style};saveSoon()}
function rzPreviewStop(){PREV.timers.forEach(clearTimeout);PREV.timers=[];if(PREV.id){try{AE.allOff()}catch(e){}}if(PREV.btn){PREV.btn.classList.remove('on');PREV.btn.textContent='▶'}PREV.id=null;PREV.btn=null}
/* toca um pedaço (from, len em segundos de música) com bateria, melodia e acompanhamento da própria fase */
function rzPreviewPlay(sg,from,len){AE.unlock();var c=AE.get(),A=sg.arr,cl=A.lead*16*A.st,a=cl+from,b=a+len,t0=c.currentTime+.15,evs=[];
  A.drums.forEach(function(d){evs.push({t:d.t,k:'drum',snd:d.snd,v:d.v*.85})});A.mel.forEach(function(n){evs.push({t:n.t,k:'lead',m:n.m,d:n.d})});A.ev.forEach(function(e){if(e.k!=='click') evs.push(e)});
  evs.forEach(function(e){if(e.t>=a&&e.t<b){try{rzPlayEv(e,t0+(e.t-a),{guitar:false})}catch(x){}}});
  PREV.timers.push(setTimeout(rzPreviewStop,(len+.8)*1000))}
/* o pedaço mais cheio de notas (12 s) vira a prévia */
function rzPreviewFrom(sg,len){var A=sg.arr,cl=A.lead*16*A.st,tot=rzMusicLen(sg);if(tot<=len) return 0;var cnt=new Array(tot+1).fill(0);
  A.drums.concat(A.mel).forEach(function(n){var s=Math.floor(n.t-cl);if(s>=0&&s<=tot) cnt[s]++});
  var best=0,bs=-1,sum=0;for(var i=0;i<len&&i<=tot;i++) sum+=cnt[i];bs=sum;for(var k=1;k+len<=tot;k++){sum+=cnt[k+len-1]-cnt[k-1];if(sum>bs){bs=sum;best=k}}return best}
function rzSongById(id){return IMP.filter(function(x){return x.id===id})[0]}
function rzPreviewToggle(btn){var id=btn.dataset.v;var same=PREV.id===id;rzPreviewStop();if(same) return;var sg=rzSongById(id);if(!sg) return;
  var from=sg.trim?sg.trim.a:rzPreviewFrom(sg,12);rzPreviewPlay(sg,from,12);PREV.id=id;PREV.btn=btn;btn.classList.add('on');btn.textContent='■'}
function rzTrimSheet(id){var sg=rzSongById(id);if(!sg) return;rzPreviewStop();var tot=rzMusicLen(sg),a=sg.trim?sg.trim.a:0,b=sg.trim?sg.trim.b:Math.min(tot,RZ.maxLen||tot);var fmt=function(x){return Math.floor(x/60)+':'+String(Math.round(x%60)).padStart(2,'0')};
  pkModal('Cortar “'+sg.name+'”',function(close){var box=document.createElement('div');box.className='rz-trim';
    box.innerHTML='<p class="small muted">música inteira: '+fmt(tot)+'. escolha de onde até onde vale no jogo (o início encaixa no compasso).</p><label>começa em <b id="rt-a"></b><input type="range" class="range" id="rt-ra" min="0" max="'+Math.max(0,tot-5)+'" step="1"></label><label>termina em <b id="rt-b"></b><input type="range" class="range" id="rt-rb" min="5" max="'+tot+'" step="1"></label><p class="small" id="rt-len"></p>';
    var ra=box.querySelector('#rt-ra'),rb=box.querySelector('#rt-rb');ra.value=a;rb.value=b;
    var upd=function(){var x=+ra.value,y=+rb.value;if(y<x+5){if(this===ra) rb.value=y=Math.min(tot,x+5);else ra.value=x=Math.max(0,y-5)}box.querySelector('#rt-a').textContent=fmt(+ra.value);box.querySelector('#rt-b').textContent=fmt(+rb.value);box.querySelector('#rt-len').textContent='duração do trecho: '+fmt(+rb.value-+ra.value)};
    ra.addEventListener('input',upd);rb.addEventListener('input',upd);upd.call(rb);
    var row=document.createElement('div');row.className='actions';
    row.appendChild(pkBtn('▶ ouvir o início do trecho','btn-ghost',function(){rzPreviewStop();rzPreviewPlay(sg,+ra.value,Math.min(12,+rb.value-+ra.value));PREV.id='trim'}));
    row.appendChild(pkBtn('Salvar corte','btn-red',function(){rzPreviewStop();if(OPTS.onTrim) OPTS.onTrim(id,{a:+ra.value,b:+rb.value});close()}));
    if(sg.trim) row.appendChild(pkBtn('Tirar corte','btn-ghost',function(){rzPreviewStop();if(OPTS.onTrim) OPTS.onTrim(id,null);close()}));
    box.appendChild(row);return box})}

/* ===== figuras rítmicas (módulo embutido) ===== */
/* Figuras rítmicas — jogo de ouvir e identificar células rítmicas (estilo "ditado rítmico").
   Independente: não depende do bm. Uso:
     RhythmFigures.mount(elemento, { audio, store, onXp })
   audio = { unlock(), ctx(), tick(tempo, volume), note(tempo, volume) }   (tempo em segundos do AudioContext)
   store = { load(): objeto, save(objeto) }   (opcional; guarda recordes)
   Dois jogos: "Qual figura?" (uma célula) e "Ditado de 4 tempos" (preencha as células que faltam). */
(function (global) {
  'use strict';

  /* p: 4 casas de semicolcheia por tempo. x = nota, r = pausa, . = continua a figura anterior */
  var CELLS = [
    { id: 'q',    p: 'x...', n: 'semínima' },
    { id: 'ee',   p: 'x.x.', n: '2 colcheias' },
    { id: 'ssss', p: 'xxxx', n: '4 semicolcheias' },
    { id: 'ess',  p: 'x.xx', n: 'colcheia + 2 semicolcheias' },
    { id: 'sse',  p: 'xxx.', n: '2 semicolcheias + colcheia' },
    { id: 'pq',   p: 'r...', n: 'pausa de semínima' },
    { id: 'ep',   p: 'x..x', n: 'colcheia pontuada + semicolcheia' },
    { id: 'ses',  p: 'xx.x', n: 'semicolcheia + colcheia + semicolcheia' },
    { id: 'spe',  p: 'xx..', n: 'semicolcheia + colcheia pontuada' },
    { id: 'epe',  p: 'x.r.', n: 'colcheia + pausa de colcheia' },
    { id: 'pee',  p: 'r.x.', n: 'pausa de colcheia + colcheia' },
    { id: 'ssp',  p: 'xxr.', n: '2 semicolcheias + pausa de colcheia' }
  ];
  var BY = {}; CELLS.forEach(function (c) { BY[c.id] = c; });
  var ORDER = CELLS.map(function (c) { return c.id; });

  function events(p) {
    var out = [];
    for (var i = 0; i < 4; i++) {
      var c = p.charAt(i);
      if (c === 'x' || c === 'r') out.push({ s: i, len: 1, rest: c === 'r' });
      else if (out.length) out[out.length - 1].len++;
    }
    return out;
  }

  /* ---------- notação em SVG ---------- */
  function restGlyph(kind, cx, Y) {
    if (kind === 4) {
      return '<path d="M' + (cx - 3) + ' ' + (Y - 18) + ' L' + (cx + 4) + ' ' + (Y - 9) + ' L' + (cx - 3) + ' ' + (Y - 2) + ' L' + (cx + 4) + ' ' + (Y + 7) +
        ' C' + (cx - 6) + ' ' + (Y + 6) + ' ' + (cx - 5) + ' ' + (Y + 15) + ' ' + (cx + 1) + ' ' + (Y + 18) + '" class="fg-rest"/>';
    }
    return '<path d="M' + (cx + 4) + ' ' + (Y - 16) + ' L' + (cx - 3) + ' ' + (Y + 12) + '" class="fg-rest"/>' +
      '<circle cx="' + (cx - 3) + '" cy="' + (Y - 9) + '" r="3.4" class="fg-fill"/>' +
      '<path d="M' + (cx - 1) + ' ' + (Y - 8) + ' Q' + (cx + 4) + ' ' + (Y - 9) + ' ' + (cx + 4.5) + ' ' + (Y - 15) + '" class="fg-rest thin"/>';
  }
  function cellSVG(p) {
    var E = events(p), Y = 54, STEM = 34;
    var xs = E.map(function (e) { return 22 + e.s * 25; });
    var sh = 60 - (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    var X = xs.map(function (x) { return x + sh; });
    var g = '<line x1="6" y1="' + Y + '" x2="114" y2="' + Y + '" class="fg-staff"/>';
    var groups = [], cur = [];
    E.forEach(function (e, i) { if (!e.rest && e.len < 4) cur.push(i); else { if (cur.length) groups.push(cur); cur = []; } });
    if (cur.length) groups.push(cur);
    var inGroup = {};
    groups.forEach(function (gr) { if (gr.length > 1) gr.forEach(function (i) { inGroup[i] = true; }); });
    E.forEach(function (e, i) {
      var x = X[i];
      if (e.rest) { g += restGlyph(e.len >= 4 ? 4 : 8, x, Y); return; }
      g += '<ellipse cx="' + x + '" cy="' + Y + '" rx="7" ry="5" transform="rotate(-20 ' + x + ' ' + Y + ')" class="fg-fill"/>';
      if (e.len < 4 || true) g += '<line x1="' + (x + 6.2) + '" y1="' + (Y - 1.5) + '" x2="' + (x + 6.2) + '" y2="' + (Y - STEM) + '" class="fg-stem"/>';
      if (e.len === 3) g += '<circle cx="' + (x + 14) + '" cy="' + (Y - 5) + '" r="2.2" class="fg-fill"/>';
      if (e.len < 4 && !inGroup[i]) {
        g += '<path d="M' + (x + 6.2) + ' ' + (Y - STEM) + ' C' + (x + 6.2) + ' ' + (Y - STEM + 12) + ' ' + (x + 18) + ' ' + (Y - STEM + 14) + ' ' + (x + 15) + ' ' + (Y - STEM + 26) + '" class="fg-flag"/>';
      }
    });
    groups.forEach(function (gr) {
      if (gr.length < 2) return;
      var x1 = X[gr[0]] + 6.2, x2 = X[gr[gr.length - 1]] + 6.2, yb = Y - STEM;
      g += '<line x1="' + (x1 - 1.2) + '" y1="' + yb + '" x2="' + (x2 + 1.2) + '" y2="' + yb + '" class="fg-beam"/>';
      var k = 0;
      while (k < gr.length) {
        if (E[gr[k]].len === 1) {
          var j = k; while (j + 1 < gr.length && E[gr[j + 1]].len === 1) j++;
          if (j > k) g += '<line x1="' + (X[gr[k]] + 5) + '" y1="' + (yb + 7) + '" x2="' + (X[gr[j]] + 7.4) + '" y2="' + (yb + 7) + '" class="fg-beam"/>';
          else {
            var sx = X[gr[k]] + 6.2;
            if (k === 0) g += '<line x1="' + sx + '" y1="' + (yb + 7) + '" x2="' + (sx + 10) + '" y2="' + (yb + 7) + '" class="fg-beam"/>';
            else g += '<line x1="' + (sx - 10) + '" y1="' + (yb + 7) + '" x2="' + sx + '" y2="' + (yb + 7) + '" class="fg-beam"/>';
          }
          k = j + 1;
        } else k++;
      }
    });
    return '<svg viewBox="0 0 120 80" class="fg-svg" aria-hidden="true">' + g + '</svg>';
  }

  /* ---------- CSS (injetado uma vez; cores vêm de variáveis do site) ---------- */
  var CSS = '' +
    '.fg{--fg-bg:var(--char-2,#1b1720);--fg-card:var(--char-3,#2a2430);--fg-fg:var(--ivory,#f3e7d4);--fg-mut:var(--ivory-3,#a89c8c);--fg-ac:var(--red,#d92031);--fg-ok:#4fbf6a;--fg-bad:#e04a55;--fg-hi:#e8c07a;display:grid;gap:12px;color:var(--fg-fg);font-family:inherit;-webkit-tap-highlight-color:transparent}' +
    '.fg *{box-sizing:border-box}.fg button{font:inherit;color:inherit;touch-action:manipulation;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}' +
    '.fg-hud{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px}.fg-hud b{font-variant-numeric:tabular-nums}.fg-lives{color:var(--fg-bad);font-size:20px;letter-spacing:2px;flex:1}' +
    '.fg-menu{display:grid;gap:10px}.fg-mcard{display:grid;gap:4px;text-align:left;padding:16px;border:0;border-radius:14px;background:var(--fg-card);cursor:pointer;box-shadow:inset 0 -4px 0 var(--c,#4fbf6a)}.fg-mcard b{font-size:18px}.fg-mcard span{font-size:13px;color:var(--fg-mut)}' +
    '.fg-seg{display:flex;gap:6px}.fg-seg button{flex:1;min-height:48px;border:0;border-radius:10px;background:var(--fg-card);cursor:pointer;font-weight:600}.fg-seg button[aria-pressed="true"]{background:var(--fg-ac);color:#fff}' +
    '.fg-lbl{font-size:12px;opacity:.7;text-transform:uppercase;letter-spacing:.06em}' +
    '.fg-qbox{display:grid;place-items:center;min-height:150px;border-radius:16px;background:#3a8f4f;position:relative}.fg-qbox.ok{background:#2f7d45}.fg-qbox.bad{background:#a3333d}.fg-qbox .fg-q{font-size:72px;font-weight:800;color:#0f2b18;line-height:1}.fg-qbox .fg-svg{width:min(260px,70%);color:#fff}' +
    '.fg-qbox .fg-nm{position:absolute;bottom:8px;left:0;right:0;text-align:center;font-size:13px;color:#fff;opacity:.9}' +
    '.fg-play{min-height:60px;border:0;border-radius:14px;background:var(--fg-ac);color:#fff;font-size:18px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px}.fg-play[disabled]{opacity:.6}' +
    '.fg-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px}.fg-opts.c3{grid-template-columns:repeat(3,1fr)}.fg-opts.c4{grid-template-columns:repeat(4,1fr)}' +
    '.fg-opt{display:grid;gap:2px;justify-items:center;align-content:center;min-height:112px;padding:8px 4px;border:0;border-radius:14px;background:var(--fg-card);cursor:pointer;box-shadow:inset 0 -4px 0 var(--oc,#7fb7ff)}.fg-opt .fg-svg{width:100%;max-width:130px;height:auto;color:var(--fg-fg)}.fg-opt small{font-size:11px;color:var(--fg-mut);line-height:1.15;text-align:center;padding:0 4px}' +
    '.fg-opt:active{filter:brightness(1.3)}.fg-opt.right{outline:3px solid var(--fg-ok)}.fg-opt.wrong{outline:3px solid var(--fg-bad)}.fg-opt[disabled]{opacity:.55}' +
    '.fg-slots{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.fg-slot{display:grid;place-items:center;min-height:116px;border-radius:14px;background:var(--fg-card);position:relative;border:0;color:var(--fg-fg)}.fg-slot .fg-svg{width:100%;max-width:130px}' +
    '.fg-slot.miss{background:#d8c75a;color:#3a3200}.fg-slot.miss.cur{outline:3px solid #fff}.fg-slot.miss.filled{background:#5aa0d8;color:#06263f}.fg-slot.on{outline:3px solid var(--fg-hi)}.fg-slot.right{outline:3px solid var(--fg-ok)}.fg-slot.wrong{outline:3px solid var(--fg-bad)}' +
    '.fg-slot .fg-q{font-size:44px;font-weight:800}.fg-slot i{position:absolute;top:4px;left:8px;font-style:normal;font-size:11px;opacity:.6}' +
    '.fg-row{display:flex;gap:8px}.fg-row>*{flex:1}.fg-btn{min-height:52px;border:0;border-radius:12px;background:var(--fg-card);cursor:pointer;font-weight:700}.fg-btn.go{background:var(--fg-ac);color:#fff}.fg-btn[disabled]{opacity:.45}' +
    '.fg-end{display:grid;gap:10px;text-align:center;padding:18px;border-radius:16px;background:var(--fg-card)}.fg-big{font-size:52px;font-weight:800;color:var(--fg-hi)}' +
    '.fg-svg{display:block;overflow:visible}.fg-staff{stroke:currentColor;stroke-width:1.2;opacity:.35}.fg-fill{fill:currentColor}.fg-stem{stroke:currentColor;stroke-width:2.4;stroke-linecap:butt}.fg-beam{stroke:currentColor;stroke-width:5;stroke-linecap:butt}.fg-flag{fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}.fg-rest{fill:none;stroke:currentColor;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}.fg-rest.thin{stroke-width:2.2}' +
    '.fg-note{font-size:13px;color:var(--fg-mut);margin:0}';

  function injectCSS() {
    if (document.getElementById('fg-css')) return;
    var st = document.createElement('style'); st.id = 'fg-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }

  function mount(root, opts) {
    opts = opts || {};
    injectCSS();
    var A = opts.audio, store = opts.store || { load: function () { return {}; }, save: function () { } };
    var best = {}; try { best = store.load() || {}; } catch (e) { best = {}; }
    var S = { phase: 'menu', mode: 'cell', bpm: 80, lives: 5, score: 0, streak: 0, correct: 0, q: null, given: [], miss: 0, fill: [], result: null, playing: false, hi: -1, names: true };
    var timers = [];
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    function unlocked() { return ORDER.slice(0, Math.min(12, 3 + Math.floor(S.correct / 3))); }
    function optColor(i) { return ['#7fb7ff', '#e8c07a', '#c56f87', '#7fb77e', '#b48bff', '#ff9d4a'][i % 6]; }

    /* ---------- som ---------- */
    function schedule(ids, onBeat) {
      if (!A) return 0;
      A.unlock(); var c = A.ctx(); var spb = 60 / S.bpm, sl = spb / 4, t0 = c.currentTime + .18;
      for (var i = 0; i < 4; i++) A.tick(t0 + i * spb, i === 0 ? 1 : .75);
      var base = t0 + 4 * spb;
      ids.forEach(function (id, k) {
        A.tick(base + k * spb, .3);
        events(BY[id].p).forEach(function (e) { if (!e.rest) A.note(base + k * spb + e.s * sl, .9); });
        if (onBeat) later(function () { onBeat(k); }, (4 + k) * spb * 1000 + 180);
      });
      return (4 + ids.length) * spb * 1000 + 300;
    }
    function playQuestion() {
      if (S.playing) return; clearTimers(); S.playing = true; S.hi = -1;
      var ids = S.mode === 'cell' ? [S.q.id, S.q.id] : S.q.cells;
      var total = schedule(ids, function (k) { S.hi = S.mode === 'dict' ? k : -1; paint(); });
      paint();
      later(function () { S.playing = false; S.hi = -1; paint(); }, total);
    }
    function playIds(ids) { clearTimers(); S.playing = false; schedule(ids, null); }

    /* ---------- perguntas ---------- */
    function newQ() {
      var U = unlocked(), prev = S.q;
      if (S.mode === 'cell') {
        var id; do { id = U[rnd(U.length)]; } while (U.length > 1 && prev && prev.id === id);
        S.q = { id: id };
      } else {
        var cells = [], pool = U.filter(function (x) { return x !== 'pq'; }); if (!pool.length) pool = U;
        for (var i = 0; i < 4; i++) cells.push(pool[rnd(pool.length)]);
        if (U.indexOf('pq') >= 0 && Math.random() < .3) cells[rnd(3)] = 'pq';
        S.miss = Math.min(4, 1 + Math.floor(S.correct / 3));
        S.q = { cells: cells, miss: S.miss };
      }
      S.fill = []; S.result = null; paint();
      later(playQuestion, 450);
    }
    function start(mode) {
      clearTimers(); S.mode = mode; S.lives = 5; S.score = 0; S.streak = 0; S.correct = 0; S.phase = 'play'; S.playing = false; S.q = null;
      if (A) A.unlock(); newQ();
    }
    function finish() {
      clearTimers(); S.phase = 'end'; S.playing = false;
      var k = S.mode; S.rec = false;
      if (S.score > (best[k] || 0)) { best[k] = S.score; S.rec = true; try { store.save(best); } catch (e) { } }
      try { if (opts.onXp) opts.onXp(Math.min(20, 3 + Math.round(S.score / 20))); } catch (e) { }
      paint();
    }
    function after(ok) {
      if (window.__bfb) window.__bfb(ok ? 'win' : 'lose', true);
      if (!ok) S.lives--;
      paint();
      later(function () { if (S.lives <= 0) finish(); else newQ(); }, ok ? 1100 : 2200);
    }
    function answerCell(id) {
      if (S.result || S.phase !== 'play') return;
      var ok = id === S.q.id; S.result = { ok: ok, pick: id };
      if (ok) { S.score += 10 + Math.min(10, S.streak * 2); S.streak++; S.correct++; } else S.streak = 0;
      clearTimers(); S.playing = false; playIds([S.q.id]); after(ok);
    }
    function pickDict(id) {
      if (S.result || S.fill.length >= S.q.miss) return; S.fill.push(id); paint();
    }
    function checkDict() {
      if (S.result || S.fill.length < S.q.miss) return;
      var from = 4 - S.q.miss, ok = true;
      for (var i = 0; i < S.q.miss; i++) if (S.fill[i] !== S.q.cells[from + i]) ok = false;
      S.result = { ok: ok };
      if (ok) { S.score += 10 * S.q.miss + Math.min(10, S.streak * 2); S.streak++; S.correct++; } else S.streak = 0;
      clearTimers(); S.playing = false; playIds(S.q.cells); after(ok);
    }

    /* ---------- telas ---------- */
    function hud() {
      var hearts = ''; for (var i = 0; i < 5; i++) hearts += i < S.lives ? '♥' : '♡';
      return '<div class="fg-hud"><span class="fg-lives" aria-label="' + S.lives + ' vidas">' + hearts + '</span><span>Pontos <b>' + S.score + '</b></span><span>Recorde <b>' + (best[S.mode] || 0) + '</b></span><button type="button" class="fg-btn" style="flex:0 0 auto;min-height:40px;padding:0 14px" data-fg="menu">Sair</button></div>';
    }
    function optsHTML(U, handler) {
      var cls = U.length <= 3 ? ' c3' : U.length === 4 ? ' c4' : '';
      return '<div class="fg-opts' + cls + '">' + U.map(function (id, i) {
        var c = BY[id], st = '';
        if (S.result && S.mode === 'cell') { if (id === S.q.id) st = ' right'; else if (id === S.result.pick) st = ' wrong'; }
        return '<button type="button" class="fg-opt' + st + '" style="--oc:' + optColor(i) + '" data-fg="' + handler + '" data-id="' + id + '"' + (S.result ? ' disabled' : '') + ' aria-label="' + esc(c.n) + '">' + cellSVG(c.p) + (S.names ? '<small>' + esc(c.n) + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    }
    function playBtn() { return '<button type="button" class="fg-play" data-fg="play"' + (S.playing ? ' disabled' : '') + '>' + (S.playing ? '♪ tocando…' : '▶ ouvir de novo') + '</button>'; }
    function viewCell() {
      var r = S.result, box;
      if (r) box = '<div class="fg-qbox ' + (r.ok ? 'ok' : 'bad') + '">' + cellSVG(BY[S.q.id].p) + '<div class="fg-nm">' + (r.ok ? 'Isso! ' : 'Era: ') + esc(BY[S.q.id].n) + '</div></div>';
      else box = '<div class="fg-qbox"><span class="fg-q">?</span></div>';
      return hud() + box + playBtn() + '<span class="fg-lbl">Qual figura você ouviu?</span>' + optsHTML(unlocked(), 'ans');
    }
    function viewDict() {
      var from = 4 - S.q.miss, slots = '';
      for (var i = 0; i < 4; i++) {
        var id = S.q.cells[i], cls = 'fg-slot', inner = '', tag = '';
        if (i < from) inner = cellSVG(BY[id].p);
        else {
          var k = i - from; cls += ' miss';
          if (S.result) { cls += S.fill[k] === id ? ' right' : ' wrong'; inner = cellSVG(BY[id].p); }
          else if (S.fill[k]) { cls += ' filled'; inner = cellSVG(BY[S.fill[k]].p); }
          else { inner = '<span class="fg-q">?</span>'; if (k === S.fill.length) cls += ' cur'; }
        }
        if (S.hi === i) cls += ' on';
        slots += '<div class="' + cls + '"><i>' + (i + 1) + '</i>' + inner + '</div>';
      }
      var ready = S.fill.length >= S.q.miss && !S.result;
      return hud() + '<div class="fg-slots">' + slots + '</div>' + playBtn() + '<span class="fg-lbl">Complete ' + (S.q.miss === 1 ? 'o tempo que falta' : 'os ' + S.q.miss + ' tempos que faltam') + '</span>' + optsHTML(unlocked(), 'pick')
        + '<div class="fg-row"><button type="button" class="fg-btn" data-fg="undo"' + (S.fill.length && !S.result ? '' : ' disabled') + '>↺ desfazer</button><button type="button" class="fg-btn go" data-fg="check"' + (ready ? '' : ' disabled') + '>CONFERIR</button></div>';
    }
    function viewMenu() {
      return '<div class="fg-menu"><button type="button" class="fg-mcard" style="--c:#4fbf6a" data-fg="start" data-mode="cell"><b>Qual figura?</b><span>Você ouve uma célula e escolhe a figura certa. Começa com 3 e vai liberando mais.</span></button>'
        + '<button type="button" class="fg-mcard" style="--c:#e8c07a" data-fg="start" data-mode="dict"><b>Ditado de 4 tempos</b><span>Ouça quatro tempos e complete os que faltam, na ordem. Depois toque em CONFERIR.</span></button>'
        + '<button type="button" class="fg-mcard" style="--c:#7fb7ff" data-fg="dict"><b>Dicionário de figuras</b><span>Todas as figuras com nome. Toque numa para ouvir.</span></button></div>'
        + '<span class="fg-lbl">Andamento</span><div class="fg-seg">' + [[60, 'devagar'], [80, 'normal'], [100, 'rápido']].map(function (x) { return '<button type="button" data-fg="bpm" data-v="' + x[0] + '" aria-pressed="' + (S.bpm === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>'
        + '<div class="fg-seg"><button type="button" data-fg="names" aria-pressed="' + S.names + '">' + (S.names ? 'nomes das figuras: ligados' : 'nomes das figuras: desligados') + '</button></div>'
        + '<p class="fg-note">Recordes: Qual figura? <b>' + (best.cell || 0) + '</b> · Ditado <b>' + (best.dict || 0) + '</b>. Use fones ou volume médio: o som é um bloco de madeira.</p>';
    }
    function viewDictionary() {
      return '<div class="fg-hud"><b style="flex:1">Dicionário de figuras</b><button type="button" class="fg-btn" style="flex:0 0 auto;min-height:40px;padding:0 14px" data-fg="menu">Voltar</button></div><p class="fg-note">Cada figura ocupa um tempo (uma semínima). Toque pra ouvir.</p><div class="fg-opts">'
        + CELLS.map(function (c, i) { return '<button type="button" class="fg-opt" style="--oc:' + optColor(i) + '" data-fg="hear" data-id="' + c.id + '">' + cellSVG(c.p) + '<small>' + esc(c.n) + '</small></button>'; }).join('') + '</div>';
    }
    function viewEnd() {
      return '<div class="fg-end"><span class="fg-lbl">' + (S.mode === 'cell' ? 'Qual figura?' : 'Ditado de 4 tempos') + '</span><div class="fg-big">' + S.score + '</div><p>' + S.correct + ' acertos' + (S.rec ? ' · <b>novo recorde!</b>' : '') + '</p><div class="fg-row"><button type="button" class="fg-btn go" data-fg="start" data-mode="' + S.mode + '">Jogar de novo</button><button type="button" class="fg-btn" data-fg="menu">Menu</button></div></div>';
    }
    var lastDictView = false;
    function paint() {
      var h = S.phase === 'menu' ? (S.dictionary ? viewDictionary() : viewMenu()) : S.phase === 'end' ? viewEnd() : !S.q ? hud() : (S.mode === 'cell' ? viewCell() : viewDict());
      root.innerHTML = '<div class="fg">' + h + '</div>';
    }

    /* ---------- eventos ---------- */
    function onClick(ev) {
      var b = ev.target.closest('[data-fg]'); if (!b || !root.contains(b)) return;
      var a = b.getAttribute('data-fg'), id = b.getAttribute('data-id');
      if (a === 'start') start(b.getAttribute('data-mode'));
      else if (a === 'menu') { clearTimers(); S.phase = 'menu'; S.dictionary = false; S.playing = false; paint(); }
      else if (a === 'dict') { S.dictionary = true; paint(); }
      else if (a === 'hear') { if (A) A.unlock(); playIds([id, id]); }
      else if (a === 'bpm') { S.bpm = +b.getAttribute('data-v'); paint(); }
      else if (a === 'names') { S.names = !S.names; paint(); }
      else if (a === 'play') playQuestion();
      else if (a === 'ans') answerCell(id);
      else if (a === 'pick') pickDict(id);
      else if (a === 'undo') { if (!S.result) { S.fill.pop(); paint(); } }
      else if (a === 'check') checkDict();
    }
    root.addEventListener('click', onClick);
    paint();
    return { destroy: function () { clearTimers(); root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  }

  global.RhythmFigures = { mount: mount, CELLS: CELLS, cellSVG: cellSVG };
})(typeof window !== 'undefined' ? window : this);

var FGI=null;
function fgAudio(){return {unlock:function(){AE.unlock()},ctx:function(){return AE.get()},tick:function(t,v){AE.drum('click',t,v==null?.7:v)},note:function(t,v){AE.drum('wood',t,v==null?.9:v)}}}
function fgStore(){return {load:function(){return ensureRitmo().fig||{}},save:function(o){ensureRitmo().fig=o;saveSoon()}}}
function showFiguras(){rzStop(true);MODE='fg';ROOT.classList.remove('bmr-playing');var st=VIEW();st.innerHTML='<div class="bmr-fgbar"><button type="button" class="btn btn-sm btn-ghost" data-bmr="back">← jogos de ritmo</button></div><div class="bmr-fgbox"></div>';
  try{RhythmFigures.mount(st.querySelector('.bmr-fgbox'),{audio:fgAudio(),store:fgStore(),onXp:function(n,w){xpGain(n,w||'figuras rítmicas')}})}catch(e){st.querySelector('.bmr-fgbox').textContent='erro: '+e.message}}
function showRZ(game){MODE='rz';if(game) RZ.game=game;RZ.phase='menu';rzRe()}
/* ===== MIDI (gerado por tools/rhythm_midi_patch.py — não editar aqui) ===== */
var BMR_MIDI=(function(){
// Leitor mínimo de .zip (stored/deflate) usando DecompressionStream do navegador. Sem dependências.
async function inflate(data) {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function readZip(buffer) {
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não abre .zip. Envie os arquivos .md soltos.');
  const u8 = new Uint8Array(buffer), dv = new DataView(buffer);
  let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Esse arquivo não parece um .zip válido.');
  const count = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = [];
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (name.endsWith('/') || name.startsWith('__MACOSX') || name.split('/').pop().startsWith('._')) continue;
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
    const data = u8.subarray(start, start + csize);
    out.push({ name, read: async () => new Uint8Array(method === 0 ? data : await inflate(data)) });
  }
  return out;
}

// Leitor de arquivo MIDI (SMF formato 0 e 1): mapa de andamento, faixas, canais e notas em segundos.
// Puro (só bytes → objetos), testado em tests/midi.test.mjs. Nada sai do aparelho.

/** Lê um MIDI. Devolve { format, ppq, bpm (o primeiro andamento), tempos:[{tick, us}], tracks:[{name, notes:[{t, d, m, v, ch}], programs:{ch: prog}}], dur }. */
function parseMidi(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let p = 0;
  const str = (n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(b[p + i]); p += n; return s; };
  const u32 = () => { const v = (b[p] << 24 | b[p + 1] << 16 | b[p + 2] << 8 | b[p + 3]) >>> 0; p += 4; return v; };
  const u16 = () => { const v = b[p] << 8 | b[p + 1]; p += 2; return v; };
  const vlq = () => { let v = 0, c; do { c = b[p++]; v = (v << 7) | (c & 0x7f); } while (c & 0x80 && p < b.length); return v; };
  if (str(4) !== 'MThd') throw new Error('não é um arquivo MIDI');
  const hl = u32(); const format = u16(); const ntr = u16(); const div = u16(); p += hl - 6;
  if (div & 0x8000) throw new Error('MIDI com tempo SMPTE não é suportado');
  const ppq = div || 480;
  const raw = []; const tempos = [];
  for (let k = 0; k < ntr && p < b.length; k++) {
    // pula pedaços desconhecidos até achar uma faixa
    while (p + 8 <= b.length && String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]) !== 'MTrk') { p += 4; const len = u32(); p += len; }
    if (p + 8 > b.length) break;
    p += 4; const len = u32(); const end = Math.min(b.length, p + len);
    let tick = 0, status = 0; const ev = []; let name = ''; const programs = {};
    while (p < end) {
      tick += vlq();
      let st = b[p];
      if (st & 0x80) p++; else st = status; // running status
      if (st === 0xff) {
        const type = b[p++]; const l = vlq(); const at = p; p += l;
        if (type === 0x51 && l === 3) tempos.push({ tick, us: (b[at] << 16) | (b[at + 1] << 8) | b[at + 2] });
        else if (type === 0x03 && !name) { let s = ''; for (let i = 0; i < l; i++) s += String.fromCharCode(b[at + i]); name = s.trim(); }
        else if (type === 0x2f) break;
        continue;
      }
      if (st === 0xf0 || st === 0xf7) { const l = vlq(); p += l; continue; }
      status = st; const hi = st & 0xf0, ch = st & 0x0f;
      if (hi === 0x90 || hi === 0x80) { const m = b[p++], v = b[p++]; ev.push({ tick, on: hi === 0x90 && v > 0, m, v, ch }); }
      else if (hi === 0xc0) { programs[ch] = b[p++]; }
      else if (hi === 0xd0) p += 1;
      else p += 2; // a0, b0, e0
    }
    p = end; raw.push({ name, ev, programs });
  }
  tempos.sort((x, y) => x.tick - y.tick);
  if (!tempos.length || tempos[0].tick > 0) tempos.unshift({ tick: 0, us: 500000 });
  // tick → segundos pelo mapa de andamento
  const segs = []; let sec = 0;
  tempos.forEach((tp, i) => { if (i) sec += ((tp.tick - tempos[i - 1].tick) * tempos[i - 1].us) / ppq / 1e6; segs.push({ tick: tp.tick, sec, us: tp.us }); });
  const toSec = (tick) => { let s = segs[0]; for (const x of segs) { if (x.tick <= tick) s = x; else break; } return s.sec + ((tick - s.tick) * s.us) / ppq / 1e6; };
  let dur = 0;
  const tracks = raw.map((tr) => {
    const open = new Map(); const notes = [];
    for (const e of tr.ev) {
      const key = e.ch * 128 + e.m;
      if (e.on) { if (!open.has(key)) open.set(key, []); open.get(key).push(e); }
      else { const q = open.get(key); const s = q && q.shift(); if (s) { const t = toSec(s.tick); const d = Math.max(0.02, toSec(e.tick) - t); notes.push({ t, d, m: e.m, v: s.v, ch: e.ch }); dur = Math.max(dur, t + d); } }
    }
    // notas sem "desligar": duram um pouquinho
    for (const q of open.values()) for (const s of q) { const t = toSec(s.tick); notes.push({ t, d: 0.2, m: s.m, v: s.v, ch: s.ch }); dur = Math.max(dur, t + 0.2); }
    notes.sort((x, y) => x.t - y.t || x.m - y.m);
    return { name: tr.name, notes, programs: tr.programs };
  });
  return { format, ppq, bpm: Math.round((60e6 / tempos[0].us) * 100) / 100, tempos, tracks, dur };
}

// MIDI → fase dos jogos de ritmo (o mesmo "arranjo" que o pacote gera pras músicas dele):
// bateria do canal 10 vira as pistas do Palco/bateria, a faixa de melodia vira as notas da guitarra, do teclado,
// do Piano Tiles, do Beatstar e das Setinhas; baixo e acordes tocam no fundo. Puro, testado em tests/midi.test.mjs.

/** Bateria General MIDI → som e pista do pacote (0 bumbo, 1 caixa, 2 chimbal/pratos, 3 tons). */
const GM_DRUM = {
  35: 'kick', 36: 'kick', 37: 'snare', 38: 'snare', 39: 'snare', 40: 'snare',
  42: 'hhc', 44: 'hhc', 46: 'hho', 49: 'crash', 52: 'crash', 55: 'crash', 57: 'crash', 51: 'ride', 53: 'ride', 59: 'ride',
  48: 'tom1', 50: 'tom1', 45: 'tom2', 47: 'tom2', 41: 'floor', 43: 'floor',
};
const LANE = { kick: 0, snare: 1, hhc: 2, hho: 2, ride: 2, crash: 2, tom1: 3, tom2: 3, floor: 3 };
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
// perfis de Krumhansl pra achar o tom
const KMAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KMIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

/** Andamento que mais dura no arquivo (o primeiro às vezes é só um "120" padrão antes do de verdade). */
function mainBpm(midi) {
  const t = midi.tempos; if (!t.length) return 120;
  // tempo de cada trecho em segundos (o último vai até o fim da música)
  let sec = 0; const spans = t.map((x, i) => { const start = sec; if (i + 1 < t.length) sec += ((t[i + 1].tick - x.tick) * x.us) / midi.ppq / 1e6; return { us: x.us, start }; });
  spans.forEach((x, i) => { x.len = (i + 1 < spans.length ? spans[i + 1].start : Math.max(midi.dur, x.start)) - x.start; });
  const best = spans.reduce((a, b2) => (b2.len > a.len ? b2 : a));
  return Math.round((60e6 / best.us) * 10) / 10;
}

/** Tom (root como classe 0–11 e menor/maior) pelos pesos de duração das notas. */
function findKey(notes) {
  const w = Array(12).fill(0); notes.forEach((n) => { w[n.m % 12] += Math.min(n.d, 2); });
  const corr = (prof, r) => { const xs = prof.map((_, i) => w[(i + r) % 12]); const mx = xs.reduce((a, b) => a + b, 0) / 12, mp = prof.reduce((a, b) => a + b, 0) / 12;
    let n = 0, dx = 0, dp = 0; xs.forEach((x, i) => { n += (x - mx) * (prof[i] - mp); dx += (x - mx) ** 2; dp += (prof[i] - mp) ** 2; }); return dx && dp ? n / Math.sqrt(dx * dp) : 0; };
  let best = { root: 0, minor: false, c: -2 };
  for (let r = 0; r < 12; r++) { const a = corr(KMAJ, r), b2 = corr(KMIN, r); if (a > best.c) best = { root: r, minor: false, c: a }; if (b2 > best.c) best = { root: r, minor: true, c: b2 }; }
  return best;
}

/** Faixa de melodia: a mais "cantável" (monofônica, no meio do teclado, com nome de voz/melodia ganha bônus). */
function pickMelody(midi) {
  let best = null;
  midi.tracks.forEach((tr, i) => {
    const ns = tr.notes.filter((n) => n.ch !== 9); if (ns.length < 8) return;
    const avg = ns.reduce((s, n) => s + n.m, 0) / ns.length; if (avg < 50) return; // baixo
    let poly = 0; for (let k = 1; k < ns.length; k++) if (Math.abs(ns[k].t - ns[k - 1].t) < 0.03) poly++;
    const mono = 1 - poly / ns.length;
    const named = /voc|voz|vox|melod|lead|sing|canto|main/i.test(tr.name) ? 1.6 : 1;
    const score = Math.min(ns.length, 600) * (0.3 + mono) * (avg >= 55 && avg <= 84 ? 1 : 0.6) * named;
    if (!best || score > best.score) best = { i, score };
  });
  return best ? best.i : -1;
}

/** Uma nota por vez (a mais aguda quando batem juntas) e sem sobrepor a próxima. */
function skyline(notes) {
  const out = [];
  for (const n of notes) {
    const last = out[out.length - 1];
    if (last && Math.abs(n.t - last.t) < 0.03) { if (n.m > last.m) out[out.length - 1] = { ...n }; continue; }
    if (last && last.t + last.d > n.t) last.d = Math.max(0.05, n.t - last.t);
    out.push({ ...n });
  }
  return out;
}

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

/**
 * Monta a fase. Devolve { song, report } ou lança erro se não der pra jogar (sem bateria e sem melodia).
 * song = { id, style: 'imp', name, bpm, root, minor, seed, imported: true, arr: { st, mel, drums, ev, chords, dur, bars, lead } }.
 */
function toChart(midi, name = 'MIDI') {
  const bpm = Math.max(40, Math.min(240, mainBpm(midi)));
  const st = 60 / bpm / 4, barLen = 16 * st, lead = 1;
  const all = midi.tracks.flatMap((tr) => tr.notes);
  const drumsRaw = all.filter((n) => n.ch === 9 && GM_DRUM[n.m]);
  const mi = pickMelody(midi);
  const melRaw = mi >= 0 ? skyline(midi.tracks[mi].notes.filter((n) => n.ch !== 9)) : [];
  if (!drumsRaw.length && melRaw.length < 8) throw new Error('sem bateria (canal 10) e sem melodia');
  const pitched = all.filter((n) => n.ch !== 9);
  const key = findKey(pitched.length ? pitched : melRaw);
  // alinha: o compasso da primeira nota começa depois de 1 compasso de contagem
  const first = Math.min(...[...drumsRaw, ...melRaw, ...pitched].map((n) => n.t));
  const shift = lead * barLen - Math.floor(first / barLen + 1e-6) * barLen;
  const at = (t) => t + shift;
  const barOf = (t) => Math.floor((t + 1e-6) / barLen) - lead;
  const stepOf = (t) => Math.round(((t + 1e-6) % barLen) / st) % 16;
  const scale = key.minor ? MIN : MAJ; const root = 48 + key.root;
  const idxOf = (m) => { const rel = m - (root + 12); const oct = Math.floor(rel / 12); const pc = ((rel % 12) + 12) % 12;
    let bi = 0, bd = 99; scale.forEach((s, i) => { const d = Math.abs(s - pc); if (d < bd) { bd = d; bi = i; } }); return oct * 7 + bi; };
  const drums = drumsRaw.map((n) => { const snd = GM_DRUM[n.m]; const t = at(n.t); return { t, lane: LANE[snd], snd, v: Math.max(0.3, n.v / 127), bar: barOf(t), kind: 'verso' }; });
  // tira duplicata de pista no mesmo instante (ex.: duas caixas juntas)
  const seen = new Set(); const drumsU = drums.filter((d) => { const k = `${d.snd}|${Math.round(d.t * 200)}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const mel = melRaw.map((n) => { const t = at(n.t); const ds = Math.max(1, Math.min(16, Math.round(n.d / st))); return { t, m: n.m, idx: idxOf(n.m), d: n.d, ds, bar: barOf(t), step: stepOf(t), kind: 'verso' }; });
  // fundo: baixo e o resto das notas (acordes agrupados) — limite pra não pesar no celular
  const ev = [];
  const others = midi.tracks.flatMap((tr, i) => (i === mi ? [] : tr.notes.filter((n) => n.ch !== 9)));
  const bassNotes = others.filter((n) => n.m < 52); const restNotes = others.filter((n) => n.m >= 52);
  bassNotes.slice(0, 3000).forEach((n) => ev.push({ t: at(n.t), k: 'bass', m: n.m, d: Math.min(n.d, 2) }));
  const groups = []; restNotes.slice(0, 6000).forEach((n) => { const g = groups[groups.length - 1]; if (g && Math.abs(g.t - n.t) < 0.03) { if (g.ms.length < 5 && !g.ms.includes(n.m)) g.ms.push(n.m); g.d = Math.max(g.d, n.d); } else groups.push({ t: n.t, ms: [n.m], d: n.d }); });
  groups.sort((a, b2) => a.t - b2.t).slice(0, 2500).forEach((g) => ev.push({ t: at(g.t), k: 'chord', ms: g.ms, d: Math.min(g.d, 3), sty: 'pop' }));
  ev.sort((a, b2) => a.t - b2.t);
  const pre = []; for (let s = 0; s < 4; s++) pre.push({ t: s * 4 * st, k: 'click', v: s ? 0.6 : 1 });
  const end = Math.max(...[...drumsU, ...mel].map((n) => n.t + (n.d || 0.1)), ...ev.map((e) => e.t + (e.d || 0.1)));
  const bars = Math.max(1, Math.ceil(end / barLen) - lead);
  mel.sort((a, b2) => a.t - b2.t); drumsU.sort((a, b2) => a.t - b2.t);
  const song = {
    id: `imp-${hash(`${name}|${midi.tracks.length}|${all.length}|${Math.round(midi.dur)}`)}`, style: 'imp', name, bpm: Math.round(bpm), root, minor: key.minor, seed: 0, imported: true,
    arr: { st, mel, drums: drumsU, ev: pre.concat(ev), chords: [], dur: end + 1.5, bars, lead },
  };
  return { song, report: { drums: drumsU.length, melody: mel.length, bpm: Math.round(bpm), seconds: Math.round(end - lead * barLen), melodyTrack: mi >= 0 ? midi.tracks[mi].name || `faixa ${mi + 1}` : '' } };
}

/** Nome bonito a partir do arquivo ("01 - Artista - Música_drums.mid" → "Artista - Música"). */
const nameFromFile = (file) => String(file).split('/').pop().replace(/\.(mid|midi|kar)$/i, '').replace(/^\d+\s*[-_.]\s*/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim() || 'MIDI';

return { readZip: readZip, parseMidi: parseMidi, toChart: toChart, nameFromFile: nameFromFile };
})();
var readZip=BMR_MIDI.readZip,parseMidi=BMR_MIDI.parseMidi,toChart=BMR_MIDI.toChart,nameFromFile=BMR_MIDI.nameFromFile;
/* ===== fim MIDI ===== */
/* patch Beaterista v1.1: importar MIDI dentro do pacote. Guarda no IndexedDB do navegador, separado por storageKey.
   opts.midiImport:false desliga (o site guarda do jeito dele e passa as músicas por opts.songs / setSongs). */
var MEXT=[],MLOCAL=[],MDB=null;
function midiOn(){return OPTS.midiImport!==false}
function mergeImp(){var seen={};IMP=MEXT.concat(MLOCAL).filter(function(x){if(seen[x.id]) return false;seen[x.id]=1;return true}).sort(function(a,b){return String(a.name).localeCompare(String(b.name),'pt-BR')});if(ROOT&&MODE==='rz'&&RZ.phase==='menu') rzRe()}
function mdb(){if(MDB) return MDB;MDB=new Promise(function(ok,no){if(!global.indexedDB) return no(new Error('sem IndexedDB'));var r=indexedDB.open('bmr-midi',1);r.onupgradeneeded=function(){r.result.createObjectStore('songs',{keyPath:'id'}).createIndex('site','site')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}});return MDB}
function mreq(r){return new Promise(function(ok,no){r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}})}
function mstore(mode){return mdb().then(function(db){return db.transaction('songs',mode).objectStore('songs')})}
function mLoad(){if(!midiOn()){MLOCAL=[];return Promise.resolve()}return mstore('readonly').then(function(st){return mreq(st.index('site').getAll(SKEY))}).then(function(rows){MLOCAL=rows.map(function(r){try{var c=toChart(parseMidi(new Uint8Array(r.bytes)),r.name).song;c.id=r.id;c.name=r.name;c.local=1;c.hid=1;c.folder=r.folder||'';return c}catch(e){return null}}).filter(Boolean);mergeImp()}).catch(function(){})}
function mImport(files){var items=[],ok=[],bad=[];
  return Array.prototype.reduce.call(files,function(p,f){return p.then(function(){
    if(/\.zip$/i.test(f.name)) return f.arrayBuffer().then(readZip).then(function(es){es.forEach(function(e){if(/\.(mid|midi|kar)$/i.test(e.name)&&!/(^|\/)(__MACOSX|\.)/.test(e.name)){var pp=e.name.split('/');items.push({name:e.name,read:e.read,folder:pp.length>1?pp[pp.length-2]:''})}})});
    if(/\.(mid|midi|kar)$/i.test(f.name)) items.push({name:f.name,read:function(){return f.arrayBuffer().then(function(b){return new Uint8Array(b)})}})})},Promise.resolve())
  .then(function(){return items.reduce(function(p,it){return p.then(function(){var name=nameFromFile(it.name);return it.read().then(function(bytes){if(bytes.length>2097152) throw new Error('arquivo grande demais');var r=toChart(parseMidi(bytes),name);
      return mstore('readwrite').then(function(st){return mreq(st.put({id:SKEY+'|'+r.song.id,site:SKEY,name:name,file:it.name.split('/').pop(),bytes:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),folder:it.folder||'',added:Date.now()}))}).then(function(){if(it.folder) pkAddFolderName(it.folder);ok.push(Object.assign({name:name},r.report))})}).catch(function(e){bad.push({name:name,why:e.message||'não consegui ler'})})})},Promise.resolve())})
  .then(function(){return mLoad()}).then(function(){var nd=ok.filter(function(x){return !x.drums}).length;toast(ok.length?ok.length+' música(s) em Importados ✓'+(nd?' · '+nd+' sem bateria':'')+(bad.length?' · '+bad.length+' não deu':''):'nenhum MIDI deu certo'+(bad.length?': '+bad[0].why:''));if(OPTS.onImport) try{OPTS.onImport({ok:ok,bad:bad})}catch(e){}return {ok:ok,bad:bad}})}
function mPick(){var i=document.createElement('input');i.type='file';i.multiple=true;i.accept='.mid,.midi,.kar,.zip,audio/midi,audio/x-midi,application/zip';i.style.display='none';i.className='rz-midi-input';(ROOT||document.body).appendChild(i);i.addEventListener('change',function(){var fs=Array.prototype.slice.call(i.files);i.remove();if(fs.length){toast('lendo os MIDIs…');mImport(fs)}});i.click()}
function mDel(id){if(!global.confirm('Apagar esta música importada?')) return;mstore('readwrite').then(function(st){return mreq(st.delete(id))}).then(mLoad).catch(function(){})}
/* ---- ATUALIZAÇÃO: pastas, renomear e ranking no modo local ----
   Quando o site NÃO passa os próprios callbacks (onRename, onMove, onAddFolder... hallTop/hallAdd), o pacote guarda tudo sozinho:
   músicas importadas no IndexedDB (campo folder/name) e a lista de pastas e o ranking no localStorage do mesmo storageKey. */
function pkModal(title,build){var back=document.createElement('div');back.className='bmr-modal';var box=document.createElement('div');box.className='bmr-sheet';box.setAttribute('role','dialog');box.setAttribute('aria-label',title);
  var hd=document.createElement('h3');hd.textContent=title;box.appendChild(hd);
  var onk=function(e){if(e.key==='Escape') close()};var close=function(){if(back.parentNode) back.parentNode.removeChild(back);document.removeEventListener('keydown',onk)};
  document.addEventListener('keydown',onk);back.addEventListener('click',function(e){if(e.target===back) close()});box.appendChild(build(close));back.appendChild(box);document.body.appendChild(back);return close}
function pkBtn(label,cls,fn){var b=document.createElement('button');b.type='button';b.className='btn '+(cls||'');b.textContent=label;b.addEventListener('click',fn);return b}
function pkAsk(title,placeholder,initial,okLabel){return new Promise(function(res){var done=false;var fin=function(v){if(!done){done=true;res(v)}};
  pkModal(title,function(close){var wrap=document.createElement('div');var inp=document.createElement('input');inp.type='text';inp.className='field';inp.maxLength=60;inp.placeholder=placeholder;inp.value=initial||'';
    var go=function(){var v=inp.value.replace(/\s+/g,' ').trim();if(!v) return;fin(v);close()};inp.addEventListener('keydown',function(e){if(e.key==='Enter') go()});setTimeout(function(){inp.focus();inp.select()},50);
    var row=document.createElement('div');row.className='bmr-mrow';row.appendChild(pkBtn('Cancelar','btn-ghost',function(){fin(null);close()}));row.appendChild(pkBtn(okLabel||'Salvar','btn-red',go));wrap.appendChild(inp);wrap.appendChild(row);return wrap});})}
function pkSure(title,text,okLabel){return new Promise(function(res){var d=false;var fin=function(v){if(!d){d=true;res(v)}};
  pkModal(title,function(close){var w=document.createElement('div');var p=document.createElement('p');p.textContent=text;w.appendChild(p);var row=document.createElement('div');row.className='bmr-mrow';
    row.appendChild(pkBtn('Cancelar','btn-ghost',function(){fin(false);close()}));row.appendChild(pkBtn(okLabel||'Confirmar','btn-red',function(){fin(true);close()}));w.appendChild(row);return w})})}
function pkFolders(){var R=ensureRitmo(),set={};(R.folders||[]).forEach(function(f){set[f]=1});IMP.forEach(function(x){if(x.folder) set[x.folder]=1});return Object.keys(set).sort(function(a,b){return a.localeCompare(b,'pt-BR')})}
function pkAddFolderName(n){var R=ensureRitmo();R.folders=R.folders||[];if(R.folders.indexOf(n)<0){R.folders.push(n);save()}}
function pkAddFolder(){return pkAsk('Nova pasta','nome da pasta','','Criar').then(function(n){if(!n) return null;var ex=pkFolders().filter(function(f){return f.toLowerCase()===n.toLowerCase()})[0];if(ex){toast('essa pasta já existe');return ex}pkAddFolderName(n);toast('pasta criada ✓');rzRe();return n})}
function pkPickFolder(title,cur){return new Promise(function(res){var d=false;var fin=function(v){if(!d){d=true;res(v)}};
  pkModal(title,function(close){var w=document.createElement('div');w.className='bmr-mlist';
    var opt=function(l,f){w.appendChild(pkBtn(l,f===cur?'':'btn-ghost',function(){fin(f);close()}))};opt('sem pasta','');pkFolders().forEach(function(f){opt('📁 '+f,f)});
    w.appendChild(pkBtn('+ nova pasta','btn-ghost',function(){close();pkAddFolder().then(fin)}));return w})})}
function pkUpdate(id,patch){return mstore('readwrite').then(function(st){return mreq(st.get(id)).then(function(r){if(!r) return;Object.assign(r,patch);return mreq(st.put(r))})})}
function pkFind(id){return IMP.filter(function(x){return x.id===id})[0]}
function pkRename(id){var sg=pkFind(id);if(!sg) return;pkAsk('Renomear música','novo nome',sg.name,'Salvar').then(function(n){if(n&&n!==sg.name) pkUpdate(id,{name:n}).then(mLoad).then(function(){toast('renomeada ✓')})})}
function pkMove(id){var sg=pkFind(id);if(!sg) return;pkPickFolder('Pasta de "'+sg.name+'"',sg.folder||'').then(function(f){if(f===null||f===undefined) return;pkUpdate(id,{folder:f}).then(mLoad).then(function(){toast(f?'na pasta '+f+' ✓':'sem pasta ✓')})})}
function pkEach(ids,patch){return ids.reduce(function(p,id){return p.then(function(){return pkUpdate(id,patch)})},Promise.resolve())}
function pkMoveMany(ids,done){pkPickFolder('Mover '+ids.length+' música(s) pra…','').then(function(f){if(f===null||f===undefined) return;toast('movendo '+ids.length+'…');pkEach(ids,{folder:f}).then(mLoad).then(function(){toast(ids.length+' música(s) '+(f?'na pasta '+f:'sem pasta')+' ✓');done(true)})})}
function pkRenameFolder(old,done){pkAsk('Renomear pasta','novo nome da pasta',old,'Salvar').then(function(n){if(!n||n===old) return;
  if(pkFolders().some(function(f){return f!==old&&f.toLowerCase()===n.toLowerCase()})){toast('já existe a pasta '+n);return}
  var R=ensureRitmo();R.folders=(R.folders||[]).filter(function(f){return f!==old});R.folders.push(n);save();
  pkEach(IMP.filter(function(x){return x.folder===old&&x.local}).map(function(x){return x.id}),{folder:n}).then(mLoad).then(function(){toast('pasta renomeada ✓');done(n)})})}
function pkDelFolder(name,done){var ids=IMP.filter(function(x){return x.folder===name&&x.local}).map(function(x){return x.id});
  pkSure('Apagar a pasta "'+name+'"?',ids.length?'as '+ids.length+' música(s) dentro dela continuam, só ficam sem pasta.':'a pasta está vazia.','Apagar pasta').then(function(ok){if(!ok) return;
    var R=ensureRitmo();R.folders=(R.folders||[]).filter(function(f){return f!==name});save();pkEach(ids,{folder:''}).then(mLoad).then(function(){toast('pasta apagada ✓');done(true)})})}
function pkHallTop(k){var R=ensureRitmo();return (R.hall&&R.hall[k])||[]}
function pkHallAdd(k,e){var R=ensureRitmo();R.hall=R.hall||{};R.hall[k]=(R.hall[k]||[]).concat([e]).sort(function(a,b){return b.score-a.score}).slice(0,10);save()}
function pkLocalInit(){var O=OPTS,local=O.midiImport!==false;
  if(!O.hallTop&&!O.hallAdd){O.hallTop=pkHallTop;O.hallAdd=pkHallAdd}
  if(local&&!O.onAddFolder){O.folders=pkFolders;O.onRename=pkRename;O.onMove=pkMove;O.onMoveMany=pkMoveMany;O.onAddFolder=pkAddFolder;O.onRenameFolder=pkRenameFolder;O.onDelFolder=pkDelFolder}}
function bindRoot(){ROOT.addEventListener('click',function(ev){var b=ev.target.closest('[data-bmr="back"]');if(b){showRZ()}})}
function setPlaying(){if(ROOT) ROOT.classList.toggle('bmr-playing',MODE==='rz'&&(RZ.phase==='play'||RZ.phase==='pause'||RZ.phase==='pre'))}
function mount(el,opts){if(typeof el==='string') el=document.querySelector(el);if(!el) throw new Error('BeaterRhythm.mount: elemento não encontrado');
  if(ACTIVE) unmount();OPTS=Object.assign({},opts||{});MISSION=OPTS.mission&&typeof OPTS.mission==='object'?OPTS.mission:null;MDONE=false;MSNAP=null;if(MISSION) MSNAP={game:RZ.game,keys:RZ.keys,maxLen:RZ.maxLen,diff:RZ.diff,style:RZ.style,tier:RZ.tier,mode:RZ.mode,acc:RZ.acc,howFrom:RZ.howFrom};pkLocalInit();if(OPTS.storageKey) SKEY=OPTS.storageKey;load();ROOT=el;ROOT.classList.add('bmr');ROOT.innerHTML='<div class="bmr-stage"></div>';if(!ROOT._bmr){ROOT._bmr=1;bindRoot()}
  ACTIVE=true;MODE='rz';rzApplyTheme();rsBuiltin(!!OPTS.builtin);(function(){var im=RS_STYLES.filter(function(x){return x[0]==='imp'})[0];if(im) im[1]=OPTS.impLabel||'Importados'})();RZ.style='rock';RZ.game='beat';RZ.mode='ritmo';var R=ensureRitmo();if(R.kn) Object.assign(RZ.kn,R.kn);if(R.opts&&!MISSION){if(R.opts.mode==='melodia'||R.opts.mode==='ritmo') RZ.mode=R.opts.mode;if([3,4,5].indexOf(R.opts.keys)>=0) RZ.keys=R.opts.keys;RZ.maxLen=60;if(R.opts.game==='beat'||R.opts.game==='tiles') RZ.game=R.opts.game;if(R.opts.tier>=0&&R.opts.tier<=9) RZ.tier=R.opts.tier;if(RZ_WIN[R.opts.diff]) RZ.diff=R.opts.diff;if(R.opts.style&&RS_STYLES.some(function(x){return x[0]===R.opts.style})) RZ.style=R.opts.style}if(OPTS.gate&&!OPTS.gate.ok()&&RZ.game==='beat') RZ.game='tiles';
  RZ.phase='menu';
  /* patch Beaterista */ MEXT=(OPTS.songs||[]).filter(function(x){return x&&x.arr&&x.arr.mel&&x.arr.drums});MLOCAL=[];IMP=MEXT.slice();mLoad();if(OPTS.style&&RS_STYLES.some(function(x){return x[0]===OPTS.style})) RZ.style=OPTS.style;
  if(MISSION){RZ.game=MISSION.game==='tiles'?'tiles':MISSION.game==='setas'?'setas':'beat';RZ.mode='ritmo';RZ.keys=[3,4,5].indexOf(MISSION.keys)>=0?MISSION.keys:4;RZ.maxLen=60;RZ.diff=RZ_WIN[MISSION.diff]?MISSION.diff:'medio';RZ.acc=null;RZ.style=(MISSION.songs&&MISSION.songs[0]?MISSION.songs[0][0]:'rock');RZ.tier=(MISSION.songs&&MISSION.songs[0]?MISSION.songs[0][1]:0);rzRe()}
  else if(OPTS.game==='figuras') showFiguras();else{if(OPTS.game&&RZ_GAMES.some(function(g){return g[0]===OPTS.game})) RZ.game=OPTS.game;rzRe()}
  /* patch Beaterista (duelo): partida combinada entre 2 celulares: mesma música, mesmo andamento (%), mesmos ajustes. Começa sozinha (o áudio já foi liberado num toque) */
  if(MISSION&&MISSION.duel){var DU=MISSION.duel;RZ.tempoPct=Math.max(50,Math.min(150,+DU.pct||100));var DS=DU.songId?MEXT.filter(function(x){return x.id===DU.songId})[0]:rsSong(DU.style,DU.tier|0);if(DS){RZ.song=DS;rzStart(DS)}}}
function refresh(){if(ROOT&&(RZ.phase==='menu'||RZ.phase==='end')) rzRe()}
function unmount(){if(!ROOT) return;clearInterval(RZ.lockT);RZ.lockT=0;try{rzPreviewStop()}catch(e){}try{rzStop(true)}catch(e){}clearTimeout(RZ.calT);RZ.cal=null;clearTimeout(RZ.qt);clearTimeout(toast._t);if(saveT){save()}RZ.press.clear();RZ.held.clear();if(AE.ctx){try{AE.hush()}catch(e){}}ACTIVE=false;ROOT.classList.remove('bmr','bmr-playing');ROOT.innerHTML='';ROOT=null;if(MSNAP){Object.assign(RZ,MSNAP);MSNAP=null}MISSION=null}
global.BeaterRhythm={_AE:AE,mount:mount,unmount:unmount,setSongs:setSongs,refresh:refresh,version:'1.4',fase:function(){return RZ.phase},unlock:function(){try{AE.unlock()}catch(e){}},_kits:function(){return RZ_KITS},_forceSpecial:function(){const s0=rzTime(),dur=3*16*RZ.A.st;RZ.sp={from:s0,until:s0+dur,dur:dur}},_special:function(){AE.get();RZ.stats={pp:0,perfect:0,good:0,great:0,miss:0,stray:0,combo:0,maxCombo:0,score:0,hold:0,specials:0};RZ.sp=null;RZ.phase='play';RZ.t0=AE.ctx.currentTime-5;
  const star=RZ.chart.find(n=>n.star),plain=RZ.chart.find(n=>!n.star&&!n.res);const before=RZ.stats.score;rzJudge(plain,'perfect');const normal=RZ.stats.score-before;
  rzJudge(star,'perfect');const on=rzSpOn(),mult=rzMult();const b2=RZ.stats.score;const p2=RZ.chart.filter(n=>!n.star&&!n.res)[0];rzJudge(p2,'perfect');const doubled=RZ.stats.score-b2;
  RZ.t0=AE.ctx.currentTime-5-RZ.sp.dur-1;const off=rzSpOn();RZ.phase='menu';return {on:on,mult:mult,normal:normal,doubled:doubled,off:off,specials:RZ.stats.specials}},_chart:function(){return {chart:RZ.chart,A:RZ.A}},_time:function(){return RZ.phase==='play'?rzTime():null},_keys:function(){return RZ_KEYS()},_names:function(){var o={};Object.keys(RK_STY).forEach(function(k){o[k]={n:RK_STY[k].S.map(function(x){return x.n}),t:RK_STY[k].tiers,vb:RK_STY[k].sec.verso}});return o},
  _render:async function(style,i,secs,lead,opt){opt=opt||{};if(opt.gtr) RK_SND.gtr=opt.gtr;if(opt.kit) RK_SND.kit=opt.kit;if(opt.ride) RK_SND.ride=opt.ride;const fr=opt.from||0;const S=rsSong(style,i);if(opt.lead) S.lead=opt.lead;if(opt.lv) S.lv=+opt.lv;if(opt.l2) S.lead2=opt.l2.split('+').map(x=>{const a=x.split('@');return {k:a[0],off:a[1],v:+a[2]}});if(opt.kit) S.kit=opt.kit;RK_OVR.ci=opt.ci||null;RK_OVR.bt=opt.bt||null;const A=rsArrange(S,false,fr+secs+4);const sr=44100;const oc=new OfflineAudioContext(2,Math.ceil((secs+2)*sr),sr);AE.ctx=oc;AE.build();RZ.song=S;RZ.game='beat';RZ.inst='piano';
  const mu={};const W=t=>t>=fr&&t<fr+secs;A.ev.forEach(e=>{if(W(e.t)&&e.k!=='click') rzPlayEv(e,e.t-fr,mu)});A.drums.forEach(d=>{if(W(d.t)) AE.drum(d.snd,d.t-fr,d.v)});
  A.mel.forEach(n=>{if(W(n.t)) rzPlayEv({k:'lead',m:n.m,d:n.d},n.t-fr,mu)});
  const b=await oc.startRendering();AE.ctx=null;AE.master=null;RK_SND.lead='flauta';RK_SND.gtr='distorcida';RK_SND.kit='rock';RK_SND.ride='ride';RK_OVR.ci=null;RK_OVR.bt=null;return {L:Array.from(b.getChannelData(0)),R:Array.from(b.getChannelData(1)),bars:A.bars,dur:A.dur}},
  _cfg:function(o){Object.assign(RZ,o)},_hd:function(){return {cortados:RZ._cortados||0,sons:(AE.ctx&&AE.ctx._rzN&&AE.ctx._rzN.live)||0,tr:RZ.tr,stats:RZ.stats,chart:RZ.chart,A:RZ.A,phase:RZ.phase,time:rzTime,hit:rzHit,hero:ensureHero()}},_auto:function(v){RZ.auto=v!==false},_build:function(style,i,game,maxLen){RZ.style=style;RZ.game=game;if(maxLen!=null) RZ.maxLen=maxLen;RZ.song=rsSong(style,i);rzBuild();return {chart:RZ.chart,A:RZ.A}},importMidi:function(files){return mImport(files)},games:['hero','tiles','beat','setas','figuras']};
})(typeof window!=='undefined'?window:this);
