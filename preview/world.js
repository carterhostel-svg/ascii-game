const R=new THREE.WebGLRenderer();document.body.prepend(R.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x07060f);scene.fog=new THREE.FogExp2(0x07060f,.018);
const cam=new THREE.PerspectiveCamera(42,1,.1,400);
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

// ---- realistic ASCII pass: 2x3 shape-vector glyph matching, Sobel edge glyphs (luma+normals+depth),
// fg/bg colour per cell, 1:2 cell aspect, depth cueing, quantised target for stability, screen-space rain ----
const ax_q=new URLSearchParams(location.search);
const ax_MG=" .,:;+=~*xocv^<>()[]%#&@WM$".split(''),ax_EG=['|','-','/','\\'],ax_ALL=[...ax_MG,...ax_EG],ax_NT=ax_ALL.length,ax_NG=ax_MG.length;
const ax_GW=32,ax_GH=64,ac=document.createElement('canvas');ac.width=ax_NT*ax_GW;ac.height=ax_GH;
const ax_x=ac.getContext('2d');ax_x.fillStyle='#fff';ax_x.font='bold 54px monospace';ax_x.textAlign='center';ax_x.textBaseline='middle';
ax_ALL.forEach((c,i)=>ax_x.fillText(c,i*ax_GW+ax_GW/2,ax_GH/2+3));
const ax_id=ax_x.getImageData(0,0,ac.width,ax_GH).data;
function ax_cov(i,cx,r){const y0=[0,21,42][r],y1=[21,42,64][r],x0=i*ax_GW+cx*16;let s=0,n=0;for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x0+16;xx++){s+=ax_id[(yy*ac.width+xx)*4+3];n++}return s/n/255}
const ax_A=[],ax_B=[];let ax_max=0;
for(let i=0;i<ax_NG;i++){const c=[[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]].map(([cx,r])=>ax_cov(i,cx,r));ax_max=Math.max(ax_max,...c);
ax_A.push(new THREE.Vector3(c[0],c[1],c[2]));ax_B.push(new THREE.Vector3(c[3],c[4],c[5]))}
const ax_tex=new THREE.CanvasTexture(ac);ax_tex.minFilter=ax_tex.magFilter=THREE.LinearFilter;
const rt=new THREE.WebGLRenderTarget(1,1,{depthTexture:new THREE.DepthTexture(1,1)});rt.depthTexture.type=THREE.UnsignedIntType;
const rtN=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
const ax_NM=new THREE.MeshNormalMaterial();
const A={tCol:{value:rt.texture},tDep:{value:rt.depthTexture},tNor:{value:rtN.texture},atlas:{value:ax_tex},res:{value:new THREE.Vector2()},cell:{value:new THREE.Vector2(6,12)},
uA:{value:ax_A},uB:{value:ax_B},uMax:{value:ax_max},time:{value:0},near:{value:.1},far:{value:400},eT:{value:+(ax_q.get('edge')||.8)},rain:{value:+(ax_q.get('rain')||.1)}};
const post=new THREE.Scene(),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
post.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:A,
vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}`,
fragmentShader:`#define NG ${ax_NG}
#define NT ${ax_NT}.
uniform sampler2D tCol,tDep,tNor,atlas;uniform vec2 res,cell;uniform vec3 uA[NG],uB[NG];uniform float uMax,time,near,far,eT,rain;varying vec2 v;
float Y(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float linD(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
float F(vec2 uv){float l=Y(texture2D(tCol,uv).rgb);vec3 n=texture2D(tNor,uv).rgb*2.-1.;float d=linD(texture2D(tDep,uv).r);
return pow(l,.6)*1.2+dot(n,vec3(.2,.6,.4))*.35+log2(d+1.)*.18;}
void main(){
vec2 px=v*res,cid=floor(px/cell),cs=cell/res,c0=cid*cs,f=fract(px/cell),cc=c0+cs*.5;
vec3 k00=texture2D(tCol,c0+cs*vec2(.25,.8333)).rgb,k10=texture2D(tCol,c0+cs*vec2(.75,.8333)).rgb,
k01=texture2D(tCol,c0+cs*vec2(.25,.5)).rgb,k11=texture2D(tCol,c0+cs*vec2(.75,.5)).rgb,
k02=texture2D(tCol,c0+cs*vec2(.25,.1667)).rgb,k12=texture2D(tCol,c0+cs*vec2(.75,.1667)).rgb;
vec3 avg=(k00+k10+k01+k11+k02+k12)/6.;
float dd=linD(texture2D(tDep,cc).r),fogF=smoothstep(22.,80.,dd)*.55;
vec3 t0=vec3(Y(k00),Y(k10),Y(k01)),t1=vec3(Y(k11),Y(k02),Y(k12));
t0=clamp(pow(t0*1.8,vec3(.75)),0.,1.)*(1.-fogF);t1=clamp(pow(t1*1.8,vec3(.75)),0.,1.)*(1.-fogF);
t0=floor(t0*12.+.5)/12.*uMax;t1=floor(t1*12.+.5)/12.*uMax;
float best=1e9;int bi=0;
for(int i=0;i<NG;i++){vec3 da=uA[i]-t0,db=uB[i]-t1;float d=dot(da,da)+dot(db,db);if(d<best){best=d;bi=i;}}
// Sobel on luma + normals + depth, sampled on the cell grid
float a=F(cc+cs*vec2(-1.,1.)),b=F(cc+cs*vec2(0.,1.)),c=F(cc+cs*vec2(1.,1.)),
d=F(cc+cs*vec2(-1.,0.)),e=F(cc+cs*vec2(1.,0.)),
g=F(cc+cs*vec2(-1.,-1.)),h=F(cc+cs*vec2(0.,-1.)),i2=F(cc+cs*vec2(1.,-1.));
vec2 gr=vec2((c+2.*e+i2)-(a+2.*d+g),(a+2.*b+c)-(g+2.*h+i2));
bool isEdge=length(gr)>eT;
int gi=bi;
if(isEdge){vec2 ev=vec2(-gr.y*cell.x,gr.x*cell.y);float an=mod(atan(ev.y,ev.x),3.14159265)/3.14159265*4.;
gi=NG+(an<.5||an>=3.5?1:(an<1.5?2:(an<2.5?0:3)));}
float gl=texture2D(atlas,vec2((float(gi)+f.x)/NT,f.y)).a;
vec3 bg=avg*.38+vec3(.012,.01,.03);
vec3 fg=isEdge?avg*2.2+vec3(.06,.05,.12):avg*1.9+vec3(.02,.02,.05);
fg=mix(fg,vec3(.25,.18,.5),fogF*.6);
vec3 outc=mix(bg,fg,gl);
float hh=fract(sin(cid.x*12.9898)*43758.5453),rows=res.y/cell.y,yy=mod(cid.y+time*(5.+hh*7.)+hh*97.,rows+10.);
if(hh>1.-rain&&yy<2.5){int ri=yy<1.5?NG:1;float rg=texture2D(atlas,vec2((float(ri)+f.x)/NT,f.y)).a;outc=mix(outc,vec3(.55,.72,1.)*.8,rg*.55);}
gl_FragColor=vec4(outc,1.);}`})));
function resize(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2);R.setPixelRatio(d);R.setSize(w,h);rt.setSize(w*d,h*d);rtN.setSize(Math.ceil(w*d/2),Math.ceil(h*d/2));
A.res.value.set(w*d,h*d);const cw=+(ax_q.get('cell')||6);A.cell.value.set(cw*d,cw*2*d);cam.aspect=w/h;cam.fov=w<h?55:42;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function draw(){R.setRenderTarget(rt);R.render(scene,cam);
const bg=scene.background,fg=scene.fog,cc=R.getClearColor(new THREE.Color()),ca=R.getClearAlpha();
scene.background=null;scene.fog=null;scene.overrideMaterial=ax_NM;R.setClearColor(0x8080ff,1);
R.setRenderTarget(rtN);R.render(scene,cam);
scene.overrideMaterial=null;scene.background=bg;scene.fog=fg;R.setClearColor(cc,ca);
A.time.value=performance.now()/1000;R.setRenderTarget(null);R.render(post,pc)}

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
