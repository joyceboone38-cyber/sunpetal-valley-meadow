// Noninteractive woodland horizon behind the walkable rear neighborhood.
// Uses the already-approved Meadow grass and the low-poly Oak_Far model.
// No footprint, save changes, or fake paths beyond the boundary.
export const BACKDROP_CENTER_Z=-123, BACKDROP_DEPTH=28;
export const backdropHeight=(x,z)=>{
 const t=Math.max(0,Math.min(1,(-z-109)/20)),ease=t*t*(3-2*t);
 return ease*(1.35+1.8*(.5+.5*Math.sin(x*.095+z*.065))+1.15*Math.cos(x*.048-z*.11)**2);
};
export const BACKDROP_TREES=Object.freeze(Array.from({length:26},(_,i)=>{
 const row=i<13?0:1,j=i%13,x=Math.max(-49,Math.min(49,-47+j*7.85+2.8*Math.sin(i*2.43)+.65*Math.cos(i*1.7))),z=-114.0-row*10.5+3.25*Math.sin(i*1.83)+.5*Math.cos(i*2.9),h=3.9+2.5*(.5+.5*Math.sin(i*2.39));
 return {x,z,h,y:backdropHeight(x,z),yaw:i*1.37}
}));
export async function mountResidentialBackdrop({T,root,grass,plazaGrassPatch,loadAsset,assets,fitted,batch}){
 const group=new T.Group();group.name='Residential distant woodland';root.add(group);
 const ground=new T.PlaneGeometry(106,BACKDROP_DEPTH,35,17),p=ground.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=BACKDROP_CENTER_Z-p.getY(i);p.setZ(i,backdropHeight(x,z))}
 p.needsUpdate=true;ground.computeVertexNormals();const patch=plazaGrassPatch(T,ground,grass,0,BACKDROP_CENTER_Z,-.04);patch.userData.noCastShadow=true;group.add(patch);
 try{assets.set('rear-oak',await loadAsset('rear-oak','./layout-assets/Oak_Far.glb'));const trees=new T.Group();trees.name='Low-poly woodland horizon';group.add(trees);for(const q of BACKDROP_TREES)fitted(trees,'rear-oak',q.x,q.y-.015,q.z,q.h*.88,q.h,q.h*.88,q.yaw);batch(trees);trees.traverse(o=>{if(o.isMesh)o.userData.noCastShadow=true});}catch(e){console.warn('Woodland border trees unavailable',e)}
 return group;
}
