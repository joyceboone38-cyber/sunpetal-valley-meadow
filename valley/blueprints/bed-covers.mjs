// The original Blossomwood Dream Bed has a single baked texture and a unified
// mesh. Partition its indexed triangles without touching its UVs/materials.
// A low fitted mattress fills the area beneath the moving original quilt.
export const isDreamBed=name=>/Existing_Blossomwood_Dream_Bed/i.test(name);
const smooth=t=>t*t*(3-2*t),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function selection(T,g){
 const p=g.getAttribute('position'),idx=g.index;
 if(!idx||idx.count!==53997||p.count!==14301)return null;
 const frame=[],cover=[];
 for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2),x=(p.getX(a)+p.getX(b)+p.getX(c))/3,y=(p.getY(a)+p.getY(b)+p.getY(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3;
  // The bed's original foot posts/rails and both decorative pillows remain
  // on the stationary mesh. The sage turn-down and pink cover move as one.
  const quilt=z>-.305&&z<.812&&y>-.48&&!(z>.773&&Math.abs(x)>.57&&y>-.25);
  (quilt?cover:frame).push(a,b,c);
 }
 if(cover.length<3000||frame.length<6000)return null;
 const clone=indices=>{const v=g.clone();v.setIndex(indices);v.computeBoundingBox();v.computeBoundingSphere();return v};
 return {frame:clone(frame),cover:clone(cover)};
}
// Rounded rectangular mattress with softened edge profile and a flat usable
// top. Keep its top just below the original quilt and within the bed rails.
export function makeMattress(T){
 const positions=[],indices=[],N=48;
 const rings=[[-.505,.91],[-.48,.97],[-.435,1],[-.194,1],[-.158,.97],[-.137,.91],[-.132,.84]];
 const cx=.005,cz=.08,rx=.575,rz=.688;
 for(const [y,k] of rings)for(let i=0;i<N;i++){const a=i*2*Math.PI/N,co=Math.cos(a),si=Math.sin(a);positions.push(cx+rx*k*Math.sign(co)*Math.pow(Math.abs(co),.25),y,cz+rz*k*Math.sign(si)*Math.pow(Math.abs(si),.25))}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){let a=j*N+i,b=j*N+(i+1)%N,c=(j+1)*N+(i+1)%N,d=(j+1)*N+i;indices.push(a,d,b,b,d,c)}
 const top=positions.length/3;positions.push(cx,rings.at(-1)[0],cz);const bottom=positions.length/3;positions.push(cx,rings[0][0],cz);
 for(let i=0;i<N;i++){indices.push(top,(rings.length-1)*N+(i+1)%N,(rings.length-1)*N+i,bottom,i,(i+1)%N)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function splitDreamBed(T,asset,parts){
 if(!isDreamBed(asset.assetName)||parts.length!==1)return parts;
 const p=parts[0],split=selection(T,p.geometry);if(!split)return parts;
 const mattress=makeMattress(T),material=new T.MeshStandardMaterial({color:'#f6e8cc',roughness:.91,metalness:0});
 p.geometry.dispose();
 return [{...p,geometry:split.frame,name:'Blossomwood fixed frame and pillows',pillow:true},{...p,geometry:mattress,material,name:'Blossomwood fitted mattress',mattress:true},{...p,geometry:split.cover,name:'Blossomwood movable quilt',cover:true}];
}
export class BedCover{
 constructor(T,geometry){this.T=T;this.geometry=geometry;this.original=geometry.getAttribute('position').array.slice();this.originalNormals=geometry.getAttribute('normal')?.array.slice();this.indices=[...new Set(geometry.index.array)];this.amount=0;this.target=0;this.from=0;this.elapsed=0;this.duration=.85;this.profile=null;}
 attachPillow(geometry){this.pillowGeometry=geometry;const a=geometry.attributes.position.array;this.pillowOriginal=a.slice();this.pillowNormals=geometry.attributes.normal?.array.slice();this.pillowIndices=[...new Set(geometry.index.array)].filter(i=>{const x=a[i*3],y=a[i*3+1],z=a[i*3+2];return Math.abs(x)<.57&&y>-.17&&z>-.64&&z<-.295});}
 setTucked(profile,instant=false){this.profile=profile;this.setTarget(2,instant)}
 // Manual covers remain a two-state operation. Occupied state is transient.
 setTarget(t,instant=false){if(t===this.target&&!instant)return;this.target=t;this.from=this.amount;this.elapsed=0;if(instant){this.amount=t;this.apply(t);}}
 applyPillow(t){if(!this.pillowGeometry)return;const q=this.pillowGeometry.attributes.position,a=this.pillowOriginal;const qT=clamp(t);if(this.pillowAmount===qT)return;this.pillowAmount=qT;
 if(qT===0){q.array.set(a);const n=this.pillowGeometry.attributes.normal;if(n&&this.pillowNormals){n.array.set(this.pillowNormals);n.needsUpdate=true;}}
 else{for(const i of this.pillowIndices){const k=i*3,x=a[k],y=a[k+1],z=a[k+2],w=smooth(clamp((.36-Math.abs(x))/.10))*smooth(clamp((z+.64)/.075))*smooth(clamp((-.36-z)/.055))*smooth(clamp((y+.13)/.07));const sheet=smooth(clamp((.57-Math.abs(x))/.16))*smooth(clamp((z+.43)/.09))*smooth(clamp((y+.17)/.055));const pillowY=y-Math.max(0,y+.105)*qT*w;
 q.setXYZ(i,x,pillowY-Math.max(0,pillowY+.14)*qT*sheet,z-.025*qT*w);}this.pillowGeometry.computeVertexNormals();}
 q.needsUpdate=true;}

 get open(){return this.target===1}
 get moving(){return Math.abs(this.amount-this.target)>1e-5}
 set(open,instant=false){this.setTarget(open?1:0,instant);}
 tick(dt){if(!this.moving)return;this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,dt));const t=smooth(this.elapsed/this.duration);this.amount=this.from+(this.target-this.from)*t;if(this.elapsed>=this.duration)this.amount=this.target;this.apply(this.amount)}
 apply(t){if(this.mattressMesh){this.mattressMesh.userData.coverExposed=t>.008;this.mattressMesh.visible=t>.008&&this.mattressMesh.userData.viewVisible!==false;}const p=this.geometry.getAttribute('position'),a=this.original;this.applyPillow(t);
  if(t===0){p.array.set(a);p.needsUpdate=true;if(this.originalNormals){this.geometry.getAttribute('normal').array.set(this.originalNormals);this.geometry.getAttribute('normal').needsUpdate=true;}return}
  const fold=clamp(t),tuck=clamp(t-1),profile=this.profile;
  for(const i of this.indices){const k=i*3,x=a[k],y=a[k+1],z=a[k+2],u=clamp((z+.32)/1.15),edge=clamp((Math.abs(x)-.54)/.17),drop=Math.min(0,y+.09)*(.58+.2*edge);
   const endZ=.405+.352*u,foldY=-.069+.079*Math.pow(Math.sin(u*Math.PI*3.3),2)+drop+.018*(1-edge);
   const arch=.075*Math.sin(Math.PI*fold)*Math.sin(Math.PI*u);
   let xx=x*(1-.035*fold),yy=y+(foldY-y)*fold+arch,zz=z+(endZ-z)*fold;
   if(tuck>0&&profile){
    // Stretch the original textured quilt from the foot to the neck; no
    // generated blanket or material replacement. Sample the actual posed
    // avatar's local cross-section and keep the draping side hems low.
    const toZ=profile.start+(profile.end-profile.start)*u,rows=profile.rows,q=clamp((toZ-profile.start)/(profile.end-profile.start))*(rows.length-1),j=Math.floor(q),n=rows[Math.min(j+1,rows.length-1)],m=rows[j],f=q-j;
    const top=m.top+(n.top-m.top)*f,width=m.width+(n.width-m.width)*f,cx=m.center+(n.center-m.center)*f;
    const fall=smooth(clamp((Math.abs(x-cx)-width-.025)/.20));
    const surface=smooth(clamp((y+.28)/.16)),rise=Math.max(0,top+.030-y)*(1-fall)*surface;
    const toY=y+rise;
    // The middle portion is above the occupied surface; quilt sides and
    // foot hems retain their original profile. The opening stops at neck.
    yy+=(toY-yy)*tuck+.075*Math.sin(Math.PI*tuck)*Math.sin(Math.PI*u);
    zz+=(toZ-zz)*tuck;
    xx+=(x-xx)*tuck;
   }
   p.setXYZ(i,xx,yy,zz);
  }
  p.needsUpdate=true;this.geometry.computeVertexNormals();
 }
 dispose(){this.geometry.dispose();this.pillowGeometry?.dispose()}
}
