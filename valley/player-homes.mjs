import {mountPlayerMagic} from './player-magic.mjs?v=friendship-wings-1';
import {mountCooking} from './cooking-gameplay.mjs?v=friendship-wings-1';
import {recordJourney} from './adventure-journey.mjs?v=friendship-wings-1';
import {preparePlazaAvatar} from './plaza-wardrobe.mjs?v=relaxed-idles-1';
import {homeLotPlayer,homeLotName,homeBuildURL,setLotSource,villageHomeURL} from './home-navigation.mjs?v=friendship-wings-1';
import {avatarZoomMin,createSmoothZoom,bindCameraGestures} from './camera-gestures.mjs?v=1';
import {mountMobileJoystick} from './mobile-joystick.mjs?v=1';
import * as T from 'three';
import {readTravelState} from './world-travel.mjs?v=friendship-wings-1';
import {SHARED_LOOKS} from './player-look-data.mjs';
import {GLTFLoader} from './vendor/three-addons/loaders/GLTFLoader.js';
// Tiny orbit control uses existing Three.js only; no optional addon dependency.
class OrbitControls {
 constructor(camera,canvas){
  this.camera=camera;this.target=new T.Vector3();this.minDistance=4.5;this.maxDistance=65;this.maxPolarAngle=Math.PI*.49;this.following=false;
  this.zoom=createSmoothZoom({read:()=>camera.position.distanceTo(this.target),write:r=>{const v=camera.position.clone().sub(this.target).normalize();camera.position.copy(this.target).addScaledVector(v,r);this.update()},limits:()=>[this.following?Math.max(2.55,avatarZoomMin(camera.fov,camera.aspect,1.62,1.3)):this.minDistance,this.maxDistance]});
  this.gestures=bindCameraGestures(canvas,{orbit:(dx,dy)=>{const s=new T.Spherical().setFromVector3(camera.position.clone().sub(this.target));s.theta-=dx*.006;s.phi=Math.max(.15,Math.min(this.maxPolarAngle,s.phi+dy*.006));camera.position.copy(this.target).add(new T.Vector3().setFromSpherical(s));this.update()},zoom:f=>this.zoom.scale(f),onReset:()=>this.zoom.reset()});
 }
 update(){this.camera.lookAt(this.target)}
 setFollow(on){this.gestures.reset();this.following=on;this.maxPolarAngle=Math.PI*(on?.26:.49);this.maxDistance=on?15:65}
 framePlayer(p){const focus=p.clone();focus.y+=.81;this.target.copy(focus);const dir=new T.Vector3(.67,1.4,1.0).normalize(),d=Math.max(5.0,avatarZoomMin(this.camera.fov,this.camera.aspect,1.62,1.3));this.camera.position.copy(focus).addScaledVector(dir,d);this.update()}
 follow(p,alpha=.2){if(!this.following)return;const goal=p.clone();goal.y+=.81;const delta=goal.sub(this.target).multiplyScalar(alpha);this.target.add(delta);this.camera.position.add(delta)}
}
// Independent home preview: only writes this dedicated selection key, never overwrites valley saves.
export const HOME_KEY='sunpetal-home-designs-v1';
export const HOMES=[
{id:'rose-victorian',name:'Rose Victorian',note:'Pink siding, cream lacework and a wraparound veranda',w:12,d:9,levels:2,body:'#cc797a',trim:'#f5dfbf',roof:'#67736b',form:'victorian',rooms:['Great room','Grand foyer','Formal dining','Kitchen','Bathroom'],upper:['Bedroom','Study','Bedroom II','Bath']},
{id:'gothic-orangery',name:'Gothic Orangery Hall',note:'Stone manor, pointed windows and a glass pavilion',w:13,d:10,levels:2,body:'#9a8274',trim:'#dbcab3',roof:'#415975',form:'gothic',rooms:['Library','Entry hall','Parlor','Kitchen','Dining','Orangery'],upper:['Bedroom','Bedroom II','Bedroom III','Bath','Study']},
{id:'tudor-storybook',name:'Tudor Storybook',note:'Timber framing, tall turret and steep sweeping roofs',w:11,d:9,levels:2,body:'#ded0b1',trim:'#6d4237',roof:'#814939',form:'tudor',rooms:['Great room','Foyer','Dining','Kitchen','Guest room'],upper:['Bedroom','Bedroom II','Study','Bath']},
{id:'greenroom',name:'Garden Glasshouse',note:'Compact leafy home with a sunny green room and side balcony',w:10,d:7,levels:1,body:'#839c86',trim:'#e2dfc5',roof:'#627c73',form:'green',rooms:['Bedroom','Living room','Green room','Kitchen','Bathroom']},
{id:'blue-cottage',name:'Bluebell Flower Cottage',note:'Blue siding, white gable trim, flowers and garden porch',w:10,d:8,levels:1,body:'#7e9cce',trim:'#f2ead3',roof:'#a65b44',form:'blue',rooms:['Bedroom','Living room','Kitchen','Second bedroom','Bathroom']},
{id:'stone-rounddoor',name:'Hearthstone Fairy Cottage',note:'Round entrance, stone chimney and whimsical steep roof',w:8,d:7,levels:1,body:'#cebea5',trim:'#886a4b',roof:'#bc7652',form:'stone',rooms:['Living room','Kitchen','Bedroom','Bathroom']},
{id:'berry-bay',name:'Berry Bay Cottage',note:'Mauve siding, floral bay and a little covered veranda',w:9,d:7,levels:1,body:'#b68c9c',trim:'#f8e1c4',roof:'#97634d',form:'berry',rooms:['Living room','Bedroom','Kitchen','Bathroom']},
];
const el=id=>document.getElementById(id), view=el('view');
const scene=new T.Scene();scene.background=new T.Color('#c7dfd6');scene.fog=new T.Fog('#c7dfd6',50,110);
const camera=new T.PerspectiveCamera(39,1,.1,150);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;view.prepend(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.49;controls.minDistance=3.5;controls.maxDistance=55;
scene.add(new T.HemisphereLight('#fff7dd','#74866d',2.1));const sun=new T.DirectionalLight('#fff0cc',3.2);sun.position.set(-18,28,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,far:65});sun.shadow.normalBias=.03;scene.add(sun);
const mats=new Map(),MAT=(color,opts={})=>{const k=color+JSON.stringify(opts);if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:.78,...opts}));return mats.get(k)};
const grass=MAT('#8ca57a'),cream=MAT('#efe0ca'),glass=MAT('#86b5af',{transparent:true,opacity:.48,roughness:.25,depthWrite:false,side:T.DoubleSide}),dark=MAT('#493831'),stone=MAT('#a49e89'),wood=MAT('#9b7050');
function box(p,w,h,d,x,y,z,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;o.userData.batch=true;p.add(o);return o}
function beam(p,a,b,t,m){const u=new T.Vector3(...a),v=new T.Vector3(...b),diff=v.clone().sub(u);const o=box(p,t,diff.length(),t,0,0,0,m);o.position.copy(u.add(v).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());return o}
function group(p,x=0,y=0,z=0,yaw=0){const o=new T.Group();o.position.set(x,y,z);o.rotation.y=yaw;p.add(o);return o}
const loader=new GLTFLoader(),A={};
const models={
beam:'plaza-kit/mdvl_village_beam_01.glb',floor:'plaza-kit/mdvl_village_floor_wood_01.glb',windowbox:'plaza-kit/mdvl_village_window_box_01.glb',chimney:'plaza-kit/Roof_Prop_Chimney_Stone.glb',arch:'plaza-kit/Stone_Arch_Outer.glb',lamp:'plaza-kit/Wall_Prop_Lamp.glb',wall:'plaza-kit/mdvl_village_wall_plain_01.glb',door:'plaza-kit/mdvl_village_door_plank_01.glb',table:'plaza-kit/kk-table_medium.glb',armchair:'plaza-kit/kk-armchair.glb',rug:'plaza-kit/kk-rug_oval_A.glb',shelf:'plaza-kit/kk-shelf_B_large_decorated.glb',sink:'plaza-kit/kr-kitchencounter_sink.glb',counter:'plaza-kit/kr-kitchencounter_straight_decorated.glb',plant:'plaza-kit/interior-monstera_plant_medium_potted.glb',smallplant:'plaza-kit/interior-pothos_plant_small_potted.glb',sofa:'build-world-assets/scenery/scenery_sofa_b.glb',bed:'build-world-assets/models/meshy_ai_blossomwood_dream_bed_20261115_texture_optimized.glb',stove:'build-world-assets/models/sunpetal_floral_stove.glb',hedge:'build-world-assets/models/07_flowering_hedge_v2.glb',flowers:'build-world-assets/models/07_wooden_flower_trough.glb',bench:'build-world-assets/models/garden_bench.glb',chair:'plaza-kit/gc-cafe-chair-bentwood.glb',flowerbed:'build-world-assets/models/03_corner_flowerbed.glb',flowerpot:'build-world-assets/models/06_terracotta_flower_pot.glb',lavender:'build-world-assets/models/lavender.glb',rose:'build-world-assets/models/rose_red.glb',fence:'build-world-assets/models/fence_half_2m.glb',desk:'build-world-assets/models/meshy_ai_whisperwood_writing_desk_20261115_texture_optimized.glb',side:'build-world-assets/models/oyster_side_table.glb',vanity:'build-world-assets/models/pearl_mirror_vanity.glb',tablelamp:'build-world-assets/models/petal_table_lamp.glb',cabinet:'build-world-assets/models/shaker_cabinet.glb',books:'plaza-kit/interior-books_a.glb',kettle:'plaza-kit/interior-kettle.glb',plate:'plaza-kit/interior-plate_a.glb',rug2:'build-world-assets/models/bloom_rug.glb',sofaPillows:'../environment/props/kn-loungeSofa.glb',loungeChair:'../environment/props/kn-loungeChairRelax.glb',tableRound:'../environment/props/kn-tableRound.glb',sinkWood:'../environment/props/kn-kitchenSink.glb',counterWood:'../environment/props/kn-kitchenCabinet.glb',bathTub2:'../environment/props/kn-bathtub.glb',shellSofa:'build-world-assets/models/shell_loveseat.glb',foxChair:'build-world-assets/models/fox_petal_chair.glb',blossomChair:'build-world-assets/models/meshy_ai_blossom_chair_20261115_texture_optimized.glb',teaTable:'build-world-assets/models/meshy_ai_blossom_tea_table_20261115_texture_optimized.glb',lowTable:'../environment/props/kk-table_low.glb',longDining:'../environment/props/kk-table_medium_long.glb',diningChair:'../environment/props/kk-chair_A_wood.glb',bedAlt:'../environment/props/kk-bed_double_B.glb',singleBed:'../environment/props/kk-bed_single_B.glb',nightStand:'../environment/props/kn-cabinetBedDrawerTable.glb',dresser:'../environment/props/kk-cabinet_medium_decorated.glb',bookcase:'../environment/props/kn-bookcaseClosedDoors.glb',floorLamp:'../environment/props/kk-lamp_standing.glb',tableLamp2:'../environment/props/kk-lamp_table.glb',toilet:'../environment/props/kn-toilet.glb',bathtub:'../environment/props/tb-bath.glb',shower:'../environment/props/kn-showerRound.glb',bathSink:'../environment/props/kn-bathroomSink.glb',towels:'../environment/props/tb-towel_stacked.glb',soap:'../environment/props/gb-soap-dispenser.glb',mug:'plaza-kit/interior-mug.glb',fruit:'plaza-kit/interior-grapes_bowl.glb',teapot:'build-world-assets/scenery/scenery_teapot.glb',flowerPitcher:'build-world-assets/models/flower_pitcher.glb',coatRack:'../environment/props/kn-coatRackStanding.glb',fridge:'../environment/props/kn-kitchenFridgeLarge.glb',island:'build-world-assets/models/open_shelf_island.glb',cupboard:'../environment/props/kr-kitchencabinet.glb',towelCab:'../environment/props/tb-cabinet_bathroom.glb',deskchair:'../environment/props/kn-chairDesk.glb'
};
const errors=[];let walkAsset=null,walkMixer=null,walkClip=null,idleAction=null,wasWalking=false;
try{walkAsset=await preparePlazaAvatar(url=>loader.loadAsync(url),readTravelState().look)}catch(e){errors.push('Selected walk model');console.warn(e)}
await Promise.all(Object.entries(models).map(async([k,path])=>{try{A[k]=(await loader.loadAsync(path)).scene;A[k].updateMatrixWorld(true)}catch(e){errors.push(k);console.warn(k,e)}}));
function fitted(p,key,x,y,z,w,h,d,yaw=0,mat=null){if(!A[key])return;const src=A[key],bb=new T.Box3().setFromObject(src),size=bb.getSize(new T.Vector3()),mid=bb.getCenter(new T.Vector3()),s=Math.min(w/Math.max(size.x,.001),h/Math.max(size.y,.001),d/Math.max(size.z,.001));const wrap=group(p,x,y,z,yaw),o=src.clone(true);o.scale.setScalar(s);o.position.set(-mid.x*s,-bb.min.y*s,-mid.z*s);wrap.add(o);o.traverse(q=>{if(q.isMesh){q.castShadow=true;q.receiveShadow=true;if(mat)q.material=mat}});return wrap}
function fitStretch(p,key,x,y,z,w,h,d,yaw=0,mat=null){if(!A[key])return;const bb=new T.Box3().setFromObject(A[key]),s=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3()),g=group(p,x,y,z,yaw),o=A[key].clone(true);o.scale.set(w/Math.max(s.x,.001),h/Math.max(s.y,.001),d/Math.max(s.z,.001));o.position.set(-c.x*o.scale.x,-bb.min.y*o.scale.y,-c.z*o.scale.z);g.add(o);o.traverse(q=>{if(q.isMesh){q.castShadow=q.receiveShadow=true;if(mat)q.material=mat}});return g}
const ground=box(scene,100,.15,100,0,-.12,0,grass);ground.castShadow=false;
function panel(p,points,mat){const a=points.flat(),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(points.length===3?[0,0,1,0,.5,1]:[0,0,1,0,1,1,0,1],2));g.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3]);g.computeVertexNormals();const o=new T.Mesh(g,mat);o.castShadow=true;o.receiveShadow=true;o.userData.batch=true;p.add(o);return o}
const tiled=new Map();function roofMat(color,w,d){const k=[color,Math.round(w),Math.round(d)].join(':');if(tiled.has(k))return tiled.get(k);let c=document.createElement('canvas');c.width=512;c.height=512;let ctx=c.getContext('2d');ctx.fillStyle='#c7c0b9';ctx.fillRect(0,0,512,512);for(let r=0;r<16;r++){for(let i=-1;i<9;i++){let x=i*64+(r%2)*32,y=r*32;ctx.fillStyle='rgba(0,0,0,'+(.025+(i+r)%4*.022)+')';ctx.fillRect(x+2,y+2,61,29);ctx.strokeStyle='#0004';ctx.strokeRect(x,y,64,32);ctx.strokeStyle='#fff3';ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.lineTo(x+61,y+2);ctx.stroke()}}let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(Math.max(1,w/3.5),Math.max(1,d/3.5));let m=new T.MeshStandardMaterial({color,map:tex,roughness:.85,side:T.DoubleSide});tiled.set(k,m);return m}
function roof(p,x,y,z,w,d,rise,q,yaw=0,profile='gable'){const g=group(p,x,y,z,yaw),W=w/2+.24,D=d/2+.24,b=MAT(q.body,{side:T.DoubleSide}),tr=MAT(q.trim),cap=MAT(q.roof),a=[-W,0,D],b1=[W,0,D],c=[W,0,-D],e=[-W,0,-D];
 if(profile==='hip'){const rw=Math.max(.18,W-D*.64),f=[-rw,rise,0],h=[rw,rise,0];for(const pts of [[a,b1,h,f],[c,e,f,h],[e,a,f],[b1,c,h]])panel(g,pts,roofMat(q.roof,w,d));for(const [i,j] of [[a,b1],[c,e],[e,f],[f,a],[b1,h],[h,c],[f,h],[a,e],[b1,c]])beam(g,i,j,.10,i===f||i===h||j===f||j===h?cap:tr);return g}
 const f=[-W,rise,0],h=[W,rise,0];
 if(profile==='sweep'){
 const m1=[-W,rise*.32,D*.63],m2=[W,rise*.32,D*.63],m3=[W,rise*.32,-D*.63],m4=[-W,rise*.32,-D*.63];for(const pts of [[a,b1,m2,m1],[m1,m2,h,f],[c,e,m4,m3],[m3,m4,f,h]])panel(g,pts,roofMat(q.roof,w,d));for(const [A,C,F,M1,M2] of [[a,e,f,m1,m4],[b1,c,h,m2,m3]]){panel(g,[A,M1,M2,C],b);panel(g,[M1,F,M2],b);beam(g,A,M1,.13,tr);beam(g,M1,F,.13,tr);beam(g,C,M2,.13,tr);beam(g,M2,F,.13,tr);}}
 else{panel(g,[a,b1,h,f],roofMat(q.roof,w,d));panel(g,[c,e,f,h],roofMat(q.roof,w,d));panel(g,[e,a,f],b);panel(g,[b1,c,h],b);for(const [i,j] of [[e,f],[f,a],[b1,h],[h,c]])beam(g,i,j,.12,tr)}
 for(const [i,j] of [[a,b1],[c,e]])beam(g,i,j,.15,tr);beam(g,f,h,.15,cap);return g}
function glazedRoof(p,x,y,z,w,d,rise,q){const g=group(p,x,y,z),W=w/2,D=d/2,tr=MAT(q.trim);for(let side of [-1,1]){panel(g,[[-W,0,side*D],[W,0,side*D],[W,rise,0],[-W,rise,0]],glass);for(let xx=-W;xx<=W+.01;xx+=w/5)beam(g,[xx,0,side*D],[xx,rise,0],.075,tr);beam(g,[-W,0,side*D],[W,0,side*D],.10,tr);beam(g,[-W,rise,0],[W,rise,0],.09,tr)}for(let end of [-1,1]){panel(g,[[end*W,0,-D],[end*W,0,D],[end*W,rise,0]],glass);beam(g,[end*W,0,D],[end*W,rise,0],.08,tr);beam(g,[end*W,0,-D],[end*W,rise,0],.08,tr)}}
function bay(p,x,z,r,h,q,y=0){const g=group(p,x,y,z),tr=MAT(q.trim),body=MAT(q.body,{side:T.DoubleSide}),n=6,pts=[];for(let i=0;i<=n;i++){const a=-Math.PI/2+Math.PI*i/n;pts.push([Math.sin(a)*r,Math.cos(a)*r])}for(let i=0;i<n;i++){const A=pts[i],B=pts[i+1],mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,w=Math.hypot(A[0]-B[0],A[1]-B[1]);for(const [lo,hi] of [[0,h*.205],[h*.855,h]])panel(g,[[A[0],lo,A[1]],[B[0],lo,B[1]],[B[0],hi,B[1]],[A[0],hi,A[1]]],body);beam(g,[A[0],0,A[1]],[A[0],h,A[1]],.095,tr);window(g,mx+Math.sin(Math.atan2(mx,mz))*.055,h*.53,mz+Math.cos(Math.atan2(mx,mz))*.055,w*.99,h*.65,tr,Math.atan2(mx,mz),false);panel(g,[[A[0]*1.08,h,A[1]*1.08],[B[0]*1.08,h,B[1]*1.08],[0,h+.65,-.12]],roofMat(q.roof,w,h));beam(g,[A[0]*1.08,h,A[1]*1.08],[B[0]*1.08,h,B[1]*1.08],.12,tr)}return g}
function curvePipe(p,pts,r,mat){if(pts.length<2)return;const c=new T.CatmullRomCurve3(pts.map(x=>new T.Vector3(...x)));const o=new T.Mesh(new T.TubeGeometry(c,Math.max(12,pts.length*4),r,5,false),mat);o.castShadow=true;p.add(o);return o}
function pointedArch(w,h){const pts=[];for(let i=0;i<=10;i++){let t=i/10;pts.push([-w*.5*(1-t),h*.5+w*.55*Math.sin(t*Math.PI*.5)])}for(let i=1;i<=10;i++){let t=i/10;pts.push([w*.5*t,h*.5+w*.55*Math.sin((1-t)*Math.PI*.5)])}return pts}
function window(p,x,y,z,w,h,tr,yaw=0,pointed=false,round=false){const g=group(p,x,y,z,yaw),paneMat=MAT('#9fc8cf',{transparent:true,opacity:.76,roughness:.13,metalness:.12,side:T.DoubleSide,depthWrite:false}),ledge=tr;
 if(round){const s=new T.Mesh(new T.CircleGeometry(w/2,32),paneMat);s.position.z=.105;s.castShadow=false;g.add(s);const ring=new T.Mesh(new T.TorusGeometry(w/2,.062,8,32),tr);ring.position.z=.14;g.add(ring);beam(g,[-w/2,0,.08],[w/2,0,.08],.05,tr);beam(g,[0,-w/2,.08],[0,w/2,.08],.05,tr);return}
 const pane=box(g,w-.04,h-.04,.018,0,0,.045,paneMat);pane.castShadow=false;pane.receiveShadow=false;pane.userData.glazing=true;
 for(let i of [-1,1])box(g,.095,h+.10,.17,i*w/2,0,.03,tr);
 box(g,w+.15,.12,.24,0,-h/2,.06,ledge);
 box(g,.055,h,.15,0,0,.08,tr);
 const shine=MAT('#ecffff',{transparent:true,opacity:.48,depthWrite:false});beam(g,[-w*.37,h*.34,.064],[-w*.13,h*.45,.064],.015,shine);beam(g,[w*.13,-h*.30,.064],[w*.35,-h*.19,.064],.012,shine);
 if(pointed){const arch=pointedArch(w,h),shape=new T.Shape();shape.moveTo(-w/2,h/2);arch.forEach(([x,y])=>shape.lineTo(x,y));shape.lineTo(w/2,h/2);shape.closePath();const g1=new T.Mesh(new T.ShapeGeometry(shape),paneMat);g1.position.z=.052;g1.userData.glazing=true;g.add(g1);curvePipe(g,arch.map(([x,y])=>[x,y,.055]),.06,tr);beam(g,[0,-h/2,.065],[0,h/2+w*.55,.065],.045,tr);for(let side of [-1,1]){const pts=pointedArch(w*.47,h*.68).map(([x,y])=>[x+side*w*.24,y+.12,.075]);curvePipe(g,pts,.022,tr)}}
 else{box(g,w+.12,.11,.18,0,h/2,.035,tr);box(g,w,.055,.15,0,0,.04,tr)}
 return g;
}
function wallPiece(p,centerX,y,z,w,h,body){if(w>.025&&h>.025)fitStretch(p,'wall',centerX,y,z,w,h,.24,0,body)}
function facadeWall(p,q,x,y,z,width,story,yaw,wins){const g=group(p,x,y,z,yaw),body=MAT(q.body),tr=MAT(q.trim),H=2.8;let at=-width/2;
 for(const o of wins){let min=o.x-o.w/2,max=o.x+o.w/2;wallPiece(g,(at+min)/2,0,0,min-at,H,body);if(o.bottom>0)wallPiece(g,o.x,0,0,o.w,o.bottom,body);let top=o.bottom+o.h+(o.arch?o.w*.55:0);wallPiece(g,o.x,top,0,o.w,H-top,body);
 if(o.arch){let points=pointedArch(o.w,o.h).map(([x,y])=>[x+o.x,y+o.bottom+o.h/2,0]);for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];panel(g,[[a[0],a[1],.12],[b[0],b[1],.12],[b[0],top,.12],[a[0],top,.12]],MAT(q.body,{side:T.DoubleSide}))}}
 if(!o.door){window(g,o.x,o.bottom+o.h/2,.15,o.w,o.h,tr,0,!!o.arch);if(story===0&&yaw===0&&!['gothic','stone'].includes(q.form))fitted(g,'windowbox',o.x,o.bottom-.20,.32,o.w+.06,.24,.38)}
 at=max;}wallPiece(g,(at+width/2)/2,0,0,width/2-at,H,body);
 // Cottage siding; leave window and entrance gaps rather than running trim through glass.
 if(['victorian','blue','berry'].includes(q.form)){const mat=MAT(q.body,{roughness:.90});for(let yy=.2;yy<2.75;yy+=.18){let a=-width/2;for(const o of wins){if(yy>=o.bottom-.02&&yy<=o.bottom+o.h+.02){if(o.x-o.w/2>a)box(g,o.x-o.w/2-a,.025,.04,(a+o.x-o.w/2)/2,yy,.14,mat);a=o.x+o.w/2}}if(width/2-a>.01)box(g,width/2-a,.025,.04,(width/2+a)/2,yy,.14,mat)}}
 if(['gothic','stone'].includes(q.form)){for(let yy=.24;yy<H-.1;yy+=.30){for(let xx=-width/2+.28;xx<width/2-.24;xx+=.62){const center=xx+((Math.round(yy/.3)%2)*.29);if(center>width/2-.23||wins.some(o=>Math.abs(center-o.x)<o.w/2+.23&&yy>o.bottom-.14&&yy<o.bottom+o.h+(o.arch?o.w*.55:0)+.12))continue;const shades=q.form==='gothic'?['#9d887b','#b39c89','#8f7a6c','#b3a092']:['#cbbba7','#b8aa95','#a99f90','#ded0b7'];const i=Math.abs(Math.floor(center*37+yy*13))%4;const b=box(g,.52+(i%2)*.05,.22,.07,center,yy,.13,MAT(shades[i]));b.rotation.z=(i-1.5)*.02}}
 for(let sign of [-1,1])for(let row=0;row<9;row++)box(g,.29+(row%2)*.12,.25,.12,sign*(width/2-.18),row*.30+.16,.17,MAT(q.trim));}
 if(q.form==='tudor'){for(let xx of [-width/2,0,width/2]){if(!wins.some(o=>Math.abs(o.x-xx)<o.w/2+.1))box(g,.16,2.8,.18,xx,1.4,.18,tr)}for(let xx of [-width*.35,width*.35]){for(let yy of [.28,1.98]){if(!wins.some(o=>Math.abs(o.x-xx)<o.w/2+.4&&yy>o.bottom-.4&&yy<o.bottom+o.h+.2))beam(g,[xx-.52,yy,.20],[xx+.52,yy+.48,.20],.11,tr)}}}
 return g;
}
function vines(p,x,y,z,count=10){const leafMats=['#386b45','#5d884d','#78964e'].map(c=>MAT(c)),petalMats=['#f4a6bf','#e66b92','#efc2af','#f9e4c5'].map(c=>MAT(c));const path=[];for(let i=0;i<count;i++){let t=i*1.73,px=x+Math.sin(t)*.10,py=y+i*.105,pz=z+Math.cos(t)*.032;path.push([px,py,pz]);for(let leaf=0;leaf<2;leaf++){const a=t+leaf*2.2;const m=new T.Mesh(new T.SphereGeometry(1,6,4),leafMats[(i+leaf)%3]);m.scale.set(.072+(i%3)*.008,.032,.027);m.rotation.set(a*.36,a*.52,a);m.position.set(px+Math.cos(a)*.065,py+Math.sin(a)*.055,pz+.025);m.userData.batch=true;m.castShadow=true;p.add(m)}if(i%3===0){const shade=petalMats[i%4];for(let f=0;f<5;f++){const a=f*2*Math.PI/5;const m=new T.Mesh(new T.SphereGeometry(.022,5,4),shade);m.scale.set(1.2,1,.72);m.position.set(px+Math.cos(a)*.029,py+Math.sin(a)*.029,pz+.058);m.userData.batch=true;p.add(m)}const c=new T.Mesh(new T.SphereGeometry(.014,6,4),MAT('#e5ba68'));c.position.set(px,py,pz+.078);c.userData.batch=true;p.add(c)}}curvePipe(p,path,.008,MAT('#5f7750'))}
function roundTower(p,x,z,r,h,q,glazed=false){const g=group(p,x,0,z),n=8,tr=MAT(q.trim);for(let i=0;i<n;i++){const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,X=Math.sin(a)*r,Z=Math.cos(a)*r,U=Math.sin(b)*r,V=Math.cos(b)*r;panel(g,[[X,.15,Z],[U,.15,V],[U,h,V],[X,h,Z]],glazed?glass:MAT(q.body,{side:T.DoubleSide}));beam(g,[X,.12,Z],[X,h,Z],.11,tr);let ya=Math.atan2((X+U)/2,(Z+V)/2);if(!glazed)window(g,(X+U)/2,h*.55,(Z+V)/2,.48,.95,tr,ya,q.form==='gothic');panel(g,[[X*1.14,h,Z*1.14],[U*1.14,h,V*1.14],[0,h+(glazed?1.2:2),0]],glazed?glass:roofMat(q.roof,r*2,r*2));beam(g,[X*1.14,h,Z*1.14],[0,h+(glazed?1.2:2),0],.1,tr)}box(g,2*r,.10,2*r,0,.05,0,cream);return g}
function veranda(p,q,width,depth,wrap=false){const D=q.d/2,W=q.w/2,tr=MAT(q.trim),deck=MAT('#b99778'),roofY=2.57,z=D+depth-.14,decor=q.form==='victorian';
 box(p,width,.22,depth,0,.22,D+depth/2-.15,deck);
 box(p,width+.14,.15,depth+.16,0,roofY,D+depth/2-.15,tr);box(p,width+.28,.10,depth+.25,0,roofY+.13,D+depth/2-.15,MAT(q.roof));
 function row(g,len){const count=Math.max(3,Math.round(len/1.65)),step=len/count;for(let i=0;i<=count;i++){const x=-len/2+i*step;if(!(g.userData.entry&&Math.abs(x)<.94)){box(g,.13,2.35,.13,x,1.43,0,tr);for(const y of [.35,.53,1.70,2.36])box(g,.25,.10,.25,x,y,0,tr);if(decor){let col=new T.Mesh(new T.CylinderGeometry(.13,.14,.68,10),tr);col.position.set(x,.86,0);g.add(col)}}if(i===count)continue;let a=x,b=x+step;
 if(!(a<1.00&&b> -1.00&&g.userData.entry)){box(g,step,.09,.12,(a+b)/2,.88,0,tr);box(g,step,.07,.10,(a+b)/2,.34,0,tr);for(let dx=a+.16;dx<b-.10;dx+=.19){const spindle=new T.Mesh(new T.CylinderGeometry(.040,.055,.48,7),tr);spindle.position.set(dx,.61,0);g.add(spindle);}}
 if(decor){box(g,step,.08,.11,(a+b)/2,2.45,0,tr);for(let dx=a+.12;dx<b-.08;dx+=.12)box(g,.035,.28,.06,dx,2.30,0,tr);for(let sign of [-1,1]){const px=sign===1?a:b;curvePipe(g,[[px,2.09,0],[px+sign*.12,2.20,0],[px+sign*.33,2.35,0],[px+sign*.58,2.40,0]],.040,tr);curvePipe(g,[[px,2.20,0],[px+sign*.19,2.25,0],[px+sign*.31,2.38,0]],.026,tr)}}}}
 const rowG=group(p,0,0,z);rowG.userData.entry=true;row(rowG,width-.40);
 for(let i=0;i<3;i++)box(p,2.30,.12,.35,0,.06+i*.12,D+depth+.35-i*.32,stone);
 if(wrap)for(let sign of [-1,1]){box(p,1.4,.22,q.d,sign*(W+.62),.22,0,deck);box(p,1.5,.15,q.d,sign*(W+.62),roofY,0,tr);box(p,1.54,.10,q.d+.1,sign*(W+.62),roofY+.13,0,MAT(q.roof));row(group(p,sign*(W+1.22),0,0,Math.PI/2),q.d-.22)}
}
function gableTimber(p,q,x,y,z,w,h){const tr=MAT(q.trim),g=group(p,x,y,z);for(let sign of [-1,1]){beam(g,[sign*w*.46,0,0],[0,h,0],.085,tr);beam(g,[sign*w*.31,.05,0],[sign*w*.15,h*.66,0],.065,tr);beam(g,[sign*w*.15,h*.46,0],[sign*w*.34,h*.11,0],.07,tr)}box(g,.12,h,.12,0,h/2,0,tr);box(g,w,.12,.11,0,.04,0,tr)}
function gableLace(p,q,x,y,z,w,h){const tr=MAT(q.trim),g=group(p,x,y,z);for(let sign of [-1,1]){curvePipe(g,[[0,h-.12,0],[sign*w*.19,h*.62,0],[sign*w*.37,h*.27,0],[sign*w*.46,.08,0]],.052,tr);curvePipe(g,[[sign*w*.38,.08,.015],[sign*w*.23,.14,.015],[sign*w*.18,.34,.015],[sign*w*.25,.50,.015],[sign*w*.34,.45,.015]],.042,tr);curvePipe(g,[[0,.15,.015],[sign*w*.14,.57,.015],[sign*w*.10,.79,.015],[sign*w*.02,.70,.015]],.035,tr)}box(g,.10,h*.80,.10,0,h*.47,0,tr);for(let i=-4;i<=4;i++)box(g,.045,.23,.08,i*w*.10,.13,0,tr)}
let stairCooldown=0;
function stairPlan(q){return q.levels>1?{x:-.84,lo:1.48,hi:q.d/2-.52,w:.82,rise:2.8}:null}
const homeParams=new URLSearchParams(location.search),homeOwner=homeLotPlayer(homeParams.get('player')??undefined),requestedHome=HOMES.find(q=>q.id===homeParams.get('home'));let previousHome=null;try{previousHome=JSON.parse(localStorage.getItem(HOME_KEY)||'{}')[homeOwner]}catch{}
let home=requestedHome??HOMES.find(q=>q.id===previousHome)??HOMES[0],mode=homeParams.get('mode')==='walk'?'walk':'exterior',floor=0,root,exterior,rooms,player,levelGroups=[],walls=[],position=new T.Vector3(),keys={},homeStoves=[],cookingActive=false,playerMagic=null;
const cooking=mountCooking({stage:view,region:'village',position:()=>position,isWalking:()=>mode==='walk'&&!!player,canInteract:()=>mode==='walk',space:()=>String(floor),stations:[],onCooking:(active,recipe,station)=>{cookingActive=active;keys={};if(active&&player&&Number.isFinite(station.heading))player.rotation.y=station.heading;if(!walkMixer)return;walkMixer.stopAllAction();const c=active?walkAsset?.clips.get('Cooking'):walkAsset?.clips.get('Idle');if(c)walkMixer.clipAction(c).reset().play();wasWalking=false}});
document.addEventListener('sunpetal-gameplay',e=>recordJourney(e.detail?.action,e.detail));
function refreshHomeCooking(){cooking.registerStation({id:'home-stove',enabled:false});const v=homeStoves.find(s=>s.floor===floor);if(!v)return;const {x,z,front,bounds}=v;let best=null;for(const a of [front>0?0:Math.PI,Math.PI/2,-Math.PI/2,front>0?Math.PI:0])for(let r=.8;r<=1.45;r+=.15){const xx=x+Math.sin(a)*r,zz=z+Math.cos(a)*r;if(valid(xx,zz)&&(!best||r<best.r))best={x:xx,z:zz,r,heading:Math.atan2(x-xx,z-zz)}}if(best)cooking.registerStation({id:'home-stove',label:'Kitchen stove',...best,y:.085,space:String(floor),enabled:true})}
const playerStick=mountMobileJoystick({stage:view,legacyControls:el('keys'),enabled:()=>mode==='walk'&&!!player});
function makeExterior(q){const p=group(root),W=q.w/2,D=q.d/2,H=q.levels*2.8,tr=MAT(q.trim),body=MAT(q.body),base=.22;
const plot=box(p,q.w+3.3,.06,q.d+4.9,0,-.015,1.0,MAT('#93a879'));plot.castShadow=false;
 box(p,q.w+.3,base,q.d+.3,0,base/2,0,stone);
for(let story=0;story<q.levels;story++){const y=base+story*2.8;
 // Real openings are assembled from individual modular cells and infill, not a solid painted wall.
 const gothic=q.form==='gothic',tall=q.form==='victorian'&&story===1;
 for(let side of [-1,1]){const wins=[];for(let x of [-W*.68,0,W*.68]){if(story===0&&side===1&&x===0)wins.push({x:0,w:q.form==='stone'?1.90:1.36,h:2.24,bottom:0,door:true});else if(q.form==='victorian'&&story===1&&side===1&&x===0)wins.push({x:0,w:2.48,h:2.28,bottom:.28,door:true});else wins.push({x,w:gothic?1.08:tall?1.20:1.10,h:gothic?1.43:tall?1.70:1.23,bottom:gothic?.45:tall?.53:.78,arch:gothic})}facadeWall(p,q,0,y,side*D,q.w,story,side===1?0:Math.PI,wins);
 const sides=[-D*.59,D*.59].map(x=>({x,w:gothic?1.02:1.08,h:gothic?1.40:1.25,bottom:gothic?.45:.75,arch:gothic}));facadeWall(p,q,side*W,y,0,q.d,story,side*Math.PI/2,sides);}
 for(let side of [-1,1]){box(p,q.w+.28,.13,.22,0,y+2.72,side*D,tr);box(p,.22,.13,q.d+.25,side*W,y+2.72,0,tr)}
 }
 const dg=group(p,0,.22,D+.21);
 if(q.form==='stone'){
  const woodDoor=MAT('#99613d'),plankMats=['#9b6640','#a77349','#895638','#b17d50'].map(c=>MAT(c)),frameMat=MAT('#74513b'),stoneTrim=MAT('#ded0b7');
  const Wd=.91,Hd=2.24,mid=.99;const profile=(x)=>Math.sqrt(Math.max(0,1-(x/Wd)**2));const low=x=>.035+.26*(1-profile(x)),high=x=>mid+1.25*profile(x);
  function shapeBetween(a,b){const sh=new T.Shape();sh.moveTo(a,low(a));for(let i=0;i<=10;i++){let x=a+(b-a)*i/10;sh.lineTo(x,high(x))}for(let i=10;i>=0;i--){let x=a+(b-a)*i/10;sh.lineTo(x,low(x))}sh.closePath();return sh}
  const face=new T.Mesh(new T.ExtrudeGeometry(shapeBetween(-Wd,Wd),{depth:.13,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.018,bevelThickness:.018}),woodDoor);face.position.z=.03;dg.add(face);
  for(let i=0;i<9;i++){const l=-Wd+i*2*Wd/9+.012,r=-Wd+(i+1)*2*Wd/9-.012,o=new T.Mesh(new T.ShapeGeometry(shapeBetween(l,r)),plankMats[i%4]);o.position.z=.166;dg.add(o)}
  const arch=[];for(let i=0;i<=40;i++){const x=-Wd+2*Wd*i/40;arch.push([x,high(x),.22])}for(let i=40;i>=0;i--){const x=-Wd+2*Wd*i/40;arch.push([x,low(x),.22])}arch.push(arch[0]);curvePipe(dg,arch,.068,frameMat);
  // Recessed cream masonry surround fills the rectangular opening corners.
  for(let i=0;i<40;i++){const L=-Wd+2*Wd*i/40,R=-Wd+2*Wd*(i+1)/40;panel(dg,[[L,high(L),.02],[R,high(R),.02],[R,Hd,.02],[L,Hd,.02]],stoneTrim);panel(dg,[[L,0,.02],[R,0,.02],[R,low(R),.02],[L,low(L),.02]],stoneTrim)}
  for(let side of [-1,1])for(let i=0;i<6;i++){let a=(i+.5)*Math.PI/12;const x=side*(Wd+.09)*Math.cos(a),y=mid+(1.25+.09)*Math.sin(a);const k=box(dg,.17,.17,.14,x,y,.125,stoneTrim);k.rotation.z=side*a}
  box(dg,1.92,.10,.48,0,.025,.14,stoneTrim);
  for(const yy of [.51,1.55]){box(dg,.25,.085,.045,-.61,yy,.205,MAT('#44342c'));box(dg,.10,.16,.06,-.72,yy,.225,MAT('#44342c'))}
  const knob=new T.Mesh(new T.SphereGeometry(.056,14,10),MAT('#d9b770',{metalness:.65,roughness:.29}));knob.position.set(.53,1.04,.23);dg.add(knob);box(dg,.07,.15,.03,.53,.94,.207,MAT('#66472d'));
 }
 else {fitStretch(dg,'door',0,0,.07,1.22,2.22,.16);box(dg,1.45,.13,.21,0,2.23,.055,tr);box(dg,.10,2.19,.20,-.68,1.1,.055,tr);box(dg,.1,2.19,.20,.68,1.1,.055,tr);if(q.form==='gothic'){curvePipe(dg,pointedArch(1.35,1.65).map(([x,y])=>[x,y+.82,.16]),.10,tr);for(let s of [-1,1])box(dg,.16,1.88,.23,s*.71,.97,.13,tr)}}
 fitted(p,'lamp',-1.05,1.78,D+.29,.34,.56,.35);fitted(p,'lamp',1.05,1.78,D+.29,.34,.56,.35);
 const top=base+H,form=q.form;
 roof(p,0,top,0,q.w,q.d,form==='gothic'?3.5:form==='victorian'?2.65:form==='stone'?3.15:2.55,q,0,form==='victorian'?'hip':['tudor','stone'].includes(form)?'sweep':'gable');
 if(form==='victorian'){roof(p,0,top+.025,D*.44,q.d*.68,q.w*.48,3.15,q,Math.PI/2);bay(p,0,D+.08,1.65,2.55,q,base+2.82);veranda(p,q,q.w+2.4,1.75,true);gableLace(p,q,0,top+.08,D*.44+q.d*.34+.28,q.w*.43,2.65);bay(p,W*.62,D+.10,1.0,2.45,q,.23)}
 if(form==='gothic'){for(let x of [-W*.65,0,W*.65]){roof(p,x,top+.03,D*.52,q.d*.51,q.w*.295,2.55,q,Math.PI/2);window(p,x,top+.67,D*.52+q.d*.255+.28,.70,.85,tr,0,true)}const x=W+4.5;roundTower(p,x,0,2.65,3.3,q,true);box(p,4.3,.20,2.6,W+2.1,.10,0,stone);roof(p,W+2.1,2.55,0,4.5,2.8,1.1,q);for(let x1=W+.5;x1<W+3.75;x1+=1.2)for(let s of [-1,1]){box(p,.18,2.4,.18,x1,1.35,s*1.2,tr);beam(p,[x1,2.1,s*1.2],[x1+.6,2.62,s*1.2],.16,tr)}}
 if(form==='tudor'){roundTower(p,-W*.54,D+.12,1.10,top-.5,q);for(let x of [-W*.75,W*.65]){roof(p,x,top-.10,D*.46,q.d*.65,q.w*.37,2.9,q,Math.PI/2,'sweep');window(p,x,top+.70,D*.46+q.d*.325+.28,.64,.82,tr,0,true);gableTimber(p,q,x,top-.02,D*.46+q.d*.325+.29,q.w*.31,2.55)}bay(p,W*.56,D+.1,1.1,2.35,q,.23)}
 if(form==='green'){const g=group(p,W+1.6,0,0),D2=D*.78;for(let s of [-1,1]){box(g,3.2,2.4,.045,0,1.45,s*D2,glass);box(g,.045,2.4,D2*2,s*1.6,1.45,0,glass);for(let z=-D2;z<=D2+.1;z+=1.05)box(g,.09,2.6,.09,s*1.6,1.40,z,tr);for(let x=-1.6;x<1.61;x+=.8)box(g,.09,2.6,.09,x,1.40,s*D2,tr);box(g,3.2,.10,.10,0,1.3,s*D2,tr);box(g,.10,.10,D2*2,s*1.6,1.3,0,tr)}glazedRoof(g,0,2.7,0,3.3,D2*2,1.1,q);box(p,2,.22,3.2,W+4.2,.15,0,wood);veranda(p,q,4.5,1.5)}
 if(form==='blue'||form==='berry'){roof(p,-W*.12,top-.03,D*.50,q.d*.59,q.w*.51,2.5,q,Math.PI/2);roof(p,W*.63,top-.07,D*.40,q.d*.44,q.w*.39,1.98,q,Math.PI/2);window(p,-W*.12,top+.75,D*.5+q.d*.295+.28,.74,.86,tr,0,false,form==='blue');veranda(p,q,form==='blue'?5.5:4.8,1.45);vines(p,W*.74,.22,D+.22,23);vines(p,-W*.80,.22,D+.22,21);if(form==='berry')bay(p,W*.58,D+.09,1.28,2.45,q,.23)}
 if(form==='stone'){roof(p,0,top,D*.53,q.d*.63,q.w*.56,2.95,q,Math.PI/2,'sweep');roundTower(p,W*.70,D+.07,.88,3.7,q);window(p,0,top+.77,D*.53+q.d*.315+.29,1.04,1.04,tr,0,false,true)}
 fitStretch(p,'chimney',-W*.64,top+.35,-D*.25,.81,form==='stone'?3.65:2.7,.82);if(form==='gothic')for(let xx of [-W*.10,W*.63])fitStretch(p,'chimney',xx,top+1.15,-D*.20,.68,2.8,.69);
 for(let x of [-W+1,-W*.45,W*.45,W-1]){fitted(p,'flowers',x,.03,D+.65,1.55,.50,.70);fitted(p,'hedge',x,.02,-D-.3,1.7,.56,.61)}
 for(let s of [-1,1])for(let z=-D+1;z<D;z+=2.0)fitted(p,'hedge',s*(W+.45),.01,z,1.4,.7,.6,Math.PI/2);
 for(let z=D+2.2;z<D+6.5;z+=.65){const o=box(p,1.8,.11,.50,0,.06,z,stone);o.rotation.y=Math.sin(z*3)*.06}
 if(['victorian','blue','berry','stone','green'].includes(form)){for(const s of [-1,1]){box(p,W*.55,.075,1.02,s*W*.66,.04,D+1.2,MAT('#735e48'));for(let i=0;i<3;i++){const x=s*(W*.53+i*.9),z=D+1.15+(i%2)*.35;fitted(p,'flowerbed',x,.015,z,1.4,.47,.9);fitted(p,'lavender',x-.22,.02,z+.38,.34,.55,.34);if(form==='blue'||form==='berry')fitted(p,'rose',x+.30,.02,z+.24,.37,.65,.37)}fitted(p,'flowerpot',s*1.55,.10,D+2.05,.54,.66,.54);if(form==='blue'||form==='berry'){vines(p,s*(W*.91),.25,D+.18,9)}}}
 fitted(p,'bench',W*.52,.04,D+2.4,1.7,.90,.75);for(let s of [-1,1]){for(let j=0;j<3;j++)fitted(p,'plant',s*(W+1.2+j*.35),.01,D+1.4+j*.45,.67,.95,.67);if(['blue','berry','green'].includes(form)){for(let zz=-D+.55;zz<D-.5;zz+=1.8)fitted(p,'fence',s*(W+1.25),.03,zz,1.55,.62,.14,Math.PI/2);fitted(p,'flowerpot',s*(W+.96),.04,D+.55,.52,.57,.52)}}
 return p}
function roomLayout(q,fl){const W=q.w/2,D=q.d/2,arr=[],form=q.form,mid=1.05,add=(name,x,z,w,d,other={})=>arr.push({name,x,z,w,d,...other});
 const row=(names,front,weights=null,entry=false)=>{const left=-W,right=W;const z=front?mid:-D,d=D-mid;let weights2=weights||names.map(()=>1),total=weights2.reduce((a,b)=>a+b,0);
 if(front&&entry&&names.length===2){const gap=2.70;add(names[0],left,z,W-gap/2,d);add(names[1],gap/2,z,W-gap/2,d);return}
 let x=left;names.forEach((name,i)=>{const width=(right-left)*weights2[i]/total;add(name,x,z,width,d);x+=width});};
 if(fl){row(q.upper.slice(0,2),true,null,true);row(q.upper.slice(2),false);return arr}
 switch(form){
 case 'victorian':row(['Great room','Grand foyer','Formal dining'],true,[1.30,.85,1.15]);row(['Bathroom','Kitchen'],false,[.62,1.38]);break;
 case 'gothic':row(['Library','Entry hall','Parlor'],true,[1.15,.90,1.15]);row(['Kitchen','Dining'],false,[1,1]);add('Orangery',W+2.12,-2.25,4.65,4.5,{annex:true});break;
 case 'tudor':row(['Great room','Foyer','Dining'],true,[1.25,.80,1.15]);row(['Kitchen','Guest room'],false,[1.1,.90]);break;
 case 'green':row(['Bedroom','Living room'],true,null,true);row(['Bathroom','Kitchen'],false,[.71,1.29]);add('Green room',W,-D*.77,3.2,D*1.54,{annex:true});break;
 case 'blue':row(['Bedroom','Entry nook','Living room'],true,[1.1,.67,1.25]);row(['Second bedroom','Bathroom','Kitchen'],false,[1.13,.76,1.11]);break;
 case 'stone':row(['Living room','Bedroom'],true,null,true);row(['Kitchen','Bathroom'],false,[1.30,.70]);break;
 case 'berry':row(['Living room','Bedroom'],true,null,true);row(['Kitchen','Bathroom'],false,[1.30,.70]);break;
 }
 return arr;
}
const HOME_PALETTES={
 victorian:{wall:'#f3e0da',panel:'#d7a7a3',trim:'#e9c9a7',floor:'#a77c60',cloth:'#b96f83',rug:'#dca9b3',leaf:'#748c63',tile:['#d6b6b4','#f4e5d8'],sofa:'sofaPillows',chair:'blossomChair',bed:'bed',wood:'#966b49'},
 gothic:{wall:'#d9d1bd',panel:'#a28772',trim:'#cab39a',floor:'#795a48',cloth:'#536e64',rug:'#718d80',leaf:'#536e58',tile:['#9ba8a2','#e6dbca'],sofa:'sofaPillows',chair:'loungeChair',bed:'bedAlt',wood:'#6d493a'},
 tudor:{wall:'#f0e4cd',panel:'#ad8b69',trim:'#b3936e',floor:'#92684c',cloth:'#a77455',rug:'#c8a57d',leaf:'#728454',tile:['#b8aa86','#e6dcc9'],sofa:'sofaPillows',chair:'foxChair',bed:'bed',wood:'#77543b'},
 green:{wall:'#e5eadb',panel:'#a7bba4',trim:'#d8d2ab',floor:'#b59170',cloth:'#91b6a0',rug:'#b4c9aa',leaf:'#5f8960',tile:['#b2c4a6','#eee7d4'],sofa:'shellSofa',chair:'blossomChair',bed:'bedAlt',wood:'#a58c65'},
 blue:{wall:'#e4eaf1',panel:'#9eb7d2',trim:'#eddfc7',floor:'#b48d69',cloth:'#8ca5bf',rug:'#b7c9df',leaf:'#73905d',tile:['#b8c8d4','#f5e8d8'],sofa:'sofaPillows',chair:'blossomChair',bed:'bedAlt',wood:'#a07b50'},
 stone:{wall:'#f0e8d5',panel:'#c5ac8e',trim:'#c8aa80',floor:'#956d4e',cloth:'#9f8567',rug:'#c7ac85',leaf:'#778e65',tile:['#b7a28e','#eee0ca'],sofa:'shellSofa',chair:'foxChair',bed:'bed',wood:'#815c3c'},
 berry:{wall:'#f3e0e6',panel:'#d0a1b8',trim:'#eed2b6',floor:'#b98b72',cloth:'#b07698',rug:'#dfb4c8',leaf:'#779264',tile:['#cfafc3','#f6e9dc'],sofa:'shellSofa',chair:'blossomChair',bed:'bed',wood:'#a4785a'}
};
function flatRug(p,x,z,w,d,theme){if(w<.28||d<.28)return;const g=group(p,x,.086,z),base=MAT(theme.rug),border=MAT(theme.wood),pale=MAT('#f7e8d5'),leaf=MAT(theme.leaf),accent=MAT(theme.cloth);const flat=(rx,rz,ww,dd,col,y=.006)=>{const o=new T.Mesh(new T.CircleGeometry(1,32),col);o.rotation.x=-Math.PI/2;o.scale.set(ww/2,dd/2,1);o.position.set(rx,y,rz);o.userData.batch=true;g.add(o);return o};
 flat(0,0,w,d,border);flat(0,0,w*.95,d*.90,pale,.0085);flat(0,0,w*.88,d*.83,base,.011);flat(0,0,w*.77,d*.72,pale,.013);flat(0,0,w*.72,d*.66,base,.015);
 const n=w>1.4?6:4;for(let i=0;i<n;i++){const a=i*2*Math.PI/n,cx=Math.cos(a)*w*.255,cz=Math.sin(a)*d*.23;for(let k=0;k<5;k++){let t=2*Math.PI*k/5;flat(cx+Math.cos(t)*w*.035,cz+Math.sin(t)*d*.035,w*.09,d*.09,accent,.018)}flat(cx,cz,w*.047,d*.047,pale,.020);flat(cx*.73,cz*.73,w*.07,d*.035,leaf,.017)}return g}
function buildInside(q){const p=group(root),W=q.w/2,D=q.d/2;levelGroups=[];walls=[];homeStoves=[];for(let fl=0;fl<q.levels;fl++){const g=group(p);levelGroups.push(g);const barriers=[];walls.push(barriers);const theme=HOME_PALETTES[q.form],plans=roomLayout(q,fl),tr=MAT(theme.trim),wallMat=MAT(theme.wall),panelMat=MAT(theme.panel),edge=MAT(theme.wood),annex=plans.find(r=>r.annex);
 const pad=.25,insideFloor=MAT(theme.floor);
 const stair=stairPlan(q);if(fl&&stair){const l=stair.x-stair.w/2,r=stair.x+stair.w/2;box(g,W+l,.12,q.d,(-W+l)/2,-.045,0,insideFloor);box(g,W-r,.12,q.d,(W+r)/2,-.045,0,insideFloor);box(g,stair.w,.12,stair.lo+D,stair.x,-.045,(stair.lo-D)/2,insideFloor);box(g,stair.w,.12,D-stair.hi,stair.x,-.045,(stair.hi+D)/2,insideFloor)}else box(g,q.w,.12,q.d,0,-.045,0,insideFloor);
 // Real one-meter floor kit pieces are reused at scale; staggered plank seams follow the room.
 for(let x=-W;x<W-.001;x+=1.0)for(let z=-D;z<D-.001;z+=1.0)if(!(fl&&stair&&x<stair.x+stair.w/2&&x+1>stair.x-stair.w/2&&z<stair.hi&&z+1>stair.lo))fitStretch(g,'floor',x+Math.min(1,W-x)/2,.006,z+Math.min(1,D-z)/2,Math.min(1,W-x),.055,Math.min(1,D-z));
 const obstacle=(x,z,w,d)=>barriers.push([x-w/2-pad,x+w/2+pad,z-d/2-pad,z+d/2+pad]);
 const wall=(x,z,w,d,h=1.42)=>{const obj=box(g,w,h,d,x,h/2+.08,z,wallMat);box(g,w+.035,.065,d+.035,x,h+.08,z,tr);box(g,w+.035,.095,d+.035,x,.11,z,edge);box(g,w+.018,.50,d+.018,x,.36,z,panelMat);box(g,w+.045,.065,d+.045,x,.65,z,tr);obstacle(x,z,w,d);return obj};
 const doorTrim=(x,z,dir=1)=>{for(let side of [-1,1])box(g,.075,1.95,.16,x+side*.66,1.04,z,tr);box(g,1.42,.10,.17,x,2.10,z,tr)};
 // Front cutaway walls with 1.36m open entrance; external entry platform.
 // Glazed exterior wall sections have real voids above the sill in cutaway.
 const glazedWall=(x,z,len,yaw,num=2)=>{const wg=group(g,x,0,z,yaw),base=.61,H=1.42,ww=Math.min(.98,len/(num+1)*.62);let at=-len/2;
 const seg=(l,r,y,h)=>{if(r-l>.025&&h>.025)box(wg,r-l,h,.16,(l+r)/2,y+h/2+.08,0,wallMat);if(y===0){box(wg,r-l,.48,.178,(l+r)/2,.35,0,panelMat);box(wg,r-l,.052,.192,(l+r)/2,.625,0,tr)}};
 for(let i=0;i<num;i++){let cx=-len/2+len*(i+1)/(num+1),l=cx-ww/2,r=cx+ww/2;seg(at,l,0,H);seg(l,r,0,base);seg(l,r,H-.08,.08);window(wg,cx,base+.08+(H-base-.08)/2,.095,ww,H-base-.08,tr,0,false);const curtain=MAT(theme.cloth),rod=MAT(theme.wood);beam(wg,[cx-ww/2-.10,H+.12,.16],[cx+ww/2+.10,H+.12,.16],.031,rod);for(let sign of [-1,1])for(let pleat=0;pleat<4;pleat++){const xx=cx+sign*(ww/2+.025-pleat*.035),height=.63+pleat*.035;box(wg,.038,height,.05,xx,H+.08-height/2,.145+(pleat%2)*.016,curtain)}at=r}seg(at,len/2,0,H);box(wg,len,.065,.195,0,H+.08,0,tr);box(wg,len,.095,.195,0,.11,0,edge);if(Math.abs(Math.sin(yaw))>.5)obstacle(x,z,.16,len);else obstacle(x,z,len,.16)};
 glazedWall(0,-D,q.w,0,3);glazedWall(-W,0,q.d,Math.PI/2,2);
 if(!annex)glazedWall(W,0,q.d,-Math.PI/2,2);else{glazedWall(W,-(D+1.12)/2,D-1.12,-Math.PI/2,1);glazedWall(W,(D+1.12)/2,D-1.12,-Math.PI/2,1)}
 glazedWall((-W-.68)/2,D,W-.68,Math.PI,1);glazedWall((W+.68)/2,D,W-.68,Math.PI,1);doorTrim(0,D);
 if(fl===0){box(g,2.45,.105,1.65,0,.025,D+.83,wood);for(let i=0;i<2;i++)box(g,2.35,.08,.34,0,.025-i*.02,D+1.70+i*.31,stone)}
 for(const r of plans){
 if(r.annex){box(g,r.w,.12,r.d,r.x+r.w/2,.03,r.z+r.d/2,insideFloor);if(q.form==='gothic')box(g,2.2,.12,2.20,W+1.10,.025,0,insideFloor);for(let side of [-1,1]){const z=r.z+r.d*.5+side*(r.d/2-.27);box(g,r.w,.055,.15,r.x+r.w/2,.13,z,tr);for(let i=0;i<4;i++)box(g,.09,1.28,.09,r.x+r.w*i/3,.69,z,tr)}continue}
 const front=r.z>0,innerZ=front?r.z:r.z+r.d;
 if(r.x>-W+.03)wall(r.x,r.z+r.d/2,.14,r.d);
 if(front&&r.x+r.w<-.55&&r.x+r.w>-1.0)wall(r.x+r.w,r.z+r.d/2,.14,r.d);
 const gap=1.35,side=(r.w-gap)/2;
 if(side>.05){wall(r.x+side/2,innerZ,side,.14,1.23);wall(r.x+r.w-side/2,innerZ,side,.14,1.23);doorTrim(r.x+r.w/2,innerZ)}
 // Color-coded wall-to-wall area tiles for wet rooms without floors sitting high.
 if(/bath|kitchen/i.test(r.name)){for(let xx=r.x+.13;xx<r.x+r.w-.13;xx+=.43)for(let zz=r.z+.13;zz<r.z+r.d-.13;zz+=.43){let ww=Math.min(.41,r.x+r.w-.13-xx),dd=Math.min(.41,r.z+r.d-.13-zz);if(ww>.02&&dd>.02)box(g,ww,.014,dd,xx+ww/2,.074,zz+dd/2,MAT(theme.tile[(Math.round(xx/.43)+Math.round(zz/.43))%2===0?0:1]))}}
 const cx=r.x+r.w/2,cz=r.z+r.d/2,backZ=front?r.z+r.d:r.z,insideDir=front?-1:1;
 const styleFurniture=(a,key)=>{if(!a)return a;const keys=['sofaPillows','loungeChair','tableRound','sinkWood','counterWood','nightStand','deskchair','shellSofa','diningChair'];if(keys.includes(key))a.traverse(o=>{if(!o.isMesh)return;const style=m=>{if(m.map)return m;const nm=m.name||'';let c=nm==='carpet'?theme.cloth:nm==='wood'?theme.wood:nm==='woodDark'?theme.panel:['aqua','teal'].includes(nm)?theme.cloth:['pink','rose','shell'].includes(nm)?theme.rug:['sage','sageD'].includes(nm)?theme.leaf:null;if(!c)return m;const mat=m.clone();mat.color.set(c);return mat};o.material=Array.isArray(o.material)?o.material.map(style):style(o.material)});return a};
 const sizeFit=(key,x,z,w,h,d,yaw,base)=>['longDining','bedAlt','singleBed'].includes(key)?fitStretch(g,key,x,base,z,w,h,d,yaw):fitted(g,key,x,base,z,w,h,d,yaw);
 const obj=(key,x,z,w,h,d,yaw=0,blocking=true,base=.085)=>{const a=styleFurniture(sizeFit(key,x,z,w,h,d,yaw,base),key);if(a&&blocking){a.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(a);let b=bb.getSize(new T.Vector3()),center=bb.getCenter(new T.Vector3());obstacle(center.x,center.z,b.x,b.z)}return a};
 const placeBack=(key,x,w,h,d,yaw=front?Math.PI:0,blocking=true)=>obj(key,x,backZ+insideDir*(d/2+.22),w,h,d,yaw,blocking);
 const rug=(x,z,w,d)=>flatRug(g,x,z,w,d,theme);
 const safe=(key,x,z,w,h,d,yaw=0,base=.085)=>{const a=styleFurniture(fitted(g,key,x,base,z,w,h,d,yaw),key);if(!a)return; a.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(a);const a0=bb.min.x-.035,a1=bb.max.x+.035,b0=bb.min.z-.035,b1=bb.max.z+.035;
 if(a0<r.x+.025||a1>r.x+r.w-.025||b0<r.z+.025||b1>r.z+r.d-.025||barriers.some(([x0,x1,z0,z1])=>a0<x1-pad+.04&&a1>x0+pad-.04&&b0<z1-pad+.04&&b1>z0+pad-.04)){a.removeFromParent();return}const size=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3());obstacle(c.x,c.z,size.x,size.z);return a};
 const topProp=(base,key,ox=0,oz=0,w=.22,h=.22,d=.22)=>{if(!base)return;const bb=new T.Box3().setFromObject(base),c=bb.getCenter(new T.Vector3());if(bb.isEmpty()||c.x+ox-w/2<bb.min.x||c.x+ox+w/2>bb.max.x||c.z+oz-d/2<bb.min.z||c.z+oz+d/2>bb.max.z)return;return fitted(g,key,c.x+ox,bb.max.y+.005,c.z+oz,w,h,d)};
 const framed=(xx,zz,yyaw=0)=>{const f=group(g,xx,1.04,zz,yyaw);box(f,.43,.31,.04,0,0,0,edge);box(f,.37,.25,.013,0,0,.027,MAT('#f5e6d2'));const b=box(f,.17,.025,.014,0,-.035,.038,MAT(theme.leaf));b.rotation.z=.4;for(let j=0;j<3;j++){const m=new T.Mesh(new T.SphereGeometry(.043,8,5),MAT(theme.cloth));m.position.set((j-1)*.075,.035+(j%2)*.035,.039);m.scale.z=.28;m.userData.batch=true;f.add(m)}};
 const wallDecor=()=>{if(r.w>2.4){const yy=front?Math.PI:0; // interior-facing frame, avoid the central exterior window.
 framed(r.x+.32,backZ+insideDir*.105,yy);if(r.w>4)framed(r.x+r.w-.32,backZ+insideDir*.105,yy);const sx=r.x+r.w*.78,sz=backZ+insideDir*.13;const lampG=group(g,sx,1.18,sz,yy);box(lampG,.12,.22,.04,0,0,0,edge);beam(lampG,[0,-.03,.025],[0,.09,.15],.033,edge);const bulb=new T.Mesh(new T.SphereGeometry(.078,10,7),MAT('#fff0cc',{emissive:'#ffbc66',emissiveIntensity:.48}));bulb.position.set(0,.10,.15);lampG.add(bulb)}};

 const n=r.name.toLowerCase();
 if(/bed|guest/.test(n)){
 const bedKey=r.w<2.8?'singleBed':theme.bed,bedW=bedKey==='singleBed'?1.10:Math.min(r.w*.55,1.65),bedD=Math.min(r.d*(r.d<2.8?.60:.67),2.00);
 placeBack(bedKey,bedKey==='singleBed'?r.x+r.w-bedW/2-.16:cx,bedW,1.0,bedD);
 const ns=r.w>=3.0&&r.d>=2.8?safe('nightStand',r.x+.45,backZ+insideDir*.52,.55,.66,.52):null;topProp(ns,'tableLamp2',0,0,.20,.34,.20);
 if(r.w>3.9){const ns2=safe('nightStand',r.x+r.w-.44,backZ+insideDir*.52,.54,.65,.52);topProp(ns2,'books',0,0,.22,.13,.21)}
 rug(cx,innerZ+insideDir*-.76,Math.min(2.10,r.w-.5),1.16);
 const dresser=r.w>=3.25&&r.d>=2.8?safe('dresser',r.x+r.w-.48,cz,.78,1.04,.47,Math.PI/2):null;if(!dresser&&r.w>3.3&&r.d>=2.8)safe('plant',r.x+r.w-.42,backZ+insideDir*.46,.42,.72,.41);
 wallDecor();
 }
 else if(/kitchen/.test(n)){
 const count=r.w>=6?5:r.w>=4.5?4:r.w>=3.6?3:2, pieces=count===5?['fridge','cabinet','stove','sinkWood','counterWood']:count===4?['cabinet','stove','sinkWood','counterWood']:count===3?['stove','sinkWood','counterWood']:['stove','sinkWood'];
 const cell=Math.min(1.28,(r.w-.42)/count);pieces.forEach((key,i)=>{const part=placeBack(key,cx+(i-(count-1)/2)*cell,cell-.05,key==='fridge'?1.60:key==='cabinet'?1.40:1.02,.78);if(key==='stove'&&part){const b=new T.Box3().setFromObject(part),c=b.getCenter(new T.Vector3());homeStoves.push({floor:fl,x:c.x,z:c.z,front:insideDir,bounds:b})}if(key==='counterWood'){topProp(part,'kettle',-.15,0,.24,.27,.23);topProp(part,'fruit',.17,0,.23,.16,.21)}if(key==='cabinet')topProp(part,'flowerPitcher',0,0,.25,.32,.25)});
 if(r.w>5.0&&r.d>3.4){const island=safe('island',r.x+r.w*.72,cz-.20,1.15,.96,.72,0);if(island)topProp(island,'fruit',0,0,.36,.23,.34)}
 if(r.w>4.6){const can=safe('cupboard',r.x+.43,cz,.67,1.08,.56,Math.PI/2);topProp(can,'kettle',0,0,.22,.26,.22)}
 rug(cx,innerZ+insideDir*-.62,Math.min(2.05,r.w-.5),.70);wallDecor();
 }
 else if(/bath/.test(n)){
 const roomy=r.w>=3.1;const sinkX=r.x+.60, toiletX=r.x+r.w-.52;
 const bathSink=placeBack('bathSink',sinkX,.84,1.02,.57);topProp(bathSink,'soap',-.14,0,.11,.2,.10);
 placeBack('toilet',toiletX,.61,.82,.75);
 if(roomy&&r.d>2.0){const tub=safe('bathTub2',cx,backZ+insideDir*.58,Math.min(1.50,r.w*.46),.69,.78);if(!tub)safe('shower',r.x+.56,cz,.85,1.38,.85)}
 else safe('shower',r.x+.49,cz,.80,1.36,.80);
 const towelsCab=safe('towelCab',r.x+r.w-.38,cz,.63,1.22,.41,Math.PI/2);topProp(towelsCab,'towels',0,0,.25,.16,.22);
 rug(cx,innerZ+insideDir*-.53,Math.min(1.28,r.w-.3),.62);wallDecor();
 }
 else if(/foyer|entry/.test(n)){
 rug(cx,cz,Math.min(1.22,r.w-.35),Math.min(1.7,r.d-.35));
 if(!stair){safe('coatRack',r.x+.40,backZ+insideDir*.40,.38,1.31,.38);safe('plant',r.x+r.w-.45,backZ+insideDir*.37,.44,.75,.44)}else{const consoleTable=safe('nightStand',r.x+r.w-.40,backZ+insideDir*.44,.48,.63,.44);topProp(consoleTable,'flowerPitcher',0,0,.20,.29,.19)}
 wallDecor();
 }
 else if(/dining/.test(n)){
 rug(cx,cz,Math.min(r.w*.82,3.25),Math.min(r.d*.83,2.65));const tz=backZ+insideDir*Math.min(1.25,r.d*.45),tw=Math.min(r.w*.63,2.0),td=Math.min(r.d*.36,1.15);
 const dining=obj('longDining',cx,tz,tw,.82,td);
 if(dining){topProp(dining,'flowerPitcher',0,0,.24,.30,.23);topProp(dining,'plate',-.40,0,.23,.06,.23);topProp(dining,'plate',.40,0,.23,.06,.23)}
 if(r.w>3.1){for(let sign of [-1,1])safe('diningChair',cx+sign*(Math.min(r.w*.36,1.41)),tz,.49,.88,.52,sign*Math.PI/2);if(r.d>3.0){safe('diningChair',cx,tz-insideDir*.88,.49,.88,.51,front?0:Math.PI);safe('diningChair',cx,tz+insideDir*.88,.49,.88,.51,front?Math.PI:0)}}
 if(r.w>4.3){const sideboard=safe('dresser',r.x+.43,cz,.92,1.0,.46,Math.PI/2)}wallDecor();
 }
 else if(/study|library/.test(n)){
 const desk=placeBack('desk',cx,Math.min(r.w*.59,1.54),.91,.75);topProp(desk,'books',-.25,.05,.23,.13,.18);topProp(desk,'tableLamp2',.25,.05,.20,.32,.20);
 if(r.w>3.1){safe('shelf',r.x+.44,backZ+insideDir*.37,.70,1.38,.42);safe('deskchair',cx,backZ+insideDir*1.09,.50,.81,.50,front?0:Math.PI);safe('plant',r.x+r.w-.40,backZ+insideDir*.40,.43,.72,.43)}
 if(r.w>3.65){safe('bookcase',r.x+r.w-.39,cz,.92,1.40,.43,Math.PI/2);safe('loungeChair',r.x+.50,cz,.70,.84,.72,Math.PI/2)}
 rug(cx,cz,Math.min(2.1,r.w-.4),Math.min(1.7,r.d-.4));wallDecor();
 }
 else{
 const sideLayout=r.w>3.45&&r.d>2.75, sofaLen=Math.min(sideLayout?r.d*.72:r.w*.72,2.35),sofa=sideLayout?obj(theme.sofa,r.x+.63,cz,sofaLen,1.0,1.0,Math.PI/2):placeBack(theme.sofa,cx,sofaLen,1.0,1.0);
 if(sofa&&theme.sofa==='sofaPillows'){const bb=new T.Box3().setFromObject(sofa),c=bb.getCenter(new T.Vector3());for(let sign of [-1,1]){const cushion=new T.Mesh(new T.SphereGeometry(1,12,8),MAT(sign===1?theme.rug:theme.leaf));cushion.scale.set(.19,.19,.085);if(sideLayout){cushion.position.set(c.x-.13,bb.min.y+(bb.max.y-bb.min.y)*.62,c.z+sign*Math.min(.57,(bb.max.z-bb.min.z)*.29));cushion.rotation.y=Math.PI/2}else cushion.position.set(c.x+sign*Math.min(.57,(bb.max.x-bb.min.x)*.29),bb.min.y+(bb.max.y-bb.min.y)*.62,c.z-insideDir*.13);cushion.rotation.z=sign*.16;cushion.userData.batch=true;g.add(cushion)}}
 const rugX=sideLayout?Math.min(r.x+r.w-.95,r.x+r.w*.58):cx;
 rug(rugX,cz,Math.min(r.w*.77,2.80),Math.min(r.d*.75,2.2));
 if(sideLayout){const tea=safe(q.form==='gothic'||q.form==='tudor'?'lowTable':'teaTable',r.x+1.64,cz,.88,.56,.65,Math.PI/2);if(tea){topProp(tea,'teapot',0,-.13,.20,.24,.20);topProp(tea,'mug',0,.15,.14,.14,.14)}
 safe(theme.chair,r.x+r.w-.53,backZ+insideDir*.63,.78,.92,.78,-Math.PI/2);
 const side=safe('side',r.x+.48,backZ+insideDir*.43,.47,.58,.48);topProp(side,'tablelamp',0,0,.20,.33,.20);
 safe('floorLamp',r.x+.36,backZ+insideDir*.33,.32,1.22,.32);safe('plant',r.x+r.w-.40,innerZ+insideDir*-.53,.40,.78,.40);
 }else{const side=safe('side',r.x+r.w-.40,backZ+insideDir*.53,.50,.58,.50);topProp(side,'tablelamp',0,0,.21,.35,.21);if(r.w>3.1)safe(theme.chair,r.x+.48,cz,.72,.87,.72,Math.PI/2);
 if(r.d>2.65){let tea=safe('lowTable',cx,backZ+insideDir*1.50,.81,.52,.59);if(tea){topProp(tea,'teapot',-.13,0,.20,.23,.19);topProp(tea,'mug',.15,0,.14,.14,.14)}}}
 wallDecor();
 }
 }
 if(annex){const r=annex;const minX=r.x,maxX=r.x+r.w,minZ=r.z,maxZ=r.z+r.d;const gx=(minX+maxX)/2,gz=(minZ+maxZ)/2;for(let side of [-1,1]){const z=gz+side*(r.d/2-.38);for(let i=0;i<3;i++){const x=minX+.48+i*(r.w-.96)/2;fitted(g,'plant',x,.09,z,.65,.95,.65);obstacle(x,z,.55,.55)}}
 const tableX=maxX-.67;flatRug(g,gx,gz,Math.min(2.3,r.w-.4),Math.min(1.85,r.d-.5),theme);const tea=fitted(g,'teaTable',tableX,.09,gz,1.04,.76,.72,Math.PI/2);obstacle(tableX,gz,.75,1.00);if(tea){const b=new T.Box3().setFromObject(tea);fitted(g,'teapot',tableX,b.max.y+.008,gz,.21,.23,.21)}fitted(g,'chair',tableX,.09,gz+.90,.50,.75,.52);obstacle(tableX,gz+.90,.50,.52);for(let side of [-1,1]){const z=gz+side*(r.d/2-.27);for(let i=0;i<3;i++){const x=minX+r.w*(i+.5)/3;window(g,x,.73,z,r.w/3-.04,1.06,tr,side===1?Math.PI:0,false)}}
 }
 if(stair){const L=stair.hi-stair.lo,N=14,step=L/N,deck=MAT('#b88254'),rail=MAT(q.trim);for(let i=0;i<N;i++){let zz=stair.hi-step*(i+.5),top=stair.rise*(i+1)/N-(fl?stair.rise:0);box(g,stair.w,.105,step+.025,stair.x,top-.052,zz,deck);if(i%3===0)for(let sign of [-1,1])box(g,.055,.77,.055,stair.x+sign*stair.w*.50,top+.36,zz,rail)}
 for(let sign of [-1,1])beam(g,[stair.x+sign*stair.w*.5,.76-(fl?stair.rise:0),stair.hi],[stair.x+sign*stair.w*.5,stair.rise+.76-(fl?stair.rise:0),stair.lo],.065,rail);
 if(fl){for(let sign of [-1,1]){let x=stair.x+sign*stair.w*.5;beam(g,[x,.78,stair.lo+.08],[x,.78,stair.hi],.06,rail);for(let zz=stair.lo+.12;zz<stair.hi;zz+=.35)box(g,.045,.78,.045,x,.39,zz,rail)}}
 }
 g.visible=fl===floor;
 }return p}
function makePlayer(){const g=group(root);g.name='Selected walking avatar';walkMixer=null;walkClip=null;idleAction=null;wasWalking=false;if(walkAsset){const model=walkAsset.pivot;model.removeFromParent();model.position.set(0,0,0);g.add(model);walkMixer=walkAsset.mixer;walkMixer.stopAllAction();walkClip=walkMixer.clipAction(walkAsset.clips.get('Walk'));idleAction=walkMixer.clipAction(walkAsset.clips.get('Idle'));idleAction.reset().play();walkMixer.update(.001);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})}else{const body=new T.Mesh(new T.CapsuleGeometry(.23,1.1,6,12),MAT('#b56c9a'));body.position.y=.8;g.add(body)}g.visible=false;return g}
const assetGeometries=new Set();if(walkAsset)walkAsset.pivot.traverse(o=>{if(o.isMesh)assetGeometries.add(o.geometry)});for(const a of Object.values(A))a.traverse(o=>{if(o.isMesh)assetGeometries.add(o.geometry)});
function batchStatic(parent){parent.updateMatrixWorld(true);const inv=parent.matrixWorld.clone().invert(),batches=new Map();parent.traverse(o=>{if(!o.isMesh||!o.userData.batch||Array.isArray(o.material)||o.material.transparent)return;const key=o.material.uuid;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o)});for(const objs of batches.values()){if(objs.length<4)continue;const pos=[],normal=[],uv=[];for(const o of objs){let g=o.geometry.clone();if(g.index){const indexed=g;g=g.toNonIndexed();indexed.dispose()}g.applyMatrix4(inv.clone().multiply(o.matrixWorld));const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(n?n.getX(i):0,n?n.getY(i):1,n?n.getZ(i):0);uv.push(u?u.getX(i):0,u?u.getY(i):0)}g.dispose();o.removeFromParent();if(!assetGeometries.has(o.geometry))o.geometry.dispose()}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingSphere();const m=new T.Mesh(g,objs[0].material);m.castShadow=true;m.receiveShadow=true;parent.add(m)}}
function frameHome(preserveWalk=false){if(!root)return;if(mode==='walk'&&preserveWalk&&controls.following)return;controls.setFollow(mode==='walk');if(mode==='walk'){controls.framePlayer(position);return}const focus=mode==='exterior'?exterior:levelGroups[floor];focus.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(focus),center=bounds.getCenter(new T.Vector3());let dir=mode==='exterior'?new T.Vector3(.91,.59,1.30):new T.Vector3(.72,1.60,1.03);dir.normalize();const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir).normalize(),up=new T.Vector3().crossVectors(dir,right).normalize(),samples=[];let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;focus.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position,step=Math.max(1,Math.floor(a.count/430));for(let i=0;i<a.count;i+=step){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).sub(center),X=p.dot(right),Y=p.dot(up),Z=p.dot(dir);samples.push([X,Y,Z]);minX=Math.min(minX,X);maxX=Math.max(maxX,X);minY=Math.min(minY,Y);maxY=Math.max(maxY,Y)}});const offsetX=(minX+maxX)/2,offsetY=(minY+maxY)/2,tanV=Math.tan(camera.fov*Math.PI/360),tanH=tanV*camera.aspect;let distance=6;for(const [x,y,z] of samples)distance=Math.max(distance,z+Math.abs(y-offsetY)/tanV,z+Math.abs(x-offsetX)/tanH);center.addScaledVector(right,offsetX).addScaledVector(up,offsetY);controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,distance*1.09);controls.maxDistance=Math.max(65,distance*2);controls.update()}
function renderHome(){playerMagic?.dispose();playerMagic=null;if(root){root.traverse(o=>{if(o.isMesh&&!assetGeometries.has(o.geometry))o.geometry.dispose()});scene.remove(root)}root=group(scene);exterior=makeExterior(home);rooms=buildInside(home);batchStatic(exterior);for(const level of levelGroups)batchStatic(level);player=makePlayer();if(walkAsset)playerMagic=mountPlayerMagic({T,loader,avatar:walkAsset,actor:player,profile:()=>readTravelState().player});setMode(mode,true)}
function loadPlayerHomeChoice(){try{return JSON.parse(localStorage.getItem(HOME_KEY)||'{}')[homeOwner]}catch{return null}}
function setMode(m,reset=false){const preserveWalk=m==='walk'&&mode==='walk'&&!reset;if(m!==mode){playerStick.reset();keys={};}mode=m;if(mode==='walk'&&homeOwner===(readTravelState().player==='taylor'?'tay':'joy')&&(homeParams.get('return')==='plaza'||loadPlayerHomeChoice()===home.id))recordJourney('home',{region:'village'});document.body.dataset.homeMode=mode;exterior.visible=mode==='exterior';rooms.visible=!exterior.visible;player.visible=mode==='walk';el('keys').hidden=mode!=='walk';el('room').hidden=mode==='exterior';el('floor').hidden=mode==='exterior'||home.levels<2;el('floor').textContent=floor?'Ground floor':'Upper floor';for(const x of ['exterior','cutaway','walk'])el(x).classList.toggle('active',x===mode);
 for(let i=0;i<levelGroups.length;i++)levelGroups[i].visible=i===floor;
 el('info').innerHTML='<h2>'+home.name+'</h2><p>'+home.note+'</p><small>'+(mode==='exterior'?'Drag to rotate · scroll to zoom':mode==='cutaway'?'Floor '+(floor+1)+' · '+roomLayout(home,floor).length+' furnished rooms':'Walk through doorways · pinch or use +/− to zoom')+'</small>';
 el('room').innerHTML=roomLayout(home,floor).map((r,i)=>'<button data-room="'+i+'">'+r.name+'</button>').join('');
 for(let b of el('room').querySelectorAll('button'))b.onclick=()=>{const r=roomLayout(home,floor)[Number(b.dataset.room)];const focus=new T.Vector3(r.x+r.w/2,.55,r.z+r.d/2);if(mode!=='walk'){controls.zoom.reset();controls.target.copy(focus);const dist=Math.max(4.7,Math.max(r.w,r.d)*1.52);camera.position.copy(focus).add(new T.Vector3(.72,1.4,1.05).normalize().multiplyScalar(dist));controls.update()}};
 if(reset||m==='walk'){position.set(0,.085,home.d/2+(floor===0?1.0:-.75));player.position.copy(position);}
 frameHome(preserveWalk);refreshHomeCooking();}
for(const id of ['exterior','cutaway','walk'])el(id).onclick=()=>setMode(id);
el('home-zoom-in').onclick=()=>controls.zoom.scale(.78);el('home-zoom-out').onclick=()=>controls.zoom.scale(1.28);
el('floor').onclick=()=>{floor=(floor+1)%home.levels;setMode(mode,true)};
el('styles').innerHTML=HOMES.map(q=>'<button data-home="'+q.id+'"><strong>'+q.name+'</strong><small>'+q.note+'</small></button>').join('');
for(let b of el('styles').querySelectorAll('button'))b.onclick=()=>{home=HOMES.find(q=>q.id===b.dataset.home);floor=0;renderHome();update()};
const load=()=>{try{return JSON.parse(localStorage.getItem(HOME_KEY)||'{}')}catch{return {}}};
const returnVillage=document.querySelector('a[href^="./town-square.html"]');if(returnVillage)returnVillage.href=villageHomeURL(homeOwner);
const buildLink=el('build-own-home');buildLink.href=homeBuildURL(homeOwner);buildLink.textContent='⌂ Build on '+homeLotName(homeOwner)+'’s personal lot';el('home-choice-note').textContent='Tap a finished design below, then Place for '+homeLotName(homeOwner)+'. Or open the personal construction lot to design one from parts.';const topBuild=el('header-build-home');if(topBuild){topBuild.href=homeBuildURL(homeOwner);topBuild.textContent='Build my home'}
function update(){for(let b of el('styles').querySelectorAll('button'))b.classList.toggle('active',b.dataset.home===home.id);let s=load();el('chosen').textContent='Joy: '+(HOMES.find(q=>q.id===s.joy)?.name||'Not chosen')+' · Taylor: '+(HOMES.find(q=>q.id===s.tay)?.name||'Not chosen')}
for(let who of ['joy','tay'])el(who).onclick=()=>{const s=load();s[who]=home.id;localStorage.setItem(HOME_KEY,JSON.stringify(s));setLotSource(who,'ready');update();el('chosen').textContent=home.name+' placed on '+homeLotName(who)+'’s village lot. Return to the village to visit it.'};
function key(e,on){const map={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};const k=map[e.key?.toLowerCase()]||e.key?.toLowerCase();if(mode==='walk'&&['w','a','s','d'].includes(k)){e.preventDefault();keys[k]=on}}
addEventListener('keydown',e=>key(e,true));addEventListener('keyup',e=>key(e,false));addEventListener('blur',()=>keys={});for(let b of el('keys').querySelectorAll('button')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true};b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=false;}
function valid(x,z){const W=home.w/2,D=home.d/2;let inMain=x>=-W+.25&&x<=W-.25&&z>=-D+.25&&z<=D+.12;
 let inPorch=floor===0&&Math.abs(x)<.98&&z>D-.27&&z<D+1.65;
 let annex=roomLayout(home,floor).find(r=>r.annex), inAnnex=false;
 if(annex){const W=home.w/2;inAnnex=x>W-.28&&x<annex.x+annex.w-.18&&z>=annex.z+.18&&z<annex.z+annex.d-.18&&(x>=annex.x-.18||Math.abs(z)<.92);}
 if(!inMain&&!inPorch&&!inAnnex)return false;
 const s=stairPlan(home);if(s&&z>s.lo+.08&&z<s.hi-.08){let edge=Math.abs(x-s.x);if(edge>s.w/2-.07&&edge<s.w/2+.24)return false;}return !walls[floor].some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)}
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(root){if(mode==='walk'&&controls.following){controls.zoom.reset();const v=camera.position.clone().sub(controls.target),d=Math.max(v.length(),2.55,avatarZoomMin(camera.fov,camera.aspect,1.62,1.3));camera.position.copy(controls.target).addScaledVector(v.normalize(),d);controls.update()}else frameHome()}}
new ResizeObserver(()=>document.body.style.setProperty('--home-header-height',Math.ceil(document.querySelector('header').getBoundingClientRect().height)+'px')).observe(document.querySelector('header'));
new ResizeObserver(resize).observe(view);resize();renderHome();update();el('loading').hidden=true;
function stairWalk(dt){const s=stairPlan(home);if(!s){position.y=.085;return}stairCooldown=Math.max(0,stairCooldown-dt);const cx=Math.abs(position.x-s.x)<s.w/2-.08,inside=cx&&position.z>=s.lo&&position.z<=s.hi;
 if(inside){const t=(s.hi-position.z)/(s.hi-s.lo);position.y=.085+s.rise*t-(floor? s.rise:0);}else{position.y=.085}
 if(!stairCooldown&&cx&&((floor===0&&position.z<s.lo+.08&&position.z>s.lo-.20)||(floor===1&&position.z>s.hi-.08&&position.z<s.hi+.20))&&inside){const next=floor?0:1,x=position.x,z=next?s.lo+.01:s.hi+.16;floor=next;setMode('walk');position.set(x,.085,z);if(!valid(x,z))position.set(0,.085,home.d/2-.75);stairCooldown=.8;}
}
function walkStep(x,z,dt){let v=Math.hypot(x,z);if(!v)return false;const dx=x/v*2.8*dt,dz=z/v*2.8*dt,ox=position.x,oz=position.z;if(valid(position.x+dx,position.z))position.x+=dx;if(valid(position.x,position.z+dz))position.z+=dz;stairWalk(dt);player.position.copy(position);player.rotation.y=Math.atan2(dx,dz);return position.x!==ox||position.z!==oz}
const clock=new T.Clock();function draw(){requestAnimationFrame(draw);let dt=Math.min(clock.getDelta(),.045);cooking.update(dt);if(cooking.visible){keys={};playerStick.reset()}const stick=playerStick.sample();if(mode==='walk'){let x=cooking.visible?0:stick.x+Number(!!keys.d)-Number(!!keys.a),z=cooking.visible?0:stick.z+Number(!!keys.s)-Number(!!keys.w),v=Math.hypot(x,z);const moving=walkStep(x,z,dt*Math.min(1,v));if(walkClip&&idleAction){if(!cookingActive&&moving!==wasWalking){const a=moving?walkClip:idleAction,b=moving?idleAction:walkClip;b.fadeOut(.14);a.reset().fadeIn(.14).play();wasWalking=moving}walkMixer.update(dt)}controls.follow(position,1-Math.exp(-dt*12))}playerMagic?.update();controls.update();document.body.dataset.cameraDistance=camera.position.distanceTo(controls.target).toFixed(2);renderer.render(scene,camera)}draw();
window.homeAtelier={HOMES,errors,get home(){return home.id},get mode(){return mode},get floor(){return floor},get position(){return position.toArray()},valid,walkStep,get playerHeight(){return new T.Box3().setFromObject(player).getSize(new T.Vector3()).y},get walkAsset(){return !!walkAsset}};
