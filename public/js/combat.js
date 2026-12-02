/* Som, tracers, dano/derrubado/execução, tiro, pose e física comum */
let AC=null,MG=null,NB=null;
function audio(){if(AC)return AC;try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=CFG.vol;MG.connect(AC.destination);const n=AC.sampleRate*.6|0;NB=AC.createBuffer(1,n,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}catch(e){AC=null}return AC}
function aout(pan){if(pan&&AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(MG);return p}return MG}
function tick(fr,d,v,ty){try{if(!audio())return;const o=AC.createOscillator(),g=AC.createGain();o.type=ty||'square';o.frequency.value=fr;g.gain.value=v*CFG.sfx;o.connect(g);g.connect(MG);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.start();o.stop(AC.currentTime+d)}catch(e){}}
/* camadas de som: ruído filtrado (nz) e pancada grave com queda de frequência (th) */
function nz(t,o,dur,f,q,vol,ty,f2){const n=AC.createBufferSource();n.buffer=NB;n.loop=true;n.playbackRate.value=.8+Math.random()*.4;const fl=AC.createBiquadFilter();fl.type=ty||'bandpass';fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;
 const g=AC.createGain();g.gain.setValueAtTime(Math.max(vol,.0002),t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(fl);fl.connect(g);g.connect(o);n.start(t,Math.random()*.4);n.stop(t+dur+.05)}
function th(t,o,f0,f1,dur,vol,ty){const so=AC.createOscillator(),sg=AC.createGain();so.type=ty||'sine';so.frequency.setValueAtTime(f0,t);so.frequency.exponentialRampToValueAtTime(f1,t+dur);sg.gain.setValueAtTime(Math.max(vol,.0002),t);sg.gain.exponentialRampToValueAtTime(.0001,t+dur);so.connect(sg);sg.connect(o);so.start(t);so.stop(t+dur+.05)}
const sfx=(fn,v,pan)=>{try{if(!audio()||!(v>0)||CFG.sfx<=0)return;fn(AC.currentTime,aout(pan),v*CFG.sfx)}catch(e){}};
const s3=(x,z)=>{const d=Math.hypot(x-P.x,z-P.z);return[clamp(1-d/45,.06,1),((x-P.x)*Math.cos(P.yaw)-(z-P.z)*Math.sin(P.yaw))/(d||1)]}; // volume e pan de um som no mapa
/* tiros: fuzil (estalo + corpo), escopeta (estrondo grave + bombeada), pistola (estalo seco) */
function shotSnd(w,v,pan,own){sfx((t,o,a)=>{
 if(w==1){nz(t,o,.45,800,.5,a,'lowpass');nz(t,o,.1,2300,.8,a*.55);th(t,o,125,30,.4,a);if(own)[.36,.5].forEach((d,i)=>{nz(t+d,o,.06,i?1500:900,2.5,a*.35);th(t+d,o,i?320:210,i?160:100,.05,a*.12,'square')})}
 else if(w==2){nz(t,o,.07,2700,.9,a*.75);nz(t,o,.17,950,.7,a*.4,'lowpass');th(t,o,200,55,.15,a*.65)}
 else{nz(t,o,.06,1900,.9,a*.6);nz(t,o,.14,700,.7,a*.38,'lowpass');th(t,o,155,42,.17,a*.62)}},v,pan)}
const SND={
 slam:(v,pn)=>sfx((t,o,a)=>{nz(t,o,.15,420,.8,a*.8,'lowpass');th(t,o,100,36,.17,a*.75);nz(t,o,.06,2400,1.4,a*.14)},v,pn), // bater na cobertura
 step:(v,pn)=>sfx((t,o,a)=>{th(t,o,85,45,.08,a*.4);nz(t,o,.045,3200,1.2,a*.07,'highpass')},v,pn), // passo pesado da corrida
 magOut:()=>sfx((t,o,a)=>{th(t,o,950,480,.04,a*.1,'square');nz(t,o,.05,1800,3,a*.18)},1),
 magIn:()=>sfx((t,o,a)=>{th(t,o,620,300,.05,a*.14,'square');nz(t,o,.07,1250,3,a*.24)},1),
 bolt:()=>sfx((t,o,a)=>{nz(t,o,.05,2600,4,a*.22);nz(t+.07,o,.05,1600,4,a*.25)},1),
 ar:k=>sfx((t,o,a)=>{if(k==2){th(t,o,1320,1320,.16,a*.16);th(t+.07,o,1980,1980,.24,a*.14)}else if(k==1)th(t,o,1100,1100,.14,a*.15);else{th(t,o,110,70,.26,a*.22,'square');nz(t,o,.12,500,2,a*.22)}},1), // recarga ativa: perfeita / boa / travou
 head:()=>sfx((t,o,a)=>{th(t,o,2700,2200,.08,a*.13);nz(t,o,.04,5200,3,a*.1)},1), // headshot
 swing:(v,pn)=>sfx((t,o,a)=>nz(t,o,.22,1800,1.6,a*.35,'bandpass',300),v,pn), // golpe no ar
 hit:(v,pn)=>sfx((t,o,a)=>{th(t,o,150,50,.15,a*.7);nz(t,o,.1,700,1,a*.55,'lowpass')},v,pn), // golpe acertou
 bounce:(v,pn)=>sfx((t,o,a)=>{th(t,o,1750,1250,.05,a*.13);nz(t,o,.03,3200,4,a*.1)},v,pn), // granada quicando
 pin:()=>sfx((t,o,a)=>{th(t,o,2400,2000,.05,a*.08);nz(t+.05,o,.05,2600,4,a*.1)},1),
 boom:(v,pn)=>sfx((t,o,a)=>{nz(t,o,1.2,520,.5,a*1.1,'lowpass');nz(t,o,.3,1900,.7,a*.5);th(t,o,95,22,1,a*1.15)},v,pn), // explosão
 heart:()=>sfx((t,o,a)=>{th(t,o,62,40,.12,a*.5);th(t+.17,o,58,38,.12,a*.36)},1)}; // vida baixa
const TM={};const TG=new T.CylinderGeometry(1,1,1,5),UP=new T.Vector3(0,1,0);
function tracer(a,b,c,r){const d=b.clone().sub(a),L=d.length();if(L<.3)return;d.normalize();const e=Math.min(L,14),m=new T.Mesh(TG,TM[c]||(TM[c]=new T.MeshBasicMaterial({color:c})));m.position.copy(a).addScaledVector(d,e/2);m.quaternion.setFromUnitVectors(UP,d);m.scale.set(r,e,r);m.r=r;m.life=.07;sc.add(m);tr.push(m)}
const SPM=new T.MeshBasicMaterial({color:0xffb050});
function spark(p,n){for(let i=0;i<n;i++){const m=new T.Mesh(GG,SPM);m.scale.setScalar(.35);m.position.copy(p);m.v=new T.Vector3((R()-.5)*5,R()*4,(R()-.5)*5);m.life=.35;sc.add(m);gibs.push(m)}}
const GG=new T.BoxGeometry(.18,.18,.18),GM=[new T.MeshBasicMaterial({color:0x9a0f0f}),new T.MeshBasicMaterial({color:0x5a0a0a})];function spawnGibs(f,n){for(let i=0;i<n;i++){const m=new T.Mesh(GG,GM[i%3?0:1]);m.position.set(f.x,1+R(),f.z);m.v=new T.Vector3((R()-.5)*8,R()*6,(R()-.5)*8);m.life=2.5;sc.add(m);gibs.push(m)}}
function blood(p,v,n){for(let i=0;i<n;i++){const m=new T.Mesh(GG,GM[i%2]);m.scale.setScalar(.18+R()*.2);m.position.copy(p);m.v=new T.Vector3(v.x*2.5+(R()-.5)*3,R()*2.5,v.z*2.5+(R()-.5)*3);m.life=.4;sc.add(m);gibs.push(m)}}
function say(t){$('msg').textContent=t;setTimeout(()=>{if($('msg').textContent==t)$('msg').textContent=''},1400)}
/* DERRUBADO (DBNO): vida zerada sem gib = cai no chão, rasteja e sangra; o inimigo executa (E / X) ou termina com tiros */
const dbno=()=>MP.on&&MP.room?(MP.room.cfg.x|0)==0:!!TR.dbno;
function goDown(t,s){t.hp=0;t.down={t:0,T:12,hp:45,by:s};t.cover=t.cn=null;t.slide=t.vault=t.roll=t.rush=t.sd=t.mantle=t.slip=t.exec=null;t.rl=0;t.ar=null;t.vx=t.vz=0;t.rs=0;t.pk=t.pkT=t.po=t.lean=0;t.pop=false;
 if(t===P)say('DERRUBADO! Rasteje pra longe');else if(s===P){say('INIMIGO DERRUBADO · E / X = EXECUTAR');hitT=killT=now;tick(420,.18,.06)}}
function downTick(f,dt){f.down.t+=dt;if(f.down.t>=f.down.T)die(f,f.down.by||f,false)}
function hurt(t,d,s,gib){if(t.net){if(t.dead<=0)mpHit(t,d,gib);return}if(t.dead>0||t.prot>now)return;t.hurtT=now;t.fl=1;t.slow=now+.3;if(t.rs>.4)t.rs=.4;if(t===P){shk=Math.min(1,shk+.5);dmgT=now;tick(80,.18,.1,'sine')}
 if(t.down){t.down.hp-=d;if(t.down.hp<=0||gib)die(t,s,gib);return}
 t.hp-=d;if(t.hp<=0){if(!gib&&dbno())goDown(t,s);else die(t,s,gib)}}
/* EXECUÇÃO: pisão no inimigo derrubado */
function execTarget(f){const l=f===P?(MP.on?[...MP.rem.values()].filter(r=>r.sn&&!(TMS[MP.room.cfg.t]&&r.team===MP.team)):[B]):[P];for(const q of l)if(q.down&&q.dead<=0&&Math.hypot(q.x-f.x,q.z-f.z)<1.9)return q;return null}
function startExec(f,tg){f.exec={t:0,T:.8,tg,done:0};f.cover=f.cn=null;f.vx=f.vz=0;f.rs=0;f.yaw=Math.atan2(-(tg.x-f.x),-(tg.z-f.z));return true}
function execKey(){const f=P;if(f.dead>0||f.down||f.exec||f.vault||f.slip||f.roll||f.rush||f.mantle||f.sd||f.air)return false;const q=execTarget(f);return q?startExec(f,q):false}
function execStep(f,dt){const e=f.exec;e.t+=dt;if(!e.done&&e.t>.42){e.done=1;if(f===P){shk=1;tick(70,.3,.14,'sine')}if(e.tg&&e.tg.down&&e.tg.dead<=0)hurt(e.tg,999,f,'ex')}if(e.t>=e.T)f.exec=null}
function die(t,s,gib){t.down=null;t.exec=null;t.mel=t.thr=null;t.gaim=0;if(MP.on){mpDie(t,s,gib);return}const self=!s||s===t,k=self?(t===P?B:P):s;
 if(s===P&&!self){if(P.w==1)pdots.forEach(d=>{if(now-d.t<PD.life)pdStyle(d.e,PD.kill)});hitT=killT=now;tick(620,.2,.06)}t.dead=2.5;t.g.visible=false;t.cover=null;t.rush=null;spawnGibs(t,gib?28:8);k.score++;
 if(self&&t===P)say('Você se matou!');else if(gib)say(gib=='ex'?(s===P?'☠ EXECUTADO!':'Você foi executado!'):(s===P?'💀 GIBADO!':'Você foi gibado!'));
 if(k.score>=BD.goal){over=true;document.exitPointerLock();showScr('over',k===P?'VOCÊ VENCEU!':'O BOT VENCEU!')}}
const SP=[[0,20],[-12,19],[12,19],[-12,-19],[12,-19],[0,-20],[-15,-3],[15,3]];
function respawn(f){const o=MP.on&&f===P?mpFoe():f===P?B:P,c=SP.map(p=>({p,d:MP.on&&f===P?mpMinD(p):Math.hypot(p[0]-o.x,p[1]-o.z)})).sort((a,b)=>b.d-a.d).slice(0,3),s=c[Math.floor(R()*3)].p;
 f.x=s[0];f.z=s[1];f.yaw=Math.atan2(o.x-f.x,o.z-f.z)+Math.PI;f.by=f.yaw;if(f===P)pitch=0;f.hp=100;f.ammo=W.map(w=>w.mag);f.rl=0;f.ar=null;f.bst=W.map(()=>1);f.gn=GN0;f.mel=f.thr=f.kb=null;f.gaim=0;f.blm=0;f.stun=0;f.dr=DR+.1;f.dead=0;f.cover=null;f.cn=null;f.slide=f.vault=f.roll=f.rush=f.sd=f.mantle=f.slip=f.down=f.exec=null;f.pop=false;f.t=0;f.cg=null;f.y=f.vy=f.rs=f.air=0;f.vx=f.vz=0;f.px=f.x;f.pz=f.z;f.prot=now+2;f.g.visible=true}
function reload(f){const w=W[f.w];if(!f.down&&f.rl<=0&&f.dr<=0&&!f.mel&&!f.thr&&f.ammo[f.w]<w.mag){f.rl=w.rl;f.rp=0;
 if(f===P){SND.magOut();f.ar={t:0,dur:w.rl,z0:w.az,zw:w.aw,pw:w.ap,st:'run',end:0};f.bst[f.w]=1}}} // jogador: abre a barra de recarga ativa
/* RECARGA ATIVA (estilo da série): R de novo com o marcador na zona clara = recarrega na hora.
   Faixa branca no COMEÇO da zona = PERFEITA (+20% de dano no pente, traçante laranja) · resto da zona = BOA (só rápida) · fora = TRAVA (+1,2 s) */
function activeReload(){const f=P,a=f.ar;if(!a||a.st!='run'||f.rl<=0||a.t<.08)return;const p=a.t/a.dur;
 if(p>=a.z0&&p<=a.z0+a.zw){const perf=p<=a.z0+a.pw;a.st=perf?'perfect':'ok';a.end=now;f.rl=0;f.ammo[f.w]=W[f.w].mag;f.bst[f.w]=perf?1.2:1;SND.ar(perf?2:1);SND.bolt()}
 else{a.st='jam';f.rl+=1.2;SND.ar(0)}}
const fallW=(w,d)=>{const[a,b,m]=w.fo;return d<=a?1:d>=b?m:1-(1-m)*(d-a)/(b-a)}; // queda de dano por distância
let hsT=-9; // último headshot do jogador (HUD)
function shoot(f,o,d,foe){
 const w=W[f.w],bm=(f.bst?f.bst[f.w]:1)*(f===B?BD.dmg:1);if(f.cd>0||f.rl>0||f.dead>0||f.dr>0||f.mel||f.thr)return false;
 if(f.ammo[f.w]<=0){reload(f);return false}
 f.cd=w.rate;f.rec=1;if(f===P)shotSnd(f.w,1,0,1);else{const q=s3(f.x,f.z);shotSnd(f.w,q[0]*.75,q[1],q[0]>.75)}
 if(f===P)shk=Math.min(1,shk+w.shk);f.ammo[f.w]--;f.last=now;f.prot=0;
 const FL=(f===P&&MP.on)?mpTargets():[foe];FL.forEach(q=>{q.g.updateMatrixWorld(true);q.nh=0;q.nd=99;q.pd=0});
 /* dispersão: escopeta = padrão fixo (1 no centro + anel interno/externo girado); fuzil/pistola = disco aleatório que abre com a rajada (blm) */
 const u=new T.Vector3().crossVectors(d,UP);if(u.lengthSq()<1e-6)u.set(1,0,0);u.normalize();const vv=new T.Vector3().crossVectors(u,d).normalize();
 const sp=w.spr*(f.sm||1)*(w.pel>1?1:1+(f.blm||0)),ro=R()*6.283;if(w.blm)f.blm=Math.min(1.6,(f.blm||0)+w.blm);
 let hits=0,heads=0,kill=0;const hp=[];
 for(let i=0;i<w.pel;i++){let a,r;if(w.pel>1){if(i){a=ro+(i-1)/(w.pel-1)*6.283;r=sp*(i%2?1:.55)*(.9+R()*.2)}else{a=0;r=sp*.1*R()}}else{a=R()*6.283;r=sp*Math.sqrt(R())}
  const v=d.clone().addScaledVector(u,Math.cos(a)*r).addScaledVector(vv,Math.sin(a)*r).normalize();
  ray.set(o,v);ray.far=w.rng;const hs=ray.intersectObjects([...sm,...FL.map(q=>q.g)],true);let end=o.clone().addScaledVector(v,w.rng);
  if(hs.length){const H=hs[0];end=H.point;let p=H.object,hd=false;while(p&&!FL.some(q=>q.g===p)){if(p.userData.head)hd=true;p=p.parent}const fo=p?FL.find(q=>q.g===p):null;
   if(fo&&fo.dead<=0){hits++;hp.push(end);fo.nh++;fo.nd=Math.min(fo.nd,H.distance);const dm=w.dmg*fallW(w,H.distance)*(hd?w.hs:1);if(hd)heads++;blood(end,v,w.pel>1?2:4);
    if(w.pel==1){const al=!fo.down;hurt(fo,dm*bm,f);if(hd&&al&&(fo.dead>0||fo.down))kill=1}else fo.pd+=dm}
   else if(!fo&&(w.pel==1||i%3==0))spark(end,3)}
  mpFE=end;tracer(o.clone().addScaledVector(v,.8),end,f.bst&&f.bst[f.w]>1?0xff6a2a:w.c,w.tw)}
 /* escopeta: colada (<2,6 m e 5+ pellets) = GIB · senão soma o dano dos pellets (cheio até 3,5 m: derruba de uma vez de perto) */
 if(w.pel>1)for(const fo of FL)if(fo.nh){if(fo.nd<2.6&&fo.nh>=5)hurt(fo,999,f,true);else hurt(fo,fo.pd*bm,f)}
 if(f===P&&hits){if(w.pel>1)pelletHits(hp);else hitT=now;if(heads){hsT=now;SND.head()}else tick(w.pel>1?900:1500,.04,.035);if(kill)say('TIRO NA CABEÇA!')}
 if(MP.on&&f===P)mpFire(o,mpFE);
 if(f===P){const kk=w.kick*(1+(f.blm||0)*.35);pitch=clamp(pitch+kk,-1.1,1.1);recA+=kk*.8;f.yaw+=(R()-.5)*w.yj}
 return true}
/* CORONHADA (melee): golpe curto com investida até o alvo; perto de inimigo derrubado a tecla vira execução */
const meleeTg=f=>f===P?(MP.on?mpTargets():[B]):[P];
function meleeKey(){const f=P;if(execKey())return;if(f.dead>0||f.down||over||f.mel||f.thr||f.gaim||now<(f.melT||0)||f.vault||f.slip||f.slide||f.roll||f.rush||f.mantle||f.sd||f.exec)return;startMelee(f)}
function startMelee(f){let tg=null,bd=2.9;const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);for(const q of meleeTg(f)){if(q.dead>0)continue;const dx=q.x-f.x,dz=q.z-f.z,d=Math.hypot(dx,dz);if(d<bd&&(dx*fx+dz*fz)/(d||1)>.5){bd=d;tg=q}}
 f.mel={t:0,T:.55,hit:0,tg};f.melT=now+.75;f.rl=0;f.ar=null;f.rs=0;if(f===P)SND.swing(1);else{const q=s3(f.x,f.z);SND.swing(q[0]*.7,q[1])}return true}
function meleeStep(f,dt){const m=f.mel;m.t+=dt;const tg=m.tg;
 if(tg&&tg.dead<=0&&m.t<.17){const dx=tg.x-f.x,dz=tg.z-f.z,d=Math.hypot(dx,dz);if(d>1.05&&!f.cover){const v=Math.min(d-1.05,7.5*dt);f.x+=dx/d*v;f.z+=dz/d*v}} // investida (magnetismo curto)
 if(!m.hit&&m.t>=.17){m.hit=1;const fx=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);
  for(const q of meleeTg(f)){if(q.dead>0)continue;const dx=q.x-f.x,dz=q.z-f.z,d=Math.hypot(dx,dz);if(d>1.95||(d>.7&&(dx*fx+dz*fz)/d<.35))continue;
   const a=new T.Vector3(f.x,1.45+(f.y||0),f.z),b=new T.Vector3(q.x,1.45+(q.y||0),q.z);ray.set(a,b.clone().sub(a).normalize());ray.far=d;if(ray.intersectObjects(sm).length)continue;
   hurt(q,q.down?999:40,f);if(!q.net)q.kb={vx:dx/(d||1)*5,vz:dz/(d||1)*5,t:.18,T:.18};blood(b,new T.Vector3(dx/(d||1),0,dz/(d||1)),5);
   if(f===P){hitT=now;shk=Math.min(1,shk+.45);SND.hit(1)}else{const q2=s3(f.x,f.z);SND.hit(q2[0],q2[1])}}}
 if(m.t>=m.T)f.mel=null}
function pose(f,dt){const g=f.g,k=Math.min(1,dt*14),sp=f.spd,run=clamp(sp/6,0,1),ai=f===P?(aim||f.pk>.3):(!!f.pop||now-f.last<.7),v=f.vault,c=f.down?0:f.cr,
 spr=(f.rs||0)>.6&&!f.cover&&!ai&&!f.roll&&!f.sd,
 rh=f.rush?(f.rush.d||[f.rush.tx*f.rush.sg,f.rush.tz*f.rush.sg]):null,
 dirY=f.down&&sp>.3?Math.atan2(-(f.vx||0),-(f.vz||0)):f.roll?Math.atan2(-f.roll.dx,-f.roll.dz):(f.sd||f.mantle)?Math.atan2(-(f.sd||f.mantle).dx,-(f.sd||f.mantle).dz):(rh&&now-f.last>.4)?Math.atan2(-rh[0],-rh[1]):v?Math.atan2(v.nx,v.nz):f.slip?Math.atan2(f.slip.nx,f.slip.nz):f.slide?Math.atan2(f.slide.nx,f.slide.nz):(f.cover&&f.cn&&!ai)?Math.atan2(f.cn[0],f.cn[1]):(spr&&f.rh!=null)?f.rh:f.yaw;
 f.ph+=dt*(sp>.3?((f.rs||0)>.5?6.9:7.8):0); // cadência ligada à velocidade real: pés não escorregam
 const leg=i=>{const q=f.ph+i*Math.PI;return[Math.sin(q)*(spr?.95:.8)*run,-Math.max(0,Math.sin(q+1.3))*1.2*run]};
 const hnT=(f.cover&&f.cover.h<1.4&&f.crouch&&!f.down&&!f.slide&&!f.rush&&!f.vault&&!f.roll)?1-.65*clamp(f.pk||0,0,1):0;f.hn+=(hnT-f.hn)*Math.min(1,dt*10);const hn=f.hn; // hn = quanto o corpo se abaixa pra sumir atrás da cobertura baixa
 f.rb=(f.rb||0)+((spr?1:0)-(f.rb||0))*Math.min(1,dt*8);const rb=f.rb;
 let A=leg(0),B=leg(1),ln=-.04-.22*(f.rs||0)-.38*rb,ax=spr?-.78:(f.crouch&&!ai?-.2:f.ap*.9);
 for(const q of[A,B]){q[0]=q[0]*(1-c)+1.1*c;q[1]=q[1]*(1-c)-1.9*c}ln-=.12*c;for(const q of[A,B]){q[0]+=.45*hn;q[1]-=.75*hn}ln-=.6*hn;f.land=Math.max(0,f.land-dt);ln-=f.land*1.5;
 if(f.down){const cw=Math.sin(f.ph*.7)*clamp(sp/1.2,0,1)*.35;A=[1.35+cw,-2.25];B=[.35-cw,-1.9];ln=.85;ax=-1.15} // derrubado: ajoelhado e curvado, rastejando
 else if(f.exec){const k=f.exec.t/f.exec.T;if(k<.5){A=[1.55,-1.7];B=[-.05,-.15];ln=-.15;ax=-.5}else{A=[.3,-.1];B=[-.1,-.3];ln=.25;ax=-.6}} // execução: levanta o joelho e pisa
 else if(v){A=[1.3,-.6];B=[.2,-1.5];ln=-.35;ax=-.1}
 else if(f.slip){A=[1.35,-1.0];B=[1.05,-1.2];ln=-.25;ax=.15} // capô: quadril de lado, pernas dobradas passando por cima
 else if(f.rush){if(f.rush.t<f.rush.T0){A=[1,-1.2];B=[-.4,-1.4];ln=-.5;ax=-.25}else{ln=-.42;ax=now-f.last<.35?f.ap*.9:-.7}}
 else if(f.sd){const k=f.sd.t/f.sd.T;A=[1.45,-.05];B=[.4,-2.3];ln=k>.75?.1:.5;ax=.1} // entrada: agacha · execução: perna esticada + tronco inclinado · saída (k>.75): levanta
 else if(f.mantle){const k=f.mantle.t/f.mantle.T;if(k<.5){A=[1.5,-1.2];B=[.9,-1.9];ln=-.5;ax=-1.1}else{A=[1.2,-1.6];B=[.2,-.9];ln=-.3;ax=-.4}}
 else if(f.air){const up=f.vy>0;A=up?[.9,-1.3]:[.35,-.4];B=up?[-.2,-.5]:[.2,-.4];ln=-.12;ax=-.3}
 else if(f.roll){A=[1.9,-2.5];B=[1.9,-2.5];ln=-1;ax=-.9}
 else if(f.slide){A=[1,-.5];B=[-.6,-.4];ln=-.55;ax=-.3}
 const rlp=f.rl>0?Math.sin(Math.PI*clamp(1-f.rl/W[f.w].rl,0,1)):0;f.rlw=(f.rlw||0)+(rlp-(f.rlw||0))*Math.min(1,dt*12);ax-=.45*rlp;
 f.rec=Math.max(0,f.rec-dt*9);f.fl=Math.max(0,f.fl-dt*5);ax+=f.rec*.07;ln+=f.fl*.35;
 /* poses novas: mira no ombro (pernas abertas, tronco girado), sacar arma, tiro cego por cima da cobertura */
 const amT=f===P?(ai?1:(now-f.last<.3?.5:0)):(now-f.last<.7?1:0);f.am+=(amT-f.am)*Math.min(1,dt*12);
 const am=f.am,dw=f.dr>0?f.dr/DR:0,bf=!!(f.cover&&!ai&&!f.rush&&now-f.last<.3),stn=(1-clamp(sp/4,0,1))*(1-c)*((v||f.roll||f.slide||f.rush)?0:1);
 A[0]+=.32*am*stn;B[0]-=.26*am*stn;A[1]-=.12*am*stn;B[1]-=.3*am*stn;ln-=.08*am;ax=ax*(1-am)+(f.ap*.9+.1)*am;
 ax-=dw*dw*1.4;ln+=Math.sin(dw*Math.PI)*.22;

 f.bfw=(f.bfw||0)+((bf?1:0)-(f.bfw||0))*Math.min(1,dt*16);const bw=f.bfw;ax=ax*(1-bw)+clamp(.95+f.ap*.6,.5,1.3)*bw;ln-=.2*bw; // tiro cego: ombro sobe e braço estica pra fora, arma na altura da mira
 ax+=.75*(f.wps||0)*(1-am);ln-=.12*(f.wps||0);
 const me=f.mel?(q=>q<.3?Math.sin(q/.3*Math.PI/2):Math.max(0,1-(q-.3)/.6))(f.mel.t/f.mel.T):0;ax=ax*(1-me)+.15*me;ln-=.32*me; // coronhada: tronco projeta, arma vai pra frente
 const gt=f.thr?f.thr.t/f.thr.T:0,ga=f.gaim?1:0;f.gw=(f.gw||0)+((ga||f.thr?1:0)-(f.gw||0))*Math.min(1,dt*12);ax=ax*(1-f.gw)+(-.35)*f.gw;ln-=.1*f.gw; // granada: arma abaixa enquanto prepara/arremessa
 const yv=f.pyw==null?0:Math.atan2(Math.sin(f.yaw-f.pyw),Math.cos(f.yaw-f.pyw))/Math.max(dt,.001);f.pyw=f.yaw;f.ysw=(f.ysw||0)+(clamp(-yv*.03,-.2,.2)-(f.ysw||0))*Math.min(1,dt*9);
 const tg=[A[0],B[0],A[1],B[1],ln,ax],pj=f.pj;for(let i=0;i<6;i++)pj[i]+=(tg[i]-pj[i])*k;
 g.lT[0].rotation.x=pj[0];g.lT[1].rotation.x=pj[1];g.lK[0].rotation.x=pj[2];g.lK[1].rotation.x=pj[3];g.ch.rotation.x=pj[4];g.arm.rotation.x=pj[5];for(let i=0;i<2;i++)g.ft[i].rotation.x=clamp(-(pj[i]+pj[i+2])*.75,-1,1);
 g.ch.rotation.y=.15*am+Math.sin(f.ph)*.16*run*(1-am)*(f.cover?0:1)-.5*me+(f.thr?.45-1.1*Math.sin(Math.min(1,gt*1.6)*Math.PI/2):.4*ga);g.arm.rotation.y=.32*rb-.25*me;g.rig.rotation.y=-Math.sin(f.ph)*.09*run*(f.cover?0:1);g.ch.rotation.z=Math.sin(f.ph)*.07*(f.rs||0)*(f.air?0:1);g.hd.rotation.x+=((spr?.35*rb:f.ap*.6*(1-hn))-(bf?.5:0)-.35*hn-(f.roll?.8:0)-g.hd.rotation.x)*k;g.arm.position.set(0,.5+.07*am-dw*.12+.1*f.gw,f.rec*.07+(f.wps||0)*.16-.32*me);g.gun.rotation.x=Math.sin(dw*Math.PI)*.6+dw*.5-.55*bw;g.gun.rotation.y=f.ysw||0;g.gun.rotation.z=.45*rb+.55*f.rlw+.6*me;const br=Math.sin(now*1.8+(f===P?0:1.3))*(1-run*.6);g.chest.scale.set(g.cb[0]*(1+.012*br),g.cb[1]*(1+.02*br),g.cb[2]*(1+.012*br));g.hd.rotation.y=Math.sin(now*.6+(f===P?0:2))*.05*(1-run);g.gW.forEach((m,i)=>m.visible=i==f.w);g.mz.visible=f.rec>.55&&f.dr<=0;g.mz.position.z=W[f.w].mz;g.mz.scale.setScalar(.75+R()*.5);
 const hy=i=>.08+.46*(Math.cos(pj[i])+Math.cos(pj[i]+pj[i+2]));
 g.rig.position.y=Math.max(hy(0),hy(1))+.05-1-.42*hn-.12*f.sk-(f.down?.12:0)+Math.abs(Math.sin(f.ph))*(.05+.03*rb)*(f.rs||0)+Math.sin(now*2)*.008;
 let lift=0;if(v)lift=vlift(v);else if(f.slip)lift=slipLift(f.slip);
 if(f.roll){const r=Math.min(1,f.roll.t/.7),env=clamp(Math.min(r*7,(1-r)*7),0,1);lift=Math.sin(Math.PI*r)*.04;g.piv.position.y=1-.38*env;g.piv.scale.setScalar(1-.2*env);g.piv.rotation.x=-Math.PI*2*(r*r*(3-2*r))}else{g.piv.position.y=1;g.piv.scale.setScalar(1);f.sk+=((f.sd||f.slip?1:0)-f.sk)*Math.min(1,dt*(f.slip?18:10));g.piv.rotation.x=(f.slip?.18:.35)*f.sk}g.piv.rotation.z=-(f.lean||0)*.3+(f.slip?.95*f.sk:0)-(f.steer||0)*.2*(f.rs||0);
 g.position.set(f.x,lift+(f.y||0),f.z);
 const b0=f.by??dirY;f.by=b0+Math.atan2(Math.sin(dirY-b0),Math.cos(dirY-b0))*Math.min(1,dt*(f.roll?40:16));g.rotation.y=f.by}
function common(f,dt){f.spd=Math.hypot(f.x-(f.px??f.x),f.z-(f.pz??f.z))/dt;f.px=f.x;f.pz=f.z;
 f.cd-=dt;f.blm=Math.max(0,(f.blm||0)-dt*(now-f.last>.12?2.4:.4));if(f.dr>0)f.dr=Math.max(0,f.dr-dt);
 if(f.rl>0){f.rl-=dt;if(f.ar&&f.ar.st=='run')f.ar.t+=dt;if(f===P){const q=1-f.rl/W[f.w].rl;if(q>.45&&f.rp<1){f.rp=1;SND.magIn()}if(q>.86&&f.rp<2){f.rp=2;SND.bolt()}}if(f.rl<=0){f.ammo[f.w]=W[f.w].mag;f.ar=null}}
 if(f.kb&&f.kb.t>0&&!f.net){f.kb.t-=dt;const q=Math.max(0,f.kb.t/f.kb.T);f.x+=f.kb.vx*dt*q;f.z+=f.kb.vz*dt*q} // empurrão (coronhada / voadora)
 if(now-f.hurtT>4&&f.hp<100&&!f.down)f.hp=Math.min(100,f.hp+25*dt);
 if(!f.vault&&!f.mantle&&!f.slip&&!f.net)for(const s of solids){if(f.y>=s.h-.12)continue;if(s.y0&&f.y+(f.sd?.8:1.9)<=s.y0)continue;const cx=clamp(f.x,s.x-s.w/2,s.x+s.w/2),cz=clamp(f.z,s.z-s.d/2,s.z+s.d/2);let dx=f.x-cx,dz=f.z-cz,d=Math.hypot(dx,dz);
  if(d<.55){if(d>0){f.x+=dx/d*(.55-d);f.z+=dz/d*(.55-d)}else{f.x+=.55}}}
 f.x=clamp(f.x,-A+1,A-1);f.z=clamp(f.z,-A+1,A-1);
 if(!f.vault&&!f.mantle&&!f.slip&&!f.net){let gh=0;for(const s of solids)if(!s.y0&&s.h<3&&Math.abs(f.x-s.x)<s.w/2+.12&&Math.abs(f.z-s.z)<s.d/2+.12&&s.h<=f.y+.3)gh=Math.max(gh,s.h);
  if(f.y>gh+.001||f.vy>0){f.vy-=24*dt;f.y+=f.vy*dt;f.air=1;if(f.y<=gh&&f.vy<=0){const imp=-f.vy;f.y=gh;f.vy=0;f.air=0;f.land=Math.min(.45,.12+imp*.03);f.rcv=Math.max(f.rcv,now+Math.min(.3,imp*.03))}}else{f.y=gh;f.vy=0;f.air=0}} // gravidade, queda de plataformas e pouso
 if(f.cover&&rd(f.cover,f.x,f.z)>1.5)f.cover=null;
 f.crouch=!!f.down||(!f.mel&&!f.thr&&!f.gaim)&&((!!(f.cover&&f.cover.h<1.4)||!!(f.rush&&f.rush.t<f.rush.T0))&&(f===P?(f.pk>.3||!aim):(!f.pop&&now-f.last>.45)));
 f.cr+=((f.crouch?1:0)-f.cr)*Math.min(1,dt*12);
 /* proximidade de parede à frente (na direção da corrida): alimenta a pose da arma/corpo */
 {let wpT=0;if(!f.cover&&!f.vault&&!f.slip&&!f.mantle&&!f.roll&&!f.sd){const hy=(f.rs>.5&&f.rh!=null)?f.rh:f.yaw,fx=-Math.sin(hy),fz=-Math.cos(hy);
  for(const o of solids){if(o.h<1.5||o.y0)continue;const cx=clamp(f.x,o.x-o.w/2,o.x+o.w/2),cz=clamp(f.z,o.z-o.d/2,o.z+o.d/2),dx=cx-f.x,dz=cz-f.z,d=Math.hypot(dx,dz);if(d>1.3)continue;const dp=d>0?(dx*fx+dz*fz)/d:1;if(dp<.35)continue;wpT=Math.max(wpT,clamp(1-(d-.55)/.75,0,1)*clamp((dp-.35)/.5,0,1))}}
  f.wps=(f.wps||0)+(wpT-(f.wps||0))*Math.min(1,dt*12)}
 pose(f,dt);
 if(f.rs>.5&&!f.air&&!f.net&&f.spd>3){const q=Math.floor(f.ph/Math.PI);if(q!==f.stp){f.stp=q;if(f===P)SND.step(.55*f.rs);else{const a=s3(f.x,f.z);SND.step(a[0]*.5,a[1])}}} // passos pesados da corrida
 if(f.dead<=0)f.g.visible=!(f.prot>now)||Math.floor(now*12)%2==0;f.shd.position.set(f.x,.03,f.z);f.shd.visible=f.g.visible&&!!CFG.shd;const ss=1-clamp((f.y||0)*.25,0,.5);f.shd.scale.set(ss,ss,1)}
