/* Garden Above the Clouds. World units are metres. Y is up, the pool is y = 0. */
(()=>{
'use strict';
const T=THREE,$=id=>document.getElementById(id),V=(...a)=>new T.Vector3(...a),
{sin,cos,sqrt,abs,max,min,PI,pow}=Math,TAU=2*PI,clamp=(x,a=0,b=1)=>min(b,max(a,x)),
smooth=(a,b,t)=>{let k=clamp((t-a)/(b-a));return k*k*(3-2*k)},mix=(a,b,f)=>a+(b-a)*f;
let state=197695;
function R(a=0,b=1){state=(Math.imul(state,1664525)+1013904223)>>>0;return mix(a,b,state/4294967296)}
const C=(h)=>V(parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4),16)/255);
const canvas=$('vista'),scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.06,260),world=new T.Group();
scene.add(world);
const flight=$('flight');
let movie=false,movieStart=0,cinema=false,started=false;
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:devicePixelRatio<1.6,powerPreference:'high-performance',alpha:false})}
catch{ $('wait').innerHTML='<a style="color:white" href="rose.html">当前浏览器未能启动 WebGL，打开轻量版星河玫瑰</a>';return }
const set=value=>({value}),tex=new T.Texture();
tex.wrapS=T.MirroredRepeatWrapping;
const palettes=[
['d72f6f','ffa2b1','fff2cb','ffc9d1','39224b','533553','a76484','447b66','8798c6','ffdba4'],
['1649b1','53dbff','eefaff','a3c6ff','141643','242451','426497','20716d','275a99','b5ffff'],
['7d2ecc','c795ff','ffebee','efb7fc','301550','462859','984fb2','3e7169','644d9a','ffce9d']].map(row=>row.map(C));
const U={tick:set(0),film:set(0),flare:set(0),dome:set(tex),blue:set(0),lilac:set(0),flip:set(1),tap:set(new T.Vector4(0,0,0,-10)),ring:set(new T.Vector3(0,0,-10)),pool:set(null),size:set(new T.Vector2())};
const keys='ruby light pearl fogHue shadow earth shrub jade water glint'.split(' ');
keys.forEach((k,i)=>U[k]=set(palettes[0][i].clone()));
const shared=`
uniform float tick,film,flare,blue,lilac,flip;
uniform vec3 ruby,light,pearl,fogHue,shadow,earth,shrub,jade,water,glint;
uniform vec4 tap;
uniform vec3 ring;
vec3 hazy(vec3 c,float d){
 float farD=max(0.,d-8.);
 return mix(c,mix(fogHue,vec3(.52,.53,.86),.26),min(.89,1.-exp(-.014*farD-.000071*farD*farD)));
}
vec3 grad(vec3 a,vec3 b,float v){return mix(a,b,clamp(v,0.,1.));}
float bell(float x,float w){return 1./(1.+x*x/(w*w));}
`;
function mat(v,f,opt={}){return new T.ShaderMaterial({uniforms:U,vertexShader:shared+v,fragmentShader:shared+f,side:T.DoubleSide,...opt})}
function obj(g,m,parent=world){const o=new T.Mesh(g,m);parent.add(o);return o}
const sky=obj(new T.SphereGeometry(190,48,32),mat(`
 varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,`varying vec3 ray;uniform sampler2D dome;
 void main(){
 vec3 n=normalize(ray);n.y*=flip;
 float u=.405+atan(n.x,-n.z)*.63661977+sin(tick*.021)*.009;
 float v=.46+asin(n.y)*.965;
 vec3 c=texture2D(dome,vec2(u,clamp(v,0.,1.))).rgb;
 c=mix(c,vec3(.117,.094,.32),smoothstep(.87,1.04,v));
 c=mix(c,vec3(.53,.45,.69),smoothstep(0.,.46,-v));
 float l=dot(c,vec3(.28,.55,.17));
 vec3 night=vec3(.017,.028,.15)+pow(l,2.4)*vec3(.31,.64,.85)+c.b*.12;
 c=mix(c,night,blue);
 c=mix(c,vec3(.13,.03,.33)+l*l*vec3(.83,.46,.75)+vec3(.1,.045,.05)*c,lilac);
 gl_FragColor=vec4(c+.001,1.);}
`,{depthWrite:false,side:T.BackSide}),scene);sky.renderOrder=-20;sky.frustumCulled=false;
// Batch marble, gold, rock, vines, foliage, and tiny flowers into one draw.
let positions=[],normals=[],indices=[],kinds=[],uvs=[];
const groups=new Map();
const tmp=new T.Object3D(),normalMatrix=new T.Matrix3(),v=V();
function put(g,type,x,y,z,w=1,h=w,d=w,rx=0,ry=0,rz=0,variation=R()){
 tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
 normalMatrix.getNormalMatrix(tmp.matrix);
 const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,base=positions.length/3;
 for(let i=0;i<p.count;i++){
 v.fromBufferAttribute(p,i).applyMatrix4(tmp.matrix);positions.push(v.x,v.y,v.z);
 v.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);normals.push(v.x,v.y,v.z);
 kinds.push(type,variation);uvs.push(u?u.getX(i):0,u?u.getY(i):0)
 }
 const key=(Math.floor(x/6)+20)*100+Math.floor(z/6);
 if(!groups.has(key))groups.set(key,[]);
 let ids=groups.get(key);
 if(g.index)for(const i of g.index.array)ids.push(i+base);else for(let i=0;i<p.count;i++)ids.push(base+i)
}
const box=new T.BoxGeometry(),col=new T.CylinderGeometry(1,1,1,20),twig=new T.CylinderGeometry(.62,1,1,3,1,true),
rock=new T.IcosahedronGeometry(1,0),orb=new T.SphereGeometry(1,8,6),gem=new T.OctahedronGeometry(1);
function tube(points,r,k,steps=18){
 put(new T.TubeGeometry(new T.CatmullRomCurve3(points),steps,r,6,false),k,0,0,0)
}
function disk(x,y,z,r,h,k){put(col,k,x,y,z,r,h,r)}
function hoop(x,y,z,r,t,k){put(new T.TorusGeometry(r,t,6,76),k,x,y,z,1,1,1,PI/2)}
const leaf=new T.PlaneGeometry(1,1,2,3);
for(let i=0;i<12;i++){
 const p=leaf.attributes.position,a=p.getX(i),b=p.getY(i)+.5;
 p.setXYZ(i,a*(.04+pow(sin(b*PI),.7)),.5*b-.52*b*b+.16*abs(a)+.08*sin(PI*b),b)
}
leaf.computeVertexNormals();
const scatter=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
function branch(x,y,z,height,a,s=1){
 const dx=sin(a)*height*.22,dz=cos(a)*height*.22;
 put(twig,4,x+dx*.5,y+height*.5,z+dz*.5,.014*s,height*1.03,.014*s,.22,a);
 scatter(5,j=>{
 let t=.12+j*.184;
 put(leaf,5,x+dx*t,y+t*height,z+dz*t,R(.105,.24)*s,s*.65,R(.28,.59)*s,R(-.96,.38),a+j*2.45,R(-.84,.84))
 });
 return V(x+dx,y+height,z+dz)
}
function tuft(x,y,z,k){
 let size=R(.45,1.15)*k;
 scatter(6,i=>put(leaf,5,x,y,z,R(.15,.4)*size,size*.66,R(.45,1.09)*size,R(-1.45,-.14),i*2.4+x,R(-.46,.46)));
 if(R()<.7){
 let h=R(.58,1.38)*size;
 put(twig,4,x,y+h/2,z,.012,h,.012);
 scatter(6,i=>{let a=2.4*i,r=(1-i/10)*.092*size;put(gem,6,x+sin(a)*r,y+h*(.6+i*.05),z+cos(a)*r,.053*size,.079*size,.053*size,0,a,.5)})
 }
}
// The island has an eroded, tapered underside and smaller outlying gardens.
function island(x,y,z,r,h,main=false){
 const S=main?86:26,G=new T.BufferGeometry(),pos=[],ix=[];
 const ridges=Array.from({length:S},()=>R(.94,1.07));
 for(let i=0;i<8;i++)for(let j=0;j<S;j++){
 let a=j*TAU/S,k=(j+1)%S+i*S,b=j+i*S,D=r*[.001,.61,.89,1,.952,.73,.34,.001][i]*ridges[j]*R(.94,1.05);
 pos.push(sin(a)*D,-h*[0,.012,.024,.064,.22,.47,.78,1][i]*R(.84,1.15),cos(a)*D);
 if(i)ix.push(b-S,b,k,k,k-S,b-S)
 }
 G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setIndex(ix);G.computeVertexNormals();put(G,3,x,y,z);
 scatter(main?90:22,()=>{
 const a=R(0,TAU),rad=R(.68,.95)*r,S=R(.06,.21)*r;
 put(rock,3,x+sin(a)*rad,y-S*(main?2.55:1.33),z+cos(a)*rad,S,S*R(1.4,2.5),S,.2,a,.1);
 if(!main)put(rock,7,x+sin(a)*rad,y,z+cos(a)*rad,S*1.3,S*.66,S*1.3,.2,a,.1)
 })
 if(!main){
 const keep=state;
 scatter(40,i=>{
 let a=R(0,TAU),xx=x+sin(a)*r*.941,zz=z+cos(a)*r*.941,b=R(.17,.83)*r;
 put(twig,4,xx,y-b/2,zz,r*.021,b,r*.023,.05,a,PI);
 put(rock,7,xx,y-.08*r,zz,r*.14,.14*r,r*.14,.04,a);
 put(gem,7,xx,y-b*.6,zz,r*.054,b*.36,r*.064,.04,a);
 });
 state=keep;
 scatter(13,()=>{let a=R(0,TAU),q=R(.24,.7)*r;put(new T.ConeGeometry(1,1,6),4,x+sin(a)*q,y+r*.14,z+cos(a)*q,r*.085,r*R(.24,.69),r*.085)});
 if(r>4){
 disk(x,y+.14,z,r*.33,.5,1);
 scatter(8,j=>disk(x+sin(j*PI/4)*r*.28,y+r*.28,z+cos(j*PI/4)*r*.28,.032*r,.56*r,1));
 disk(x,y+.56*r,z,r*.35,.28,1);
 put(new T.SphereGeometry(1,16,8,0,TAU,0,PI/2),2,x,y+.58*r,z,r*.31,r*.29,r*.31);
 put(gem,2,x,y+.94*r,z,.22,.16*r,.22)
 }
 }
}
island(0,-.55,4,16.7,15,true);
for(let a of [[-18,5.1,-33,4.4],[21,6.7,-41,5.2],[-34,10,10,4],[30,2,18,4],[-26,3,30,3],[14,4,-60,3.3],[-12,5,-62,1.8],[43,12,1,3.6],[-45,-3,-38,5]])island(...a,a[3]*1.54);
disk(0,-.86,4,15.65,.43,3);
// White limestone causeway with brass inlays.
for(let i=0;i<19;i++){
 let z=6+i*.921,y=.082-.11*max(i-11,0),w=1.32+.34*smooth(8,13,z);
 put(box,1,0,y-.14,z,w*2,.25,.898);
 for(let j of [-1,1])put(box,2,j*(w-.14),y-.011,z,.026,.009,.88);
 if(i%2===0)put(box,2,0,y-.01,z,.16,.008,.16,0,PI/4)
}
const blooms=[];
function flower(p,r,tilt,a,group=0){
 blooms.push({p,r,tilt,a,group,tone:R(),delay:R(.01,.35),seed:R(-1,1)})
}
function pillar(x,z,h,r,y=0){
 disk(x,y+h/2,z,r,h,1);
 for(let [t,w,d,k] of [[0,1.62,.29,1],[.09,1.43,.13,1],[.121,1.35,.055,2],[.148,1.21,.084,1],[.88,1.06,.035,2],[.91,1.24,.115,1],[.95,1.46,.056,2],[.986,1.61,.178,1]])disk(x,y+t*h,z,r*w,d,k)
 scatter(12,i=>{let a=i*PI/6;put(twig,1,x+r*sin(a),y+h*.52,z+r*cos(a),r*.093,h*.72,r*.093)});
}
function gate(x,z,r,h,hero){
 const thick=r*.12;
 for(let j of [-1,1])pillar(x+j*r,z,h,thick);
 for(let [q,t,k] of [[1,.125,1],[1.11,.036,1],[.886,.023,2],[1.142,.014,2],[.937,.018,1]]){
 let arc=new T.TorusGeometry(r*q,r*t,10,48,PI);
 put(arc,k,x,h,z);
 }
 scatter(19,i=>{
 const a=PI*(i+1)/20;
 put(gem,2,x+cos(a)*r,h+sin(a)*r,z+thick*1.064,.054*r,.021*r,.022*r,0,0,a)
 });
 put(gem,2,x,h+1.16*r,z,.123*r,.212*r,.12*r);
 if(!hero)return;
 for(let j of [-1,1]){
 let pts=[];
 scatter(43,i=>{
 const t=i/42,a=max(0,(t-.46)/.54)*PI*.5,b=TAU*t*2.74;
 const p=V(x+j*(r*cos(a)+.34*sin(b)),h*min(t/.46,1)+r*sin(a),z+.41*cos(b));pts.push(p);
 scatter(5,k=>put(leaf,5,p.x,p.y,p.z,.24,.47,R(.34,.58),R(-1.38,1.5),k*1.25+b,R(-1.4,1.4)));
 if(i%2===0)flower(p.clone().add(V(R(-.16,.16),.04,.13)),R(.13,.32),R(.25,2.12),R(-1.8,1.8),1)
 });tube(pts,.042,4,90)
 }
 scatter(24,i=>{
 let a=R(.29,2.84),x1=r*cos(a),y=h+r*sin(a)-.2,d=R(.28,1.16);
 put(twig,2,x1,y-d/2,z,d*.006,d,d*.006);
 put(gem,8,x1,y-d,z,.053,.144,.053)
 });
}
gate(0,15.8,2.63,3.42,true);
for(let side of [-1,1]){
 gate(side*7.55,-5.8,1.94,3.42,false);
 for(let i=0;i<4;i++){
 const x=side*(9.84+.56*sin(i)),z=-2+i*4;
 pillar(x,z,3.9,.232);
 put(gem,8,x,4.31,z,.17,.44,.17)
 }
}
for(let j of [-1,1]){
 for(let z of [6.9,10.8,14.5,18.8,21.7]){
 let x=(z>10?1.96:1.54)*j,y=z>17?-(z-17)*.11:0;
 pillar(x,z,1.04,.124,y);disk(x,y+1.12,z,.19,.072,2);
 put(gem,8,x,y+1.4,z,.14,.26,.14);
 }
}
for(let r of [1.18,1.38,5.66,5.84])hoop(0,.041,0,r,.031,2);
disk(0,-.12,0,1.09,.37,1);disk(0,.08,0,1,.07,2);disk(0,.119,0,.89,.06,1);
for(let i=0;i<26;i++){
 let a=TAU*i/26;
 put(orb,2,1.07*sin(a),.156,1.07*cos(a),.066,.045,.066)
}
function bed(x,z,scale,k){
 const y=-.16;
 put(rock,7,x,y,z,scale,scale*.39,scale,.05,R(0,PI));
 tuft(x,y+.25*scale,z,scale);
 if(k){
 let h=R(.7,1.84)*scale;
 const p=branch(x,y+.19,z,h,R(0,TAU),scale);
 flower(p,scale*R(.19,.48),R(.09,1.36),R(-PI,PI))
 }
}
for(let j of [-1,1]){
 scatter(46,i=>{
 const z=R(6,17.7),x=R(2.02,4.65);
 bed(j*x,z,R(.64,1.05),i%2===0)
 });
 scatter(22,i=>{
 const z=6.6+i*.48,x=j*R(1.72,2.2);
 const p=branch(x,0,z,R(.62,1.71),-j*1.37);
 flower(p,R(.17,.39),R(.44,1.23),-j*R(.4,2.35))
 })
}
scatter(132,i=>{
 let a=R(.29,TAU-.29),r=R(5.92,9.48);
 bed(r*sin(a),r*cos(a),R(.6,1.28),i%2===0)
});
scatter(74,i=>{
 let a=R(.41,TAU-.41),r=R(4.42,6.02);
 bed(r*sin(a),r*cos(a),R(.46,.87),i%2===0)
});
scatter(55,i=>{
 let a=R(.63,TAU-.63),r=R(2.4,4.82),x=r*sin(a),z=r*cos(a);
 put(leaf,5,x,.019,z,.41,.075,.49,0,a);
 if(i%4===1)flower(V(x,.03,z),R(.16,.26),.2,a,1)
});
scatter(148,i=>{
 const a=R(0,TAU),r=R(10.45,13.94),x=sin(a)*r,z=cos(a)*r+2.5;
 if(abs(x)<3.9)return;
 put(rock,7,x,.01,z,1.68,R(.27,.58),1.82,.14,a,.22);

});
const sprig=new T.BufferGeometry(),buds=[],budsIndex=[];
scatter(5,i=>{
 let a=i*TAU/5,n=buds.length/3;buds.push(0,0,0);
 for(let k=0;k<5;k++){
 let q=k*PI*.5;let x=.62+.5*cos(q),z=.39*sin(q);
 buds.push(x*cos(a)-z*sin(a),.52*x+.12*z,x*sin(a)+z*cos(a));
 }
 for(let j=0;j<4;j++)budsIndex.push(n,n+j+1,n+j+2)
});
attrib(sprig,'position',buds,3);sprig.setIndex(budsIndex);sprig.computeVertexNormals();
const keepSeed=state;
scatter(205,i=>{
 const x=R(4,11.7)*(i%2?1:-1),z=R(-5,17.6);
 if(x*x+(z-4)**2>205)return;
 const k=R(.64,1.27),y=R(.035,.46);
 put(rock,7,x,y-.35,z,k,.68*k,k,.2,x,.2);
 for(let j=0;j<7;j++){
 const a=R(0,6.28),q=R(.22,.98)*k;
 put(sprig,6,x+q*cos(a),y+.43*k-.16*q+R(-.18,.15),z+q*sin(a),.13,.13,.13,.35*sin(i),q,.2)
 }
});
state=keepSeed;
// Shared detailed stem for the focal rose.
window.Rose3D={Ae:T.Vector2,F:T.Vector3,Ki:T.PlaneGeometry,mt:T.ShaderMaterial,Ut:T.Mesh,Wi:T.Group,Yt:T.DoubleSide,Ti:T.AdditiveBlending,At:T.BufferGeometry,Je:T.Float32BufferAttribute,gi:T.BufferAttribute,ra:T.Points,zu:T.CanvasTexture,Fl:T.CatmullRomCurve3,td:T.TubeGeometry,Mt:T.MathUtils,Hi:T.Quaternion};
const model=assembleRose({vertex:'',petal:'',leaf:''}),stem=model.stem({},.92,.837);
put(stem.geometry,9,0,2.21,0,.84,.84,.84,0,.06,0);
const garden=new T.BufferGeometry();
function attrib(g,key,values,n){g.setAttribute(key,new T.Float32BufferAttribute(values,n))}
attrib(garden,'position',positions,3);attrib(garden,'normal',normals,3);attrib(garden,'kind',kinds,2);attrib(garden,'uv',uvs,2);
positions=normals=kinds=uvs=indices=null;
const land=new T.Group();world.add(land);const material=mat(`
 attribute vec2 kind;varying vec3 hue,wp;varying vec2 code,texel;
 void main(){
 vec3 p=position;vec3 n=normal;
 float k=kind.x,r=kind.y;
 if(abs(k-5.)<.1)p.x+=.04*uv.y*sin(p.x*1.5+p.z+tick*1.3);
 vec3 eye=normalize(cameraPosition-p);
 float f=abs(dot(eye,n)),edge=pow(1.-f,3.),nl=dot(n,vec3(-.67,.64,-.39)),s=nl*.5+.5;
 vec3 refl=reflect(-eye,n);
 float spec=pow(max(dot(refl,normalize(vec3(-1.,.52,-.39))),.0),18.);
 float ao=smoothstep(-.42,1.2,p.y);
 vec3 c;
 if(k<1.5){
 c=grad(vec3(.43,.34,.53),vec3(1.,.95,.87),s*1.35)+vec3(.14,.068,.017)*edge;
 c*=1.-blue*.25-lilac*.09;
 }else if(k<2.5){
 c=mix(vec3(.44,.18,.14),glint,clamp(s+.18*sin(refl.y*17.)+.35*edge,0.,1.))+spec;
 }else if(k<3.5){
 c=grad(shadow,shrub,.59*s+.29*r)*(.7+.3*ao);
 c=mix(c,fogHue,.61*smoothstep(1.,13.,-p.y));
 }else if(k<5.5){
 c=grad(shadow*.46,jade,.14+.69*s+.17*r)*(.57+.51*ao);
 c+=vec3(1.,.66,.28)*(.27*edge+.27*spec)*ao;
 }else if(k<6.5)c=mix(vec3(.49,.28,.72),pearl,s*.57+r*.45);
 else if(k<7.5){
 c=grad(shadow*.51,mix(jade,shrub,smoothstep(.34,.97,r)),.31+.7*s)*(.55+.45*ao);
 if(p.y>2.)c+=light*(.19+.24*s);
 }else if(k<8.5)c=glint*(.77+.41*s)+.18*edge;
 else c=grad(jade*.4,glint,.02+s*.32+edge*.58)+.5*spec+.08*light;
 wp=p;hue=c;code=kind;texel=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`varying vec3 hue,wp;varying vec2 code,texel;
 void main(){
 if(cameraPosition.y<0.&&wp.y<.025)discard;vec3 c=hue;
 if(code.x==5.||code.x==9.){
 float peak=abs(fract(texel.x)-.5);
 c+=vec3(.17,.09,.035)*bell(peak,.019);
 c+=vec3(.05,.041,.018)*bell(fract((texel.y-peak*.37)*8.)-.5,.08);
 }
 if(code.x==1.&&wp.y<.13)c*=.88+.1*(1.-smoothstep(.2,1.25,abs(wp.x)))+.036*sin(wp.z*1.6+wp.x*3.);
 if(code.x==1.)c+=.021*sin(wp.x*12.+wp.y*6.+sin(wp.z*17.+wp.y*14.));
 gl_FragColor=vec4(hazy(c,length(cameraPosition-wp)),1.);}
`);
for(const ids of groups.values()){
 let g=new T.BufferGeometry();g.attributes=garden.attributes;g.setIndex(ids);
 const box=new T.Box3();
 for(const i of ids)box.expandByPoint(v.fromBufferAttribute(g.attributes.position,i));
 g.boundingSphere=box.getBoundingSphere(new T.Sphere());
 obj(g,material,land)
}
groups.clear();
// Each flower has separate pose, petal folds, flowering delay and light.
const hero=V(-.115,2.98,0);
const pieces=model.petals({}).children.filter(o=>o.isMesh);
function petals(full){
 let pos=[],bud=[],no=[],bn=[],uv=[],idx=[],blade=[];
 for(let i=0;i<pieces.length;i++){
 if(!full&&((i>=6&&i<12)||(i>=17&&i<22)||(i>=26&&i<29)))continue;
 const m=pieces[i],a=m.geometry.attributes,b=pos.length/3,q=full?2:12,N=36/q;
 for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){
 const l=(37*y+x)*q;
 for(const [attr,out] of [[a.position,pos],[a.bud,bud],[a.normal,no],[a.budN,bn]]){
 v.fromBufferAttribute(attr,l).applyQuaternion(m.quaternion);out.push(v.x,v.y,v.z)
 }
 uv.push(a.uv.getX(l),a.uv.getY(l));blade.push(...m.material.uniforms.blade.value.toArray());
 const j=b+y*(N+1)+x;
 if(x<N&&y<N)idx.push(j,j+1,j+N+1,j+N+1,j+1,j+N+2)
 }
 }
 const g=new T.InstancedBufferGeometry();
 for(let [s,t,k] of [['position',pos,3],['bud',bud,3],['normal',no,3],['budN',bn,3],['uv',uv,2],['blade',blade,2]])attrib(g,s,t,k);
 g.setIndex(idx);
 const list=full?[{p:hero,r:1.765,a:.08,tilt:.57,seed:.2,delay:0,tone:.1,group:2}]:blooms;
 const attr=(s,arr,k)=>g.setAttribute(s,new T.InstancedBufferAttribute(new Float32Array(arr),k));
 attr('root',list.flatMap(b=>[...b.p.toArray(),b.r]),4);
 attr('pose',list.flatMap(b=>[b.a,b.tilt,b.seed,b.tone]),4);
 attr('pattern',list.flatMap(b=>[b.group,b.delay]),2);g.instanceCount=list.length;
 let o=obj(g,mat(`
 attribute vec4 root,pose;
 attribute vec3 bud,budN;
 attribute vec2 pattern,blade;
 varying vec3 wp,nm;
 varying vec4 detail;
 varying vec2 texel;
 mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
 void main(){
 float big=step(1.5,pattern.x),distanceToCore=length(root.xz);
 float wave=smoothstep(14.2,16.5,film-distanceToCore*.077-pattern.y);
 float bloom=mix(.38+.072*pose.z+.27*wave,.672,pattern.x);
 if(big>.5)bloom=.052+.599*smoothstep(10.75,14.99,film);
 float hit=1.-smoothstep(.001,.08,distance(tap.xyz,root.xyz));
 float d=tick-tap.w;
 bloom=mix(bloom,.065,hit*smoothstep(0.,.54,d)*(1.-smoothstep(.56,2.33,d)));
 float level=smoothstep(.038+.165*blade.x+.018*blade.y+.027*uv.y,.745+.052*blade.x,bloom);
 float f=level*(1.-.075*blade.x);
 vec3 p=mix(bud,position,f);
 p.y+=.13*level*(1.-level)*uv.y+.021*uv.y*uv.y*sin(tick*.72+blade.y*4.)*level;
 vec3 n=mix(budN,normal,f);
 mat2 A=rot(-pose.y-.025*sin(tick*.71+pose.z*20.)),B=rot(pose.x);
 p.yz=A*p.yz;p.xz=B*p.xz;n.yz=A*n.yz;n.xz=B*n.xz;
 wp=root.xyz+p*root.w*.48;nm=n;texel=uv;
 detail=vec4(blade.x,blade.y,pose.w,big);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,`
 varying vec3 wp,nm;varying vec4 detail;varying vec2 texel;
 void main(){
 vec3 n=normalize(nm),eye=normalize(cameraPosition-wp);
 if(dot(n,eye)<0.)n=-n;
 vec3 r=reflect(-eye,n);
 float rim=pow(1.-max(dot(n,eye),0.),2.);
 float t=detail.x,j=detail.y,v=texel.y,u=2.*texel.x-1.;
 float edge=max(0.,min(1.-v,(1.-abs(u))*.6));
 float sun=dot(n,normalize(vec3(-.65,.66,.32)))*.5+.5;
 float wave=sin(6.*r.y+2.*r.x+4.*v+.3*tick+j);
 float stripe=bell(.55*r.x+.78*r.y-.39*r.z+.19,.042)+.6*bell(r.y+.56,.036);
 float high=bell(edge,.018);
 vec3 palette=mix(ruby,light,detail.z*.73);
 palette=mix(palette,pearl,smoothstep(.72,.98,detail.z)*.74);
 vec3 c=mix(shadow*.49,palette,.38+.53*v+.18*sun);
 c=mix(c,light,(.44+.38*t)*v*sun)+.063*wave*v;
 c=grad(c,pearl,.24*rim+high*.52+.38*pow(v,5.)*sun);
 if(detail.w>.5){
 float veins=sin(31.*u+4.*sin(7.*v+u*6.+j)+2.5*v);
 float crack=bell(sin(10.*r.x-4.*r.y+6.*v+j*4.+.43*sin(11.*u+v*5.)),.07);
 float gl=pow(max(0.,dot(r,normalize(vec3(-.59,.58,.6)))),18.);
 float facet=.14*stripe+.1*wave+.09*crack+.037*veins*veins*v+.12*gl;
 c=mix(shadow*.66,ruby,.135+.59*v+.05*t);
 c=grad(c,light,facet+.35*rim+.22*sun+.18*v+.14*t);
 c+=vec3(.99,.78,.55)*(.12*crack+.16*stripe+.084*gl+.052*sin(15.*u+v*6.+j)*v);
 c+=pearl*(.12*rim+.16*pow(v,5.)+.34*gl+.23*stripe+.016*veins*veins*v);
 c*=.86+.16*sun+.06*v;c=grad(c,pearl,.91*bell(edge,.006)+.24*bell(edge,.043)+.13*flare);
 }
 gl_FragColor=vec4(hazy(c,distance(wp,cameraPosition)),1.);
 }`));
 o.frustumCulled=false;return o
}
const field=petals(false);petals(true);
// A second camera under the pool captures a scaled planar reflection.
const mirror=new T.PerspectiveCamera(),reflection=new T.WebGLRenderTarget(512,320);
U.pool.value=reflection.texture;
const pond=obj(new T.CircleGeometry(5.91,110).rotateX(-PI/2),mat(`
 varying vec3 wp;
 void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}
`,`
 uniform vec2 size;uniform sampler2D pool;varying vec3 wp;
 void main(){
 vec2 p=wp.xz;
 float dist=length(p),d=length(p-ring.xy),age=tick-ring.z;
 float ripple=bell(d-1.55*age,.32)*(1.-smoothstep(0.,3.,age));
 vec2 uv=gl_FragCoord.xy/size;
 float w=.55*sin(5.*p.x+17.*p.y+sin(p.y*12.+tick)+tick)+.4*sin(8.*p.x-22.*p.y+tick)+.24*cos(57.*p.y+1.7*tick);
 float rip=sin(28.*d-age*42.)*ripple;
 uv.y=1.-uv.y+.006*w+.022*rip;
 uv.x+=.003*sin(p.y*24.+tick);
 vec3 m=texture2D(pool,uv).rgb;
 float f=pow(1.-normalize(cameraPosition-wp).y,2.);
 vec3 c=mix(mix(shadow,water,.49+.11*w),m,.54+.3*f);
 c+=glint*(.36*ripple*(1.+rip)+.23*bell(dist-1.84-.14*sin(tick),.028)+.17*bell(dist-2.1-.14*cos(tick),.013));
 gl_FragColor=vec4(hazy(c,length(wp-cameraPosition)),1.);}
`));pond.position.y=.016;
// Atmospheric depth: irregular clouds glide past the entrance at different depths.
const mistTex=(()=>{
 let c=document.createElement('canvas');c.width=c.height=256;let b=c.getContext('2d');
 scatter(100,i=>{
 let a=R(0,TAU),d=R(0,85),x=128+d*cos(a),y=128+d*sin(a),s=R(26,63)*(1-d*.004);
 let g=b.createRadialGradient(x,y,0,x,y,s);
 g.addColorStop(0,'rgba(255,255,255,.49)');g.addColorStop(1,'rgba(255,255,255,0)');
 b.fillStyle=g;b.fillRect(x-s,y-s,2*s,2*s)
 });return new T.CanvasTexture(c)
})();
const clouds=[];
function vapor(x,y,z,w,h,alpha){
 let o=new T.Sprite(new T.SpriteMaterial({map:mistTex,color:0xffe4f1,opacity:alpha,transparent:true,depthWrite:false}));
 o.scale.set(w,h,1);o.position.set(x,y,z);world.add(o);clouds.push([o,x,alpha])
}
for(let j of [-1,1]){
 vapor(j*6.8,4.8,38,15,7,.79);
 vapor(j*10,1,30,19,8,.84);
 vapor(j*13,-.21,20,23,10,.8);vapor(j*9,-.5,24,18,7,.78);vapor(j*7,3.6,40,14,10,.94)
}
scatter(33,i=>{let a=TAU*i/33;vapor(29*sin(a),R(-9,-3.5),29*cos(a),R(17,32),R(6,13),R(.32,.76))});
const butterflies=[];
function butterfly(){
 const g=new T.Group(),wings=[];
 const shape=new T.Shape();
 shape.moveTo(0,.06);shape.bezierCurveTo(.45,.91,1.39,1.13,.83,.29);shape.quadraticCurveTo(.76,.09,.45,.04);
 shape.bezierCurveTo(1.04,-.14,.54,-1.04,.22,-.51);shape.quadraticCurveTo(.04,-.29,0,.06);
 const wing=new T.ShapeGeometry(shape,10).rotateX(-PI/2);
 const silk=mat(`varying vec2 uvw;void main(){uvw=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec2 uvw;void main(){float a=atan(uvw.y,uvw.x);
 float v=abs(sin(a*9.+uvw.x*1.9));vec3 c=grad(glint,pearl,v*.83);
 gl_FragColor=vec4(mix(shadow,c,smoothstep(.0,.65,length(uvw))*.58+.42*v)+.19,1.);}`);
 for(let j of [-1,1]){let o=obj(wing,silk,g);o.scale.x=j;wings.push(o)}
 let body=obj(orb,new T.MeshBasicMaterial({color:0x663c5f}),g);body.scale.set(.048,.061,.37);
 world.add(g);g.scale.setScalar(R(.165,.235));butterflies.push([g,...wings])
}
scatter(6,butterfly);
// Luminous points are distributed in 3D. The seed attribute selects pollen, sparkles, petals or fireflies.
const points=[],seeds=[];
function speck(x,y,z,type,size){points.push(x,y,z);seeds.push(type,size,R(),R())}
scatter(1400,i=>speck(R(-19,19),R(.1,12),R(-10,23),0,R(.061,.192)));
scatter(160,i=>speck(R(-12,12),R(0,10),R(-10,19),1,R(.055,.136)));
scatter(220,i=>speck(0,0,0,2,R(.075,.236)));
scatter(270,i=>speck(0,0,0,3,R(.081,.278)));
scatter(720,i=>speck(R(-55,55),R(4,39),R(-63,-13),4,R(.035,.17)));
for(let j of [-1,1])for(let z of [6.9,10.8,14.5,18.8,21.7])speck((z>10?1.96:1.54)*j,1.41-max(0,z-17)*.132,z,5,1.28);
let dust=new T.BufferGeometry();attrib(dust,'position',points,3);attrib(dust,'seed',seeds,4);
const fire=new T.Points(dust,mat(`
 attribute vec4 seed;uniform vec2 size;varying vec4 meta;
 void main(){
 vec3 p=position;float k=seed.x,b=seed.z*6.283,a=seed.w,t=tick*(.38+a*.41);
 float intensity=.26+.74*pow(.5+.5*sin(t*3.+b),2.);
 if(k==0.)p+=vec3(.38*sin(t+b),.24*cos(t*1.6+b),.22*sin(t*.8+b));
 if(k==1.){p.y=mod(p.y-t*.91,10.);p.x+=sin(t+b)*.74;p.z+=cos(t+b)*.58;intensity=.89;}
 if(k==2.||k==3.){
 float dt=k==2.?tick-tap.w:film-13.54;
 float q=clamp((dt-a*.64)/2.84,0.,1.),ang=b+1.34*q;
 float rad=(1.-pow(1.-q,3.))*(.92+3.68*a);
 p=(k==2.?tap.xyz+vec3(0.,length(tap.xyz-vec3(-.115,2.98,0.))<.1?1.39:.21,.25):vec3(0.,4.06,0.))+vec3(cos(ang)*rad,rad*sin(27.*b)+q*1.92-1.26*q*q,sin(ang)*rad);
 intensity=smoothstep(0.,.1,q)*(1.-smoothstep(.22,1.,q));
 }
 if(k==5.)intensity=.93;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp(size.y*seed.y/max(.1,-mv.z),1.5,126.);
 meta=vec4(k,intensity*min(1.,-mv.z*2.),b,t);
 gl_Position=projectionMatrix*mv;
 }`,`
 varying vec4 meta;
 void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;
 float a=exp(-4.7*d)*.62+exp(-38.*d);
 vec3 c=mix(glint,pearl,.78); if(meta.x==3.||meta.x==2.){a*=1.8;c+=.33;}
 if(meta.x==1.){
 float angle=meta.z+meta.w; p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
 p.x/=.2+.55*abs(cos(angle*1.47));p.x+=.46*p.y*p.y;
 if(dot(p,p)>.83)discard;c=mix(light,pearl,p.y*.45+.41);a=1.;
 }else if(meta.x==5.){c=glint;a=.68*exp(-6.*d)+exp(-58.*d);}
 else if(meta.z<2.9)a+=.53*(bell(p.x,.06)+bell(p.y,.06))*(1.-d);
 gl_FragColor=vec4(c,a*meta.y);}
`,{transparent:true,depthWrite:false}));fire.frustumCulled=false;world.add(fire);

let current=0,time=0,paused=false,active=true,mode=0,spin=false,idle=0,hidden=false,frame=0,scale=1,prev=0;
const ui=document.body,bar=$('timeline'),toast=$('toast'),music=$('music'),help=document.querySelector('aside');
let toastTimer;
function note(text){clearTimeout(toastTimer);toast.textContent=text;toast.style.opacity='1';toastTimer=setTimeout(()=>toast.style.opacity='0',1800)}
function size(){
 let w=innerWidth,h=innerHeight;cam.aspect=w/h;
 renderer.setPixelRatio(min(2,devicePixelRatio||1.15,sqrt(1750000/(w*h)))*scale);
 renderer.setSize(w,h,false);renderer.getDrawingBufferSize(U.size.value);
 reflection.setSize(max(2,Math.round(canvas.width*.51)),max(2,Math.round(canvas.height*.51)))
}
size();addEventListener('resize',size);
// Smooth time-parameterised camera path. The extra samples shape the banks at the gate and the pool.
const path=[
 [0, -6.9,7.35,44.2, 0,2.6,10.3, 44,0],
 [2, -3.8,5.32,34.8, .6,2.63,11.25, 45,.017],
 [4, 1.23,3.46,25.1, -.33,2.8,13.9, 49,.012],
 [5.7, .62,2.34,19, -.21,2.54,10.1, 54,-.013],
 [6.7,-.33,2.12,15.8, .024,1.72,8, 58,-.019],
 [8,-.64,1.23,12.3, .49,1.47,5, 56,.011],
 [9.5,.48,1.07,8.34, .25,2.23,1.45, 54,.024],
 [10.8,2.04,2.04,5.37, 0,3.41,.42, 50,.02],
 [12,3.97,3.65,3.16, 0,3.99,.48, 48,.01],
 [13.45,4.42,5.76,1.33, 0,4.1,.48, 52,-.012],
 [14.5,3.94,7.32,3.16, 0,4.15,.48, 51,-.024],
 [16,1.61,5.68,7.18, 0,3.68,.33, 45,-.012],
 [18,0,3.94,11.7, 0,2.79,0, 41,0]
];
function interpolate(t){
 let k=0;while(k<path.length-2&&path[k+1][0]<t)k++;
 const A=path[max(0,k-1)],B=path[k],D=path[k+1],E=path[min(k+2,path.length-1)];
 const span=D[0]-B[0],s=clamp((t-B[0])/span);
 return B.map((b,i)=>mix(b,D[i],s*s*(3-2*s))+span*s*(1-s)*((1-s)*(D[i]-A[i])/(D[0]-A[0])-(E===D?0:s*(E[i]-b)/(E[0]-B[0]))))
}
const look=V(),goal=V(),focus=V();
let az=0,el=0,dist=0,azT=0,elT=0,distT=0;
function reset(instant=false){
 azT=0;elT=Math.atan2(1.15,11.7);distT=Math.hypot(1.15,11.7);
 goal.set(0,2.79,0);
 if(instant){az=azT;el=elT;dist=distT;focus.copy(goal)}
 else azT=Math.round(az/TAU)*TAU;
}
function project(t,dt){
 let roll=0,fov=41;
 if(active){
 const [,x,y,z,a,b,c,lens,bank]=interpolate(t);
 cam.position.set(x,y,z);look.set(a,b,c);roll=bank;fov=lens;
 }else{
 idle+=dt;if(spin)azT+=dt*.145;
 const f=1-Math.exp(-dt*9.4);
 az=mix(az,azT,f);el=mix(el,elT,f);dist=mix(dist,distT,f);focus.lerp(goal,f);
 const a=az+.021*sin(idle*.51);
 look.copy(focus);
 cam.position.set(cos(el)*dist*sin(a),max(.46,focus.y+sin(el)*dist+.055*sin(.62*idle)),cos(el)*dist*cos(a)).add(V(focus.x,0,focus.z))
 }
 cam.fov=min(90,fov+max(0,1.04-cam.aspect)*(active?mix(31,39,smooth(10,12,t))*mix(1,.51,smooth(15,18,t)):20));
 cam.updateProjectionMatrix();cam.lookAt(look);cam.rotateZ(roll);cam.updateMatrixWorld();
}
function icon(b,id){b.querySelector('svg').innerHTML='<use href="#i-'+id+'"/>'}
function label(b,t){b.setAttribute('aria-label',t)}
// Low-throughput browsers can play a baked 24 fps run of the same camera path.
function resumeVideo(){
 if(!movie||document.hidden||paused)return;
 flight.play().catch(e=>{if(movie&&e.name!=='AbortError')realTime()})
}
function realTime(){
 movie=false;flight.pause();flight.hidden=true;prev=0
}
function useMovie(t){
 if(!flight.canPlayType('video/mp4')||flight.error||!active)return;
 movieStart=performance.now();movie=true;flight.muted=true;flight.currentTime=t;
 flight.hidden=flight.readyState<2;flight.oncanplay=()=>{if(movie)flight.hidden=false};
 flight.style.filter=['none','hue-rotate(-112deg) brightness(.82)','hue-rotate(-54deg)'][mode];
 resumeVideo()
}
flight.onloadeddata=()=>{if(movie)flight.hidden=false};
flight.onended=()=>{if(movie)done()};
flight.onerror=()=>{if(movie)realTime()};
function pause(v){
 paused=v;if(movie){if(v)flight.pause();else resumeVideo()}label($('pause'),v?'继续':'暂停');
 $('pause').querySelector('svg').innerHTML=v?'<path d="m7 4 12 8-12 8z" fill="currentColor"/>':'<path d="M9 5v14M15 5v14" stroke-width="2.7"/>'
}
function auto(v){spin=v;$('orbit').setAttribute('aria-pressed',v);label($('orbit'),v?'停止环绕':'自动环绕')}
function showTour(t=0,hold=false){
 ui.classList.add('tour');active=true;current=t;pause(hold);auto(false);help.hidden=true;U.tap.value.w=-10;U.ring.value.z=-10;time=t;
 if(cinema)useMovie(t);
}
function done(){
 if(movie){realTime();time=18}current=18;active=false;ui.classList.remove('tour');idle=0;reset(true);pause(false)
}
$('pause').onclick=()=>pause(!paused);$('skip').onclick=done;$('replay').onclick=()=>showTour();
bar.oninput=()=>{pause(true);time=current=+bar.value;if(movie)flight.currentTime=current};
bar.onchange=()=>{if(current>=17.99)done()};
$('reset').onclick=()=>{auto(false);reset()};
$('orbit').onclick=()=>auto(!spin);
$('help').onclick=()=>help.hidden=!help.hidden;$('close').onclick=()=>help.hidden=true;
function hide(h){hidden=h;ui.classList.toggle('hide',h);help.hidden=true;
 document.querySelector('header').inert=h;document.querySelector('footer').inert=h;if(h)note('轻点画面恢复界面')}
$('eye').onclick=()=>hide(true);
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{hide(true)}};
if(!document.fullscreenEnabled)$('full').hidden=true;
document.onfullscreenchange=()=>{const b=$('full');label(b,document.fullscreenElement?'退出全屏':'全屏');icon(b,document.fullscreenElement?'exit':'screen')};
let musicOn=false;
async function song(){
 try{if(musicOn&&!document.hidden)await music.play();else music.pause()}
 catch{musicOn=false;note('无法播放配乐')}
 label($('sound'),musicOn?'关闭音乐':'开启音乐');$('sound').setAttribute('aria-pressed',musicOn)
}
$('sound').onclick=()=>{musicOn=!musicOn;song()};
const swatches=[...$('swatch').children];
swatches.forEach((b,i)=>b.onclick=()=>{mode=i;$('themeTitle').textContent=b.ariaLabel||b.getAttribute('aria-label');swatches.forEach((q,j)=>q.setAttribute('aria-pressed',i===j));if(innerWidth<741)note($('themeTitle').textContent)});
let capture=false;
$('capture').onclick=()=>capture=true;
// Navigate by orbit, dolly, pan and ray-picking.
const fingers=new Map(),ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0);
let dragged=false,oldGap=0;
function hit(x,y){
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},cam);
 const waterPoint=ray.ray.intersectPlane(plane,V());
 let best=Infinity,winner=null;
 for(const b of [...blooms,{p:hero,r:1.8,tilt:.57,a:.08}]){
 const center=b.p.clone().add(V(sin(b.tilt)*sin(b.a),cos(b.tilt),sin(b.tilt)*cos(b.a)).multiplyScalar(b.r*.77));
 const h=ray.ray.intersectSphere(new T.Sphere(center,b.r*1.07),V());
 if(h&&cam.position.distanceTo(h)<best){winner=b;best=h.distanceTo(cam.position)}
 }
 if(winner){const p=winner.p;U.tap.value.set(p.x,p.y,p.z,time);U.ring.value.set(p.x,p.z,time)}
 else if(waterPoint&&waterPoint.length()<5.97)U.ring.value.set(waterPoint.x,waterPoint.z,time)
}
function pan(u,v){
 const f=distT*.0014;
 goal.x=clamp(goal.x-u*f*cos(az),-9,9);
 goal.z=clamp(goal.z+u*f*sin(az),-7,15);
 goal.y=clamp(goal.y+v*f,.28,6);
}
function gap(){const [a,b]=fingers.values();return !b?0:a.distanceTo(b)}
function zoom(x){distT=clamp(x,2.5,24)}
canvas.onpointerdown=e=>{
 if(!help.hidden){help.hidden=true;return}
 if(e.button!==0&&e.button!==2)return;
 canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY));
 dragged=fingers.size>1;oldGap=gap()
};
canvas.onpointermove=e=>{
 const p=fingers.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(!dragged&&Math.hypot(dx,dy)<5)return;
 p.set(e.clientX,e.clientY);dragged=true;
 if(active)return;
 if(spin)auto(false);
 if(fingers.size>1){const q=gap();if(q&&oldGap)zoom(distT*oldGap/q);oldGap=q;pan(dx*.5,dy*.5)}
 else if(e.shiftKey||e.buttons===2)pan(dx,dy);
 else {azT-=dx*.006;elT=clamp(elT+dy*.005,-.42,1.35)}
};
canvas.onpointerup=e=>{
 if(!fingers.delete(e.pointerId)||dragged)return;
 if(hidden){hide(false);return}
 if(!active)hit(e.clientX,e.clientY)
};
canvas.onpointercancel=e=>fingers.delete(e.pointerId);
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();if(!active)zoom(distT*Math.exp(e.deltaY*(e.deltaMode?.028:.001)))};
addEventListener('keydown',e=>{
 if(e.key==='Escape'){hide(false);help.hidden=true}
 if(e.target===bar||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'&&active){e.preventDefault();pause(!paused)}
 if(e.code==='KeyH')hide(!hidden);
 if(active)return;
 switch(e.code){
 case 'ArrowLeft':pan(32,0);break;case 'ArrowRight':pan(-32,0);break;
 case 'ArrowUp':pan(0,32);break;case 'ArrowDown':pan(0,-32);break;
 case 'KeyR':auto(false);reset();break;
 case 'Minus':zoom(distT*1.13);break;case 'Equal':zoom(distT/1.13);break
 }
});
function draw(dt){
 if(movie){current=flight.currentTime;time=current}
 else if(active&&!paused){
 current+=dt;
 if(current>=18)done()
 }
 if(!paused&&!movie)time+=dt;
 if(active){
 bar.value=current;bar.style.setProperty('--p',current/18*100+'%');
 $('clock').textContent='00:'+String(Math.floor(current)).padStart(2,'0')+' / 00:18';
 $('scene').textContent=current<4?'穿越云海':current<7?'花藤拱门':current<10.6?'掠过花丛':current<15?'玫瑰初绽':'群花盛放'
 }
 if(movie&&!capture){
 if(flight.readyState<2&&performance.now()-movieStart>5500)realTime();
 else return
 }
 U.tick.value=time;U.film.value=current;
 const tr=1-Math.exp(-dt*3.6);
 for(let i=0;i<keys.length;i++)U[keys[i]].value.lerp(palettes[mode][i],tr);
 U.blue.value=mix(U.blue.value,mode===1?1:0,tr);
 U.lilac.value=mix(U.lilac.value,mode===2?1:0,tr);
 U.flare.value=Math.exp(-((current-14.57)**2)*2.2)+Math.exp(-((time-U.tap.value.w-1.31)**2)*3.7);
 project(current,dt);
 butterflies.forEach(([g,l,r],i)=>{
 const a=i*2.45+time*(.35+.027*i),b=i===0?2.4:3.9+.31*i;
 g.position.set(b*sin(a),i===0?3.38+.6*sin(time):1.68+.58*cos(3*a),b*cos(a)+(i>3?9:0));
 g.rotation.y=PI/2+a;g.rotation.z=.34*sin(1.56*a);l.rotation.z=.29+.94*cos(i+time*16);r.rotation.z=-l.rotation.z
 });
 clouds.forEach(([o,x,alpha],i)=>{
 o.position.x=x+1.74*sin(i*2+time*.084);
 o.material.color.setRGB(...U.fogHue.value.toArray(),T.SRGBColorSpace);
 o.material.opacity=alpha*(1-smooth(3,9,-o.position.y)*.16)
 });
 sky.position.copy(cam.position);
 if(current>5.4||frame===0){
 field.visible=false;land.visible=false;fire.visible=false;mirror.copy(cam);mirror.position.y*=-1;mirror.up.set(0,1,0);mirror.lookAt(look.x,-look.y,look.z);mirror.rotateZ(active?-interpolate(current)[8]:0);
 sky.position.copy(mirror.position);pond.visible=false;U.flip.value=1;
 renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
 renderer.setRenderTarget(null);field.visible=land.visible=fire.visible=pond.visible=true;sky.position.copy(cam.position)
 }
 renderer.render(scene,cam);frame++;
 if(capture){
 capture=false;
 let photo=canvas;
 if(movie&&flight.readyState>=2){
 photo=document.createElement('canvas');photo.width=flight.videoWidth;photo.height=flight.videoHeight;
 photo.getContext('2d').drawImage(flight,0,0)
 }
 photo.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.download='云端玫瑰花园.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);note('已保存纯净画面')})
 }
}
let raf,slow=0;
function loop(now){
 if(document.hidden)return;
 const dt=prev?min(.28,(now-prev)*.001):0;
 if(!active&&cinema&&!spin&&!capture&&!fingers.size&&time-U.tap.value.w>3.9&&time-U.ring.value.z>3.9&&
    Math.abs(azT-az)+Math.abs(elT-el)+Math.abs(distT-dist)+goal.distanceTo(focus)<.001&&
    U.ruby.value.distanceTo(palettes[mode][0])<.001&&now-prev<85){
   raf=requestAnimationFrame(loop);return
 }
 if(!paused&&!movie&&frame>2&&dt>.066&&scale>.6){
 if(++slow>=3){
 if(active&&current<13.8&&dt>.098&&!location.search.includes('play=live')){cinema=true;useMovie(current)}
 if(!movie){scale*=.815;size()}
 slow=0
 }
 }
 else slow=max(0,slow-.2);
 draw(dt);prev=now;
 raf=requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange',()=>{
 prev=0;cancelAnimationFrame(raf);
 if(movie){if(document.hidden)flight.pause();else resumeVideo()}
 if(!document.hidden&&started)raf=requestAnimationFrame(loop);if(musicOn)song()
});
async function begin(){
 try{await $('dusk').decode()}catch{$('dusk').src='art/sky.png';await $('dusk').decode()}const el=$('dusk'),b=document.createElement('canvas');
 b.width=el.naturalWidth;b.height=el.naturalHeight;b.getContext('2d').drawImage(el,0,0);
 tex.image=b;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 const tourPrefs=new URLSearchParams(location.search);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)done();else showTour();
 draw(0);$('wait').hidden=true;started=true;
 if(active&&tourPrefs.get('play')!=='live'){
 const gl=renderer.getContext(),startDraw=performance.now();
 renderer.render(scene,cam);gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 cinema=performance.now()-startDraw>115||tourPrefs.get('play')==='film';
 if(cinema)useMovie(0)
 }
 raf=requestAnimationFrame(loop)
}
begin().catch(e=>{console.error(e);$('wait').textContent='花园未能加载，请刷新页面'})
})();
