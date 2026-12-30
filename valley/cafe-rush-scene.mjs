// Local-space stations tied to the bakery's existing counter, prep sink and stove.
// The lounge cafe across the plaza has no actual stove, so do not conjure a fake kitchen there.
export const BAKERY_CAFE_LAYOUT=Object.freeze([
 {id:'bakery-pantry',kind:'pantry',label:'Ingredient pantry',stand:[-1.72,.21],fixture:[-2.72,.22],surface:[-2.50,.76,.48],reach:.78},
 {id:'bakery-prep',kind:'prep',label:'Preparation counter',stand:[2.03,-1.57],fixture:[3.08,-2.16],surface:[3.08,.88,-2.10],reach:.68},
 {id:'bakery-stove',kind:'stove',label:'Bakery stove',stand:[2.02,1.10],fixture:[3.02,1.10],surface:[3.02,.90,1.10],reach:.78},
 {id:'bakery-plate',kind:'plate',label:'Plating counter',stand:[-1.80,-1.43],fixture:[-1.80,-2.49],surface:[-1.37,.92,-2.30],reach:.70},
 {id:'bakery-serve',kind:'serve',label:'Service counter',stand:[-.25,-1.43],fixture:[-.45,-2.49],surface:[-.67,.92,-2.67],reach:.70},
 {id:'bakery-sink',kind:'sink',label:'Wash station',stand:[2.03,-.15],fixture:[3.08,-.95],surface:[3.08,.88,-.95],reach:.68},
]);
export function cafeStations(bakery,world,walkable){
 if(!bakery||bakery.id!=='bakery')return [];
 return BAKERY_CAFE_LAYOUT.map(row=>{
  const [x,z]=world(bakery,...row.stand),[fx,fz]=world(bakery,...row.fixture);
  if(!walkable(x,z))return null;
  return {...row,x,z,y:.165,space:bakery.id,heading:Math.atan2(fx-x,fz-z),target:{x:fx,z:fz}};
 }).filter(Boolean);
}
// Every station is reachable in the authored floor plan and no station is made
// walkable by teleportation or bypassing the existing collision tests.
export function canStartCafe(stations,actor){
 const serve=stations.find(s=>s.kind==='serve');
 return stations.length===BAKERY_CAFE_LAYOUT.length&&!!actor&&!!serve&&Math.hypot(actor.x-serve.x,actor.z-serve.z)<=serve.reach;
}
export function mountCafeScenery({T,bakery,stage,fitted,assets,material,redraw=()=>{}}){
 const parent=bakery?.groups?.insideG;if(!parent)return {show(){},action(){},update(){},draw(){},dispose(){}};
 const group=new T.Group();group.name='Cafe Rush temporary props';parent.add(group);group.visible=false;
 const mat=(c)=>material(c),cream=mat('#f5e0c3'),dark=mat('#82523a'),tomato=mat('#ca523a'),leaf=mat('#659054'),cake=mat('#d59861'),frost=mat('#fff0d7'),berry=mat('#b54c74'),honey=mat('#bf773e'),blue=mat('#a9d6d3');
 const geometries=[],materials=[cream,dark,tomato,leaf,cake,frost,berry,honey,blue],temporary=new T.Group();group.add(temporary);
 const markerMat=new T.MeshBasicMaterial({color:'#caa65a',transparent:true,opacity:.67,depthWrite:false,side:T.DoubleSide});materials.push(markerMat);
 const markers=BAKERY_CAFE_LAYOUT.map(row=>{
  const m=new T.Mesh(new T.RingGeometry(.26,.34,30),markerMat);geometries.push(m.geometry);m.rotation.x=-Math.PI/2;m.position.set(row.stand[0],.147,row.stand[1]);group.add(m);
  const label=stage.ownerDocument.createElement('div');label.className='cafe-station-tag';label.textContent=row.kind==='pantry'?'Pantry':row.kind==='prep'?'Prep':row.kind==='stove'?'Stove':row.kind==='plate'?'Plate':row.kind==='serve'?'Serve':'Wash';label.hidden=true;stage.append(label);
  return {row,m,label};
 });
 const cylinder=(p,r1,r2,h,x,y,z,material,segments=18)=>{const geo=new T.CylinderGeometry(r1,r2,h,segments);geometries.push(geo);const m=new T.Mesh(geo,material);m.position.set(x,y,z);p.add(m);return m};
 const ball=(p,r,x,y,z,material)=>{const geo=new T.SphereGeometry(r,10,8);geometries.push(geo);const m=new T.Mesh(geo,material);m.position.set(x,y,z);p.add(m);return m};
 const box=(p,w,h,d,x,y,z,material)=>{const geo=new T.BoxGeometry(w,h,d);geometries.push(geo);const m=new T.Mesh(geo,material);m.position.set(x,y,z);p.add(m);return m};
 const approved=(p,key,x,y,z,w,h,d)=>{if(assets.get(key)?.isObject3D){try{return fitted(p,key,x,y,z,w,h,d)}catch{}}return null};
 const stationFor=id=>BAKERY_CAFE_LAYOUT.find(s=>s.id===id);
 let visible=false,working=false,t=0,steam=[],effects=null,temporaryMaterials=[];
 function clear(){
  temporary.clear();for(const m of temporaryMaterials.splice(0))m.dispose();for(const g of geometries.splice(markers.length))g.dispose();steam=[];effects=null;working=false;
 }
 function dish(p,recipe,plated=true){
  if(plated&&!approved(p,'interior-plate_a',0,0,0,.34,.045,.34))cylinder(p,.18,.15,.035,0,.02,0,cream);
  if(recipe==='tomatoSoup'){
   cylinder(p,.165,.108,.095,0,.078,0,cream);cylinder(p,.156,.156,.013,0,.128,0,tomato);
   for(let i=0;i<3;i++)box(p,.025,.007,.072,.045*Math.cos(i*2.1),.139,.045*Math.sin(i*2.1),leaf).rotation.y=i*1.6;
  }else if(recipe==='berryPancakes'){
   for(let i=0;i<3;i++)cylinder(p,.155,.153,.043,0,.047+i*.046,0,cake,24);
   cylinder(p,.151,.153,.015,0,.173,0,honey);
   for(let i=0;i<6;i++)ball(p,.028,Math.cos(i*1.05)*.09,.194,Math.sin(i*1.05)*.09,berry);
   box(p,.06,.016,.06,0,.188,0,frost);
  }else{
   // The legacy coralTart ID is visibly called Carrot cake in live recipe data.
   for(let i=0;i<2;i++){box(p,.32,.055,.25,0,.06+i*.081,0,cake);box(p,.324,.025,.254,0,.10+i*.081,0,frost)}
   box(p,.30,.023,.24,0,.194,0,frost);for(let i=0;i<3;i++){ball(p,.023,(i-1)*.065,.22,0,tomato);box(p,.014,.034,.02,(i-1)*.065,.245,0,leaf);}
  }
 }
 function action(on,step,station,recipe){
  clear();if(!on||!station||!visible)return;const row=stationFor(station.id);if(!row)return;
  const recipeId=typeof recipe==='string'?recipe:recipe?.id;working=true;t=0;const p=new T.Group();p.position.set(...row.surface);temporary.add(p);
  if(row.kind==='stove'){
   approved(p,recipeId==='tomatoSoup'?'interior-pot':'interior-pan',0,0,0,.46,.23,.36)||cylinder(p,.19,.17,.11,0,.06,0,dark);
   const glow=new T.Mesh(new T.RingGeometry(.12,.20,22),new T.MeshBasicMaterial({color:'#ef9d50',transparent:true,opacity:.68,side:T.DoubleSide,depthWrite:false}));glow.rotation.x=-Math.PI/2;glow.position.y=.004;p.add(glow);geometries.push(glow.geometry);effects=glow;temporaryMaterials.push(glow.material);
   for(let i=0;i<5;i++){const m=ball(p,.036,0,.31,0,cream);m.material=new T.MeshBasicMaterial({color:'#faf3da',transparent:true,opacity:.3,depthWrite:false});temporaryMaterials.push(m.material);steam.push(m);}
  }else if(row.kind==='prep'){
   box(p,.40,.038,.30,0,.025,0,dark);
   if(recipeId==='tomatoSoup')for(let i=0;i<3;i++)ball(p,.049,(i-1)*.09,.08,.025,tomato);
   else if(recipeId==='berryPancakes')approved(p,'interior-pot',0,.04,0,.32,.20,.29)||cylinder(p,.14,.105,.105,0,.09,0,cream);
   else for(let i=0;i<3;i++)box(p,.07,.046,.13,(i-1)*.10,.064,0,cake);
  }else if(row.kind==='pantry'){
   approved(p,'interior-picnic_basket_round',0,0,0,.27,.20,.27)||cylinder(p,.14,.11,.13,0,.065,0,dark);
   for(let i=0;i<3;i++)ball(p,.047,(i-1)*.07,.20,0,recipeId==='berryPancakes'?berry:tomato);
  }else if(row.kind==='plate'||row.kind==='serve'){dish(p,recipeId);}
  else if(row.kind==='sink'){approved(p,'interior-plate_a',0,0,0,.34,.04,.34)||cylinder(p,.17,.15,.025,0,.02,0,cream);for(let i=0;i<4;i++){const m=ball(p,.028,Math.cos(i*1.8)*.08,.07+(.03*i),Math.sin(i*1.8)*.08,blue);steam.push(m)}}
  redraw();
 }
 function show(on){if(on===visible)return;visible=on;group.visible=on;for(const {label} of markers)label.hidden=!on;if(!on)clear();redraw()}
 function update(dt){if(!working)return;t+=dt;if(effects)effects.material.opacity=.45+.22*Math.sin(t*12);for(let i=0;i<steam.length;i++){const a=(t*.7+i*.20)%1,m=steam[i];m.position.y=.13+a*.40;m.position.x=.045*Math.sin(i*2.1+t*3);m.position.z=.05*Math.cos(i*3+t*2);if(m.material.transparent)m.material.opacity=.32*(1-a);m.scale.setScalar(.7+a*.8)}}
 function draw(camera){if(!visible)return;for(const {row,label} of markers){const v=parent.localToWorld(new T.Vector3(row.fixture[0],1.68,row.fixture[1])).project(camera),shown=v.z<1&&v.z>-1&&Math.abs(v.x)<.97&&Math.abs(v.y)<.95;label.hidden=!shown;if(shown){label.style.left=((v.x+1)*50)+'%';label.style.top=((1-v.y)*50)+'%'}}}
 return {show,action,update,draw,dispose(){clear();group.removeFromParent();for(const {label} of markers)label.remove();for(const m of materials)m.dispose();for(const g of geometries)g.dispose()}};
}
