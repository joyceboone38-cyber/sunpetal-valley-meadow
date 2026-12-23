// Surface and fixture palette inspired by the user's reference boards. No outside meshes or image generation.
export function shopStyle(ctx,parent,b,style){
 const {T,box,material,wood,trim}=ctx,hw=b.w/2,hd=b.d/2;
 const accent=new T.Color(style.color),brass=material('#bd9558',.32),ivory=material('#f4e8d2'),tan=material('#805c42');
 const canvas=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
 function floral(q,x,y,s,palette){q.strokeStyle=palette[0];q.lineWidth=1.6*s;q.beginPath();q.moveTo(x,y+12*s);q.quadraticCurveTo(x-4*s,y+3*s,x,y-5*s);q.stroke();for(let k=0;k<5;k++){const a=k*Math.PI*2/5;q.fillStyle=palette[1];q.beginPath();q.ellipse(x+Math.cos(a)*4*s,y-6*s+Math.sin(a)*4*s,3*s,4*s,a,0,Math.PI*2);q.fill()}q.fillStyle=palette[2];q.beginPath();q.arc(x,y-6*s,2*s,0,2*Math.PI);q.fill();}
 const wallpaper=canvas(512,256,(q,w,h)=>{
  const base={flower:'#ded1b7',bakery:'#f0dfd4',cafe:'#e5e5cd',boutique:'#e9d9d2',general:'#eee0be',workshop:'#dbc5a8'}[b.id];q.fillStyle=base;q.fillRect(0,0,w,h);
  if(b.id==='flower'||b.id==='workshop'){q.strokeStyle=b.id==='flower'?'#ba9e82':'#bea889';q.lineWidth=2;for(let y=0;y<h;y+=32){q.beginPath();q.moveTo(0,y);q.lineTo(w,y);q.stroke();for(let x=(y/32%2)*32;x<w;x+=64){q.beginPath();q.moveTo(x,y);q.lineTo(x,y+32);q.stroke();}}}
  else{q.strokeStyle='#ffffff45';q.lineWidth=4;for(let x=5;x<w;x+=28){q.beginPath();q.moveTo(x,0);q.lineTo(x,h);q.stroke();}if(b.id==='bakery'||b.id==='cafe')for(let y=18;y<h;y+=45)for(let x=14+(y%2)*14;x<w;x+=56)floral(q,x,y,.68,['#81936d','#d9a7aa','#bf945f']);}
 });const wm=new T.MeshStandardMaterial({map:wallpaper,roughness:.93,side:T.DoubleSide});wm.userData.noShadow=true;
 function wallpaperPanel(w,h,x,y,z,yaw){const o=new T.Mesh(new T.PlaneGeometry(w,h),wm);o.position.set(x,y,z);o.rotation.y=yaw;parent.add(o);}
 // Leave the actual side/rear apertures and wall trim uncovered; pattern only on solid plaster.
 for(const x of [-2.37,2.37])wallpaperPanel(2.98,1.79,x,1.70,-hd+.28,0);
 for(const sx of [-1,1])for(const z of [-2.0,2.0])wallpaperPanel(2.65,1.79,sx*(hw-.26),1.70,z,-sx*Math.PI/2);
 for(const x of [-3.45,-2.43,-1.41,1.41,2.43,3.45]){box(parent,.035,.47,.035,x,.46,-hd+.33,trim);box(parent,.76,.034,.035,x,.26,-hd+.33,trim);}
 for(const sx of [-1,1])for(const z of [-2.82,-1.83,-.84,.84,1.83,2.82])box(parent,.035,.46,.035,sx*(hw-.32),.46,z,trim);
 // gold geometric / botanical carpet pattern. Bright, hand-painted flat material in the game palette.
 const rugTex=canvas(512,512,(q,w,h)=>{q.fillStyle=b.id==='boutique'?'#efe2d3':style.accent;q.fillRect(0,0,w,h);q.strokeStyle=style.color;q.lineWidth=12;q.strokeRect(18,18,w-36,h-36);q.strokeStyle=b.id==='boutique'?'#c4a16c':'#f7f1e2';q.lineWidth=5;q.strokeRect(34,34,w-68,h-68);
 if(b.id==='boutique'){q.strokeStyle='#c09c62';q.lineWidth=4;for(let y=72;y<470;y+=72)for(let x=72;x<470;x+=72){q.save();q.translate(x,y);q.rotate(Math.PI/4);q.strokeRect(-19,-19,38,38);q.restore();}}
 else{for(let x=65;x<475;x+=64){floral(q,x,66,1.7,['#6c895c',style.color,'#d2a05d']);floral(q,x,445,1.7,['#6c895c',style.color,'#d2a05d']);}for(let y=129;y<425;y+=64){floral(q,62,y,1.5,['#6c895c',style.color,'#d2a05d']);floral(q,449,y,1.5,['#6c895c',style.color,'#d2a05d']);}for(let k=0;k<8;k++){const a=k*Math.PI*2/8;floral(q,256+Math.cos(a)*75,256+Math.sin(a)*75,2,['#7a9668',style.color,'#dda85c']);}}
 });const rm=new T.MeshStandardMaterial({map:rugTex,roughness:.96,side:T.DoubleSide});rm.userData.noShadow=true;
 const rw=b.id==='boutique'?3.05:b.id==='flower'?1.55:b.id==='cafe'?2.65:2.85,rd=b.id==='flower'?3.20:2.75;
 const rugBacking=material(style.color,.95);rugBacking.userData.noShadow=true;box(parent,rw,.030,rd,0,.155,.70,rugBacking);const rug=new T.Mesh(new T.PlaneGeometry(rw,rd),rm);rug.rotation.x=-Math.PI/2;rug.position.set(0,.171,.70);parent.add(rug);
 // Counter-side tile zone visually separates preparation space from the customer area.
 if(b.id==='bakery'||b.id==='cafe'){const tile=canvas(240,120,(q,w,h)=>{for(let y=0;y<5;y++)for(let x=0;x<10;x++){q.fillStyle=(x+y)%2?'#e5c3b5':'#eae4d3';q.fillRect(x*24+1,y*24+1,22,22)}});const tm=new T.MeshStandardMaterial({map:tile,roughness:.9});tm.userData.noShadow=true;const o=new T.Mesh(new T.PlaneGeometry(7.25,1.28),tm);o.rotation.x=-Math.PI/2;const tileBacking=material('#d8c5b0');tileBacking.userData.noShadow=true;box(parent,7.25,.024,1.28,0,.152,-2.68,tileBacking);o.position.set(0,.165,-2.68);parent.add(o);}
 // Two shaded wall sconces. Gold stem, warm globe, visible from roof-cutaway and player view.
 const glow=new T.MeshStandardMaterial({color:'#fff0c5',emissive:'#ffd48a',emissiveIntensity:.55,roughness:.35});
 for(const x of [-3.15,3.15]){box(parent,.12,.27,.10,x,2.12,-hd+.32,brass);const rod=new T.Mesh(new T.CylinderGeometry(.025,.025,.22,10),brass);rod.rotation.x=Math.PI/2;rod.position.set(x,2.02,-hd+.43);parent.add(rod);const light=new T.Mesh(new T.SphereGeometry(.13,14,9),glow);light.position.set(x,2.11,-hd+.57);parent.add(light);const shade=new T.Mesh(new T.CylinderGeometry(.09,.19,.17,16),ivory);shade.position.set(x,2.25,-hd+.57);parent.add(shade);}
 // Leaf garlands are small low-poly clusters arranged on a winding vine; foliage is kept above walking height.
 if(['flower','bakery','cafe'].includes(b.id)){const vineMat=material('#59744a'),leafMats=[material('#849963'),material('#65804f'),material('#a8b47a')];for(const sx of [-1,1]){const baseX=sx*2.75;const pts=[];for(let j=0;j<=12;j++)pts.push(new T.Vector3(baseX+(j/12-.5)*1.6,2.55-.14*Math.sin(j*Math.PI/12),-hd+.39));const vine=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.018,5,false),vineMat);parent.add(vine);for(let j=0;j<16;j++){const x=baseX+(j/15-.5)*1.57;const o=new T.Mesh(new T.SphereGeometry(.10,5,4),leafMats[j%3]);o.scale.set(.78,1.45,.46);o.rotation.z=(j%2?1:-1)*.58;o.position.set(x,2.47-.19*Math.sin(j*Math.PI/15)-.08*(j%3),-hd+.40);parent.add(o);}}}
 if(b.id==='boutique'){
 // Draped fabric panels around side fitting area, with gold ties and rail: geometric cloth, not a flat image.
 for(const side of [-1,1]){const z=-.05+side*.76,x=hw-.46;for(let j=0;j<10;j++){const off=(j-4.5)*.067;const h=2.10-.09*Math.cos(j*.8);const o=new T.Mesh(new T.CylinderGeometry(.045,.061,h,8),material(j%2?'#c3a1a2':'#dfbeb7',.9));o.position.set(x+.025*Math.sin(j),.18+h*.5,z+off);parent.add(o);}box(parent,.12,.065,.68,x-.03,1.08,z,brass);}
 const pole=new T.Mesh(new T.CylinderGeometry(.025,.025,1.9,12),brass);pole.rotation.x=Math.PI/2;pole.position.set(hw-.45,2.42,-.04);parent.add(pole);
 }
 return {brass,ivory,tan};
}
