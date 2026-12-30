import {FLOOR_Y,calibrated,makeContactResolver} from './town-prop-fit.mjs';
import {shopStyle} from './town-shop-style.mjs';
// Furnishing pass: each shop has its own purpose and inventory, using existing Drive models.
export const INTERIOR_KIT=['jam', 'mug', 'plate_a', 'grapes_bowl', 'cheese_a', 'apple', 'picnic_basket_round', 'picnic_blanket_red_folded', 'picnic_blanket_blue_folded', 'picnic_blanket_green_folded', 'monstera_plant_medium_potted', 'pothos_plant_medium_potted', 'cacti_plant_pot_small', 'pothos_plant_small_potted', 'pot_a_medium', 'pot_c_medium', 'pot_b_small', 'mirror_a', 'clock', 'desk', 'books_a', 'books_b', 'broom', 'kettle', 'kitchen_roll', 'knife_block', 'pan', 'pot', 'lamp_a', 'rounded_table_b'].map(n=>'interior-'+n);
export const ROOM_STYLES={
 bakery:{color:'#b77b67',floor:'#c29c76',accent:'#f6d6ba',title:'Fresh bread • pastries • tea cakes',visit:'Bakery counter'},
 cafe:{color:'#7d9b87',floor:'#a99579',accent:'#e8d9bf',title:'Tea • coffee • seasonal treats',visit:'Café counter'},
 flower:{color:'#9ba57b',floor:'#b8a585',accent:'#f3d8dc',title:'Flowers • seeds • houseplants',visit:'Flower counter'},
 general:{color:'#9b916b',floor:'#b8a380',accent:'#f3e2be',title:'Village supplies • pantry • seeds',visit:'General counter'},
 boutique:{color:'#b28fa1',floor:'#b99a8c',accent:'#f8e0db',title:'Outfits • accessories • fitting',visit:'Boutique counter'},
 workshop:{color:'#ac8a62',floor:'#b69169',accent:'#e4d1b4',title:'Furniture • crafting • tools',visit:'Workshop bench'}
};
export function furnish(ctx,parent,b){
 const {T,box,fitted,assets,material,wood,trim,sign}=ctx,sty=ROOM_STYLES[b.id],blocks=[],hw=b.w/2,hd=b.d/2,audit={ground:0,surface:0,stack:0,skipped:[],maxContactError:0};const contact=makeContactResolver(T,parent);
 const m=material(sty.color),cream=material(sty.accent),gold=material('#c7aa73'),dark=material('#68493b'),porcelain=material('#f5e9dd');
 function place(key,x,z,w,h,d,y=FLOOR_Y,yaw=0,block=y<.2&&h>.36,alreadyCalibrated=false){
  if(!alreadyCalibrated)[w,h,d]=calibrated(key,w,h,d);if(y>=.10&&y<=.15)y=FLOOR_Y;
  const a=assets.get(key);if(!a)throw new Error('Missing interior '+key);
  a.updateMatrixWorld(true);const s=new T.Box3().setFromObject(a).getSize(new T.Vector3());const scale=Math.min(w/Math.max(.001,s.x),h/Math.max(.001,s.y),d/Math.max(.001,s.z));
  const obj=fitted(parent,key,x,y,z,w,h,d,yaw);
  const resized=['gc-cafe-counter','kk-table_medium','kk-shelf_B_large_decorated','gc-bread-shelf-bakery','kr-kitchencounter_straight_decorated','kr-kitchencounter_sink','kr-stove_single','kk-rug_oval_A','gc-bistro-table','gc-cafe-chair-bentwood','kk-armchair','interior-desk','interior-mirror_a'].includes(key);
  let wide=s.x*scale,deep=s.z*scale,top=y+s.y*scale;
  if(resized){const bb=new T.Box3().setFromObject(a),mid=bb.getCenter(new T.Vector3()),node=obj.children[0],sx=w/Math.max(.001,s.x),sy=h/Math.max(.001,s.y),sz=d/Math.max(.001,s.z);node.scale.set(sx,sy,sz);node.position.set(-mid.x*sx,-bb.min.y*sy,-mid.z*sz);wide=w;deep=d;top=y+h;}
  const c=Math.abs(Math.cos(yaw)),si=Math.abs(Math.sin(yaw)),extX=(wide*c+deep*si)/2,extZ=(wide*si+deep*c)/2;
  let collider=null;if(block){collider=[x,z,extX,extZ];blocks.push(collider);}
  if(Math.abs(y-FLOOR_Y)<.025&&block&&!/counter|sink|stove|Pastry|service/i.test(key)){
   obj.userData.decor={name:key,scope:b.id,block:collider,w:wide,d:deep};}if(Math.abs(y-FLOOR_Y)<.001)audit.ground++;
  obj.updateWorldMatrix(true,true);const bb2=new T.Box3().setFromObject(obj);const expected=parent.localToWorld(new T.Vector3(0,y,0)).y;audit.maxContactError=Math.max(audit.maxContactError,Math.abs(bb2.min.y-expected));
  return {obj,key,x,z,w:wide,d:deep,top,extX,extZ,occupied:[]};
 }
 const p=(n,...a)=>place('interior-'+n,...a);
 function supported(t,key,dx=0,dz=0,w=.4,h=.4,d=.4,yaw=0,filter=null,allowOverlap=false){
  if(!t)return null;[w,h,d]=calibrated(key,w,h,d);
  const point=contact.locate(t,t.x+dx,t.z+dz,w,d,filter,allowOverlap);if(!point){audit.skipped.push(key+' on '+t.key);return null;}
  const o=place(key,point.x,point.z,w,h,d,point.y,yaw,false,true);if(t.obj.userData.decor||t.obj.parent?.userData.decor)t.obj.attach(o.obj);audit.surface++;if(allowOverlap)audit.stack++;return o;
 }
 function on(t,n,...args){return supported(t,'interior-'+n,...args)}
 function existing(t,key,...args){return supported(t,key,...args)}
 function flowersIn(pot,key){if(!pot)return;const y=pot.top-.055;const flower=place(key,pot.x,pot.z,.28,.34,.28,y,0,false);if(pot.obj.parent!==parent)pot.obj.attach(flower.obj);audit.stack++;}
 function wallPanel(x,z,w,d){box(parent,w,.58,d,x,.46,z,m);box(parent,w+.015,.065,d+.015,x,.78,z,trim);}
 // Warm painted paneling rather than plain exterior plaster. Keep the glass apertures clear.
 wallPanel(0,-hd+.24,b.w-.48,.08);wallPanel(-hw+.24,0,.08,b.d-.48);wallPanel(hw-.24,0,.08,b.d-.48);
 for(const x of [-hw+.3,hw-.3])box(parent,.1,2.36,.1,x,1.31,-hd+.28,wood);
 shopStyle(ctx,parent,b,sty);
 // Painted service sign above the service bay and a small analog wall clock.
 const menuCanvas=document.createElement('canvas');menuCanvas.width=512;menuCanvas.height=96;const mx=menuCanvas.getContext('2d');mx.fillStyle=b.id==='cafe'?'#46614b':b.id==='boutique'?'#9c777d':'#624737';mx.fillRect(0,0,512,96);mx.strokeStyle='#d7bb81';mx.lineWidth=5;mx.strokeRect(6,6,500,84);mx.font='bold 27px Georgia';mx.textAlign='center';mx.textBaseline='middle';mx.fillStyle='#fff4d8';mx.fillText(sty.title,256,48,480);
 const menuTex=new T.CanvasTexture(menuCanvas);menuTex.colorSpace=T.SRGBColorSpace;const menu=new T.Mesh(new T.PlaneGeometry(3.55,.42),new T.MeshBasicMaterial({map:menuTex,side:T.DoubleSide}));menu.position.set(0,2.46,-hd+.37);parent.add(menu);
 p('clock',3.04,-hd+.31,.32,.32,.055,1.89,0,false);
 const artCanvas=document.createElement('canvas');artCanvas.width=artCanvas.height=128;const ac=artCanvas.getContext('2d');ac.fillStyle=sty.accent;ac.fillRect(0,0,128,128);ac.strokeStyle=sty.color;ac.lineWidth=4;ac.strokeRect(9,9,110,110);
 ac.strokeStyle='#63805f';ac.lineWidth=3;ac.beginPath();ac.moveTo(64,100);ac.quadraticCurveTo(47,73,64,43);ac.stroke();for(let k=0;k<7;k++){const q=k*2*Math.PI/7;ac.fillStyle=sty.color;ac.beginPath();ac.ellipse(64+Math.cos(q)*17,44+Math.sin(q)*17,11,16,q,0,2*Math.PI);ac.fill();}ac.fillStyle='#efc37b';ac.beginPath();ac.arc(64,44,10,0,2*Math.PI);ac.fill();
 const at=new T.CanvasTexture(artCanvas);at.colorSpace=T.SRGBColorSpace;const am=new T.MeshBasicMaterial({map:at,side:T.DoubleSide});
 for(const x of [-2.7,2.7]){let frame=box(parent,.72,.74,.055,x,1.55,-hd+.34,wood);let picture=new T.Mesh(new T.PlaneGeometry(.60,.62),am);picture.position.set(x,1.55,-hd+.38);parent.add(picture);}

 function pastryCase(x,z){const c=place('Sunpetal_Glass_Pastry_Display',x,z,2.28,1.47,.94,FLOOR_Y,0,true);
 for(let i=0;i<2;i++){c.occupied=[];const label=i?'upper glass shelf':'polished pastry deck';
 const filter=o=>o.name.toLowerCase().replace(/_/g,' ').includes(label);
 for(let j=0;j<6;j++){const k=[['tg-bread','tg-bread_roll','tg-cookie','tg-cookie','tg-bread_roll','tg-bread'],['tg-cookie','tg-bread_roll','tg-cookie','tg-cookie','tg-bread_roll','tg-cookie']][i][j];supported(c,k,-.67+j*.266,-.035,.26,.16,.22,(j%2)*.21,filter);}
 }return c;}
 function counter(x=0,z=-2.60,w=3.05){return place('gc-cafe-counter',x,z,w,1.13,.88);}
 function shelf(x,z,yaw=0,w=2.4,kind=b.id){
  // A modular timber display with real goods and staggered shelf levels, in place of bookshelf props.
  const g=new T.Group();g.position.set(x,FLOOR_Y,z);g.rotation.y=yaw;parent.add(g);
  w*=.86;const d=.43,back=material('#a47652'),levels=[.18,.60,1.04];
  box(g,w+.08,1.40,.065,0,.70,-d/2,back);
  for(const x1 of [-w/2,w/2])for(const z1 of [-d/2,d/2])box(g,.065,1.42,.065,x1,.71,z1,wood);
  for(const y of [...levels,1.40])box(g,w+.09,.045,d+.075,0,y,0,trim);
  const goods={general:[['interior-jam','interior-apple','interior-cheese_a'],['interior-picnic_basket_round','interior-jam','interior-grapes_bowl'],['interior-jam','interior-picnic_blanket_green_folded','interior-apple']],
  cafe:[['interior-plate_a','interior-mug','interior-kettle'],['interior-grapes_bowl','interior-mug','interior-jam'],['interior-mug','interior-plate_a','interior-pothos_plant_small_potted']],
  workshop:[['interior-pot','interior-books_a','interior-pan'],['interior-picnic_blanket_blue_folded','interior-knife_block','interior-books_b'],['interior-pot_c_medium','interior-lamp_a','interior-pot_b_small']],
  flower:[['interior-pot_a_medium','interior-pot_c_medium','interior-cacti_plant_pot_small'],['interior-pothos_plant_small_potted','interior-cacti_plant_pot_small','interior-pothos_plant_small_potted'],['interior-pot_c_medium','interior-pot_b_small','interior-cacti_plant_pot_small']],bakery:[['tg-bread','tg-bread_roll','tg-cookie'],['tg-bread_roll','tg-bread','interior-jam'],['interior-jam','tg-cookie','tg-bread_roll']]}[kind]||[];
  levels.forEach((h,i)=>goods[i]?.forEach((key,j)=>{const xx=(j-1)*(w/3);const [ww,hh,dd]=calibrated(key,w/3-.08,.31,.32);fitted(g,key,xx,h+.022,-.015,ww,hh,dd,j*.14);audit.surface++;}));
  const c=Math.abs(Math.cos(yaw)),si=Math.abs(Math.sin(yaw));const block=[x,z,(w*c+d*si)/2+.06,(w*si+d*c)/2+.06];blocks.push(block);g.userData.decor={name:'Stocked display shelf',scope:b.id,block,w:w+.12,d:d+.075};return g;
 }
 function edgePlant(x,z,large=true){return p(large?'monstera_plant_medium_potted':'pothos_plant_medium_potted',x,z,.53,.83,.53,.14);}
 function basket(x,z,yaw=0){return p('picnic_basket_round',x,z,.7,.6,.7,.12,yaw,true)}
 function cart(x,z){return place('Prop_Cart_1',x,z,1.18,.88,1.18,.12,Math.PI/2)}
 function display(x,z,yaw=0){return place('kk-table_medium',x,z,1.75,.89,.86,.12,yaw)}
 function board(x,y,z,text){sign(parent,text,x,y,z,2.25);}
 if(b.id==='bakery'){
  const c=counter(-1.35,-2.49,2.30);existing(c,'tg-bread',-.60,0,.39,.24,.34);on(c,'plate_a',.45,.08,.36,.07,.36);on(c,'jam',.05,-.13,.18,.25,.18);pastryCase(1.30,-2.49);
  shelf(-3.15,-2.03,Math.PI/2,1.85,'bakery');
  const t=display(-2.72,.22,Math.PI/2);existing(t,'tg-bread',0,-.43,.46,.28,.35);existing(t,'tg-bread_roll',0,.06,.35,.22,.35);existing(t,'tg-bread_roll',.15,-.16,.15,.1,.14);existing(t,'tg-cookie',-.10,.19,.115,.04,.115);const plate=on(t,'plate_a',0,.46,.27,.05,.27);if(plate)supported(plate,'tg-cookie',0,0,.12,.045,.12,0,null,true);
  const kitchen=place('kr-kitchencounter_sink',3.08,-1.53,2.30,.78,.80,.14,-Math.PI/2);
  on(kitchen,'kitchen_roll',0,.60,.11,.18,.11);on(kitchen,'knife_block',0,-.60,.15,.19,.14);
  place('kr-stove_single',3.02,1.10,1.10,1.0,.91,.12,-Math.PI/2);edgePlant(-3.1,2.72,false);basket(3.02,2.70);
 }
 if(b.id==='cafe'){
  const c=counter(-1.35,-2.49,2.30);on(c,'kettle',-.70,0,.40,.38,.40);on(c,'mug',-.20,0,.24,.27,.24);on(c,'mug',.20,0,.24,.27,.24);on(c,'plate_a',.65,.04,.36,.07,.36);pastryCase(1.30,-2.49);
  shelf(-3.29,-1.83,Math.PI/2,1.85);
  shelf(3.29,-1.83,-Math.PI/2,1.85);
  b.diningTables=[];
  for(const [i,x] of [-2.58,2.58].entries()){
   const t=place('gc-bistro-table',x,.54,1.25,.84,1.25,.12);
   const a=place('gc-cafe-chair-bentwood',x,1.31,.66,.95,.72,.12,Math.PI);
   const c=place('gc-cafe-chair-bentwood',x,-.23,.66,.95,.72,.12,0);
   // Real dishes are placed dynamically when seated; retain a flower in the center.
   on(t,'pothos_plant_small_potted',.32,0,.13,.18,.13);
   b.diningTables.push({id:'cafe-'+i,table:t.obj,chairs:[a.obj,c.obj]});
  }edgePlant(-3.17,2.81);edgePlant(3.17,2.81,false);
 }
 if(b.id==='flower'){
  const c=counter(0,-2.66,2.7);const cp=on(c,'pot_b_small',-.67,0,.48,.45,.48);flowersIn(cp,'Flower_4_Group');on(c,'cacti_plant_pot_small',.57,0,.36,.47,.36);
  for(const [x,yaw] of [[-2.12,Math.PI/2],[2.12,-Math.PI/2]])for(const z of [-.78,1.37]){
   const t=display(x,z,yaw);
   on(t,'pothos_plant_small_potted',0,-.45,.48,.74,.48);on(t,'cacti_plant_pot_small',0,.03,.32,.46,.32);const pot=on(t,'pot_a_medium',0,.48,.45,.40,.45);
   flowersIn(pot,z<0?'Flower_3_Group':'Flower_4_Group');
  }
  edgePlant(-3.20,-2.74);edgePlant(3.20,-2.74,false);edgePlant(-3.17,2.84,false);edgePlant(3.17,2.84);shelf(-3.42,.15,Math.PI/2,1.82,'flower');shelf(3.42,.15,-Math.PI/2,1.82,'flower');
 }
 if(b.id==='general'){
  const c=counter(0,-2.6,3.22);on(c,'jam',-.65,.02,.22,.28,.22);on(c,'apple',-.1,0,.22,.24,.22);on(c,'picnic_basket_round',.75,0,.38,.30,.38);
  for(const [x,yaw] of [[-3.27,Math.PI/2],[3.27,-Math.PI/2]]){
   shelf(x,-1.38,yaw,2.48);
   const t=display(x,1.20,yaw);on(t,'grapes_bowl',0,-.38,.46,.29,.42);on(t,'cheese_a',0,.08,.36,.28,.33);on(t,'jam',0,.51,.22,.26,.22);
  }
  place('Prop_Crate_1',-3.22,2.72,.74,.65,.68);place('Prop_Barrel_1',3.18,2.75,.72,.86,.72);edgePlant(-3.23,-2.83,false);
 }
 if(b.id==='boutique'){
  const c=counter(0,-2.60,2.75);on(c,'books_a',-.75,.05,.45,.25,.35);on(c,'pothos_plant_small_potted',.68,0,.33,.47,.33);
  // Original rack geometry assembled from timber/cloth. Full player outfit assets stay untouched.
  function rack(x,z,palette){const w=1.34;for(const x1 of [x-w/2,x+w/2]){box(parent,.065,1.34,.065,x1,.81,z,gold);box(parent,.3,.07,.49,x1,.16,z,gold)}box(parent,w+.11,.065,.065,x,1.45,z,gold);for(let i=0;i<palette.length;i++){const q=x-.43+i*.43;const cloth=material(palette[i],.88);const sh=new T.Shape();sh.moveTo(-.15,0);sh.lineTo(-.29,-.13);sh.lineTo(-.21,-.28);sh.lineTo(-.12,-.25);sh.lineTo(-.235,-.89);sh.quadraticCurveTo(0,-.97,.235,-.89);sh.lineTo(.12,-.25);sh.lineTo(.21,-.28);sh.lineTo(.29,-.13);sh.lineTo(.15,0);sh.closePath();const geo=new T.ExtrudeGeometry(sh,{depth:.028,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:1,steps:1});const ob=new T.Mesh(geo,cloth);ob.scale.set(.74,.67,.74);ob.position.set(q,1.26,z+.035);parent.add(ob);box(parent,.25,.035,.05,q,1.31,z,wood);box(parent,.018,.135,.024,q,1.377,z,gold);box(parent,.17,.036,.035,q,.88,z+.057,gold);}blocks.push([x,z,w/2,.30]);}
  rack(-2.68,-1.36,['#a85a7b','#739aa6','#628465']);rack(2.68,-1.36,['#c6a75f','#967eb2','#ae725f']);
  const d=display(-2.72,.78,Math.PI/2);on(d,'picnic_blanket_red_folded',0,-.35,.54,.16,.48);on(d,'picnic_blanket_blue_folded',0,.12,.54,.16,.48);on(d,'picnic_blanket_green_folded',0,.48,.47,.16,.43);
  place('kk-armchair',2.81,1.42,1.06,1.03,1.05,.12,-.22);const ott=place('interior-rounded_table_b',2.13,2.47,.65,.59,.65,.12);on(ott,'pothos_plant_small_potted',0,0,.34,.42,.34);p('mirror_a',hw-.32,-.05,.61,1.19,.095,.66,-Math.PI/2,false);edgePlant(-3.10,2.80,false);edgePlant(3.08,2.77);

 }
 if(b.id==='workshop'){
  const bench=place('kk-table_medium',0,-2.50,2.80,.90,1.05,.12);on(bench,'books_b',-.56,.06,.39,.29,.31);on(bench,'pot',.50,-.03,.44,.31,.42);on(bench,'knife_block',.12,.05,.24,.32,.24);on(bench,'pan',1.04,0,.42,.20,.38);
  const desk=p('desk',-3.0,-.9,1.85,.88,.87,.12,Math.PI/2);on(desk,'books_a',0,-.34,.43,.20,.35);on(desk,'lamp_a',0,.38,.43,.55,.43);
  shelf(3.26,-1.68,-Math.PI/2,2.2);place('Prop_Crate_1',3.10,.52,1.0,.8,.95);place('Prop_Barrel_1',3.14,1.81,.82,.92,.82);
  p('broom',-3.28,2.71,.34,1.40,.34,.12,0,false);place('Prop_Crate_1',-2.85,1.61,.85,.74,.82);edgePlant(3.12,2.86,false);
 }
 // Enforce an uninterrupted approach to the service counter. All solid furniture
 // remains in the collision plan; no silent removal of collision from aisle items.
 b.interiorBlocks=blocks;b.placementAudit=audit;
 b.interiorVisit={local:[0,-1.05],label:sty.visit};
 return blocks;
}
