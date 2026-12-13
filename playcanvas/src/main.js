// Harmattan: PlayCanvas engine port (night ASCII scene)
import * as pc from 'playcanvas';
import Noise from '../../vendor/FastNoiseLite.js';
import {init,NavMeshQuery,Crowd} from '@recast-navigation/core';
import {generateSoloNavMesh} from '@recast-navigation/generators';
import {MeshoptSimplifier} from 'meshoptimizer';

const $=id=>document.getElementById(id),msg=$('msg'),stat=$('stat');
const canvas=$('c');
const app=new pc.Application(canvas,{graphicsDeviceOptions:{antialias:false,alpha:false}});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);app.setCanvasResolution(pc.RESOLUTION_AUTO);
const dev=app.graphicsDevice;
const col=(r,g,b)=>new pc.Color(r,g,b);

// ---------- scene settings (PDF palette: near-black, violet, cream) ----------
app.scene.ambientLight=col(.10,.09,.28);
app.scene.fog.type=pc.FOG_EXP2;app.scene.fog.color=col(.027,.024,.06);app.scene.fog.density=.018;
const mat=(o={})=>{const m=new pc.StandardMaterial();m.diffuse=o.c||col(.5,.5,.5);if(o.e)m.emissive=o.e;m.useMetalness=false;m.gloss=.1;m.specular=col(0,0,0);if(o.map){m.diffuseMap=o.map;m.diffuseMapTiling=new pc.Vec2(2,1)}if(o.vc)m.diffuseVertexColor=true;m.update();return m};
const unlit=c=>{const m=new pc.StandardMaterial();m.diffuse=col(0,0,0);m.emissive=c;m.useLighting=false;m.useFog=false;m.update();return m};
function prim(type,m,x,y,z,sx=1,sy=1,sz=1,parent=app.root){const e=new pc.Entity();e.addComponent('render',{type,material:m,castShadows:false});e.setLocalScale(sx,sy,sz);e.setPosition(x,y,z);parent.addChild(e);return e}

// ---------- terrain: FastNoiseLite hills ----------
const noise=new Noise(7);noise.SetFrequency(.07);
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const H=(x,z)=>noise.GetNoise(x,z)*3*sm(9,16,Math.hypot(x,z));
{const n=100,size=90,P=[],C=[],I=[];
for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=(i/n-.5)*size,z=(j/n-.5)*size,h=H(x,z);P.push(x,h,z);const t=Math.min(1,Math.max(0,h/3+.4));C.push(.02+.28*t,.10+.68*t,.11+.55*t,1)}
for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;I.push(a,c,b,b,c,d)}
const mesh=new pc.Mesh(dev);mesh.setPositions(P);mesh.setNormals(pc.calculateNormals(P,I));mesh.setColors(C);mesh.setIndices(I);mesh.update();
const e=new pc.Entity();e.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,mat({vc:true,c:col(1,1,1)}))]});app.root.addChild(e)}

// ---------- procedural stone (stand-in for Material Maker exports) ----------
function stoneTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#55506a';g.fillRect(0,0,128,128);
for(let i=0;i<900;i++){const v=70+Math.random()*70|0;g.fillStyle=`rgb(${v},${v-6},${v+22})`;g.fillRect(Math.random()*128,Math.random()*128,2+Math.random()*7,2+Math.random()*5)}
g.strokeStyle='#1a1726';g.lineWidth=3;for(let y=0;y<128;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();for(let x=(y/32%2)*32;x<128;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke()}}
const t=new pc.Texture(dev,{width:128,height:128,format:pc.PIXELFORMAT_RGBA8,mipmaps:true,addressU:pc.ADDRESS_REPEAT,addressV:pc.ADDRESS_REPEAT});t.setSource(c);return t}
const stone=stoneTex(),stoneM=mat({c:col(1,1,1),map:stone});

// ---------- dressing ----------
const walls=[[0,-10,8,.6],[-14,2,.6,8],[13,4,.6,8],[2,12,9,.6],[-6,-19,.6,7]];
walls.forEach(([x,z,w,d])=>prim('box',stoneM,x,H(x,z)+.9,z,w,1.8,d));
for(let i=0;i<26;i++){const a=i/26*6.283,x=Math.cos(a)*5.2,z=Math.sin(a)*5.2;prim('cylinder',mat({c:col(.29,.27,.38)}),x,H(x,z)+.04,z,.9,.1,.9)}
[[-4,-2],[5,-2],[-7,8],[8,9],[0,-14],[-16,-6]].forEach(([x,z])=>{const y=H(x,z);
prim('cylinder',mat({c:col(.16,.14,.19)}),x,y+.8,z,.1,1.6,.1);prim('sphere',unlit(col(1,.7,.28)),x,y+1.7,z,.45,.45,.45);
const l=new pc.Entity();l.addComponent('light',{type:'omni',color:col(1,.6,.24),intensity:1.6,range:11});l.setPosition(x,y+1.7,z);app.root.addChild(l)});
prim('sphere',unlit(col(.49,.23,.93)),40,48,-120,14,14,14);
[[-60,-110,22,40],[-20,-120,30,56],[30,-115,20,34]].forEach(([x,z,r,h])=>{prim('cone',unlit(col(.17,.13,.35)),x,h/2-6,z,r*2,h,r*2);prim('cone',unlit(col(.9,.89,.94)),x,h-h*.1-6,z,r*.44,h*.2,r*.44)});
const moonLight=new pc.Entity();moonLight.addComponent('light',{type:'directional',color:col(.72,.66,1),intensity:.9});moonLight.setEulerAngles(50,-35,0);app.root.addChild(moonLight);

// ---------- drums ----------
const drums=[[7,-4],[-12,-14],[18,-2],[-8,16],[10,18]].map(([x,z])=>{const m=mat({c:col(.4,.2,.25)});const e=prim('cylinder',m,x,H(x,z)+.5,z,1.2,1,1.2);e.on=false;e.m=m;return e});
let woke=0;

// ---------- hero ----------
const heroM=mat({c:col(.49,.23,.93),e:col(.23,.1,.54)});
const hero=prim('capsule',heroM,0,1,6,.9,1.8,.9);
const hl=new pc.Entity();hl.addComponent('light',{type:'omni',color:col(.62,.42,1),intensity:1.6,range:12});hl.setLocalPosition(0,1.6,0);hero.addChild(hl);

// ---------- cameras + ASCII post pass ----------
const cam=new pc.Entity();cam.addComponent('camera',{clearColor:col(.027,.024,.06),fov:55,farClip:400,nearClip:.1});app.root.addChild(cam);
const postLayer=new pc.Layer({name:'AsciiPost'});app.scene.layers.push(postLayer);
const wl=app.scene.layers.getLayerByName('World');
cam.camera.layers=cam.camera.layers.filter(id=>id!==postLayer.id);
const chars=' .:-=+*#%@',ac=document.createElement('canvas');ac.width=chars.length*32;ac.height=32;
{const x=ac.getContext('2d');x.fillStyle='#fff';x.font='bold 30px monospace';x.textAlign='center';x.textBaseline='middle';[...chars].forEach((c,i)=>x.fillText(c,i*32+16,17))}
const atlas=new pc.Texture(dev,{width:ac.width,height:32,format:pc.PIXELFORMAT_RGBA8,mipmaps:false,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE});atlas.setSource(ac);
const asciiM=new pc.ShaderMaterial({uniqueName:'AsciiPass',attributes:{aPosition:pc.SEMANTIC_POSITION},
vertexGLSL:`attribute vec3 aPosition;varying vec2 v;void main(){v=aPosition.xz+.5;gl_Position=vec4(aPosition.xz*2.,0.,1.);}`,
fragmentGLSL:`varying vec2 v;uniform sampler2D tex;uniform sampler2D atlas;uniform vec2 res;uniform float cell;
void main(){vec2 px=v*res,c=(floor(px/cell)+.5)*cell/res;vec3 col=texture2D(tex,c).rgb;
float l=dot(col,vec3(.3,.59,.11)),i=floor(clamp(l*1.5,0.,.999)*10.);vec2 f=fract(px/cell);
float g=texture2D(atlas,vec2((i+f.x)/10.,f.y)).a;gl_FragColor=vec4(texture2D(tex,v).rgb*.55+col*g*1.7,1.);}`});
asciiM.cull=pc.CULLFACE_NONE;asciiM.depthTest=false;asciiM.depthWrite=false;asciiM.setParameter('atlas',atlas);asciiM.update();
const quad=new pc.Entity();quad.addComponent('render',{type:'plane',material:asciiM,layers:[postLayer.id],castShadows:false});quad.setPosition(0,0,0);app.root.addChild(quad);
const postCam=new pc.Entity();postCam.addComponent('camera',{projection:pc.PROJECTION_ORTHOGRAPHIC,orthoHeight:1,layers:[postLayer.id],priority:10,clearColorBuffer:true,clearColor:col(0,0,0),frustumCulling:false});
postCam.setPosition(0,10,0);postCam.setEulerAngles(-90,0,0);app.root.addChild(postCam);
let rt=null,rtTex=null;
function resize(){const w=Math.max(2,dev.width),h=Math.max(2,dev.height);
if(rt){rt.destroy();rtTex.destroy()}
rtTex=new pc.Texture(dev,{width:w,height:h,format:pc.PIXELFORMAT_RGBA8,mipmaps:false,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE});
rt=new pc.RenderTarget({colorBuffer:rtTex,depth:true});cam.camera.renderTarget=rt;
asciiM.setParameter('tex',rtTex);asciiM.setParameter('res',[w,h]);asciiM.setParameter('cell',5*(window.devicePixelRatio||1));
cam.camera.fov=w<h?55:42}
app.on('update',()=>{if(!rt||rtTex.width!==dev.width||rtTex.height!==dev.height)resize()});
resize();

// ---------- input ----------
const keys={};addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='Space'){e.preventDefault();cast()}if(e.code==='KeyE')zap()});addEventListener('keyup',e=>keys[e.code]=0);
let drag=null;addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON'||e.target.closest('details'))return;drag={x:e.clientX,y:e.clientY,dx:0,dy:0}});
addEventListener('pointermove',e=>{if(drag){drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y}});addEventListener('pointerup',()=>drag=null);
$('gust').addEventListener('pointerdown',()=>cast());$('zap').addEventListener('pointerdown',()=>zap());

// ---------- physics (Jolt) ----------
let J,bi,jworld,crates=[],pushBody,gustR=99;
async function setupJolt(){
 const mod=await import(new URL('../../vendor/jolt-physics.wasm-compat.js',import.meta.url).href);J=await mod.default();
 const pairs=new J.ObjectLayerPairFilterTable(2);pairs.EnableCollision(0,1);pairs.EnableCollision(1,1);
 const bp=new J.BroadPhaseLayerInterfaceTable(2,2);bp.MapObjectToBroadPhaseLayer(0,new J.BroadPhaseLayer(0));bp.MapObjectToBroadPhaseLayer(1,new J.BroadPhaseLayer(1));
 const cfg=new J.JoltSettings();cfg.mObjectLayerPairFilter=pairs;cfg.mBroadPhaseLayerInterface=bp;cfg.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(bp,2,pairs,2);
 jworld=new J.JoltInterface(cfg);bi=jworld.GetPhysicsSystem().GetBodyInterface();const q=new J.Quat(0,0,0,1);
 const box=(hx,hy,hz,x,y,z,type,layer)=>{const b=bi.CreateBody(new J.BodyCreationSettings(new J.BoxShape(new J.Vec3(hx,hy,hz),.05),new J.RVec3(x,y,z),q,type,layer));bi.AddBody(b.GetID(),J.EActivation_Activate);return b};
 box(40,1,40,0,-1,0,J.EMotionType_Static,0);
 for(const [cx,cz] of [[-4,-4],[4,-5]])for(let row=0;row<5;row++)for(let i=0;i<5-row;i++){const x=cx+(i-(4-row)/2)*.72,y=.35+row*.7;
  crates.push({body:box(.35,.35,.35,x,y,cz,J.EMotionType_Dynamic,1),e:prim('box',mat({c:(row+i)%2?col(.79,.47,.18):col(.88,.63,.29)}),x,y,cz,.7,.7,.7)})}
 pushBody=box(.4,.8,.4,hero.getPosition().x,.8,hero.getPosition().z,J.EMotionType_Kinematic,1);
 const tgt=new J.RVec3(0,0,0),vel=new J.Vec3(0,0,0);
 app.on('update',dt=>{dt=Math.min(Math.max(dt,.001),1/30);const h=hero.getPosition();tgt.Set(h.x,h.y+.8,h.z);bi.MoveKinematic(pushBody.GetID(),tgt,q,dt);
  if(gustFire){gustFire=false;for(const c of crates){const p=c.body.GetPosition(),dx=p.GetX()-h.x,dz=p.GetZ()-h.z,r=Math.hypot(dx,dz)||1;if(r<6){const s=(6-r)*2;vel.Set(dx/r*s,3,dz/r*s);bi.SetLinearVelocity(c.body.GetID(),vel)}}}
  jworld.Step(dt,1);
  for(const c of crates){const p=c.body.GetPosition(),r=c.body.GetRotation();c.e.setPosition(p.GetX(),p.GetY(),p.GetZ());c.e.setRotation(r.GetX(),r.GetY(),r.GetZ(),r.GetW())}})}
let gustFire=false;function cast(){gustR=0;gustFire=true}

// ---------- Recast shades ----------
const shades=[];let crowd,query,hp=5,killed=0,hurt=0,lod='';
async function setupNav(){
 await init();await MeshoptSimplifier.ready;
 const N=40,S=1.5,pos=[],idx=[];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=(i-N/2)*S,z=(j-N/2)*S;pos.push(x,H(x,z),z)}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const [simp]=MeshoptSimplifier.simplify(new Uint32Array(idx),new Float32Array(pos),3,Math.floor(idx.length*.4/3)*3,.02);
 lod=`${idx.length/3} -> ${simp.length/3} tris`;
 const P=[...pos],I=[...simp];
 for(const [x,z,w,d] of walls){const y0=H(x,z)-.5,y1=y0+2.3,b=P.length/3,hx=w/2,hz=d/2;
  for(const sy of [y0,y1])for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]])P.push(x+sx*hx,sy,z+sz*hz);
  for(const f of [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]])I.push(b+f[0],b+f[1],b+f[2])}
 const {success,navMesh}=generateSoloNavMesh(new Float32Array(P),new Uint32Array(I),{cs:.4,ch:.2,walkableRadius:2,walkableClimb:3,walkableHeight:8,walkableSlopeAngle:55});
 if(!success)throw new Error('navmesh failed');
 query=new NavMeshQuery(navMesh);crowd=new Crowd(navMesh,{maxAgents:20,maxAgentRadius:.6});spawn()}
const snap=(x,y,z)=>query.findClosestPoint({x,y,z},{halfExtents:{x:3,y:6,z:3}}).point;
const shadeM=mat({c:col(.49,.23,.93),e:col(.29,.12,.69)});
function spawn(){for(let k=0;k<20;k++){const a=Math.random()*6.283,r=22+Math.random()*6,p=snap(Math.cos(a)*r,0,Math.sin(a)*r);
 const ag=crowd.addAgent(p,{radius:.4,height:1.4,maxAcceleration:9,maxSpeed:1.6+Math.random()*1.2,collisionQueryRange:3,separationWeight:2,updateFlags:7});
 const e=prim('box',shadeM,p.x,p.y+.9,p.z,.8,.8,.8);e.setEulerAngles(45,0,45);shades.push({ag,e,dead:0})}}
let retarget=0,t=0;

// ---------- lightning (Effekseer + procedural bolts) ----------
let efx=null,laser=null,bolts=[],zcool=0;
function setupEffekseer(){const s=document.createElement('script');s.src='../vendor/effekseer/effekseer.js';
 s.onload=()=>{try{effekseer.initRuntime('../vendor/effekseer/effekseer.wasm',()=>{efx=effekseer.createContext();efx.init(dev.gl);laser=efx.loadEffect('../vendor/effekseer/Laser01.efk',.5,()=>{},m=>console.warn('effekseer',m))},e=>console.warn(e))}catch(e){console.warn(e)}};
 s.onerror=()=>console.warn('effekseer script missing');document.body.append(s)}
app.on('postrender',()=>{if(efx){try{efx.update(1);efx.setProjectionMatrix(cam.camera.projectionMatrix.data);efx.setCameraMatrix(cam.camera.viewMatrix.data);efx.draw();dev.initializeContextCaches&&dev.initializeContextCaches()}catch(e){efx=null;console.warn('effekseer disabled',e)}}});
function zap(){if(zcool>0||!crowd)return;zcool=.8;
 const hp0=hero.getPosition(),live=shades.filter(s=>!s.dead).map(s=>[s,s.e.getPosition().distance(hp0)]).filter(a=>a[1]<16).sort((a,b)=>a[1]-b[1]).slice(0,3);
 let from=new pc.Vec3(hp0.x+.55,hp0.y+1.2,hp0.z);
 for(const [s] of live){const to=s.e.getPosition().clone(),pts=[from.clone()];
  for(let i=1;i<9;i++){const p=new pc.Vec3().lerp(from,to,i/9);p.x+=(Math.random()-.5)*.9;p.y+=(Math.random()-.5)*.9;p.z+=(Math.random()-.5)*.9;pts.push(p)}pts.push(to);bolts.push({pts,t:.3});
  if(efx&&laser){const h=efx.play(laser,from.x,from.y,from.z);h.setRotation(0,Math.atan2(to.x-from.x,to.z-from.z)-Math.PI/2,0)}
  crowd.removeAgent(s.ag);s.e.destroy();s.dead=1;killed++;from=to}}

// ---------- main loop ----------
app.on('update',dt=>{t+=dt;zcool-=dt;hurt-=dt;
 let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
 if(drag){const l=Math.hypot(drag.dx,drag.dy);if(l>8){ix=drag.dx/Math.max(l,60);iz=drag.dy/Math.max(l,60)}}
 const l=Math.hypot(ix,iz);if(l>.01){const sp=5*dt/Math.max(1,l);const p=hero.getPosition();hero.setPosition(p.x+ix*sp,0,p.z+iz*sp);hero.lookAt(p.x+ix*10,hero.getPosition().y,p.z+iz*10)}
 const p=hero.getPosition();
 for(const [x,z,w,d] of walls){const hx=w/2+.5,hz=d/2+.5,dx=p.x-x,dz=p.z-z;if(Math.abs(dx)<hx&&Math.abs(dz)<hz){if(hx-Math.abs(dx)<hz-Math.abs(dz))p.x=x+Math.sign(dx||1)*hx;else p.z=z+Math.sign(dz||1)*hz}}
 hero.setPosition(p.x,H(p.x,p.z)+.9,p.z);
 cam.setPosition(p.x,p.y+11,p.z+9);cam.lookAt(p.x,.5,p.z-1);
 if(gustR<8){gustR+=dt*14;drums.forEach(d=>{const r=Math.hypot(d.getPosition().x-p.x,d.getPosition().z-p.z);if(!d.on&&r<gustR){d.on=true;woke++;d.m.diffuse=col(1,.82,.25);d.m.emissive=col(.6,.38,0);d.m.update();msg.textContent=woke<5?`${woke} of 5 drums awake.`:'All 5 drums are awake. The rains can come.'}})}
 if(crowd){retarget-=dt;const tp=snap(p.x,p.y,p.z);if(retarget<=0){retarget=.4;for(const s of shades)if(!s.dead)s.ag.requestMoveTarget(tp)}
  crowd.update(Math.min(dt,.05));
  for(const s of shades){if(s.dead)continue;const a=s.ag.position();s.e.setPosition(a.x,a.y+.9+.15*Math.sin(t*3.3+a.x),a.z);s.e.rotate(0,dt*115,0);
   if(hurt<=0&&Math.hypot(a.x-p.x,a.z-p.z)<.9){hp--;hurt=1;if(hp<=0){hp=5;killed=0;shades.forEach(q=>{if(!q.dead){crowd.removeAgent(q.ag);q.e.destroy()}});shades.length=0;spawn()}}}}
 for(const b of bolts){b.t-=dt;if(Math.random()>.2)app.drawLine(b.pts[0],b.pts[1],col(.85,.78,1));for(let i=1;i<b.pts.length-1;i++)if(Math.random()>.2)app.drawLine(b.pts[i],b.pts[i+1],col(.85,.78,1))}
 bolts=bolts.filter(b=>b.t>0);
 stat.textContent=`HP ${'♥'.repeat(Math.max(hp,0))}${'·'.repeat(5-Math.max(hp,0))}  shades ${shades.filter(s=>!s.dead).length}  killed ${killed}  nav LOD ${lod}`});

app.start();
setupJolt().catch(e=>console.warn('jolt',e));
setupNav().catch(e=>{console.warn('nav',e);stat.textContent='navmesh failed: '+e.message});
setupEffekseer();
