// Sunpetal Valley: procedural first-biome gate. No asset fetches, clocks, or renderer state.
// Local +Z = approach; base y=0. Position the group at the intended crossing.
export function createWinterGate(T,{unlocked=false}={}){
 const group=new T.Group();
 group.name='Winter waygate · frost and seed';
 const resources=new Set(), materials=new Set();
 const track=geo=>{resources.add(geo);return geo;};
 const mat=(options)=>{const m=new T.MeshStandardMaterial(options);materials.add(m);return m;};
 const masonry=mat({vertexColors:true,roughness:.87,metalness:0});
 const metal=mat({vertexColors:true,roughness:.44,metalness:.32});
 const leafMat=mat({roughness:.84,metalness:0,color:'#ffffff'});
 const berryMat=mat({roughness:.78,metalness:0,color:'#ffffff'});
 const seedMat=mat({color:'#b29f8c',emissive:'#af7322',emissiveIntensity:0,roughness:.46,metalness:.29});
 const charmMat=mat({color:'#f6d888',emissive:'#f6a746',emissiveIntensity:.38,roughness:.58});
 const c=new T.Color();
 const masonryParts=[],metalParts=[];
 const add=(parts,shape,depth,x,y,z,color,b=.019)=>{
   const s=new T.Shape();
   shape.forEach(([px,py],i)=>i?s.lineTo(px,py):s.moveTo(px,py));s.closePath();
   const g=new T.ExtrudeGeometry(s,{depth,steps:1,curveSegments:1,bevelEnabled:b>0,bevelSegments:1,bevelThickness:b*.85,bevelSize:b});
   g.translate(x,y,z-depth*.5);parts.push([g,color]);
 };
 const rect=(w,h,cut=.046)=>[[-w/2+cut,-h/2],[w/2-cut,-h/2],[w/2,-h/2+cut],[w/2,h/2-cut],[w/2-cut,h/2],[-w/2+cut,h/2],[-w/2,h/2-cut],[-w/2,-h/2+cut]];
 const stone=['#dcd0be','#d8cab8','#e8dac8','#d5c3ae','#e1d4bf','#e9d9c9'];
 const ice=['#e1efef','#e8f2f1','#edf4f0','#d8e9ee'];
 for(const side of [-1,1]){
   const x=side*1.21,skew=side<0?1:-1;
   add(masonryParts,rect(.77,.158,.055),.77,x,.099,0,stone[3],.02);
   add(masonryParts,rect(.675,.132,.041),.67,x,.222,0,stone[1],.019);
   for(let i=0;i<5;i++){
     const dx=[.014,0,-.014,.015,0][i]*skew;
     add(masonryParts,rect([.54,.50,.51,.52,.57][i],.243,.031),i===4?.571:.537,x+dx,.411+i*.249,dx*.67,stone[(i+(side===1?2:0))%stone.length],.012);
   }
   add(masonryParts,rect(.611,.112,.034),.65,x,1.492,0,stone[2],.015);
   add(masonryParts,rect(.664,.093,.036),.68,x,1.590,0,stone[5],.015);
   // Deliberate broken spring-line snow drifts cover shoulders but not the joint gaps.
   add(masonryParts,[[-.37,0],[-.24,-.023],[-.13,-.056],[-.035,-.017],[.096,-.029],[.24,.005],[.3,.042],[.24,.093],[-.16,.09],[-.32,.061]],.60,x,1.645,.006,ice[side<0?1:3],.012);
   add(masonryParts,[[.02,.02],[.11,-.009],[.31,.018],[.38,.065],[.27,.105],[.08,.079]],.16,x,.143,.39,ice[2],.008);
 }
 const archCenter=1.64,inner=.947,outer=1.478,n=11;
 const polar=(radius,theta)=>[radius*Math.cos(theta),radius*Math.sin(theta)];
 for(let i=0;i<n;i++){
   const a=Math.PI*i/n+.008,b=Math.PI*(i+1)/n-.008,m=(a+b)/2;
   const o=outer+(i===5?.051:(i%3===0?.007:0)),ir=inner-(i===5?.036:0);
   add(masonryParts,[polar(ir,a),polar(o,a),polar(o,m),polar(o,b),polar(ir,b),polar(ir,m)],i===5?.642:.566,0,archCenter,0,stone[(i*5+1)%stone.length],.0125);
   if([2,3,5,6,8].includes(i)){
     const aq=a+.009,bq=b-.017,mid=(aq+bq)*.5;
     add(masonryParts,[polar(o-.041,aq),polar(o+.019,aq),polar(o+.028,mid),polar(o+.015,bq),polar(o-.049,bq),polar(o-.032,mid)],.497,0,archCenter,.015,ice[i%4],.007);
   }
 }
 // Rose-gold pendant mount and slim grooves set in the front/jamb faces, not across the path.
 const rose='#c28f6d',bronze='#997752',highlight='#dec096';
 for(const z of [-.331,.331]){
   add(metalParts,[[0,-.157],[.12,-.006],[.095,.08],[0,.131],[-.095,.08],[-.12,-.006]],.018,0,2.914,z,rose,.006);
   add(metalParts,[[0,-.093],[.074,-.006],[0,.083],[-.074,-.006]],.013,0,2.913,z+(z>0?.012:-.012),highlight,.003);
   for(const side of [-1,1]){
    const x=side*1.202;
    add(metalParts,[[0,-.115],[.066,0],[0,.115],[-.066,0]],.014,x,1.279,z*.91,rose,.003);
    add(metalParts,rect(.101,.015,.004),.012,x,1.095,z*.91,highlight,.002);
   }
 }
 add(metalParts,rect(.051,.254,.009),.057,0,2.596,0,bronze,.006);
 add(metalParts,[[-.115,0],[-.084,.040],[.084,.040],[.115,0],[.078,-.027],[-.078,-.027]],.176,0,2.455,0,rose,.006);
 function flatten(parts,material,name){
  const p=[],n=[],colors=[];
  for(const [g,hex] of parts){
    const pos=g.attributes.position,nor=g.attributes.normal;c.set(hex);
    for(let i=0;i<pos.count;i++){p.push(pos.getX(i),pos.getY(i),pos.getZ(i));n.push(nor.getX(i),nor.getY(i),nor.getZ(i));colors.push(c.r,c.g,c.b);}
    g.dispose();
  }
  const geo=track(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.receiveShadow=true;group.add(mesh);return mesh;
 }
 flatten(masonryParts,masonry,'Bevel-carved ivory and frost voussoirs');
 flatten(metalParts,metal,'Rose-gold seedwork');
 const foliage=[],berries=[],spark=[];
 for(const side of [-1,1]){
   const sign=side<0?1:-1;
   // Garland follows the shoulder, with long tapered needles instead of clay spheres.
   const clusters=side<0?[[1.292,.29,.28],[1.373,.48,.26],[1.389,.69,.225],[1.334,.88,.245],[1.32,1.02,.235],[1.38,1.23,.22]]:
    [[1.37,1.490,.28],[1.30,1.643,.265],[1.22,1.802,.235],[1.18,1.969,.205],[1.13,2.12,.205]];
   for(const [i,[x,y,z]] of clusters.entries()){
    // Back silhouette reads from the destination too.
    for(const face of [-1,1])for(let j=0;j<4;j++){
      const a=(j-1.65)*.72, ds=.04*(j-1.5);
      foliage.push([side*(x+ds),y-.023*j,(z+.017*(j%2))*face,.047,.154+.018*((i+j)%3),.048,.15*face,0,sign*a,['#54796b','#77938a','#416f66','#9caea5'][(i+j)%4]]);
    }
    if(i%2===0)for(const face of [-1,1])for(let j=0;j<3;j++){
      berries.push([side*(x+.029*(j-1)),y-.019*j,(z+.047)*face,.033,.033,.034,0,0,0,j===1?'#c7838c':'#a45c74']);
    }
   }
 }
 // Non-flashing gold dust identifies the active state, wholly outside the collision layer.
 for(const [x,y,z,s] of [[-.30,2.64,.24,.034],[.25,2.53,.25,.040],[-.45,2.54,.09,.027],[.41,2.72,.14,.024],[.18,2.33,.16,.023],[-.20,2.27,.22,.027],[-.21,2.54,-.19,.031],[.34,2.59,-.20,.021]]){
    spark.push([x,y,z,s,s*1.23,s,.18,.22,.41,'#ebbc76']);
 }
 const tmp=new T.Object3D();
 function instances(g,m,list,name){
   const o=new T.InstancedMesh(track(g),m,list.length);o.name=name;
   for(const [i,[x,y,z,sx,sy,sz,rx,ry,rz,col]] of list.entries()){
     tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(sx,sy,sz);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);o.setColorAt(i,c.set(col));
   }
   o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.computeBoundingSphere();group.add(o);return o;
 }
 instances(new T.OctahedronGeometry(1),leafMat,foliage,'Frosted shoulder evergreen');
 instances(new T.IcosahedronGeometry(1,0),berryMat,berries,'Muted winter berries');
 const mote=instances(new T.OctahedronGeometry(1),charmMat,spark,'Soft unlocked seed sparks');
 const seed=new T.Mesh(track(new T.LatheGeometry([[0,-.14],[.081,-.109],[.119,-.029],[.116,.028],[.083,.092],[.038,.154],[0,.182]].map(([x,y])=>new T.Vector2(x,y)),8)),seedMat);
 seed.position.set(0,2.295,0);seed.name='Golden winter seed';group.add(seed);
 const markings=[];
 for(const side of [-1,1])for(const face of [-1,1])for(let i=0;i<3;i++)markings.push([side*(1.209+.006*i),1.272+(.084*(i-1)),.316*face,.024,.027,.016,0,0,.23,'#f9d194']);
 const runes=instances(new T.OctahedronGeometry(1),charmMat,markings,'Awakened warm waymarks');
 function setUnlocked(value){
   group.userData.unlocked=Boolean(value);mote.visible=runes.visible=Boolean(value);
   seedMat.color.set(value?'#efd07a':'#b2a79b');seedMat.emissive.set(value?'#d8913d':'#a9a2a0');
   seedMat.emissiveIntensity=value?.68:.07;
 }
 setUnlocked(unlocked);
 function dispose(){group.removeFromParent();for(const g of resources)g.dispose();for(const m of materials)m.dispose();}
 return {group,setUnlocked,dispose};
}
