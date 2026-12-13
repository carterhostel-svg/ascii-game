const R=new THREE.WebGLRenderer();document.body.prepend(R.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x07060f);scene.fog=new THREE.FogExp2(0x07060f,.018);
const cam=new THREE.PerspectiveCamera(42,1,.1,400);
scene.add(new THREE.HemisphereLight(0x7a6cff,0x0b1a18,.75));
const sun=new THREE.DirectionalLight(0xb9a8ff,.9);sun.position.set(-8,10,-6);scene.add(sun);
function mesh(geo,color,x,y,z,parent=scene){const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color,flatShading:true}));m.position.set(x,y,z);parent.add(m);return m}
const noise=new Noise(7);noise.SetFrequency(.07);
// flat clearing at the start, hills beyond it
const H=(x,z)=>noise.GetNoise(x,z)*3*THREE.MathUtils.smoothstep(Math.hypot(x,z),9,16);
const ground=mesh(new THREE.PlaneGeometry(90,90,90,90),0x0b1513,0,0,0);ground.userData.plain=true;ground.rotation.x=-Math.PI/2;
const gp=ground.geometry.attributes.position;for(let i=0;i<gp.count;i++)gp.setZ(i,H(gp.getX(i),-gp.getY(i)));ground.geometry.computeVertexNormals();
const rnd=(a,b)=>a+Math.random()*(b-a);
const U={time:{value:0},hero:{value:new THREE.Vector3()},gust:{value:99}};
const ax_q=new URLSearchParams(location.search);
// baked height field so the GPU can place blades on the hills
const HT=256,hd=new Float32Array(HT*HT);for(let j=0;j<HT;j++)for(let i=0;i<HT;i++)hd[j*HT+i]=H((i/(HT-1)-.5)*90,(j/(HT-1)-.5)*90);
const heightTex=new THREE.DataTexture(hd,HT,HT,THREE.RedFormat,THREE.FloatType);heightTex.minFilter=heightTex.magFilter=THREE.NearestFilter;heightTex.needsUpdate=true;
const lanternU={value:[0,1,2,3,4,5].map(()=>new THREE.Vector3(999,0,999))};
const GN=Math.min(+(ax_q.get('grass')||110000),200000),SPAN=26;
const bg=new THREE.InstancedBufferGeometry();
bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,-.5,.5,0,.5,.5,0,-.5,1,0,.5,1,0]),3));
bg.setIndex([0,1,2,1,3,2,2,3,4,3,5,4]);
const gb=new Float32Array(GN*2),gr=new Float32Array(GN*4);for(let i=0;i<GN*2;i++)gb[i]=Math.random();for(let i=0;i<GN*4;i++)gr[i]=Math.random();
bg.setAttribute('aBase',new THREE.InstancedBufferAttribute(gb,2));bg.setAttribute('aR',new THREE.InstancedBufferAttribute(gr,4));bg.instanceCount=GN;
const grass=new THREE.Mesh(bg,new THREE.ShaderMaterial({uniforms:Object.assign({},U,{hTex:{value:heightTex},span:{value:SPAN},lp:lanternU,fogC:{value:new THREE.Color(0x07060f)},fogD:{value:.018}}),side:THREE.DoubleSide,
vertexShader:`attribute vec2 aBase;attribute vec4 aR;uniform float time,gust,span,fogD;uniform vec3 hero;uniform vec3 lp[6];uniform sampler2D hTex;
varying vec3 col;varying float fogF;
float hh(vec2 p){vec2 t=(p+45.)/90.*255.;vec2 i=floor(t),f=fract(t);
float a=texture2D(hTex,(i+.5)/256.).r,b=texture2D(hTex,(i+vec2(1.,0.)+.5)/256.).r,c=texture2D(hTex,(i+vec2(0.,1.)+.5)/256.).r,d=texture2D(hTex,(i+1.+.5)/256.).r;
return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){
vec2 w=hero.xz+mod(aBase*span-hero.xz+span*.5,span)-span*.5;
float pt=smoothstep(.86,.97,sin(w.x*.21+1.3)*sin(w.y*.17+.7));
float h=position.y,len=(.32+.42*aR.z)*(1.+.9*pt);
vec3 p=vec3(w.x,hh(w),w.y);
vec2 d=w-hero.xz;float l=length(d);
vec2 lean=vec2(.42+.30*aR.y,.14*aR.x)*len*h*h;
vec2 wind=vec2(.10,.03)*sin(time*1.6+w.x*.45+w.y*.3+aR.x*6.)*len*h*h;
vec2 push=normalize(d+.001)*(smoothstep(1.4,0.,l)+2.*smoothstep(1.2,0.,abs(l-gust)))*len*h*h;
p.xz+=lean+wind+push;p.y+=len*h*(1.-.25*h);
vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
p+=right*position.x*.05*(1.-h*.9);
vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
float br=.45+1.0*aR.w;vec3 base=vec3(.006,.024,.03),tip=vec3(.13,.26,.26);
vec3 c=mix(base,tip,h)*br;c=mix(c,vec3(.42,.46,.16)*(.5+.7*aR.w),pt*smoothstep(.1,.8,h));
for(int i=0;i<6;i++){float dl=length(p-lp[i]);c+=vec3(.50,.28,.08)*smoothstep(5.,0.,dl)*(.2+h)*.35;}
c+=vec3(.12,.07,.24)*smoothstep(7.,0.,length(p-hero))*h;
col=c;float z=length(mv.xyz);fogF=1.-exp(-fogD*fogD*z*z);}`,
fragmentShader:`varying vec3 col;varying float fogF;uniform vec3 fogC;void main(){gl_FragColor=vec4(mix(col,fogC,fogF),1.);}`}));
grass.frustumCulled=false;scene.add(grass);
// fireflies
const FN=140,fp=new Float32Array(FN*3),fs=new Float32Array(FN);for(let i=0;i<FN;i++){fp[i*3]=Math.random();fp[i*3+1]=Math.random();fp[i*3+2]=Math.random();fs[i]=Math.random()}
const ffG=new THREE.BufferGeometry();ffG.setAttribute('position',new THREE.BufferAttribute(fp,3));ffG.setAttribute('s',new THREE.BufferAttribute(fs,1));
const fireflies=new THREE.Points(ffG,new THREE.ShaderMaterial({uniforms:{time:U.time,hero:U.hero},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
vertexShader:`attribute float s;uniform float time;uniform vec3 hero;varying float a;void main(){
vec3 p=vec3(mod(position.x*30.+time*.15*(s-.5)*3.+hero.x,30.)-15.+hero.x*0.,0.,0.);
p=vec3(hero.x+(position.x-.5)*30.+sin(time*.4+s*40.)*1.5,.4+position.y*2.2+sin(time*.7+s*20.)*.3,hero.z+(position.z-.5)*30.+cos(time*.35+s*30.)*1.5);
vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(2.5+2.*s)*(14./-mv.z)*1.5+1.;a=.45+.55*sin(time*(1.5+s*2.)+s*50.);}`,
fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(.95,.95,.7)*smoothstep(.5,0.,d)*a,1.);}`}));
fireflies.frustumCulled=false;scene.add(fireflies);
// teal needle strokes for tree canopies (collected by baobab())
const strokes=[];
function baobab(x,z){const g=new THREE.Group();g.position.set(x,H(x,z),z);scene.add(g);
mesh(new THREE.CylinderGeometry(.7,1.2,4,8),0x5a4658,0,2,0,g);
for(let i=0;i<6;i++){const a=i*1.05,b=mesh(new THREE.CylinderGeometry(.08,.25,2,5),0x5a4658,Math.cos(a)*.9,4.4,Math.sin(a)*.9,g);b.rotation.set(Math.sin(a)*.8,0,-Math.cos(a)*.8);
const cx=x+Math.cos(a)*1.7,cy=H(x,z)+5.2,cz=z+Math.sin(a)*1.7;
for(let k=0;k<260;k++){const u=Math.random()*6.283,v=Math.acos(2*Math.random()-1),r=.4+Math.random()*1.1,d=Math.random()*6.283,e=(Math.random()-.5)*2.4;
strokes.push(cx+Math.sin(v)*Math.cos(u)*r,cy+Math.cos(v)*r*.8,cz+Math.sin(v)*Math.sin(u)*r,Math.cos(d)*Math.cos(e),Math.sin(e),Math.sin(d)*Math.cos(e),Math.random())}}}
[[-9,-7],[11,-12],[15,8],[-14,10],[3,-20]].forEach(p=>baobab(...p));
{const n=strokes.length/7,sg=new THREE.InstancedBufferGeometry();
sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0]),3));sg.setIndex([0,1,2,1,3,2]);
const st=new Float32Array(strokes);const ib=new THREE.InstancedInterleavedBuffer(st,7,1);
sg.setAttribute('aC',new THREE.InterleavedBufferAttribute(ib,3,0));sg.setAttribute('aD',new THREE.InterleavedBufferAttribute(ib,3,3));sg.setAttribute('aR',new THREE.InterleavedBufferAttribute(ib,1,6));sg.instanceCount=n;
const sm=new THREE.Mesh(sg,new THREE.ShaderMaterial({uniforms:{time:U.time,fogC:{value:new THREE.Color(0x07060f)},fogD:{value:.018},lp:lanternU},side:THREE.DoubleSide,
vertexShader:`attribute vec3 aC,aD;attribute float aR;uniform float time,fogD;varying vec3 col;varying float fogF;
void main(){vec3 d=normalize(aD+vec3(sin(time*1.3+aR*30.)*.06,0.,0.));vec4 va=viewMatrix*vec4(aC-d*.28,1.),vb=viewMatrix*vec4(aC+d*.28,1.);
vec4 mv=mix(va,vb,position.y);vec2 dd=normalize((vb-va).xy+1e-5);mv.xy+=vec2(-dd.y,dd.x)*position.x*.035;gl_Position=projectionMatrix*mv;
col=mix(vec3(.18,.45,.45),vec3(.55,.95,.88),aR)*(.6+.5*aR);float z=length(mv.xyz);fogF=1.-exp(-fogD*fogD*z*z);}`,
fragmentShader:`varying vec3 col;varying float fogF;uniform vec3 fogC;void main(){gl_FragColor=vec4(mix(col,fogC,fogF),1.);}`}));
sm.frustumCulled=false;scene.add(sm)}
for(let i=0;i<22;i++)mesh(new THREE.ConeGeometry(rnd(.3,.8),rnd(.8,2.2),6),0x6a6478,rnd(-28,28),.6,rnd(-28,28));
scene.children.filter(m=>m.geometry&&m.geometry.type==='ConeGeometry').forEach(m=>m.position.y+=H(m.position.x,m.position.z));
const hero=new THREE.Group();scene.add(hero);
const P=(x,y,z,p)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
const M=(geo,c,x,y,z,p,em)=>{const m=mesh(geo,c,x,y,z,p);if(em)m.material.emissive.set(em);return m};
const body=P(0,0,0,hero),hips=P(0,.95,0,body),torso=P(0,0,0,hips);
const BR=0xd9a441,IN=0x3a4ba8,DK=0x1c2150,RD=0xc2452b;
const legs=[-1,1].map(s=>{const l=P(s*.17,0,0,hips);M(new THREE.CylinderGeometry(.1,.075,.9,7),DK,0,-.45,0,l);M(new THREE.CylinderGeometry(.095,.08,.42,7),BR,0,-.66,0,l);M(new THREE.BoxGeometry(.2,.13,.36),0x2a1a14,0,-.93,.07,l);M(new THREE.ConeGeometry(.1,.14,5),BR,0,-.9,.27,l).rotation.x=Math.PI/2;return l});
const rp=[[0,-.55],[.56,-.55],[.6,-.5],[.5,-.15],[.4,.2],[.3,.55],[.0,.6]].map(p=>new THREE.Vector2(p[0],p[1]));
const rg=new THREE.LatheGeometry(rp,14),rq=rg.attributes.position;
for(let i=0;i<rq.count;i++){const x=rq.getX(i),z=rq.getZ(i),y=rq.getY(i),f=1+.09*Math.sin(Math.atan2(z,x)*7)*(.6-y);rq.setX(i,x*f);rq.setZ(i,z*f)}
rg.computeVertexNormals();M(rg,IN,0,0,0,torso);
const hem=M(new THREE.TorusGeometry(.58,.035,5,16),BR,0,-.53,0,torso,0x5a3c00);hem.rotation.x=Math.PI/2;
const chest=M(new THREE.SphereGeometry(.34,10,8),0x9c7430,0,.42,.03,torso);chest.scale.set(1.05,.95,.8);
M(new THREE.CylinderGeometry(.33,.31,.12,10),BR,0,.02,0,torso,0x5a3c00);
M(new THREE.OctahedronGeometry(.09,0),0xffd23f,0,.42,.27,torso,0xff9a00);
const cloak=P(0,.72,-.3,torso);
for(let i=0;i<7;i++){const x=(i-3)*.13,h=1.2-Math.abs(i-3)*.11,p=P(x,0,0,cloak);M(new THREE.BoxGeometry(.125,h,.03),i%2?RD:0x9a2f1c,0,-h/2,0,p)}
const arms=[-1,1].map(s=>{const a=P(s*.44,.66,0,torso);M(new THREE.CylinderGeometry(.08,.065,.6,7),IN,0,-.3,0,a);
M(new THREE.CylinderGeometry(.09,.085,.26,7),BR,0,-.46,0,a);M(new THREE.SphereGeometry(.075,6,5),0x6a3d28,0,-.64,0,a);
const pd=M(new THREE.SphereGeometry(.22,8,6),BR,s*.03,.04,0,a);pd.scale.set(1.15,.55,1.05);return a});
const staff=P(0,-.64,.04,arms[1]);M(new THREE.CylinderGeometry(.035,.04,2.3,6),0xf4ead0,0,.2,0,staff);
M(new THREE.TorusGeometry(.17,.025,5,12),BR,0,1.18,0,staff).rotation.x=Math.PI/2.4;
const orb=M(new THREE.IcosahedronGeometry(.14,0),0xffd23f,0,1.36,0,staff,0xff9a00);
const head=P(0,.95,0,torso);
const hoodM=M(new THREE.SphereGeometry(.29,10,8),DK,0,.12,0,head);hoodM.scale.set(1,1.1,1.05);
M(new THREE.SphereGeometry(.2,8,6),0x07070d,0,.1,.13,head);
[-1,1].forEach(s=>M(new THREE.BoxGeometry(.07,.03,.03),0x7ff6ff,s*.08,.12,.26,head,0x40e0ff));
const pk=M(new THREE.ConeGeometry(.17,.4,6),DK,0,.34,-.2,head);pk.rotation.x=-.9;
M(new THREE.TorusGeometry(.27,.025,5,14),BR,0,.3,0,head).rotation.x=Math.PI/2;
const scarf=P(0,.1,-.28,head);M(new THREE.BoxGeometry(.15,.75,.03),RD,0,-.35,0,scarf);
const motes=[...Array(6)].map((_,i)=>M(new THREE.IcosahedronGeometry(.045,0),0xffd23f,0,0,0,hero,0xff9a00));
(window.tickers=window.tickers||[]).push((dt,ms)=>{const t=ms/1000;motes.forEach((m,i)=>{const a=t*1.4+i*1.05;m.position.set(Math.cos(a)*.85,1.1+.45*Math.sin(t*1.7+i*2),Math.sin(a)*.85)});
const mv=hero.userData.mv||0;cloak.children.forEach((c,i)=>{c.rotation.x=Math.sin(t*3+i*.8)*.1*(1+mv*1.5)+mv*.15*(i%2);c.rotation.z=(i-3)*.03*(1+mv)})});
hero.userData={mv:0,cast:0};const S={ph:0,mv:0,ca:0};
const sm=(c,t,k)=>c+(t-c)*k;
(window.tickers=window.tickers||[]).push((dt,ms)=>{const u=hero.userData,k=Math.min(1,dt*10),t=ms/1000;
S.mv=sm(S.mv,u.mv,k);u.cast=Math.max(0,u.cast-dt);S.ca=sm(S.ca,u.cast>0?1:0,Math.min(1,dt*14));S.ph+=dt*(5+S.mv*5)*S.mv;
const w=Math.sin(S.ph)*S.mv,bob=Math.abs(Math.cos(S.ph))*.07*S.mv,br=Math.sin(t*2)*.012;
legs[0].rotation.x=w*.85;legs[1].rotation.x=-w*.85;
arms[0].rotation.x=-w*.7*(1-S.ca)-S.ca*2.4;arms[0].rotation.z=-.12-S.ca*.5;
arms[1].rotation.x=w*.25-.5*(1-S.ca)-S.ca*2.6;arms[1].rotation.z=.12+S.ca*.5;
staff.rotation.x=-.15-S.ca*.3;
hips.position.y=.95+bob+br;torso.rotation.x=.14*S.mv-.08*S.ca;torso.rotation.y=-w*.18;torso.scale.y=1+br;
head.rotation.x=-.1*S.mv+.05*Math.sin(t*1.3)*(1-S.mv);head.rotation.y=.12*Math.sin(t*.8)*(1-S.mv);
cloak.rotation.x=.12+S.mv*.55+Math.sin(t*5+S.ph)*.06*(1+S.mv)+S.ca*.4;
scarf.rotation.x=.3+S.mv*.9+Math.sin(t*7)*.1;scarf.rotation.z=Math.sin(t*4)*.12*(1+S.mv);
orb.scale.setScalar(1+.25*Math.sin(t*4)+S.ca*1.2);orb.rotation.y=t*2});
const heroLight=new THREE.PointLight(0x9d6bff,1.6,12);heroLight.position.y=1.6;hero.add(heroLight);

// ---- hybrid ASCII: only props/hero/lanterns/walls are drawn as tiny dotted ASCII cells; grass etc. stay real ----
const ax_ramp0=" .,:;-=+*#%@".split(''),GW=32,GH=64,ac=document.createElement('canvas');ac.width=ax_ramp0.length*GW;ac.height=GH;
const ax_x=ac.getContext('2d');ax_x.fillStyle='#fff';ax_x.font='bold 54px monospace';ax_x.textAlign='center';ax_x.textBaseline='middle';
ax_ramp0.forEach((c,i)=>ax_x.fillText(c,i*GW+GW/2,GH/2+3));
const ax_d=ax_x.getImageData(0,0,ac.width,GH).data;const ax_cv=ax_ramp0.map((c,i)=>{let s=0;for(let y=0;y<GH;y++)for(let x=i*GW;x<i*GW+GW;x++)s+=ax_d[(y*ac.width+x)*4+3];return s});
const ax_order=ax_ramp0.map((c,i)=>i).sort((a,b)=>ax_cv[a]-ax_cv[b]);          // ramp sorted by measured glyph coverage
const ax_ramp=ax_order.map(i=>ax_ramp0[i]);
const ac2=document.createElement('canvas');ac2.width=ac.width;ac2.height=GH;const x2=ac2.getContext('2d');x2.fillStyle='#fff';x2.font=ax_x.font;x2.textAlign='center';x2.textBaseline='middle';
ax_ramp.forEach((c,i)=>x2.fillText(c,i*GW+GW/2,GH/2+3));
const ax_tex=new THREE.CanvasTexture(ac2);ax_tex.minFilter=ax_tex.magFilter=THREE.LinearFilter;
const mkRT=()=>{const t=new THREE.WebGLRenderTarget(1,1,{depthTexture:new THREE.DepthTexture(1,1)});t.depthTexture.type=THREE.UnsignedIntType;return t};
const rt=mkRT(),rtO=mkRT();
const A={tCol:{value:rt.texture},tDep:{value:rt.depthTexture},tObj:{value:rtO.texture},tObjDep:{value:rtO.depthTexture},atlas:{value:ax_tex},res:{value:new THREE.Vector2()},cell:{value:new THREE.Vector2(4,8)},
time:{value:0},near:{value:.1},far:{value:400}};
const post=new THREE.Scene(),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
post.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:A,
vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}`,
fragmentShader:`#define NR ${ax_ramp.length}.
uniform sampler2D tCol,tDep,tObj,tObjDep,atlas;uniform vec2 res,cell;uniform float near,far,time;varying vec2 v;
float linD(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
float bayer(vec2 p){p=mod(floor(p),4.);float a=mod(p.x+p.y*2.,4.);return fract((p.x*3.+p.y*5.+mod(p.x*p.y,3.))*.2371);}
void main(){
vec4 sc=texture2D(tCol,v);
vec2 px=v*res,cid=floor(px/cell),cs=cell/res,cc=(cid+.5)*cs,f=fract(px/cell);
vec4 o=texture2D(tObj,cc);
if(o.a<.5){gl_FragColor=sc;return;}
if(linD(texture2D(tDep,v).r)<linD(texture2D(tObjDep,cc).r)-.06){gl_FragColor=sc;return;}   // real grass in front of the prop
vec3 c=o.rgb;vec4 o1=texture2D(tObj,cc+cs*vec2(-.25,.25)),o2=texture2D(tObj,cc+cs*vec2(.25,-.25));
if(o1.a>.5)c=(c+o1.rgb)*.5;if(o2.a>.5)c=(c*2.+o2.rgb)/3.;
float l=dot(c,vec3(.2126,.7152,.0722));
l=clamp(pow(l*2.2,.7)+(bayer(cid)-.5)*.30,0.,.999);
float gi=floor(l*NR);
float g=texture2D(atlas,vec2((gi+f.x)/NR,f.y)).a;
float mx=max(c.r,max(c.g,c.b)),sat=(mx-min(c.r,min(c.g,c.b)))/(mx+.02);vec3 tint=mix(vec3(.62,.74,1.),c/(mx+.02)*1.1,clamp(.25+.55*sat,0.,.7));
vec3 fg=tint*(.22+.95*l);vec3 bg=vec3(.020,.028,.07)+c*.30;
gl_FragColor=vec4(mix(bg,fg,g),1.);}`})));
function resize(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2);R.setPixelRatio(d);R.setSize(w,h);rt.setSize(w*d,h*d);rtO.setSize(w*d,h*d);
A.res.value.set(w*d,h*d);const cols=+(ax_q.get('cols')||200),cw=w*d/cols;A.cell.value.set(cw,cw*2);cam.aspect=w/h;cam.fov=w<h?55:42;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function draw(){
scene.traverse(o=>{if(o.isLight)o.layers.enable(1);else if(o.isMesh&&!o.isInstancedMesh&&!o.userData.plain&&!(o.material.isMeshBasicMaterial&&o.material.fog===false)&&!o.material.isShaderMaterial)o.layers.set(1)});
const bgc=scene.background,cc=R.getClearColor(new THREE.Color()),ca=R.getClearAlpha();
cam.layers.set(0);R.setRenderTarget(rt);R.render(scene,cam);
cam.layers.set(1);scene.background=null;R.setClearColor(0x000000,0);R.setRenderTarget(rtO);R.render(scene,cam);
scene.background=bgc;R.setClearColor(cc,ca);cam.layers.set(0);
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
const lanterns=lanternPts.map(([x,z],li)=>{const y=H(x,z);lanternU.value[li].set(x,y+1.7,z);
mesh(new THREE.CylinderGeometry(.05,.05,1.6,5),0x2a2430,x,y+.8,z);
const b=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),new THREE.MeshBasicMaterial({color:0xffb347}));b.position.set(x,y+1.7,z);scene.add(b);
const l=new THREE.PointLight(0xff9a3c,.9,9);l.position.copy(b.position);scene.add(l);return {b,l}});
const moon=new THREE.Mesh(new THREE.SphereGeometry(7,20,14),new THREE.MeshBasicMaterial({color:0x7c3aed,fog:false}));moon.position.set(40,48,-120);scene.add(moon);
[[-60,-110,22,40],[-20,-120,30,56],[30,-115,20,34]].forEach(([x,z,r,h])=>{
const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,5),new THREE.MeshBasicMaterial({color:0x2b2158,fog:false}));m.position.set(x,h/2-6,z);scene.add(m);
const c=new THREE.Mesh(new THREE.ConeGeometry(r*.22,h*.2,5),new THREE.MeshBasicMaterial({color:0xe6e3f0,fog:false}));c.position.set(x,h-h*.1-6,z);scene.add(c)});
cam.far=400;
