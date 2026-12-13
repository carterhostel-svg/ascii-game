// Recast/Detour navmesh + crowd enemies, meshoptimizer-simplified nav terrain, Effekseer lightning
const T=window.tickers=window.tickers||[];
const stat=document.getElementById('stat');
const {init,NavMesh,NavMeshQuery,Crowd,generateSoloNavMesh}=RN;
await init();await Meshopt.ready;

// 1. terrain grid -> meshoptimizer simplify -> navmesh input (walls added unsimplified)
const N=40,S=1.5,pos=[],idx=[];
for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=(i-N/2)*S,z=(j-N/2)*S;pos.push(x,H(x,z),z)}
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;idx.push(a,c,b,b,c,d)}
const [simp]=Meshopt.simplify(new Uint32Array(idx),new Float32Array(pos),3,Math.floor(idx.length*.4/3)*3,.02);
const lod=`${idx.length/3} -> ${simp.length/3} tris`;
const P=[...pos],I=[...simp];
for(const [x,z,w,d] of walls){const y0=H(x,z)-.5,y1=y0+2.3,b=P.length/3,hx=w/2,hz=d/2;
for(const sy of [y0,y1])for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]])P.push(x+sx*hx,sy,z+sz*hz);
for(const f of [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]])I.push(b+f[0],b+f[1],b+f[2])}
const {success,navMesh}=generateSoloNavMesh(new Float32Array(P),new Uint32Array(I),{cs:.4,ch:.2,walkableRadius:2,walkableClimb:3,walkableHeight:8,walkableSlopeAngle:55});
if(!success)throw new Error('navmesh failed');
const query=new NavMeshQuery(navMesh),crowd=new Crowd(navMesh,{maxAgents:20,maxAgentRadius:.6});
const snap=(x,y,z)=>query.findClosestPoint({x,y,z},{halfExtents:{x:3,y:6,z:3}}).point;

// 2. wall push-out for the hero
T.push(()=>{for(const [x,z,w,d] of walls){const hx=w/2+.5,hz=d/2+.5,dx=hero.position.x-x,dz=hero.position.z-z;
if(Math.abs(dx)<hx&&Math.abs(dz)<hz){if(hx-Math.abs(dx)<hz-Math.abs(dz))hero.position.x=x+Math.sign(dx||1)*hx;else hero.position.z=z+Math.sign(dz||1)*hz}}});

// 3. shades
const shades=[];let hp=5,killed=0,hurt=0;
const geo=new THREE.OctahedronGeometry(.55,0),mat=()=>new THREE.MeshLambertMaterial({color:0x7c3aed,emissive:0x4a1fb0,flatShading:true});
function spawn(){for(let k=0;k<20;k++){const a=Math.random()*6.283,r=22+Math.random()*6,p=snap(Math.cos(a)*r,0,Math.sin(a)*r);
const ag=crowd.addAgent(p,{radius:.4,height:1.4,maxAcceleration:9,maxSpeed:1.6+Math.random()*1.2,collisionQueryRange:3,separationWeight:2,updateFlags:7});
const m=new THREE.Mesh(geo,mat());scene.add(m);shades.push({ag,m,dead:0})}}
spawn();
const updateStat=()=>stat.textContent=`HP ${'♥'.repeat(hp)}${'·'.repeat(5-hp)}  shades ${shades.filter(s=>!s.dead).length}  killed ${killed}  nav LOD ${lod}`;
let retarget=0;
T.push((dt,ms)=>{retarget-=dt;hurt-=dt;
const tp=snap(hero.position.x,hero.position.y,hero.position.z);
if(retarget<=0){retarget=.4;for(const s of shades)if(!s.dead)s.ag.requestMoveTarget(tp)}
crowd.update(Math.min(dt,.05));
for(const s of shades){if(s.dead)continue;const p=s.ag.position();s.m.position.set(p.x,p.y+.9+.15*Math.sin(ms/300+p.x),p.z);s.m.rotation.y+=dt*2;
if(hurt<=0&&Math.hypot(p.x-hero.position.x,p.z-hero.position.z)<.9){hp--;hurt=1;if(hp<=0){hp=5;shades.forEach(s=>{if(!s.dead){crowd.removeAgent(s.ag);scene.remove(s.m)}});shades.length=0;killed=0;spawn()}}}
updateStat()});

// 4. Effekseer laser + procedural lightning bolt
let ctx=null,laser=null,bolts=[];
try{effekseer.initRuntime('../vendor/effekseer/effekseer.wasm',()=>{ctx=effekseer.createContext();ctx.init(R.getContext());ctx.setRestorationOfStatesFlag(false);
laser=ctx.loadEffect('../vendor/effekseer/Laser01.efk',.5,()=>{},(m)=>console.warn('effekseer',m))},e=>console.warn('effekseer runtime',e))}catch(e){console.warn(e)}
const od=window.draw;
window.draw=()=>{od();if(ctx){ctx.update(1);ctx.setProjectionMatrix(cam.projectionMatrix.elements);ctx.setCameraMatrix(cam.matrixWorldInverse.elements);ctx.draw();R.state.reset()}};
let zcool=0;T.push(dt=>{zcool-=dt;for(const b of bolts)b.t-=dt;bolts=bolts.filter(b=>{if(b.t<=0){scene.remove(b.l);b.l.geometry.dispose();return false}b.l.visible=Math.random()>.2;return true})});
window.zap=()=>{if(zcool>0)return;zcool=.8;
const live=shades.filter(s=>!s.dead).map(s=>[s,s.m.position.distanceTo(hero.position)]).filter(a=>a[1]<16).sort((a,b)=>a[1]-b[1]).slice(0,3);
let from=hero.position.clone().add(new THREE.Vector3(.55,1.2,0));
for(const [s] of live){const to=s.m.position.clone(),pts=[from.clone()];
for(let i=1;i<9;i++){const p=from.clone().lerp(to,i/9);p.x+=(Math.random()-.5)*.9;p.y+=(Math.random()-.5)*.9;p.z+=(Math.random()-.5)*.9;pts.push(p)}pts.push(to);
const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xd9c8ff}));scene.add(l);bolts.push({l,t:.3});
if(ctx&&laser){const h=ctx.play(laser,from.x,from.y,from.z);h.setRotation(0,Math.atan2(to.x-from.x,to.z-from.z)-Math.PI/2,0)}
crowd.removeAgent(s.ag);scene.remove(s.m);s.dead=1;killed++;from=to}
if(!live.length&&ctx&&laser)ctx.play(laser,hero.position.x,hero.position.y+1.2,hero.position.z)};
