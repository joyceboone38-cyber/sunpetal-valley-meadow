// Modular construction pieces based on the seven approved home palettes.
// All pieces are centered in X/Z and grounded in Y. Base cell: 2m, story: 3m.
export const homeThemes=[
 ['blossom','Blossom Cottage','#f4e8d1','#cf995e','#a0ad70','blossom'],
 ['rose','Rose Victorian','#cc797a','#f5dfbf','#67736b','siding'],
 ['gothic','Gothic Orangery','#9a8274','#dbcab3','#415975','stone'],
 ['tudor','Tudor Storybook','#ded0b1','#6d4237','#814939','timber'],
 ['garden','Garden Glasshouse','#839c86','#e2dfc5','#627c73','siding'],
 ['blue','Bluebell Cottage','#7e9cce','#f2ead3','#a65b44','siding'],
 ['stone','Hearthstone','#cebea5','#886a4b','#bc7652','stone'],
 ['berry','Berry Bay','#b68c9c','#f8e1c4','#97634d','siding']
];
const types=[['wall','Wall'],['window','Glazed window wall'],['door','Doorway wall'],['roof','Gabled roof']];
export const homeParts=[
 ...homeThemes.flatMap(([theme,label])=>types.map(([part,name])=>({id:'homepart_'+theme+'_'+part,label:label+' · '+name,category:'construction',zones:['home-lot'],part,theme,thumb:null,defaultScale:1}))),
 ...[['floor','Wood floor tile'],['stonefloor','Stone foundation tile'],['porch','Porch deck tile'],['rail','Porch railing'],['post','Veranda column'],['stairs','Straight staircase'],['step','Entry steps'],['glasswall','Conservatory glass wall'],['glassroof','Conservatory glass roof'],['chimney','Stone chimney'],['windowbox','Flower window box'],['beam','Decorative timber beam'],['partition','Interior partition'],['arch','Open stone arch']].map(([part,label])=>({id:'homepart_'+part,label,category:'construction',zones:['home-lot'],part,theme:'rose',thumb:null,defaultScale:1}))
];
export const storyHeight=3;
export function pieceElevation(asset,level){const b=level*storyHeight;return b+(['floor','stonefloor','porch','step'].includes(asset.part)?0:['roof','glassroof'].includes(asset.part)?3:asset.part==='chimney'?3.8:asset.part==='windowbox'?1:asset.part==='beam'?2.64:.20)}
export function snapHomePosition(asset,t){if(!asset?.part)return t;const yaw=Math.round(t.yaw/(Math.PI/2))*Math.PI/2,rot=Math.abs(Math.round(yaw/(Math.PI/2)))%2;
 const edge=['wall','window','door','glasswall','rail','partition','arch','beam','windowbox'].includes(asset.part), tile=['floor','stonefloor','porch','roof','glassroof','stairs','step'].includes(asset.part);
 const near=(v,offset)=>Math.round((v-offset)/2)*2+offset;
 if(edge)return {...t,yaw,x:near(t.x,rot?0:1),z:near(t.z,rot?1:0)};
 if(tile)return {...t,yaw,x:near(t.x,1),z:near(t.z,1)};
 return {...t,yaw,x:Math.round(t.x*4)/4,z:Math.round(t.z*4)/4};
}
export function makeHomePiece(T,asset){
 const [_,__,body,trim,roof,style]=homeThemes.find(a=>a[0]===asset.theme)||homeThemes[0],g=new T.Group();
 const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.83,...opts}),B=mat(body),TR=mat(trim),R=mat(roof),wood=mat('#a67b54'),cream=mat('#efe3cd'),stone=mat('#9c9387'),dark=mat('#695343'),brass=mat('#d8b263',{metalness:.5,roughness:.35}),glass=mat('#9fc8cf',{transparent:true,opacity:.65,roughness:.14,depthWrite:false,side:T.DoubleSide});
 const box=(w,h,d,x,y,z,m)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=!m.transparent;mesh.receiveShadow=true;g.add(mesh);return mesh};
 const beam=(a,b,length,m)=>{const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);const o=box(length,d.length(),length,0,0,0,m);o.position.copy(u.add(v).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
 const pad=(x,y,z,w,h,d,m)=>box(w,h,d,x,y+h/2,z,m);
 function wallBlock(x,y,w,h,front=.12){if(w<=.01||h<=.01)return;pad(x,y,0,w,h,.24,B);
  if(style==='blossom'){const lo=Math.max(0,y),hi=Math.min(y+h,.78);if(hi>lo){const blush=mat('#d9a69d');for(const side of [-1,1]){box(w-.018,hi-lo,.025,x,(lo+hi)/2,side*.127,blush);if(hi>=.77)box(w-.004,.06,.055,x,.79,side*.14,TR);}}}
  if(style==='siding'){for(let yy=Math.ceil(y/.175)*.175+.05;yy<y+h-.02;yy+=.175)for(const s of [-1,1])box(w,.022,.025,x,yy,s*(front+.009),B)}
  if(style==='stone'){for(let yy=y+.15;yy<y+h-.12;yy+=.29){for(let xx=x-w/2+.20;xx<x+w/2-.10;xx+=.40){const ww=Math.min(.35,x+w/2-xx);for(let s of [-1,1])box(ww,.24,.035,xx,yy,s*front,mat(yy%0.6>.3?'#ad9a87':'#8e8271'))}}}
  if(style==='timber'){for(const s of [-1,1]){box(.10,h,.045,x-w/2+.05,y+h/2,s*.14,TR);box(.10,h,.045,x+w/2-.05,y+h/2,s*.14,TR)}}
 }
 function trimWall(){box(1.99,.10,.28,0,2.74,0,TR);box(1.99,.10,.28,0,.055,0,TR)}
 function framed(w,h,y){pad(0,y,0,w,h,.025,glass);for(let s of [-1,1])box(.10,h+.10,.24,s*w/2,y+h/2,0,TR);for(let yy of [y,y+h,y+h/2])box(w+.10,.075,.24,0,yy,0,TR);box(.065,h,.24,0,y+h/2,0,TR);box(w+.20,.11,.40,0,y-.03,0,TR)}
 function slopeRoof(glazed=false){const span=1.0,depth=1.0,rise=glazed?.75:1.12,slant=Math.hypot(span,rise);
  for(let s of [-1,1]){const panel=box(2.00,.10,slant,0,rise/2,s*.5,glazed?glass:R);panel.rotation.x=s*Math.atan2(rise,span);
   for(const xx of [-1,1])beam([xx,0,s*depth],[xx,rise,0],.09,TR);
   if(glazed){for(let x=-.75;x<=.75;x+=.50)beam([x,0,s*depth],[x,rise,0],.045,TR)}
   else {for(let i=1;i<8;i++){const t=i/8;beam([-1,rise*(1-t)+.07,s*t],[1,rise*(1-t)+.07,s*t],.045,R)}}
   box(2,.09,.12,0,0,s*depth,TR)
  }box(2,.10,.12,0,rise,0,glazed?TR:R);
  if(!glazed){for(let x of [-.99,.99]){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([x,0,-1,x,0,1,x,rise,0],3));geo.computeVertexNormals();g.add(new T.Mesh(geo,mat(body,{side:T.DoubleSide})));}}
 }
 switch(asset.part){
 case 'wall':wallBlock(0,0,2,2.8);trimWall();break;
 case 'window':{wallBlock(-.78,0,.44,2.8);wallBlock(.78,0,.44,2.8);wallBlock(0,0,1.12,.75);wallBlock(0,2.13,1.12,.67);framed(1.08,1.38,.75);trimWall();break;}
 case 'door':{const w=1.32;wallBlock(-.83,0,.34,2.8);wallBlock(.83,0,.34,2.8);wallBlock(0,2.25,1.32,.55);for(const s of [-1,1])box(.11,2.29,.28,s*w/2,1.145,0,TR);box(w+.22,.13,.28,0,2.25,0,TR); // Open passage with a hinged leaf shown ajar.
  const leaf=new T.Group();leaf.position.set(-.61,0,0);leaf.rotation.y=-Math.PI*.48;const panel=new T.Mesh(new T.BoxGeometry(1.17,2.12,.095),wood);panel.position.set(.585,1.08,0);leaf.add(panel);for(let i=1;i<7;i++){const line=new T.Mesh(new T.BoxGeometry(.014,2.07,.012),dark);line.position.set(i*1.17/7,1.08,.051);leaf.add(line)}const knob=new T.Mesh(new T.SphereGeometry(.045,12,8),brass);knob.position.set(1.04,1.02,.09);leaf.add(knob);g.add(leaf);break;}
 case 'roof':slopeRoof(false);break;
 case 'glassroof':slopeRoof(true);break;
 case 'glasswall':framed(1.9,2.75,.025);break;
 case 'floor':case 'porch':case 'stonefloor':{const m=asset.part==='stonefloor'?stone:wood;pad(0,0,0,2,.20,2,m);for(let i=0;i<8;i++){const p=-.875+i*.25;box(1.98,.013,.015,0,.204,p,dark);if(asset.part==='stonefloor')box(.015,.013,1.98,p,.204,0,dark)}break;}
 case 'rail':{for(let x of [-.94,.94])pad(x,0,0,.12,1,.14,TR);for(let x=-.72;x<.8;x+=.24)pad(x,.08,0,.045,.78,.065,TR);for(let y of [.14,.92])box(2,.09,.14,0,y,0,TR);break}
 case 'post':{pad(0,0,0,.28,.15,.28,TR);pad(0,.15,0,.15,2.50,.15,TR);pad(0,2.65,0,.28,.15,.28,TR);break}
 case 'stairs':{for(let i=0;i<15;i++){const h=3*(i+1)/15,z=.86-i*.123;pad(0,0,z,1.7,h,.16,wood);for(const s of [-1,1])pad(s*.82,h,z,.045,.88,.045,TR)}for(const s of [-1,1])beam([s*.82,.95,.92],[s*.82,3.88,-.94],.08,TR);break}
 case 'step':{for(let i=0;i<3;i++)pad(0,0,.62-i*.32,1.9,.066*(i+1),.35,stone);break}
 case 'chimney':{pad(0,0,0,.67,1.85,.72,stone);for(let i=0;i<6;i++)box(.71,.023,.76,0,.15+i*.30,0,dark);pad(0,1.85,0,.81,.18,.83,cream);break}
 case 'windowbox':{pad(0,0,0,1.65,.34,.42,wood);pad(0,.30,0,1.58,.04,.36,mat('#66523b'));for(let i=0;i<12;i++){let x=-.69+i*.125;const bloom=new T.Mesh(new T.SphereGeometry(.1,10,6),mat(i%2?'#e99bb6':'#f7d58f'));bloom.position.set(x,.43+.04*Math.cos(i*2),Math.sin(i*2)*.10);g.add(bloom);pad(x,.30,0,.03,.16,.03,mat('#61824b'))}break}
 case 'partition':pad(0,0,0,2,2.8,.16,cream);box(2,.12,.20,0,.06,0,wood);break;
 case 'beam':pad(0,0,0,2,.16,.18,TR);break;
 case 'arch':for(const s of [-1,1])pad(s*.83,0,0,.34,1.73,.32,stone);for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;beam([.83*Math.cos(a),1.73+.83*Math.sin(a),0],[.83*Math.cos(b),1.73+.83*Math.sin(b),0],.30,stone)}break;
 }
 return g;
}
