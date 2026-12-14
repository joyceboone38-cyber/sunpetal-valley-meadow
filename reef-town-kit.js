import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/three-addons/loaders/GLTFLoader.js';
import {worldPlan,townRoadPoints,lanePoints} from './reef-world-plan.js';
import {loadReefModel} from './reef-model-loader.js';
import {usePathMaterial} from './reef-path-materials.js';
export async function buildTownKit(s,{base='./town/'}={}){
const q=new URLSearchParams();
const retiredPlant=n=>/tree|pine|bush|hedge|grass|fern|flower|plant|mushroom|hydrangea|tulip|lavender|rose_|lily|orchid|hibiscus|monstera/i.test(n)&&!/grass_ground|flower_shop/i.test(n);
const walkSurfaces=[];
const L=new GLTFLoader().setPath(base),cache={};const doorG=n=>{const k=+n.slice(6);const cols=[['#2f93b5','#4fb3d1'],['#c4533f','#e0705a'],['#4a9468','#68b585'],['#d8993a','#f0b955']][k];const c=document.createElement('canvas');c.width=128;c.height=208;const g=c.getContext('2d');g.clearRect(0,0,128,208);g.beginPath();g.moveTo(4,208);g.lineTo(4,64);g.arc(64,64,60,Math.PI,0);g.lineTo(124,208);g.closePath();g.fillStyle=cols[0];g.fill();g.save();g.clip();for(let i=0;i<8;i++){g.fillStyle=i%2?cols[0]:cols[1];g.globalAlpha=.55;g.fillRect(4+i*15,0,15,208);}g.globalAlpha=1;g.restore();g.lineWidth=5;g.strokeStyle='#f4efe6';g.stroke();g.fillStyle='#fbf6ea';g.beginPath();g.arc(64,66,26,0,7);g.fill();g.fillStyle='#bfe3f2';g.beginPath();g.arc(64,66,20,0,7);g.fill();g.strokeStyle='#fbf6ea';g.lineWidth=3;g.beginPath();g.moveTo(64,46);g.lineTo(64,86);g.moveTo(44,66);g.lineTo(84,66);g.stroke();g.fillStyle='#f1c14a';g.beginPath();g.arc(104,130,6,0,7);g.fill();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(1.2,1.95),new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.4,side:T.DoubleSide}));m.position.y=.975;const gp=new T.Group();gp.add(m);return gp;};
const glassG=()=>{if(window.__gg)return window.__gg.clone(true);const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#cdeefa');gr.addColorStop(.55,'#8ccbe3');gr.addColorStop(1,'#5aa4c4');g.fillStyle=gr;g.fillRect(0,0,64,128);g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(6,128);g.lineTo(26,0);g.lineTo(40,0);g.lineTo(20,128);g.fill();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(1.05,1.5),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}));const gp=new T.Group();gp.add(m);window.__gg=gp;return gp.clone(true);};
const load=(n,src)=>n.startsWith('__door')?Promise.resolve(doorG(n)):n==='__glass'?Promise.resolve(glassG()):cache[src+n]||(cache[src+n]=new Promise(res=>L.load((src==='kk'?'kk/'+n+'.gltf':(src==='as'?'as/':(n.startsWith('bk-')?'kb/':'kn/'))+n+'.glb'),x=>{const m=x.scene;const b=new T.Box3().setFromObject(m);const c=b.getCenter(new T.Vector3());const inner=new T.Group();if(src==='kk')kkRecolor(m);if(src==='as')m.traverse(o=>{if(o.isMesh&&o.name==='grass_ground')o.visible=false;});if(src==='as'||src==='kk'){m.position.set(-c.x,-b.min.y,-c.z);}inner.add(m);res(inner);},undefined,()=>{console.log('missing',n);res(null)})));
const rcCache=new Map();
function recolor(root,map){root.traverse(o=>{if(!o.isMesh)return;const key=o.geometry.uuid+JSON.stringify(map);let gg=rcCache.get(key);if(!gg){gg=o.geometry.clone();const uv=gg.attributes.uv;for(let i=0;i<uv.count;i++){const u=uv.getX(i)*16,v=uv.getY(i)*16;const c=Math.floor(u),row=Math.floor(v),b=Math.floor(row/4);const dst=map[c+':'+b];if(!dst)continue;const [dc,db]=dst.split(':').map(Number);uv.setXY(i,(dc+(u-c))/16,(db*4+0.4)/16);}uv.needsUpdate=true;rcCache.set(key,gg);}o.geometry=gg;});}
// her props keep their own scale: sc is a multiplier of a normalised size (width 1m) so authors give absolute scale below
const NORM={'tp-flower_A':.45,'Picket_Fence_Brown':1.9,'Pink_Blossom_Tree':1.91};

function cliffMat(base){const m=base.clone();m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <dithering_fragment>','#include <dithering_fragment>\n{float side=1.-smoothstep(.35,.7,vWN.y);float hgt=vWP.y;float base=1.-smoothstep(0.,7.,hgt);float streak=.5+.5*sin(vWP.x*2.3+vWP.z*1.9+sin(vWP.y*.9)*2.);gl_FragColor.rgb*=1.-side*base*.38;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.22,.42,.2),side*base*(.35+.4*streak)*.6);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*1.18+vec3(.02,.03,.04),side*smoothstep(8.,22.,hgt)*.35);}');};m.customProgramCacheKey=()=>'cliff';return m;}
function kkRecolor(root){const done=new Set();root.traverse(o=>{if(o.isMesh&&/grass_ground/.test(o.name)){o.visible=false;return;}if(!o.isMesh||done.has(o.geometry))return;done.add(o.geometry);const g=o.geometry.clone();const uv=g.attributes.uv;if(!uv)return;for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);if(u<.125&&v>=.5&&v<.75){uv.setXY(i,.5625,.4375);}else if(u>=.5&&u<.625&&v>=.25&&v<.375){uv.setXY(i,.5625,.4375);}else if(u>=.25&&u<.375&&v>=.5&&v<.75){uv.setXY(i,.4375,v<.625?.0625:.1875);}}uv.needsUpdate=true;o.geometry=g;if(/mountain|hills/i.test(o.name)&&o.material&&!o.material.isCliff){o.material=cliffMat(o.material);o.material.isCliff=true;}});}
window.placeItems=async(items,parent)=>{await Promise.all(items.map(async it=>{if(retiredPlant(it.m))return;const b=await load(it.m,it.src||'kn');if(!b)return;const m=b.clone(true);if(it.rc)recolor(m,it.rc);if((!it.src||it.src==='kn')&&it.m!=='__glass'&&!it.m.startsWith('__door'))m.userData.cot=1;m.position.set(it.x,it.y,it.z);m.rotation.y=it.ry;m.scale.set(...it.sc);parent.add(m);}));};

const PI=Math.PI,D=PI/180,K=2.3; // K: town-kit units per metre
let rndSeed=7;const rnd=()=>(rndSeed=(rndSeed*16807)%2147483647)/2147483647; // cottage gardens: repeatable layout
const jobs=[];const inWater=()=>false,bankH=()=>0,inPlot=()=>false,WOK=/^$a/;
// ---- the buildings: cottage() kit-bashes each one
async function gprop(grp,n,x,z,w,ry=0){if(retiredPlant(n))return null;if(/tree|Pine/.test(n)&&w>2)sblob(x,z,w*.65,.5);const a=await load(n,'as');if(!a)return;const bb=new T.Box3().setFromObject(a);const sz=bb.getSize(new T.Vector3());const g3=new T.Group();g3.add(a.clone(true));g3.scale.setScalar(w/Math.max(sz.x,sz.z));g3.position.set(x,0,z);g3.rotation.y=ry;grp.add(g3);}

// ===== her village props (well, lantern post, bench, signpost, planter, apple cart) =====
const PRL={};const prLoad=n=>PRL[n]||(PRL[n]=new Promise(res=>L.load('pr/'+n+'.glb',x=>res(x.scene),undefined,()=>res(null))));
async function placePr(n,x,z,h,ry=0,y=0,grp=null){if(retiredPlant(n))return null;const a=await prLoad(n);if(!a)return null;const g=a.clone(true);const bb=new T.Box3().setFromObject(g);const k=h/Math.max(bb.getSize(new T.Vector3()).y,.001);const w=new T.Group();w.add(g);w.scale.setScalar(k);w.position.set(x,y+bankH(x,z),z);w.rotation.y=ry;(grp||s).add(w);return w;}
// ===== her flowers and plants (4 collections, one atlas each) =====
const FLB=Promise.all(['collection_1','collection_2','collection_3','collection_4'].map(c=>new Promise(res=>L.load('fl/lib_'+c+'.glb',x=>{const m={};x.scene.traverse(o=>{if(o.isMesh)m[o.name]=o;});res(m);},undefined,()=>res({}))))).then(a=>Object.assign({},...a));
const PAL_LOW=['tulips_pink','tulips_yellow','tulips_purple','bellflower_pink','bellflower_purple','lily_of_the_valley','lavender','iris_purple'];
const PAL_ACC=['hydrangea_blue','hydrangea_pink','hydrangea_purple','rose_red','sunflower','hibiscus_pink','lily_pink','orchid_pink','calla_lily','hibiscus_yellow'];
const flo=async(grp,name,x,z,sc=3,ry=0)=>{if(retiredPlant(name))return null;const M=await FLB;const o=M[name];if(!o)return null;const g=o.clone();g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(sc*.5);g.userData.flower=1;grp.add(g);return g;};
async function yard(grp,sp){const w0=sp.wings[0];const dx=(w0.door!==undefined&&w0.door<9?w0.door:1)*2-w0.w+1;const zf=Math.max(...sp.wings.map(w=>(w.z+w.d/2)*2))+(sp.yd||5);const hw=Math.max(...sp.wings.map(w=>(w.x+w.w/2)*2))+1.5,lw=Math.min(...sp.wings.map(w=>(w.x-w.w/2)*2))-1.5;
 const ps=[];for(let x=lw;x<hw;x+=2){if(Math.abs(x+1-dx)<1.6)continue;ps.push(gprop(grp,'Picket_Fence_Brown',x+1,zf,2,0));}
 for(let z=zf-2;z>zf-9;z-=2){ps.push(gprop(grp,'Picket_Fence_Brown',lw,z,2,PI/2));ps.push(gprop(grp,'Picket_Fence_Brown',hw,z,2,PI/2));}
 for(let k=0;k<5;k++){const x=lw+1.5+k*(hw-lw-3)/4;if(Math.abs(x-dx)<2)continue;ps.push(flo(grp,PAL_LOW[Math.floor(rnd()*PAL_LOW.length)],x,zf-1.2,2.9+rnd()*.6,rnd()*6),flo(grp,PAL_LOW[Math.floor(rnd()*PAL_LOW.length)],x+.9,zf-1.5,2.7+rnd()*.5,rnd()*6));}
 ps.push(gprop(grp,'tp-bush',lw+.8,zf-.8,1.8),gprop(grp,'tp-bush',hw-.8,zf-.8,1.8),gprop(grp,'nat-Plant_1',dx-1.4,zf-3,1.4),gprop(grp,'nat-Plant_1',dx+1.4,zf-3,1.4));
 for(let z=zf-1;z>2;z-=1.8)ps.push(gprop(grp,'nat-RockPath_Round_Wide',dx,z,1.6,rnd()*6));
 // decoration pass: layered plants, path lights, mailbox, hedge 'walls', porch pots
 ps.push(gprop(grp,'tt-mailbox',dx+2.2,zf-.6,1.1,PI));
 for(const sx of[-1,1]){ps.push(gprop(grp,'tp-street_lantern',dx+sx*1.5,zf-1.4,.55));ps.push(gprop(grp,'tp-street_lantern',dx+sx*1.3,(zf)/2,.5));}
 for(let k=0;k<4;k++){const x=lw+2.2+(k+.5)*(hw-lw-4.4)/4+(rnd()-.5)*.6,z=zf-3+rnd()*1.2;if(Math.abs(x-dx)<2.2)continue;ps.push(flo(grp,PAL_ACC[Math.floor(rnd()*PAL_ACC.length)],x,z,3.3+rnd()*.8,rnd()*6));ps.push(flo(grp,PAL_LOW[Math.floor(rnd()*PAL_LOW.length)],x+.9,z+.5,2.6,rnd()*6));ps.push(gprop(grp,'nat-Grass_Common_Tall',x-.5,z+.3,.9,rnd()*6));}
 for(let z=zf-3;z>zf-8;z-=2){ps.push(gprop(grp,'tp-hedge_straight_long',lw+.2,z,2,PI/2));ps.push(gprop(grp,'tp-hedge_straight_long',hw-.2,z,2,PI/2));}
 ps.push(flo(grp,'hydrangea_blue',dx-1.5,2.4,3.4),flo(grp,'hydrangea_pink',dx+1.5,2.4,3.4),gprop(grp,'nat-Mushroom_Common',lw+2,zf/2,.7),gprop(grp,'nat-Pebble_Round_2',hw-2,zf/2,.8));
 await Promise.all(ps);}

const polMats=new Map();
function polishMat(m){let p=polMats.get(m);if(p)return p;p=m.clone();
 p.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(transpose(inverse(mat3(modelMatrix)))*objectNormal);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP;varying vec3 vWN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`)
  .replace('#include <map_fragment>',`#include <map_fragment>
{vec3 n=normalize(vWN);vec3 wp=vWP;vec3 col=diffuseColor.rgb;
 float roof=step(.28,n.y)*step(n.y,.93);
 vec2 pp=abs(n.x)>abs(n.z)?wp.zy:wp.xy;
 float mot=vn(pp*vec2(2.1,1.3))*.6+vn(pp*7.3)*.4;
 vec3 wcol=col*(.92+.16*mot)*(.97+.06*vn(pp*41.));
 wcol*=mix(.78,1.,smoothstep(.15,1.5,wp.y));
 vec2 t=vec2(-n.z,n.x);t/=max(length(t),1e-4);float u=dot(wp.xz,t);
 float row=wp.y*3.4;float rid=floor(row);float fr=fract(row);
 float uu=u*2.0+.5*mod(rid,2.);float fx=fract(uu);float rnd=h21(vec2(floor(uu),rid));
 float dip=.2*pow(abs(fx-.5)*2.,2.);
 float ln=smoothstep(.0,.09,fr-dip);
 vec3 rcol=col*mix(.6,1.,ln)*(.9+.2*rnd)*(1.+.1*smoothstep(.55,1.,fr));
 rcol*=mix(.85,1.,smoothstep(0.,.05,min(fx,1.-fx)));
 col=mix(wcol,rcol,roof);
 col*=vec3(1.04,1.,.94);float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,1.14);
 diffuseColor.rgb=col;}`);};
 p.customProgramCacheKey=()=>'cotpol1';polMats.set(m,p);return p;}
function polishCot(root){root.traverse(o=>{if(o.isMesh&&o.material&&o.material.map&&!Array.isArray(o.material))o.material=polishMat(o.material);});}
const RG=[];const ring=async(sp,phi,R)=>{const a=phi*D;const grp=new T.Group();s.add(grp);await placeItems(cottage(sp),grp);grp.children.forEach(c=>{if(c.userData.cot)polishCot(c);});if(R>50)await yard(grp,sp);RG.push({grp,phi,R});grp.position.set(R*Math.sin(a),0,R*Math.cos(a));grp.rotation.y=a+PI;sblob(R*Math.sin(a),R*Math.cos(a),6.2,.38);};
const sm=(body,roof,shutter,wings)=>({body,roof,shutter,wings});
const A=(o={})=>({x:0,z:0,w:3,d:2,st:2,ridge:'x',front:true,door:1,chimney:1,dormer:1,porch:{x:0,w:1,gap:0},...o});
const inner=[
 [sm('peach','red','white',[A({w:4,st:2,shop:true,door:1,dormer:2,porch:undefined,bay:3,chimney:2})]),40],
 [sm('lilac','charcoal','white',[A({w:3,st:2,bay:0,door:2}),{x:2.5,z:1.6,w:2,d:2,st:1,ridge:'z',front:true,glass:true,sub:true}]),72],
 [sm('cream','brown','mint',[A({w:5,d:2,st:2,door:2,dormer:3,chimney:3,tudor:true}),{x:-1,z:2,w:2,d:2,st:2,ridge:'z',front:true,door:0,bay:1,sub:true,porch:{x:0,w:1,gap:0}}]),106],
 [sm('sky','charcoal','white',[A({w:4,st:2,shop:true,door:1,porch:undefined,dormer:2})]),140],
 [sm('sky','teal','white',[A({w:3,d:3,st:3,door:1,dormer:1,chimney:0})]),180],
 [sm('salmon','slate','white',[A({w:3,st:2,door:1})]),220],
 [sm('cream','green','white',[A({w:3,st:2,door:0,bay:2}),{x:-2.5,z:1.6,w:2,d:2,st:1,ridge:'z',front:true,glass:true,sub:true}]),254],
 [sm('cream','clay','blue',[A({w:4,st:2,shop:true,door:2,porch:undefined,dormer:1})]),288],
 [sm('cream','red','sky',[A({w:3,st:2,door:1,bay:2})]),322]];
for(const [sp,p] of inner)jobs.push((async()=>{await 0;return ringGA(KITSHOPS[p]||KITHOMES[p],p,38);})());
const outer=[
 [sm('cream','clay','mint',[A({tudor:true})]),22],[sm('cream','brown','blue',[A({w:4,bay:3,door:1,tudor:true})]),60],[sm('peach','brown','sky',[A({w:3,dormer:undefined})]),100],
 [sm('mint','charcoal','salmon',[A({w:4,door:2,bay:0})]),140],[sm('lilac','clay','mint',[A({w:3,st:1,door:1,dormer:undefined,sub:true})]),200],
 [sm('cream','red','blue',[A({w:4,st:2,door:1,dormer:2})]),240],[sm('salmon','green','mint',[A({w:3,door:1,bay:0})]),280],[sm('peach','teal','mint',[A({w:3,st:2,door:1})]),325]];

// ===== Sunpetal construction kit (her game-ready parts): 2 wide x 2.4 tall cells, facade faces -X, built at 1 then scaled x2 =====
const GAL=new Promise(res=>L.load('ga/construction/library.glb',x=>{const m={};x.scene.traverse(o=>{if(o.isMesh)m[o.name]=o;});res(m);},undefined,()=>{console.log('missing ga library');res(null);}));
const GATINT={cream:[1,1,1],butter:[1.07,1.0,.78],mint:[.80,1.02,.88],sky:[.80,.93,1.12],peach:[1.12,.88,.84],lilac:[.95,.86,1.12],rose:[1.1,.82,.9],lemon:[1.1,1.04,.7],aqua:[.74,1.0,1.06],apricot:[1.14,.9,.74],sage:[.84,1.0,.8]};
const gaMats=new Map();
const WP={p:'wall_plain',s:'wall_square',a:'wall_arched',d:'wall_door'};
const GBL=new Promise(res=>L.load('ga/bakery/library.glb',x=>{const m={};x.scene.traverse(o=>{if(o.isMesh)m[o.name]=o;});res(m);},undefined,()=>res(null)));
function signTex(kind){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const cols={croissant:['#8a4a1c','#e8892f'],cup:['#5b3a29','#c7783a'],flower:['#3f7a4a','#7cc46a'],basket:['#7a4a22','#d9953e'],heart:['#8e3f78','#d97ab8'],yarn:['#3d5f94','#6fa0d8']}[kind];
 g.fillStyle=cols[0];g.beginPath();g.arc(128,128,126,0,7);g.fill();g.fillStyle=cols[1];g.beginPath();g.arc(128,128,116,0,7);g.fill();g.fillStyle='#fff1dc';g.beginPath();g.arc(128,128,100,0,7);g.fill();
 g.save();g.translate(128,132);g.lineWidth=5;g.lineJoin='round';
 if(kind==='croissant'){g.fillStyle='#e9a24a';g.strokeStyle='#a95a1e';for(const [x,y,rx,ry,r] of [[-62,8,26,22,-.9],[-36,-6,30,26,-.5],[0,-14,34,30,0],[36,-6,30,26,.5],[62,8,26,22,.9]]){g.save();g.translate(x,y);g.rotate(r);g.beginPath();g.ellipse(0,0,rx,ry,0,0,7);g.fill();g.stroke();g.restore();}}
 else if(kind==='cup'){g.fillStyle='#fffaf0';g.strokeStyle='#7a4a2a';g.beginPath();g.moveTo(-48,-22);g.lineTo(48,-22);g.lineTo(38,38);g.quadraticCurveTo(0,58,-38,38);g.closePath();g.fill();g.stroke();g.beginPath();g.arc(52,2,20,-1.3,1.3);g.stroke();g.fillStyle='#8a5a3a';g.fillRect(-42,-22,84,14);g.strokeStyle='#c9a98a';for(const x of[-18,0,18]){g.beginPath();g.moveTo(x,-34);g.quadraticCurveTo(x+10,-52,x,-68);g.stroke();}}
 else if(kind==='flower'){g.strokeStyle='#c9487a';g.fillStyle='#f58fb4';for(let i=0;i<6;i++){g.save();g.rotate(i*Math.PI/3);g.beginPath();g.ellipse(0,-34,16,26,0,0,7);g.fill();g.stroke();g.restore();}g.fillStyle='#ffd85a';g.beginPath();g.arc(0,0,16,0,7);g.fill();g.strokeStyle='#c9a020';g.stroke();}
 else if(kind==='basket'){g.fillStyle='#d9953e';g.strokeStyle='#7a4a22';g.beginPath();g.moveTo(-54,-8);g.lineTo(54,-8);g.lineTo(42,46);g.lineTo(-42,46);g.closePath();g.fill();g.stroke();g.beginPath();g.arc(0,-8,42,Math.PI,0);g.stroke();for(const y of[8,26]){g.beginPath();g.moveTo(-50+(y-8)*.2,y);g.lineTo(50-(y-8)*.2,y);g.stroke();}}
 else if(kind==='heart'){g.fillStyle='#e0559a';g.strokeStyle='#8e2a63';g.beginPath();g.moveTo(0,46);g.bezierCurveTo(-78,-6,-40,-66,0,-22);g.bezierCurveTo(40,-66,78,-6,0,46);g.fill();g.stroke();}
 else if(kind==='yarn'){g.fillStyle='#7fb0e8';g.strokeStyle='#3d5f94';g.beginPath();g.arc(0,0,46,0,7);g.fill();g.stroke();for(const r of[-.7,0,.7]){g.beginPath();g.ellipse(0,0,46,18,r,0,7);g.stroke();}g.beginPath();g.moveTo(40,30);g.quadraticCurveTo(70,50,40,64);g.stroke();}
 g.restore();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;return tx;}
const awnCache={};function awnMats(a){const k=a.join();return awnCache[k]||(awnCache[k]=a.map(c=>new T.MeshStandardMaterial({color:c,roughness:.8})));}
function awning(z,y,mats,len=1.7){const g=new T.Group();const n=8,w=len/n;for(let i=0;i<n;i++){const m=new T.Mesh(new T.BoxGeometry(.95,.06,w*1.01),mats[i%2]);m.position.set(0,0,-len/2+w*(i+.5));g.add(m);
  const v=new T.Mesh(new T.BoxGeometry(.06,.22,w*1.01),mats[i%2]);v.position.set(-.5,-.12,-len/2+w*(i+.5));g.add(v);}
 g.position.set(-2.55,y,z);g.rotation.z=.42;return g;}
const woodM=new T.MeshStandardMaterial({color:0xb9783f,roughness:.85}),topM=new T.MeshStandardMaterial({color:0xf6e6cc,roughness:.8});
function gaMat(base,tn,roof,thatch){const k=tn+(roof?'|'+roof.join():'')+(thatch?'|th':'');if(gaMats.has(k))return gaMats.get(k);const tn3=(GATINT[tn]||GATINT.cream).map(v=>Math.max(.55,1+(v-1)*1.9));const m=base.clone();m.onBeforeCompile=sh=>{if(thatch)sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGW=(modelMatrix*vec4(transformed,1.)).xyz;');sh.fragmentShader=(thatch?'varying vec3 vGW;\n':'')+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{vec3 c=diffuseColor.rgb;vec3 ref=vec3(.755,.685,.49);vec3 tn=vec3(${tn3[0]},${tn3[1]},${tn3[2]});float mk=1.-smoothstep(.09,.24,distance(c,ref));vec3 o=mix(c,ref*tn,mk*.92);
${roof?`vec3 s=pow(max(c,vec3(0.)),vec3(1./2.2));float mx=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b));float d=mx-mn+1e-5;float hh=(mx==s.r)?mod((s.g-s.b)/d,6.):(mx==s.g)?((s.b-s.r)/d+2.):((s.r-s.g)/d+4.);hh/=6.;if(hh<0.)hh+=1.;float sat=d/(mx+1e-5);
float rm=smoothstep(.012,.024,hh)*(1.-smoothstep(.066,.076,hh))*smoothstep(.25,.34,sat)*smoothstep(.40,.52,mx);
vec3 hk=clamp(abs(mod(vec3(${roof[0]})*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);vec3 pk=mx*1.04*mix(vec3(1.),hk,${roof[1]});
${thatch?'float th=.78+.22*smoothstep(-.4,.7,sin(vGW.y*34.+sin(vGW.x*7.3+vGW.z*6.1)*1.6))*(.85+.15*sin(vGW.x*41.+vGW.z*37.));pk*=th*vec3(1.02,.98,.9);':''}o=mix(o,pow(clamp(pk,0.,1.),vec3(2.2)),rm);`:''}
diffuseColor.rgb=o;}`);};m.customProgramCacheKey=()=>'gat4'+k;gaMats.set(k,m);return m;}
const kkProp=async(grp,name,x,z,sc,ry=0)=>{const b=await load(name,'kk');if(!b)return;const g=b.clone(true);g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(sc);grp.add(g);};
const potM=new T.MeshStandardMaterial({color:0xc9683f,roughness:.9}),lampM=new T.MeshBasicMaterial({color:0xffd98a}),lampArm=new T.MeshStandardMaterial({color:0x4a3a34,roughness:.7});
const potG=new T.CylinderGeometry(.2,.15,.3,10),bloomG=new T.IcosahedronGeometry(.15,1),lampG=new T.SphereGeometry(.1,10,8),armG=new T.BoxGeometry(.18,.04,.04);
const BLOOMS=['#ff8fb8','#ffd35a','#c9a6ff','#ff9f7a','#8fd6ff'].map(c=>new T.MeshStandardMaterial({color:c,roughness:.8}));
const leafM=new T.MeshStandardMaterial({color:0x4e9a4a,roughness:.9});
function doorDecor(hg,z,seed){for(const sg of[-1,1]){const zz=z+sg*1.12;const pot=new T.Mesh(potG,potM);pot.position.set(-2.72,.15,zz);hg.add(pot);const lf=new T.Mesh(bloomG,leafM);lf.position.set(-2.72,.42,zz);lf.scale.set(1.2,.9,1.2);hg.add(lf);
 for(let k=0;k<3;k++){const b=new T.Mesh(bloomG,BLOOMS[(seed+k+(sg>0?2:0))%BLOOMS.length]);b.scale.setScalar(.62);b.position.set(-2.72+(k-1)*.1,.58+(k%2)*.07,zz+(k-1)*.08);hg.add(b);}
 const arm=new T.Mesh(armG,lampArm);arm.position.set(-2.1,1.5,z+sg*.95);hg.add(arm);const lamp=new T.Mesh(lampG,lampM);lamp.position.set(-2.22,1.45,z+sg*.95);hg.add(lamp);}}
// A cottage front garden like the valley in the video: picket fence with a gate at the door, stepping stones, and
// flower beds along the fence and the wall. Built in the cottage's own frame (front faces +z, wall at z=4, kit units).
const envLoad=(f)=>cache['env'+f]||(cache['env'+f]=new Promise(res=>L.load('../environment/'+f,x=>res(x.scene),undefined,()=>res(null))));
const fitW=(o,w)=>{const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3());o.scale.setScalar(w/Math.max(sz.x,sz.z));return o;};
async function cottageGarden(grp,n,door){
 const G=new T.Group();G.userData.garden=true;grp.add(G);
 const [fence,stone,M]=await Promise.all([envLoad('props/picket-fence-brown.glb'),envLoad('nature/RockPath_Round_Wide.glb'),FLB]);
 const hw=2*n+1.6,front=11,dx=(2*door-(n-1))*2,gate=1.5;
 const piece=(x,z,ry)=>{if(!fence)return;const f=fitW(fence.clone(true),2.05);f.position.set(x,0,z);f.rotation.y=ry;G.add(f);};
 for(let x=-hw;x<hw-.01;x+=2){const cx=x+1;if(Math.abs(cx-dx)<gate)continue;piece(cx,front,0);}
 for(const sx of[-hw,hw])for(let z=4.6;z<front-.5;z+=2)piece(sx,z+1,PI/2);
 if(stone)for(let z=5.2;z<front+.8;z+=1.55){const st=fitW(stone.clone(true),1.25);st.position.set(dx+(rnd()-.5)*.3,.02,z);st.rotation.y=rnd()*6;G.add(st);}
 const FL=['tulips_pink','tulips_yellow','tulips_purple','lavender','bellflower_pink','iris_purple','hydrangea_pink','hydrangea_blue','sunflower','rose_red','lily_white','hydrangea_purple'];
 const bloom=(name,x,z,sc)=>{const o=M&&M[name];if(!o)return;const g=o.clone();g.position.set(x,0,z);g.rotation.y=rnd()*6;g.scale.setScalar(sc*.5);G.add(g);};
 for(let x=-hw+1;x<hw-.6;x+=1.05){if(Math.abs(x-dx)<gate+.3)continue;bloom(FL[Math.floor(rnd()*8)],x,front-1.1,2.6+rnd()*.7);if(rnd()<.6)bloom(FL[Math.floor(rnd()*FL.length)],x+.4,front-2.2,2.8+rnd()*.8);}
 for(let x=-hw+1.2;x<hw-.8;x+=1.3){if(Math.abs(x-dx)<gate+.6)continue;bloom(FL[6+Math.floor(rnd()*6)],x,5.1,3.2+rnd()*.8);}
 for(const sx of[-1,1])for(let z=6;z<front-2;z+=1.4)bloom(FL[Math.floor(rnd()*FL.length)],sx*(hw-1),z,2.8+rnd()*.6);
}
const ringGA=async(sp,phi,R)=>{const M=await GAL;const BL=sp.shop?await GBL:null;const a=phi*D;const grp=new T.Group();s.add(grp);if(M){
 const hg=new T.Group();grp.userData.hg=hg;const mat=gaMat(M.wall_plain.material,sp.tint||'cream',sp.roof,sp.thatch);const n=sp.n;const zc=i=>(i-(n-1)/2)*2;const H2=2.4;const FL=sp.floors||2;
 const put=(k,x,y,z,ry=0)=>{const o=M[k].clone();o.material=mat;o.position.set(x,y,z);o.rotation.y=ry;if(k.startsWith('wall_'))o.scale.set(1,1.012,1.03);hg.add(o);return o;};
 const glass=async(x,y,z,ry)=>{const g=(await load('__glass','kn')).clone(true);g.position.set(x,y+1.3,z);g.rotation.y=ry;g.scale.set(1,.85,1);hg.add(g);};
 const wins=[];
 for(let fl=0;fl<FL;fl++){const y=fl*H2;
  for(let i=0;i<n;i++){const c=sp.rows[fl][i];if(c==='b'){put('bay_window',-2,y,zc(i));continue;}put(WP[c],-2,y,zc(i));if(c==='s'||c==='a'){wins.push([fl,i]);}if(c==='d'){const dg=(await load('__door'+((sp.dk||0)%4),'kn')).clone(true);dg.position.set(-2+.02,y,zc(i));dg.rotation.y=-PI/2;dg.userData.isDoor=1;hg.add(dg);}
   put((i+fl)%2?'wall_square':'wall_arched',2,y,zc(i),PI);glass(2-.02,y,zc(i),PI/2);}
  for(const sg of[-1,1])for(let j=0;j<2;j++){const k=(j+fl)%2?'wall_arched':'wall_square';put(k,j?1:-1,y,sg*n,sg>0?PI/2:-PI/2);glass(j?1:-1,y,sg*n-sg*.02,0);}
  for(const [x,z] of[[-2,-n],[2,-n],[-2,n],[2,n]])put('corner_post',x,y,z);
  for(const x of[-1,1])for(let i=0;i<n;i++)put('floor_slab',x,y,zc(i));}
 const am=sp.shop?awnMats(sp.awn||['#f0708f','#fff2e4']):null;
 for(const [fl,i] of wins){const y=fl*H2,z=zc(i);glass(-2+.02,y,z,PI/2);if(sp.shop&&fl===0&&i===sp.counter)continue;put('window_box',-2.35,y+.62,z);if(sp.shop){hg.add(awning(z,y+2.2,am));}else{put('shutter_right',-2.15,y+.65,z-.95);put('shutter_left',-2.15,y+.65,z+.95);}}
 for(let i=0;i<n;i++)put('stone_foundation_strip',-2,0,zc(i));
 const top=FL*H2;for(let j=0;j<n;j++)put(j===0?'roof_left_end':j===n-1?'roof_right_end':'roof_middle',0,top,zc(j));
 put('chimney',1.2,top+.6,zc(n-1));
 put('door_canopy',-2.5,1.95,zc(sp.door));doorDecor(hg,zc(sp.door),(sp.dk||0)+n);
 if(sp.dormer!==undefined){put('dormer_roof',-1.0,top+.85,zc(sp.dormer),-PI/2);
  if(sp.shop){const sg=new T.Mesh(new T.CircleGeometry(.62,40),new T.MeshBasicMaterial({map:signTex(sp.sign||'croissant'),side:T.DoubleSide}));sg.position.set(-2.12,top+.78,zc(sp.dormer));sg.rotation.y=-PI/2;hg.add(sg);}}
 if(BL){const pp=(k,x,y,z,ry,sc)=>{const o=BL[k].clone();o.position.set(x,y,z);o.rotation.y=ry;o.scale.setScalar(sc);hg.add(o);return o;};
  pp('bakery_doormat',-3.05,.08,zc(sp.door),PI/2,1.2);
  if(sp.seat!==null)pp(sp.seatKind||'cafe_seating_set_a',-4.6,0,zc(sp.door)+(sp.seat||3.3),0,.95);
  if(sp.counter!==undefined){const cz=zc(sp.counter);const cb=new T.Mesh(new T.BoxGeometry(.75,.98,1.9),woodM);cb.position.set(-2.8,.49,cz);hg.add(cb);const ct=new T.Mesh(new T.BoxGeometry(.9,.06,2.05),topM);ct.position.set(-2.8,1.0,cz);hg.add(ct);
   if(sp.cake!==false)pp('covered_cake_stand',-2.8,1.03,cz-.35,0,1.35);pp('flower_pitcher',-2.8,1.03,cz+.55,0,1.05);}}
 hg.rotation.y=PI/2;hg.scale.setScalar(2);grp.add(hg);
 if(sp.kk)for(const [nm,x,z,sc,ry] of sp.kk)await kkProp(grp,nm,x,z,sc,ry||0);
 if(sp.fl)for(const [nm,x,z,sc,ry] of sp.fl)await flo(grp,nm,x,z,sc,ry||0);
 const pseudo={wings:[{x:0,z:0,w:2*n,d:4,door:2*sp.door+.5}],yd:sp.shop?3:5};
 if(!sp.shop)await cottageGarden(grp,n,sp.door);
 if(!sp.shop){const smoke=new T.Object3D();smoke.name='chimney-smoke';smoke.position.set(1.2,FL*H2+2.2,zc(n-1));hg.add(smoke);}}
 RG.push(sp.shop?{grp,phi,R,shop:sp.shop,hg:grp.userData.hg,n:sp.n,door:sp.door}:{grp,phi,R,hg:grp.userData.hg,n:sp.n,door:sp.door});grp.position.set(R*Math.sin(a),0,R*Math.cos(a));grp.rotation.y=a+PI;sblob(R*Math.sin(a),R*Math.cos(a),sp.shop?7.4:8.2,.38);};
const KITSHOPS={
 40:{n:3,floors:1,shop:'bakery',roof:[.955,.5],tint:'apricot',door:1,dk:1,dormer:1,sign:'croissant',awn:['#f0708f','#fff2e4'],rows:[['s','d','s']],counter:0},
 106:{n:3,floors:1,shop:'cafe',roof:[.55,.4],tint:'lemon',door:1,dk:2,dormer:1,sign:'cup',awn:['#3f9aa8','#fff2e4'],rows:[['s','d','s']],counter:2,seatKind:'cafe_seating_set_b',seat:-3.3},
 140:{n:2,floors:1,shop:'flower_shop',roof:[.40,.42],tint:'mint',door:0,dk:2,dormer:undefined,sign:'flower',awn:['#6fbf6a','#fff2e4'],rows:[['d','s']],counter:1,cake:false,seat:null,fl:[['hydrangea_pink',-5.2,5.6,3.6],['hydrangea_blue',-3.6,6.2,3.6],['rose_red',-6.2,6.4,3.2],['sunflower',5.6,6.0,3],['tulips_yellow',4.2,6.6,3],['tulips_pink',6.4,6.8,3],['lily_pink',-2.2,6.8,3],['orchid_pink',2.6,6.9,3],['lavender',0.4,7.1,3],['hibiscus_pink',-7.0,5.2,3.2],['calla_lily',7.0,5.4,3.2],['bird_of_paradise',-7.4,3.6,3],['monstera',7.4,3.4,3]]},
 180:{n:2,floors:2,shop:'general_store',roof:[.53,.5],tint:'sky',door:0,dk:0,dormer:0,sign:'basket',awn:['#4f86c6','#fff2e4'],rows:[['d','s'],['a','a']],seat:null,kk:[['barrel',-3.2,-3.4,2.2],['crate_A_big',-3.0,3.6,2.0,.3],['sack',-3.8,2.6,2.0]]},
 288:{n:2,floors:1,shop:'boutique',roof:[.80,.34],tint:'rose',door:1,dk:3,dormer:1,sign:'heart',awn:['#a97fd0','#fff2e4'],rows:[['s','d']],counter:0,seat:null},
 322:{n:3,floors:1,shop:'craft_workshop',roof:[.12,.55],tint:'peach',door:1,dk:1,dormer:1,sign:'yarn',awn:['#e0a43c','#fff2e4'],rows:[['s','d','s']],counter:2,cake:false,seat:null,kk:[['wheelbarrow',-3.6,3.4,2.0,.4]]}};
// Homes are single-storey thatched cottages like the valley in the video: one floor, straw roof, cream and stone-coloured walls.
const THATCH=[.105,.62];
const KITHOMES={
 72:{n:2,floors:1,tint:'butter',roof:THATCH,thatch:true,door:1,dk:3,rows:[['s','d']],dormer:0},
 220:{n:3,floors:1,tint:'cream',door:1,dk:1,rows:[['a','d','s']],roof:THATCH,thatch:true},
 254:{n:2,floors:1,tint:'peach',roof:THATCH,thatch:true,door:0,dk:2,rows:[['d','a']],dormer:1}};
// The outer cottages stand further out (36.5 m) so the stream and the lane fit between them and the shops.
// Angles avoid the stream's way in (north-east) and out (west), and the north road.
const OUTER_R=84;
const outerGA=[
 [{n:3,door:1,tint:'cream',dk:0,rows:[['s','d','a']]},25],
 [{n:3,door:0,tint:'butter',dk:2,rows:[['d','a','s']],dormer:1},62],
 [{n:2,door:1,tint:'peach',dk:1,rows:[['s','d']]},100],
 [{n:3,door:2,tint:'sage',dk:0,rows:[['a','s','d']]},155],
 [{n:2,door:0,tint:'cream',dk:3,rows:[['d','s']]},200],
 [{n:3,door:1,tint:'butter',dk:1,rows:[['a','d','b']]},237],
 [{n:3,door:1,tint:'peach',dk:2,rows:[['s','d','s']],dormer:2},295],
 [{n:2,door:0,tint:'cream',dk:3,rows:[['d','a']]},330]];
for(const [sp,p] of outerGA)jobs.push(ringGA({...sp,floors:1,roof:THATCH,thatch:true},p,OUTER_R));


// kit-built small structures (no baked model buildings)

const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createRadialGradient(64,64,6,64,64,64);gr.addColorStop(0,'rgba(20,50,20,.9)');gr.addColorStop(.55,'rgba(20,50,20,.55)');gr.addColorStop(1,'rgba(20,50,20,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);})();
function sblob(x,z,r,op=.3){const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:shTex,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-PI/2;m.position.set(x-r*.28,.03,z-r*.28);s.add(m);}
// (A 2048px painted disc of dark green blotches used to be laid on the ground here. It was flat and unlit, so it showed as hard-edged green streaks where the terrain dips; the meadow ground and grass now do that job.)

{const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');let sd=21;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;
 for(let i=0;i<30;i++){const x=24+rr()*80,h=40+rr()*62-Math.abs(x-64)*.5,lean=(x-64)*.45+(rr()-.5)*14;g.fillStyle=['#2f7a2c','#3f8f35','#58a846','#74bd55'][i%4];g.beginPath();g.moveTo(x-7,128);g.quadraticCurveTo(x+lean*.3,128-h*.6,x+lean,128-h);g.quadraticCurveTo(x+lean*.4+3,128-h*.5,x+7,128);g.fill();}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const mat=new T.MeshStandardMaterial({map:tx,alphaTest:.5,side:T.DoubleSide,roughness:1});
 const N=0,im=new T.InstancedMesh(new T.PlaneGeometry(1.5,1.5).translate(0,.75,0),mat,N*2+6006);const o=new T.Object3D();let k=0;
 for(let i=0;i<N;i++){const a=rr()*6.283,R=96+rr()*30;if(a*57.3>150&&a*57.3<210)continue;const x=R*Math.sin(a),z=R*Math.cos(a);if(inWater(x,z,2.5))continue;const sc=.8+rr()*.9,ry=rr()*3;for(let j=0;j<2;j++){o.position.set(x,0,z);o.rotation.set(0,ry+j*1.57,0);o.scale.set(sc,sc,sc);o.updateMatrix();im.setMatrixAt(k++,o.matrix);}}
 {const HP=[[-40,74],[38,78],[-82,6],[84,0]];for(let i=0;i<0;i++){const a=rr()*6.283,R=32+rr()*66,x=R*Math.sin(a),z=R*Math.cos(a);
   if((R>33&&R<44)||(R>56&&R<68))continue;if(Math.abs(x)<6&&z>14)continue;if(z<-62&&Math.abs(x)<56)continue;if(z>80&&z<106)continue;if(x<-76&&z>-40&&z<20)continue;if(HP.some(p=>Math.hypot(x-p[0],z-p[1])<16))continue;
   if(a*57.3>150&&a*57.3<210&&R>80)continue;const sc=.7+rr()*.7,ry=rr()*3;for(let j=0;j<2;j++){if(k>=N*2+6000)break;o.position.set(x,0,z);o.rotation.set(0,ry+j*1.57,0);o.scale.set(sc,sc,sc);o.updateMatrix();im.setMatrixAt(k++,o.matrix);}}}
 im.count=k;if(k>0)s.add(im);}
async function kitGroup(items,x,z,ry=0,sc=1){sblob(x,z,7*sc,.5);const g=new T.Group();s.add(g);await placeItems(items,g);g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(sc);}
const RT={'3:3':'1:3','1:3':'1:3'},RTt={'3:3':'3:3','1:3':'3:3'};

// ===== restyled market stalls (match the kit shops: cream posts, wood counter, striped canopy) =====
const OBX=[];const CIR_X=[];const addBox=(x,z,ry,x0,x1,z0,z1)=>OBX.push({x,z,c:Math.cos(ry),s:Math.sin(ry),x0,x1,z0,z1});
async function stallFit(grp,src,name,x,y,z,h,ry=0){if(src==='flo'||retiredPlant(name))return;const a=src==='flo'?(await FLB)[name]:await load(name,src);if(!a)return;const g=a.clone(true);const bb=new T.Box3().setFromObject(g);const sz=bb.getSize(new T.Vector3());const k=h/Math.max(sz.y,.001);const w=new T.Group();w.add(g);g.position.set(-(bb.min.x+bb.max.x)/2*1,-bb.min.y,-(bb.min.z+bb.max.z)/2);w.scale.setScalar(k);w.position.set(x,y,z);w.rotation.y=ry;grp.add(w);}
async function kitStall(x,z,ry,awn,goods){sblob(x,z,8,.5);const g=new T.Group();s.add(g);const am=awnMats(awn);
 const bx=(w,h,d,m,px,py,pz)=>{const me=new T.Mesh(new T.BoxGeometry(w,h,d),m);me.position.set(px,py,pz);g.add(me);return me;};
 const cream=new T.MeshStandardMaterial({color:0xefe0bd,roughness:.9});
 bx(6.4,.2,3.6,cream,0,.1,0);
 for(const sx of[-1,1])for(const sz of[-1,1])bx(.28,4.4,.28,woodM,sx*3,2.3,sz*1.55);
 bx(6.2,3.6,.2,cream,0,2.0,1.6);
 bx(6.2,.22,.3,woodM,0,4.4,1.5);
 bx(5.8,1.9,1.1,woodM,0,1.05,-.6);bx(6.1,.14,1.4,topM,0,2.05,-.6);
 bx(5.6,.14,.7,woodM,0,2.4,1.25);
 const n=12,wd=6.8/n;for(let i=0;i<n;i++){const m=am[i%2];const c=new T.Mesh(new T.BoxGeometry(wd*1.02,.12,4.4),m);c.position.set(-3.4+wd*(i+.5),4.55,-.1);c.rotation.x=-.22;g.add(c);
  const v=new T.Mesh(new T.BoxGeometry(wd*1.02,.5,.1),m);v.position.set(-3.4+wd*(i+.5),4.18,-2.2);g.add(v);}
 bx(6.8,.1,.1,woodM,0,4.1,-2.2);
 for(const o of goods)await stallFit(g,o[0],o[1],o[2],o[3],o[4],o[5],o[6]||0);
 g.position.set(x,bankH(x,z),z);g.rotation.y=ry;addBox(x,z,ry,-3.5,3.5,-2.4,1.8);}
function stallItems(col){const c1=col==='red'?{'3:3':'1:3','1:3':'1:3'}:{'3:3':'3:3','1:3':'3:3'},c2={'3:3':'3:2','1:3':'3:2'};const it=[
 ...[[-1.3,-.8],[1.3,-.8],[-1.3,.8],[1.3,.8]].map(([a,b])=>({m:'bk-column',x:a,y:0,z:b,ry:0,sc:[.7,.85,.7],rc:{'9:3':'11:3'},src:'kn'})),
 {m:'bk-floor',x:0,y:0,z:0,ry:0,sc:[1.4,1,1],rc:{'9:3':'3:2'},src:'kn'},
 {m:'bk-wall-low',x:0,y:0,z:1.1,ry:PI/2,sc:[1.5,.5,.45],rc:{'9:3':'15:3'},src:'kn'},{m:'bk-floor',x:0,y:.62,z:1.05,ry:0,sc:[1.3,1,.3],rc:{'9:3':'15:3'},src:'kn'},
 {m:'bk-wall-low',x:0,y:0,z:-1.1,ry:PI/2,sc:[1.5,.5,.45],rc:{'9:3':'15:3'},src:'kn'},
 {m:'nat-Flower_4_Group',x:-.8,y:.95,z:1.0,ry:0,sc:[.28,.28,.28],src:'as'},{m:'nat-Flower_3_Group',x:.2,y:.95,z:1.0,ry:1,sc:[.28,.28,.28],src:'as'},{m:'Ground_Fruit_Stage_1',x:.9,y:.95,z:1.0,ry:0,sc:[.35,.35,.35],src:'as'},
 {m:'tp-street_lantern',x:-1.4,y:0,z:1.0,ry:0,sc:[.3,.3,.3],src:'as'},{m:'tp-street_lantern',x:1.4,y:0,z:1.0,ry:0,sc:[.3,.3,.3],src:'as'},{m:'crate_A_big',x:-1.9,y:0,z:-.2,ry:.3,sc:[3.2,3.2,3.2],src:'kk'},{m:'barrel',x:1.9,y:0,z:-.3,ry:0,sc:[3.4,3.4,3.4],src:'kk'},{m:'sack',x:1.9,y:0,z:.6,ry:1,sc:[5,5,5],src:'kk'},{m:'crate_B_small',x:-1.9,y:0,z:.9,ry:0,sc:[3.2,3.2,3.2],src:'kk'},{m:'flag_red',x:-1.3,y:2.1,z:-.8,ry:0,sc:[2.6,2.6,2.6],src:'kk'},{m:'flag_yellow',x:1.3,y:2.1,z:-.8,ry:0,sc:[2.6,2.6,2.6],src:'kk'}];
 for(let k=0;k<8;k++){const z=-1.4+k*.4,c=k%2?c2:c1;it.push({m:'roof',x:z+.2,y:2,z:0,ry:PI/2,sc:[1.5,.4/.63,.4],rc:c,src:'kn'},{m:'roof',x:z+.2,y:2,z:0,ry:PI*1.5,sc:[1.5,.4/.63,.4],rc:c,src:'kn'});}
 return it;}
function gazeboItems(){return[
 {m:'bk-floor',x:0,y:0,z:0,ry:0,sc:[1.8,1,1.8],rc:{'9:3':'3:2'},src:'kn'},
 ...[[-1.7,-1.7],[1.7,-1.7],[-1.7,1.7],[1.7,1.7]].map(([a,b])=>({m:'bk-column',x:a,y:0.05,z:b,ry:0,sc:[1,1,1],rc:{'9:3':'11:3'},src:'kn'})),
 ...[[0,-1.7,PI/2]].map(([a,b,r])=>({m:'bk-wall-low',x:a,y:.05,z:b,ry:r,sc:[1.5,1,1],rc:{'9:3':'11:3'},src:'kn'})),
 {m:'roof',x:0,y:2.4,z:0,ry:PI/2,sc:[2.2,1.5/.63,4],rc:{'3:3':'1:3','1:3':'1:3'},src:'kn'},{m:'roof',x:0,y:2.4,z:0,ry:PI*1.5,sc:[2.2,1.5/.63,4],rc:{'3:3':'1:3','1:3':'1:3'},src:'kn'}];}

// KayKit Medieval Hexagon Pack (CC0) pieces: S = uniform scale of the native model
async function kprop(n,x,z,S,ry=0,y=0){if(retiredPlant(n))return null;if(inPlot(x,z))return;if(!WOK.test(n)&&inWater(x,z,3.5))return;if(/tree|trees/.test(n))sblob(x,z,S*(/small/.test(n)?1.1:.7),.5);const a=await load(n,'kk');if(!a)return;const g3=new T.Group();g3.add(a.clone(true));g3.scale.setScalar(S);g3.position.set(x,y+(WOK.test(n)?0:bankH(x,z)),z);g3.rotation.y=ry;s.add(g3);}
const FLWILD=['tulips_pink','tulips_yellow','tulips_purple','bellflower_pink','bellflower_purple','lily_of_the_valley','lavender','iris_purple','hydrangea_blue','hydrangea_pink','hydrangea_purple','sunflower','lily_pink','lily_white','orchid_pink','rose_red','hibiscus_yellow','calla_lily','morning_glory_blue','morning_glory_pink','coral_lavender','plumeria_pink'];
const GRWILD=['foliage_stems','variegated_foliage','foliage_stems','caladium_pink'];
const flPick=(n)=>/^nat-(Flower_|Bush_Common_Flowers)/.test(n)?FLWILD[Math.floor(Math.random()*FLWILD.length)]:/^nat-Grass_Wispy/.test(n)?GRWILD[Math.floor(Math.random()*GRWILD.length)]:null;
async function newWild(nm,x,y,z,ry){const M=await FLB;const o=M[nm];if(!o)return false;const g=o.clone();const grass=GRWILD.includes(nm);g.scale.setScalar(grass?1.7+Math.random()*.6:1.35+Math.random()*.5);g.position.set(x,y+bankH(x,z),z);g.rotation.y=ry;s.add(g);return true;}
async function prop(n,x,z,w,ry=0){if(retiredPlant(n))return null;if(inPlot(x,z))return;if(!WOK.test(n)&&inWater(x,z))return;if(/^nat-(Flower_|Bush_Common_Flowers|Grass_Wispy)/.test(n)&&Math.hypot(x,z)<69)return;{const fp=flPick(n);if(fp&&await newWild(fp,x,0,z,ry))return;}const a=await load(n,'as');if(!a)return;const bb=new T.Box3().setFromObject(a);const sz=bb.getSize(new T.Vector3());const g3=new T.Group();g3.add(a.clone(true));g3.scale.setScalar(w/Math.max(sz.x,sz.z));g3.position.set(x,bankH(x,z),z);g3.rotation.y=ry;s.add(g3);}
CIR_X.push([0,0,4.4]); // the Everlasting Bloom: a giant old tree in the middle of the plaza
jobs.push(kitStall(-5.8,28,-PI/2,['#6fc7b8','#fff2e4'],[['flo','hydrangea_pink',-2.2,2.12,-.6,1.3],['flo','hydrangea_blue',-1.1,2.12,-.6,1.3],['flo','tulips_pink',0,2.12,-.6,1.2],['flo','sunflower',1.1,2.12,-.6,1.4],['flo','lavender',2.2,2.12,-.6,1.3],['kk','bucket_empty',-3.9,.2,-1.2,1.0],['flo','tulips_yellow',-3.9,1.0,-1.2,.9],['kk','crate_B_small',3.9,.2,-1.2,1.0],['flo','rose_red',3.9,1.2,-1.2,.9],['flo','lily_pink',-2,.2,.5,1.4]]));
jobs.push(kitStall(5.8,28,PI/2,['#e8605a','#fff2e4'],[['kk','crate_B_small',-2.2,2.12,-.6,.6],['kk','crate_B_small',-.9,2.12,-.6,.6],['kk','crate_A_small',.4,2.12,-.6,.8],['kk','sack',1.7,2.12,-.6,.6],['kk','bucket_empty',2.6,2.12,-.6,.7],['kk','barrel',-3.9,.2,-1.2,1.5],['kk','crate_A_big',3.9,.2,-1.2,1.3],['kk','sack',-3.9,.2,1.0,1.1]]));
// ===== PLAZA 2: pink flagstone, blue-grey brick paths, curved planters, star trees, glow lamps, night mode =====
const NIGHT=q.get('night')==='1';
function planarUV(g,sc){const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/sc,p.getY(i)/sc);}
function flagTex(){const W=512,c=document.createElement('canvas');c.width=c.height=W;const g=c.getContext('2d');let sd=77;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;const P=[];for(let i=0;i<30;i++)P.push([rr()*W,rr()*W,rr()]);const im=g.createImageData(W,W),d=im.data;const cols=[[214,198,170],[200,184,156],[226,212,184],[190,176,150],[208,190,160]];
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){let d1=1e9,d2=1e9,id=0;for(let k=0;k<30;k++){const p=P[k];let dx=Math.abs(x-p[0]);if(dx>W/2)dx=W-dx;let dy=Math.abs(y-p[1]);if(dy>W/2)dy=W-dy;const qq=dx*dx+dy*dy;if(qq<d1){d2=d1;d1=qq;id=k}else if(qq<d2)d2=qq;}
  const e=Math.sqrt(d2)-Math.sqrt(d1);const c0=cols[id%5];let sh=.92+.14*P[id][2];if(e<3)sh*=.58;else if(e<9)sh*=.86+.18*(e-3)/6;const i=(y*W+x)*4;d[i]=Math.min(255,c0[0]*sh);d[i+1]=Math.min(255,c0[1]*sh);d[i+2]=Math.min(255,c0[2]*sh);d[i+3]=255;}
 g.putImageData(im,0,0);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;return tx;}
function brickTex(){const W=512,c=document.createElement('canvas');c.width=c.height=W;const g=c.getContext('2d');g.fillStyle='#5f7388';g.fillRect(0,0,W,W);let sd=5;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;const cs=['#8fa4b8','#839ab0','#9bb0c2','#7a91a8','#8aa0b4'];
 for(let r=0;r<16;r++)for(let b=0;b<8;b++){const off=(r%2)*32;g.fillStyle=cs[Math.floor(rr()*5)];g.fillRect(b*64+off+2,r*32+2,60,28);}
 for(let r=0;r<16;r++){g.fillStyle='#acbcc8';g.fillRect(0,r*32+2,(r%2)*32?2:0,28);}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;return tx;}
const flagMat=new T.MeshStandardMaterial({map:flagTex(),roughness:.9}),brickMat=new T.MeshStandardMaterial({map:brickTex(),roughness:.85}),curbMat=new T.MeshStandardMaterial({color:'#d3d2de',roughness:.8}),soilMat=new T.MeshStandardMaterial({color:'#456b38',roughness:1});
function flat(geo,mat,sc,y,ry=0,x=0,z=0){planarUV(geo,sc);const m=new T.Mesh(geo,mat);walkSurfaces.push(m);m.rotation.x=-PI/2;const g=new T.Group();g.add(m);g.position.set(x,y,z);g.rotation.y=ry;s.add(g);return g;}
// Joyce's Plaza Tile Kit V4: the plaza floor and the shop walkways use her painted stone tiles (2 m squares, 4 x 4 mix, seamless),
// the four paths to the tree are edged with her plain stone borders, and her Sunpetal medallion marks the gathering spot on the south approach.
// Before the awakening the plaza stones are dull and shadowed; when the Everlasting Bloom wakes (bloom stage 1+) they brighten.
// story/bloom.js calls window.sunpetalPlazaAwake(true/false); materials that load later pick up the current look.
const plazaMats=new Set();let plazaAwake=false;const DORMANT_TINT=new T.Color('#8f8579'),AWAKE_TINT=new T.Color('#ffffff');
const tintPlaza=m=>{m.color.copy(plazaAwake?AWAKE_TINT:DORMANT_TINT);};
const addPlazaMat=m=>{plazaMats.add(m);tintPlaza(m);};
window.sunpetalPlazaAwake=on=>{plazaAwake=!!on;plazaMats.forEach(tintPlaza);};
if(window.__sunpetalPlazaAwakeWanted!=null)plazaAwake=window.__sunpetalPlazaAwakeWanted;
const TILE=18.4; // one 8 m repeat of the 4 x 4 tile mix, in kit units (the kit is 2.3 x world)
new T.TextureLoader().load('./environment/plaza-tiles/plaza-floor.webp',tx=>{tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;
  const old=flagMat.map;flagMat.map=tx;flagMat.needsUpdate=true;
  s.traverse(o=>{if(o.isMesh&&o.material?.map===old){o.material.map=tx;o.material.needsUpdate=true;}});old?.dispose();});
// town streets and garden walks: Joyce's Village Sandstone (Pathways V2), 2 m repeat
const roadMat=new T.MeshStandardMaterial({color:'#d9c6ad',roughness:.82});usePathMaterial(roadMat,'sandstone');
addPlazaMat(flagMat);flat(new T.CircleGeometry(19.4,96),flagMat,TILE,.09);
// The plaza's edge band wears her floral border (a top-down picture of Border_Straight_Floral, 2 m x .64 m) wrapped all the way round:
// flat and only a hair above the floor, so it is walked over with no step.
{const r1=19.4,r0=r1-.64*2.3,N=208,REP=26,pos=[],uv=[],idx=[];
 for(let i=0;i<=N;i++){const a=i/N*PI*2,u=i/N*REP;for(const [r,v] of [[r0,0],[r1,1]]){pos.push(Math.sin(a)*r,.105,Math.cos(a)*r);uv.push(u,v);}if(i<N){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const bm=new T.MeshStandardMaterial({color:'#efe6dc',roughness:.9});addPlazaMat(bm);const band=new T.Mesh(g,bm);band.receiveShadow=true;walkSurfaces.push(band);s.add(band);
 new T.TextureLoader().load('./environment/plaza-tiles/border-floral-ring.webp',tx=>{tx.colorSpace=T.SRGBColorSpace;tx.wrapS=T.RepeatWrapping;tx.anisotropy=4;bm.map=tx;bm.needsUpdate=true;});}
loadReefModel('./environment/plaza-tiles/border_plain.glb').then(({scene:src})=>{
  for(const a of[0,90,180,270]){const ad=a*D;
    for(const sgn of[-1,1])for(let k=0;k<4;k++){const b=src.clone(true);const len=16.5/4,r=2.75+len*(k+.5);
      // the border's long side is its X: turn it to run along the path, 1.6 kit units out from the centre line
      const g=new T.Group();g.position.set(r*Math.sin(ad)+sgn*1.75*Math.cos(ad),.1,r*Math.cos(ad)-sgn*1.75*Math.sin(ad));g.rotation.y=ad+PI/2;
      b.scale.set(2.3*len/4.6,2.3,2.3*.7);b.traverse(o=>{if(o.isMesh){o.material=o.material.clone();addPlazaMat(o.material);}});g.add(b);s.add(g);}}
}).catch(()=>{});
loadReefModel('./environment/plaza-tiles/medallion.glb').then(({scene:src})=>{
  const m=src.clone(true);m.scale.setScalar(2.3);m.position.set(0,.1,15.2);m.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.material=o.material.clone();addPlazaMat(o.material);}});s.add(m);
}).catch(()=>{});



async function propY(n,x,y,z,w,ry=0){if(retiredPlant(n))return null;if(inPlot(x,z))return;if(!WOK.test(n)&&inWater(x,z))return;if(/^nat-(Flower_|Bush_Common_Flowers|Grass_Wispy)/.test(n)&&Math.hypot(x,z)<69)return;{const fp=flPick(n);if(fp&&await newWild(fp,x,y,z,ry))return;}const a=await load(n,'as');if(!a)return;const bb=new T.Box3().setFromObject(a);const sz=bb.getSize(new T.Vector3());const g3=new T.Group();g3.add(a.clone(true));g3.scale.setScalar(w/Math.max(sz.x,sz.z));g3.position.set(x,y+bankH(x,z),z);g3.rotation.y=ry;s.add(g3);}
// curved raised planters between the spokes
function sector(r0,r1,a0,a1,depth,mat,y){const sh=new T.Shape();const t0=a0-90*D,t1=a1-90*D;sh.absarc(0,0,r1,t0,t1,false);sh.absarc(0,0,r0,t1,t0,true);const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.05,bevelSize:.08,bevelSegments:2,curveSegments:24});g.rotateX(-PI/2);const m=new T.Mesh(g,mat);m.position.y=y;s.add(m);}
const starGeo=(()=>{const sh=new T.Shape();for(let i=0;i<10;i++){const rd=i%2?.48:1,an=i/10*PI*2+PI/2;const px=Math.cos(an)*rd,py=Math.sin(an)*rd;i?sh.lineTo(px,py):sh.moveTo(px,py);}sh.closePath();return new T.ShapeGeometry(sh);})();
const starMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.55,side:T.DoubleSide,emissive:NIGHT?'#5a6cff':'#000000',emissiveIntensity:NIGHT?.55:0});
function starTree(x,z,sc,seed){if(retiredPlant('tree'))return;let sd=seed;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;const g=new T.Group();g.position.set(x,.5,z);g.scale.setScalar(sc);s.add(g);
 const tr=new T.Mesh(new T.CylinderGeometry(.55,1,5,10),new T.MeshStandardMaterial({color:'#3a2c48',roughness:1}));tr.position.y=2.5;g.add(tr);
 for(let k=0;k<3;k++){const br=new T.Mesh(new T.CylinderGeometry(.22,.4,3.2,7),tr.material);const a=k*2.1+rr();br.position.set(Math.cos(a)*1.1,5.2,Math.sin(a)*1.1);br.rotation.z=Math.cos(a)*-.7;br.rotation.x=Math.sin(a)*.7;g.add(br);}
 const N=1100,im=new T.InstancedMesh(starGeo,starMat,N);const o=new T.Object3D();const pal=['#4f7cf0','#6aa0ff','#8f7cf2','#b58cf0','#7ad0ff','#f0a8e8','#5b6be0'];let n=0;
 for(;n<900;n++){const th=rr()*6.283,ph=Math.acos(rr()*.9),rd=Math.cbrt(rr());o.position.set(6.2*rd*Math.sin(ph)*Math.cos(th),6.2+2.6*rd*Math.cos(ph),6.2*rd*Math.sin(ph)*Math.sin(th));o.rotation.set(-PI/2+(rr()-.5)*.9,0,rr()*6.28);const s0=1.3+rr()*.9;o.scale.set(s0,s0,s0);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,new T.Color(pal[Math.floor(rr()*7)]));}
 for(let k=0;k<32;k++){const th=rr()*6.283,rb=4.2+rr()*1.6,len=2+rr()*4.2;for(let j=0;j<5&&n<N;j++,n++){o.position.set(rb*Math.cos(th)+(rr()-.5)*.4,6.1-j*len/5,rb*Math.sin(th)+(rr()-.5)*.4);o.rotation.set((rr()-.5)*1.2,rr()*6,(rr()-.5)*1.2);const s0=.8+rr()*.5;o.scale.set(s0,s0,s0);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,new T.Color(pal[Math.floor(rr()*7)]));}}
 im.count=n;g.add(im);}
const THEME=[['tulips_pink','hydrangea_pink','lily_pink'],['tulips_yellow','sunflower','hibiscus_yellow'],['tulips_purple','hydrangea_purple','lavender'],['hydrangea_blue','lily_of_the_valley','iris_purple']];
for(let k=0;k<4;k++){const ca=45+k*90,a0=(ca-25)*D,a1=(ca+25)*D;sector(8.6,13.4,a0,a1,.45,curbMat,.04);sector(8.95,13.05,a0,a1,.52,soilMat,.04);
 jobs.push((async()=>{const G=new T.Group();G.position.y=.56;s.add(G);const th=THEME[k];
  for(const [rr,nm,n,sc] of [[9.7,th[0],9,3],[11.0,th[2],8,3.2],[12.3,th[1],8,3.4]]){for(let j=0;j<n;j++){const aa=(ca-18+j*36/(n-1))*D;await flo(G,nm,rr*Math.sin(aa),rr*Math.cos(aa),sc,aa);}}})());}
jobs.push(kitStall(5.8,36,PI/2,['#5b8fd6','#fff2e4'],[['kk','crate_B_small',-2.2,2.12,-.6,.6],['kk','crate_A_small',-.9,2.12,-.6,.7],['kk','bucket_empty',.5,2.12,-.6,.6],['kk','sack',1.7,2.12,-.6,.6],['kk','barrel',-3.9,.2,-1.2,1.5],['kk','crate_A_big',3.9,.2,-1.2,1.3]]));
jobs.push(placePr('apple_market_cart',-5.8,36,3.6,-PI/2+PI));CIR_X.push([-5.8,36,1.8]);
jobs.push(placePr('direction_signpost',4.6,46,3.4,-.35));CIR_X.push([4.6,46,.9]);
// ===== plaza: V4 parts (medallions, planters, bushes) =====
jobs.push((async()=>{const lgp=u=>new Promise(res=>L.load(u,x=>res(x.scene),undefined,()=>res(null)));const SP=await lgp('up/sv4_parts.glb');if(!SP)return;
 const mk=(n,w)=>{const o=SP.getObjectByName('sv4_'+n);if(!o)return null;const m=o.clone(true);m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);const g0=new T.Group();g0.add(m);const b0=new T.Box3().setFromObject(g0);const sz=b0.getSize(new T.Vector3());const k=w/Math.max(sz.x,sz.z);m.scale.setScalar(k);const b=new T.Box3().setFromObject(g0);const c=b.getCenter(new T.Vector3());m.position.set(-c.x,-b.min.y,-c.z);if(!/tile/.test(n))g0.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(o.material.map)o.material.map=gradeTex(o.material.map);}});const g=new T.Group();g.add(g0);return g;};
 const at=(n,w,r,deg,ry,y=.05,dx=0)=>{const g=mk(n,w);if(!g)return;const a=deg*D;if(/tile/.test(n)){g.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(g),rc=new T.Raycaster(),hs=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){rc.set(new T.Vector3(i*bb.getSize(new T.Vector3()).x*.17,20,j*bb.getSize(new T.Vector3()).z*.17),new T.Vector3(0,-1,0));const h=rc.intersectObject(g,true)[0];if(h)hs.push(h.point.y);}hs.sort((a,b)=>a-b);y=.09-hs[0];}g.position.set(r*Math.sin(a)+dx*Math.cos(a),y,r*Math.cos(a)-dx*Math.sin(a));g.rotation.y=ry;s.add(g);};
 const LP=['long_pink_flower_planter','long_lavender_planter','long_white_flower_planter','long_yellow_flower_planter'],RP=['round_blue_planter','round_lavender_planter','round_pink_planter','round_trailing_planter'],BU=['pink_flower_bush','yellow_flower_bush','white_flower_bush'];
 for(const a of[0,90,180,270]){
  }
 for(let k=0;k<4;k++){const ca=45+k*90;
  for(const sg of[-1,1]){const th=ca+sg*17;await placePr('flower_planter',17.2*Math.sin(th*D),17.2*Math.cos(th*D),1.5,th*D,.1);}}
})());


// cafe sets (blue table + chairs) on the plaza rim
{const blue=new T.MeshStandardMaterial({color:'#3566b8',roughness:.6}),top=new T.MeshStandardMaterial({color:'#eaf3f8',roughness:.5}),wood=new T.MeshStandardMaterial({color:'#2c4f8f',roughness:.7});
 function chair(x,z,ry,sc){const g=new T.Group();const seat=new T.Mesh(new T.CylinderGeometry(.42,.42,.08,16),blue);seat.position.y=.55;g.add(seat);
  for(const[a,b]of[[-.28,-.28],[.28,-.28],[-.28,.28],[.28,.28]]){const l=new T.Mesh(new T.CylinderGeometry(.03,.03,.55,6),wood);l.position.set(a,.27,b);g.add(l);}
  const bk=new T.Mesh(new T.CylinderGeometry(.43,.43,.45,16,1,true,-PI*.4,PI*.8),new T.MeshStandardMaterial({color:'#3566b8',roughness:.6,side:T.DoubleSide}));bk.position.y=.85;bk.rotation.y=PI;g.add(bk);
  g.position.set(x,0,z);g.rotation.y=ry;g.scale.setScalar(sc);return g;}
 function cafe(x,z,ry,sc=1.35){const G=new T.Group();G.position.set(x,.05,z);G.rotation.y=ry;s.add(G);
  const t=new T.Mesh(new T.CylinderGeometry(.85,.85,.07,24),top);t.position.y=.95;G.add(t);const p=new T.Mesh(new T.CylinderGeometry(.07,.12,.95,8),wood);p.position.y=.47;G.add(p);const f=new T.Mesh(new T.CylinderGeometry(.4,.45,.06,16),wood);f.position.y=.03;G.add(f);
  const cup=new T.Mesh(new T.CylinderGeometry(.12,.1,.14,10),new T.MeshStandardMaterial({color:'#f3a8c0'}));cup.position.set(.2,1.05,.1);G.add(cup);
  for(let k=0;k<3;k++){const a=k*2.094+.4;const c=chair(Math.sin(a)*1.35,Math.cos(a)*1.35,a+PI,1);G.add(c);}
  G.scale.setScalar(sc);return G;}
 for(let k=0;k<4;k++){const ca=(45+37+k*90)*D;const r=16.2;cafe(r*Math.sin(ca),r*Math.cos(ca),ca+.6);}}

await Promise.all(jobs);
const jobs2=[];{const pathCurb=new T.MeshStandardMaterial({color:'#efe3d6',roughness:.9});const rr=(x0,x1,y0,y1,r)=>{const sh=new T.Shape();sh.moveTo(x0+r,y0);sh.lineTo(x1-r,y0);sh.quadraticCurveTo(x1,y0,x1,y0+r);sh.lineTo(x1,y1-r);sh.quadraticCurveTo(x1,y1,x1-r,y1);sh.lineTo(x0+r,y1);sh.quadraticCurveTo(x0,y1,x0,y1-r);sh.lineTo(x0,y0+r);sh.quadraticCurveTo(x0,y0,x0+r,y0);return new T.ShapeGeometry(sh,10);};
 const spoke=(p,r0,r1)=>{if(r1-r0<1)return;const ad=p*D,m=(r0+r1)/2;flat(new T.PlaneGeometry(4.4,r1-r0),brickMat,5,.058,ad,m*Math.sin(ad),m*Math.cos(ad));};
 const arc=(p0,p1,r,w=1.7)=>flat(new T.RingGeometry(r-w,r+w,48,1,(p0-90)*D,(p1-p0)*D),brickMat,5,.058);
 const inner=RG.filter(o=>o.R<50).sort((a,b)=>a.phi-b.phi),outer=RG.filter(o=>o.R>=50).sort((a,b)=>a.phi-b.phi);
 for(const o of RG){const g=o.grp,sp=g.position.clone(),sr=g.rotation.y;g.updateMatrixWorld(true);let dl=null;g.traverse(q=>{if(q.userData&&q.userData.isDoor&&!dl){const w=new T.Vector3();q.getWorldPosition(w);dl=g.worldToLocal(w);}});g.position.set(0,0,0);g.rotation.y=0;g.updateMatrixWorld(true);const gardens=g.children.filter(c=>c.userData.garden);gardens.forEach(c=>g.remove(c));const bb=new T.Box3().setFromObject(g);gardens.forEach(c=>g.add(c));g.position.copy(sp);g.rotation.y=sr;g.updateMatrixWorld(true);
  const m=1.6,fz=bb.max.z+3.2,bz=bb.min.z-m;o.front=fz;{const kx=s.scale.x||1,bl={x0:(bb.min.x-s.position.x)/kx,x1:(bb.max.x-s.position.x)/kx,z0:(bb.min.z-s.position.z)/kx,z1:(bb.max.z-s.position.z)/kx};addBox(sp.x,sp.z,sr,bl.x0-.2,bl.x1+.2,bl.z0-.2,bl.z1+.2);}{const px=dl?dl.x:0,pz=(dl?dl.z:0)+1.8;for(const sgn of[-1,1]){const lx2=px+sgn*2.9;jobs2.push([sp.x+lx2*Math.cos(sr)+pz*Math.sin(sr),sp.z-lx2*Math.sin(sr)+pz*Math.cos(sr),sr]);}}{const lx=dl?dl.x:0,lz=fz-1.8;o.S=[sp.x+lx*Math.cos(sr)+lz*Math.sin(sr),sp.z-lx*Math.sin(sr)+lz*Math.cos(sr)];}
  const a=o.phi*D+PI;
  /* no stone pads under buildings: each one has its own walk to the road, so a pad would only be a slab going nowhere */}


 // curved flagstone walkways with curbs
 const ribbon=(pts,w)=>{const cv=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],0,p[1])));const P=cv.getPoints(90);
  const strip=(hw,off,y,mat)=>{const pos=[],uv=[],idx=[];for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let tx=b.x-a.x,tz=b.z-a.z;const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;const nx=-tz,nz=tx;for(const sg of[-1,1]){const o=off+sg*hw;const x=P[i].x+nx*o,z=P[i].z+nz*o;pos.push(x,y,z);uv.push(x/4.6,z/4.6);}if(i<P.length-1){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,mat);mat.side=T.DoubleSide;walkSurfaces.push(m);s.add(m);};
  strip(w/2,0,.067,roadMat);};
 const gapMid=(p)=>{const A=inner.map(o=>o.phi).sort((a,b)=>a-b);let best=null,bd=1e9;for(let k=0;k<A.length;k++){const a0=A[k],a1=k+1<A.length?A[k+1]:A[0]+360;const m=(a0+a1)/2;let d=Math.abs(((m-p+540)%360)-180);if(d<bd){bd=d;best=m;}}return best;};
 const pol=(r,p)=>[r*Math.sin(p*D),r*Math.cos(p*D)];
 const ang=(S)=>Math.atan2(S[0],S[1])/D;
 for(const o of inner){const S=o.S,ph=ang(S),E=pol(19.6,ph);ribbon([S,[(S[0]+E[0])/2,(S[1]+E[1])/2],E],4.2);}
 // each outer cottage's garden walk joins the nearest lane or road; the two north cottages walk to the plaza between the shops
 {const near=(P)=>{let best=null,bd=1e9;for(const r of worldPlan.townRoads){if(r.id==='brook-walk')continue;const pts=townRoadPoints(r);for(let i=0;i<pts.length-1;i++){const ax=pts[i][0]*K,az=pts[i][1]*K,bx=pts[i+1][0]*K,bz=pts[i+1][1]*K,dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((P[0]-ax)*dx+(P[1]-az)*dz)/(dx*dx+dz*dz||1))),q=[ax+dx*t,az+dz*t],d=Math.hypot(P[0]-q[0],P[1]-q[1]);if(d<bd){bd=d;best=q;}}}return [best,bd];};
  for(const o of outer){const S=o.S,[E,d]=near(S);if(d<26){ribbon([S,[(S[0]*.6+E[0]*.4),(S[1]*.6+E[1]*.4)],E],3);}else{const ph=ang(S),P=pol(19.6,ph);ribbon([S,pol(30,ph),P],3);}}}
 
 // town roads and the lane, as winding flagstone ribbons (shared with the stream bridges in the world plan)
 
 for(const r of worldPlan.townRoads)ribbon(townRoadPoints(r).map(([x,z])=>[x*K,z*K]),r.half*2*K);
 const chord=(A,B)=>{const dx=B.grp.position.x-A.grp.position.x,dz=B.grp.position.z-A.grp.position.z,L=Math.hypot(dx,dz);flat(new T.PlaneGeometry(3.6,L),brickMat,5,.058,Math.atan2(dx,dz),(A.grp.position.x+B.grp.position.x)/2,(A.grp.position.z+B.grp.position.z)/2);};
}

await Promise.all(jobs2.map(([x,z,ry])=>placePr('flower_planter',x,z,1.5,ry+PI,.1)));
// chimney smoke: soft puffs drifting up and away from every cottage chimney
{const marks=[];s.updateMatrixWorld(true);s.traverse(o=>{if(o.name==='chimney-smoke'){const w=new T.Vector3();o.getWorldPosition(w);marks.push(s.worldToLocal(w));}});
 if(marks.length){const per=9,N=marks.length*per,pos=new Float32Array(N*3),seed=new Float32Array(N);
  marks.forEach((m,i)=>{for(let k=0;k<per;k++){const j=i*per+k;pos[j*3]=m.x;pos[j*3+1]=m.y;pos[j*3+2]=m.z;seed[j]=k/per+rnd()*.05;}});
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('seed',new T.BufferAttribute(seed,1));
  const uT={value:0};
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT},
   vertexShader:`attribute float seed;uniform float uT;varying float vA;void main(){float l=fract(uT*.07+seed);vec3 p=position+vec3(sin(seed*40.+uT*.3)*l*2.5+l*3.,l*9.,cos(seed*31.)*l*1.5);vA=(1.-l)*smoothstep(0.,.08,l);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(70.+l*260.)/-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,d)*vA*.42;gl_FragColor=vec4(vec3(.93,.92,.9),a);}`});
  const smoke=new T.Points(geo,mat);smoke.name='Chimney smoke';smoke.frustumCulled=false;smoke.onBeforeRender=()=>{uT.value=performance.now()/1000;};s.add(smoke);}}
return {OBX,CIR_X,RG,walkSurfaces};}
