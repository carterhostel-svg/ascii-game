const keys={};let drag=null,mx=0,mz=0;
addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='Space'){e.preventDefault();cast()}if(e.code==='KeyE'&&window.zap)window.zap()});
addEventListener('keyup',e=>keys[e.code]=0);
addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
R.domElement.addEventListener('pointerdown',e=>drag={id:e.pointerId,x:e.clientX,y:e.clientY});
addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id){mx=(e.clientX-drag.x)/50;mz=(e.clientY-drag.y)/50}});
const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;mx=mz=0}};
addEventListener('pointerup',end);addEventListener('pointercancel',end);
document.getElementById('gust').addEventListener('pointerdown',()=>cast());document.getElementById('zap').addEventListener('pointerdown',()=>window.zap&&window.zap());
const msg=document.getElementById('msg');
const drums=[[7,-4],[-12,-14],[18,-2],[-8,16],[10,18]].map(([x,z])=>{
const m=mesh(new THREE.CylinderGeometry(.7,.4,1.4,10),0x5a3a30,x,H(x,z)+.8,z);
mesh(new THREE.CylinderGeometry(.75,.75,.15,10),0xd8c29a,0,.75,0,m);return m});
let woke=0,cool=0;
function cast(){if(cool>0)return;cool=1.2;hero.userData.cast=.6;U.gust.value=0}
let last=0;
R.setAnimationLoop(ms=>{const dt=Math.min((ms-last)/1000,.05);last=ms;U.time.value=ms/1000;cool-=dt;
let dx=mx+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),dz=mz+(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0);
const l=Math.hypot(dx,dz);hero.userData.mv=l>.15?Math.min(l,1):0;
if(l>.15){const s=6*dt/Math.max(l,1);hero.position.x=THREE.MathUtils.clamp(hero.position.x+dx*s,-30,30);hero.position.z=THREE.MathUtils.clamp(hero.position.z+dz*s,-30,30);hero.rotation.y=Math.atan2(dx,dz)}
hero.position.y=H(hero.position.x,hero.position.z);U.hero.value.copy(hero.position);U.gust.value+=dt*11;
drums.forEach(d=>{const r=Math.hypot(d.position.x-hero.position.x,d.position.z-hero.position.z);
if(!d.userData.on&&U.gust.value<8&&r<U.gust.value){d.userData.on=true;woke++;d.material.color.set(0xffd23f);d.material.emissive.set(0x996000);
msg.textContent=woke<5?`${woke} of 5 drums awake.`:'All 5 drums are awake. The rains can come.'}
if(d.userData.on)d.scale.setScalar(1+.08*Math.abs(Math.sin(ms/200)))});
if(!woke&&l>.15)msg.textContent='Find the 5 drums. Gust (or Space) wakes them.';
cam.position.set(hero.position.x,hero.position.y+11,hero.position.z+12);cam.lookAt(hero.position.x,.5,hero.position.z-1);(window.tickers||[]).forEach(f=>f(dt,ms));draw()});
