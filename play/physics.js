import initJolt from '../vendor/jolt-physics.wasm-compat.js';
const J=await initJolt();
const pairs=new J.ObjectLayerPairFilterTable(2);pairs.EnableCollision(0,1);pairs.EnableCollision(1,1);
const bp=new J.BroadPhaseLayerInterfaceTable(2,2);
bp.MapObjectToBroadPhaseLayer(0,new J.BroadPhaseLayer(0));bp.MapObjectToBroadPhaseLayer(1,new J.BroadPhaseLayer(1));
const cfg=new J.JoltSettings();cfg.mObjectLayerPairFilter=pairs;cfg.mBroadPhaseLayerInterface=bp;
cfg.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(bp,2,pairs,2);
const world=new J.JoltInterface(cfg),bi=world.GetPhysicsSystem().GetBodyInterface();
const q=new J.Quat(0,0,0,1);
function box(hx,hy,hz,x,y,z,type,layer){const b=bi.CreateBody(new J.BodyCreationSettings(new J.BoxShape(new J.Vec3(hx,hy,hz),.05),new J.RVec3(x,y,z),q,type,layer));
bi.AddBody(b.GetID(),J.EActivation_Activate);return b}
box(40,1,40,0,-1,0,J.EMotionType_Static,0);
const crates=[];
for(const [cx,cz] of [[-4,-4],[4,-5]])for(let row=0;row<5;row++)for(let i=0;i<5-row;i++){
const x=cx+(i-(4-row)/2)*.72,y=.35+row*.7;
crates.push({body:box(.35,.35,.35,x,y,cz,J.EMotionType_Dynamic,1),m:mesh(new THREE.BoxGeometry(.7,.7,.7),(row+i)%2?0xc9772e:0xe0a04a,x,y,cz)})}
const push=box(.4,.8,.4,hero.position.x,.8,hero.position.z,J.EMotionType_Kinematic,1);
const target=new J.RVec3(0,0,0),vel=new J.Vec3(0,0,0);
let last=performance.now(),gust=U.gust.value;
function tick(now){const dt=Math.min(Math.max((now-last)/1000,.001),1/30);last=now;
const h=hero.position;target.Set(h.x,h.y+.8,h.z);bi.MoveKinematic(push.GetID(),target,q,dt);
if(U.gust.value<gust)for(const c of crates){const p=c.body.GetPosition(),dx=p.GetX()-h.x,dz=p.GetZ()-h.z,r=Math.hypot(dx,dz)||1;
if(r<6){const s=(6-r)*2;vel.Set(dx/r*s,3,dz/r*s);bi.SetLinearVelocity(c.body.GetID(),vel)}}
gust=U.gust.value;world.Step(dt,1);
for(const c of crates){const p=c.body.GetPosition(),r=c.body.GetRotation();c.m.position.set(p.GetX(),p.GetY(),p.GetZ());c.m.quaternion.set(r.GetX(),r.GetY(),r.GetZ(),r.GetW())}
requestAnimationFrame(tick)}
requestAnimationFrame(tick);
