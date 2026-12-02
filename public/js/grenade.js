/* Granadas de fragmentação: segurar G (ou LB) mostra o arco · soltar arremessa · quicam nas paredes e no chão e explodem 1,6 s depois do arremesso
   explosão: GIB colado (até ~2,4 m com visão), dano decrescente até ~6,5 m · cobertura no meio reduz o dano · dá pra se matar com a própria granada */
const GRN={fuse:1.6,g:20,rest:.38,fr:.62,r:.1,spd:15.5,up:.28,gib:2.4,rad:6.5,dmg:115},grs=[],fxs=[];
const grG=new T.SphereGeometry(GRN.r,10,8),grLed=new T.MeshBasicMaterial({color:0xff3b2a}),fbG=new T.SphereGeometry(1,16,12),smG=new T.SphereGeometry(.6,10,8);
const boomL=new T.PointLight(0xffa040,0,14);sc.add(boomL); // luz única reaproveitada (criar luzes novas recompila os materiais)
function grMesh(){const g=new T.Group(),b=new T.Mesh(grG,MT(0x3d4a2e,'metal'));b.scale.set(1,1.25,1);b.castShadow=true;g.add(b);const c=new T.Mesh(new T.CylinderGeometry(.035,.035,.05,8),MT(0x2a2a2a));c.position.y=.13;g.add(c);
 const l=new T.Mesh(new T.SphereGeometry(.028,6,4),grLed);l.position.y=.165;g.add(l);g.led=l;sc.add(g);return g}
/* física: gravidade, quique no chão / topo das coberturas / paredes (caixas de colisão) e atrito ao rolar */
function grPhys(q,h){const p=q.p,v=q.v,r=GRN.r;v.y-=GRN.g*h;p.addScaledVector(v,h);let hit=0,gnd=false;
 if(p.y<r){p.y=r;gnd=true;if(v.y<0){hit=-v.y;v.y=-v.y*GRN.rest;v.x*=GRN.fr;v.z*=GRN.fr}}
 for(const s of solids){const y0=s.y0||0;if(p.y>s.h+r||p.y<y0-r)continue;const dx=p.x-s.x,dz=p.z-s.z,ox=s.w/2+r-Math.abs(dx),oz=s.d/2+r-Math.abs(dz);if(ox<=0||oz<=0)continue;
  const oy=s.h+r-p.y,ob=y0?p.y-(y0-r):99,m=Math.min(ox,oz,oy,ob);
  if(m===oy){p.y=s.h+r;gnd=true;if(v.y<0){hit=Math.max(hit,-v.y);v.y=-v.y*GRN.rest;v.x*=GRN.fr;v.z*=GRN.fr}}
  else if(m===ob){p.y=y0-r;if(v.y>0)v.y=-v.y*GRN.rest}
  else if(m===ox){p.x=s.x+(Math.sign(dx)||1)*(s.w/2+r);if(v.x*dx<0){hit=Math.max(hit,Math.abs(v.x));v.x=-v.x*GRN.rest;v.z*=.8}}
  else{p.z=s.z+(Math.sign(dz)||1)*(s.d/2+r);if(v.z*dz<0){hit=Math.max(hit,Math.abs(v.z));v.z=-v.z*GRN.rest;v.x*=.8}}}
 const L=A-.5-r;if(Math.abs(p.x)>L){p.x=Math.sign(p.x)*L;v.x=-v.x*GRN.rest}if(Math.abs(p.z)>L){p.z=Math.sign(p.z)*L;v.z=-v.z*GRN.rest}
 if(gnd&&Math.abs(v.y)<1.2){const k=Math.max(0,1-3*h);v.x*=k;v.z*=k}
 return hit}
function grSpawn(o,v,own,net){const q={p:o.clone(),v:v.clone(),t:0,own,net,m:grMesh(),bt:0};q.m.position.copy(o);grs.push(q);return q}
/* mira do arremesso: sai da mão, segue a câmera (com um pouco de elevação); na cobertura baixa sai por cima dela */
function grAim(f){const cp=Math.cos(pitch),fw=new T.Vector3(-Math.sin(f.yaw)*cp,Math.sin(pitch),-Math.cos(f.yaw)*cp),rt=new T.Vector3(Math.cos(f.yaw),0,-Math.sin(f.yaw));
 const o=new T.Vector3(f.x,(f.cover&&f.cover.h<1.4?Math.max(1.75,f.cover.h+.45):1.75)+(f.y||0),f.z).addScaledVector(rt,.3*shs).addScaledVector(fw,.3);
 const d=fw.clone();d.y+=GRN.up;d.normalize();return{o,v:d.multiplyScalar(GRN.spd)}}
function grenKey(dn){const f=P;
 if(dn){if(f.gaim||f.thr||f.dead>0||f.down||over||f.exec||f.mel||f.vault||f.slip||f.slide||f.roll||f.rush||f.mantle||f.sd)return;if(f.gn<=0){say('Sem granadas');return}f.gaim=1;f.rl=0;f.ar=null;f.rs=0;SND.pin()}
 else if(f.gaim){f.gaim=0;if(f.dead<=0&&!f.down)startThrow(f)}}
function startThrow(f,o,v){if(!o){const a=grAim(f);o=a.o;v=a.v}f.gn--;f.thr={t:0,T:.42};grSpawn(o,v,f,false);
 if(f===P){SND.swing(.6);if(MP.on)mpSend({t:'gren',o:[r2(o.x),r2(o.y),r2(o.z)],v:[r2(v.x),r2(v.y),r2(v.z)]})}else{const q=s3(f.x,f.z);SND.swing(q[0]*.6,q[1])}}
function throwStep(f,dt){f.thr.t+=dt;if(f.thr.t>=f.thr.T)f.thr=null}
/* bot: velocidade balística pra cair perto do alvo */
function botGren(f,tx,tz){const o=new T.Vector3(f.x,1.75+(f.y||0),f.z),dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz),tf=clamp(d/12,.55,1.3),v=new T.Vector3(dx/tf,(.1-o.y)/tf+.5*GRN.g*tf,dz/tf);
 if(v.length()>21||f.gn<=0)return false;startThrow(f,o,v);return true}
/* arco de mira (só o jogador): pontos do trajeto simulado + anel onde ela vai explodir */
const ARC_N=36,arcIM=new T.InstancedMesh(new T.SphereGeometry(.045,6,4),new T.MeshBasicMaterial({color:0xffd070,transparent:true,opacity:.85,depthWrite:false}),ARC_N);arcIM.frustumCulled=false;arcIM.visible=false;sc.add(arcIM);
const arcEnd=new T.Mesh(new T.RingGeometry(.4,.55,28),new T.MeshBasicMaterial({color:0xff5b3a,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));arcEnd.rotation.x=-Math.PI/2;arcEnd.visible=false;sc.add(arcEnd);
const arcO=new T.Object3D();
function grPreview(f){if(!f){arcIM.visible=arcEnd.visible=false;return}const a=grAim(f),q={p:a.o,v:a.v};let c=0;const h=1/60;
 for(let i=0;i<GRN.fuse*60;i++){grPhys(q,h);if(i%3==1&&c<ARC_N){arcO.position.copy(q.p);arcO.updateMatrix();arcIM.setMatrixAt(c++,arcO.matrix)}}
 arcIM.count=c;arcIM.instanceMatrix.needsUpdate=true;arcIM.visible=true;arcEnd.position.set(q.p.x,Math.max(.03,q.p.y-GRN.r+.03),q.p.z);arcEnd.scale.setScalar(1+.08*Math.sin(now*10));arcEnd.visible=true}
/* explosão: bola de fogo, fumaça, faíscas, luz, tremida de câmera e dano (só quem tem a autoridade: o dono local ou o bot no treino) */
function grLOS(p,t){const o=p.clone();o.y=Math.max(o.y,.25)+.15;for(const hy of[.5,1.2,1.7]){const e=new T.Vector3(t.x,(t.y||0)+hy*(t.crouch?.6:1),t.z),d=e.clone().sub(o),l=d.length();ray.set(o,d.normalize());ray.far=l;if(!ray.intersectObjects(sm).length)return true}return false}
function boom(q){const p=q.p,a=s3(p.x,p.z);SND.boom(Math.min(1,a[0]*1.3),a[1]);
 const fb=new T.Mesh(fbG,new T.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.95,depthWrite:false}));fb.position.set(p.x,Math.max(p.y,.3),p.z);sc.add(fb);fxs.push({m:fb,t:0,T:.35,k:'fb'});
 for(let i=0;i<7;i++){const m=new T.Mesh(smG,new T.MeshLambertMaterial({color:0x4a4640,transparent:true,opacity:.6,depthWrite:false}));m.position.set(p.x+(R()-.5)*1.4,Math.max(.4,p.y)+R()*.8,p.z+(R()-.5)*1.4);sc.add(m);fxs.push({m,t:0,T:1.5+R()*.8,k:'sm',v:new T.Vector3((R()-.5)*.8,.6+R()*.6,(R()-.5)*.8)})}
 spark(p,16);boomL.position.set(p.x,Math.max(p.y,.6)+.4,p.z);fxs.push({m:boomL,t:0,T:.3,k:'li'});
 const dP=Math.hypot(p.x-P.x,p.y-1-(P.y||0),p.z-P.z);if(dP<18)shk=Math.min(1,shk+clamp(1.25-dP/14,0,1));
 if(q.net)return;const own=q.own,tg=MP.on?(own===P?[P,...mpTargets()]:[]):[P,B];
 for(const t of tg){if(t.dead>0)continue;const c=new T.Vector3(t.x,(t.y||0)+(t.crouch?.7:1.1),t.z),d=c.distanceTo(p);if(d>GRN.rad)continue;const los=grLOS(p,t);
  if(d<GRN.gib&&los)hurt(t,999,own,true);else hurt(t,GRN.dmg*(los?1:.3)*(1-clamp((d-GRN.gib)/(GRN.rad-GRN.gib),0,1)*.85),own)}}
function grUpdate(dt){for(let i=grs.length-1;i>=0;i--){const q=grs[i];q.t+=dt;const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;let hit=0;for(let k=0;k<n;k++)hit=Math.max(hit,grPhys(q,h));
  if(hit>2.2&&now-q.bt>.08){q.bt=now;const a=s3(q.p.x,q.p.z);SND.bounce(Math.min(1,hit/9)*a[0],a[1])}
  q.m.position.copy(q.p);q.m.rotation.x+=q.v.z*dt*3;q.m.rotation.z-=q.v.x*dt*3;q.m.led.visible=Math.floor(q.t*(q.t>1?14:6))%2==0;
  if(q.t>=GRN.fuse){boom(q);sc.remove(q.m);grs.splice(i,1)}}
 for(let i=fxs.length-1;i>=0;i--){const e=fxs[i];e.t+=dt;const k=e.t/e.T;if(k>=1){if(e.k=='li')e.m.intensity=0;else{sc.remove(e.m);e.m.material.dispose()}fxs.splice(i,1);continue}
  if(e.k=='fb'){e.m.scale.setScalar(.4+3.2*Math.sqrt(k));e.m.material.opacity=.95*(1-k);e.m.material.color.setHSL(.09-.06*k,1,.6-.3*k)}
  else if(e.k=='sm'){e.m.position.addScaledVector(e.v,dt);e.m.scale.setScalar(1+1.8*k);e.m.material.opacity=.55*(1-k)}
  else e.m.intensity=5*(1-k)}}
function grClear(){for(const q of grs)sc.remove(q.m);grs.length=0;grPreview(null)}
