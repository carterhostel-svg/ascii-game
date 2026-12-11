const R=new THREE.WebGLRenderer();document.body.prepend(R.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x07060f);scene.fog=new THREE.FogExp2(0x07060f,.018);
const cam=new THREE.PerspectiveCamera(42,1,.1,200);
scene.add(new THREE.HemisphereLight(0x7a6cff,0x0b1a18,.75));
const sun=new THREE.DirectionalLight(0xb9a8ff,.9);sun.position.set(-8,10,-6);scene.add(sun);
function mesh(geo,color,x,y,z,parent=scene){const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color,flatShading:true}));m.position.set(x,y,z);parent.add(m);return m}
const noise=new Noise(7);noise.SetFrequency(.07);
// flat clearing at the start, hills beyond it
const H=(x,z)=>noise.GetNoise(x,z)*3*THREE.MathUtils.smoothstep(Math.hypot(x,z),9,16);
const ground=mesh(new THREE.PlaneGeometry(90,90,90,90),0x1d3029,0,0,0);ground.rotation.x=-Math.PI/2;
const gp=ground.geometry.attributes.position;for(let i=0;i<gp.count;i++)gp.setZ(i,H(gp.getX(i),-gp.getY(i)));ground.geometry.computeVertexNormals();
const rnd=(a,b)=>a+Math.random()*(b-a);
const U={time:{value:0},hero:{value:new THREE.Vector3()},gust:{value:99}};
const blade=new THREE.PlaneGeometry(.09,.8,1,3);blade.translate(0,.4,0);
const grass=new THREE.InstancedMesh(blade,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,
vertexShader:`uniform float time,gust;uniform vec3 hero;varying float h;
void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);h=position.y;
vec2 d=p.xz-instanceMatrix[3].xz*0.-hero.xz;float l=length(d);
p.xz+=h*h*(vec2(.35,.1)*sin(time*1.8+p.x*.5+p.z*.3)+normalize(d+.001)*(smoothstep(1.4,0.,l)+2.*smoothstep(1.2,0.,abs(l-gust))));
gl_Position=projectionMatrix*viewMatrix*p;}`,
fragmentShader:`varying float h;void main(){gl_FragColor=vec4(mix(vec3(.02,.10,.11),vec3(.30,.78,.66),h),1.);}`}),14000);
const o=new THREE.Object3D();
for(let i=0;i<14000;i++){o.position.set(rnd(-32,32),0,rnd(-32,32));o.position.y=H(o.position.x,o.position.z);o.rotation.y=rnd(0,6.3);o.scale.setScalar(rnd(.5,1.2));o.updateMatrix();grass.setMatrixAt(i,o.matrix)}
grass.frustumCulled=false;scene.add(grass);
function baobab(x,z){const g=new THREE.Group();g.position.set(x,H(x,z),z);scene.add(g);
mesh(new THREE.CylinderGeometry(.7,1.2,4,8),0x5a4658,0,2,0,g);
for(let i=0;i<6;i++){const a=i*1.05,b=mesh(new THREE.CylinderGeometry(.08,.25,2,5),0x5a4658,Math.cos(a)*.9,4.4,Math.sin(a)*.9,g);b.rotation.set(Math.sin(a)*.8,0,-Math.cos(a)*.8);
mesh(new THREE.IcosahedronGeometry(.65,0),0x2f7a6c,Math.cos(a)*1.7,5.2,Math.sin(a)*1.7,g)}}
[[-9,-7],[11,-12],[15,8],[-14,10],[3,-20]].forEach(p=>baobab(...p));
for(let i=0;i<22;i++)mesh(new THREE.ConeGeometry(rnd(.3,.8),rnd(.8,2.2),6),0x6a6478,rnd(-28,28),.6,rnd(-28,28));
scene.children.filter(m=>m.geometry&&m.geometry.type==='ConeGeometry').forEach(m=>m.position.y+=H(m.position.x,m.position.z));
const hero=new THREE.Group();scene.add(hero);
mesh(new THREE.ConeGeometry(.55,1.5,8),0x7c3aed,0,.9,0,hero);
mesh(new THREE.SphereGeometry(.27,8,6),0x6a3d28,0,1.8,0,hero);
mesh(new THREE.ConeGeometry(.65,.3,10),0xf0d27a,0,2.05,0,hero);
mesh(new THREE.CylinderGeometry(.05,.05,2.2,5),0xfaf9f5,.55,1.1,0,hero);
hero.children[0].material.color.set(0x7c3aed);hero.children[0].material.emissive.set(0x3a1a8a);hero.children[2].material.emissive.set(0x6a5a20);
const heroLight=new THREE.PointLight(0x9d6bff,1.6,12);heroLight.position.y=1.6;hero.add(heroLight);

// ASCII pass: one glyph per cell, blended over the scene colour
const chars=' .:-=+*#%@',ac=document.createElement('canvas');ac.width=chars.length*32;ac.height=32;
const x=ac.getContext('2d');x.fillStyle='#fff';x.font='bold 30px monospace';x.textAlign='center';x.textBaseline='middle';
[...chars].forEach((c,i)=>x.fillText(c,i*32+16,17));
const rt=new THREE.WebGLRenderTarget(1,1);
const A={tex:{value:rt.texture},atlas:{value:new THREE.CanvasTexture(ac)},res:{value:new THREE.Vector2()},cell:{value:7}};
const post=new THREE.Scene(),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
post.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:A,
vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}`,
fragmentShader:`uniform sampler2D tex,atlas;uniform vec2 res;uniform float cell;varying vec2 v;
void main(){vec2 px=v*res,c=(floor(px/cell)+.5)*cell/res;vec3 col=texture2D(tex,c).rgb;
float l=dot(col,vec3(.3,.59,.11)),i=floor(clamp(l*1.5,0.,.999)*10.);vec2 f=fract(px/cell);
float g=texture2D(atlas,vec2((i+f.x)/10.,f.y)).a;
gl_FragColor=vec4(texture2D(tex,v).rgb*.55+col*g*1.7,1.);}`})));
function resize(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2);R.setPixelRatio(d);R.setSize(w,h);rt.setSize(w,h);
A.res.value.set(w*d,h*d);A.cell.value=5*d;cam.aspect=w/h;cam.fov=w<h?55:42;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function draw(){R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(post,pc)}

// ---- night dressing: PDF palette (near-black, violet, cream) + lanterns, walls, moon ----
// Procedural stone texture (stand-in for Material Maker exports)
function stoneTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
g.fillStyle='#55506a';g.fillRect(0,0,128,128);
for(let i=0;i<900;i++){const v=70+Math.random()*70|0;g.fillStyle=`rgb(${v},${v-6},${v+22})`;g.fillRect(Math.random()*128,Math.random()*128,2+Math.random()*7,2+Math.random()*5)}
g.strokeStyle='#1a1726';g.lineWidth=3;for(let y=0;y<128;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();for(let x=(y/32%2)*32;x<128;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke()}}
const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const STONE=stoneTex();
const walls=[[0,-10,8,.6],[-14,2,.6,8],[13,4,.6,8],[2,12,9,.6],[-6,-19,.6,7]];
const wallMat=new THREE.MeshLambertMaterial({map:STONE});
walls.forEach(([x,z,w,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,1.8,d),wallMat);m.position.set(x,H(x,z)+.9,z);scene.add(m)});
for(let i=0;i<26;i++){const a=i/26*6.283,r=5.2,m=mesh(new THREE.CylinderGeometry(.45,.5,.1,7),0x4a4660,Math.cos(a)*r,0,Math.sin(a)*r);m.position.y=H(m.position.x,m.position.z)+.04}
const lanternPts=[[-4,-2],[5,-2],[-7,8],[8,9],[0,-14],[-16,-6]];
const lanterns=lanternPts.map(([x,z])=>{const y=H(x,z);
mesh(new THREE.CylinderGeometry(.05,.05,1.6,5),0x2a2430,x,y+.8,z);
const b=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),new THREE.MeshBasicMaterial({color:0xffb347}));b.position.set(x,y+1.7,z);scene.add(b);
const l=new THREE.PointLight(0xff9a3c,1.5,11);l.position.copy(b.position);scene.add(l);return {b,l}});
const moon=new THREE.Mesh(new THREE.SphereGeometry(7,20,14),new THREE.MeshBasicMaterial({color:0x7c3aed,fog:false}));moon.position.set(40,48,-120);scene.add(moon);
[[-60,-110,22,40],[-20,-120,30,56],[30,-115,20,34]].forEach(([x,z,r,h])=>{
const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,5),new THREE.MeshBasicMaterial({color:0x2b2158,fog:false}));m.position.set(x,h/2-6,z);scene.add(m);
const c=new THREE.Mesh(new THREE.ConeGeometry(r*.22,h*.2,5),new THREE.MeshBasicMaterial({color:0xe6e3f0,fog:false}));c.position.set(x,h-h*.1-6,z);scene.add(c)});
cam.far=400;
