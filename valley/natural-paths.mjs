// Sunpetal forest trail recipe: softened worn-grass shoulders, textured dirt center,
// and small seeded irregular flecks. Same route coordinates; no terrain or collision changes.
// Forest's original approved implementation remains unchanged.
export const PATH_STYLES={
 meadow:{center:'#caa271',edge:null,light:'#e9c78a38',dark:'#72794753'},
 marsh:{center:'#ad9170',edge:'#91836b',light:'#d5b38d38',dark:'#796d5353'},
 hills:{center:'#caa271',edge:null,light:'#e9c78a38',dark:'#72794753'},
 desert:{center:'#deb489',edge:'#e9ca9e',light:'#f6d8ab55',dark:'#ac87564a'},
 beach:{center:'#dcc29b',edge:'#e5d1aa',light:'#f1e0c12c',dark:'#b99c712f',opacity:.73,soft:true},
 snow:{center:'#d0c6b7',edge:'#e4ddd1',light:'#fff8ed35',dark:'#ad9d8e24',opacity:.70,soft:true}
};
export function loadWorn(){return new Promise((resolve,reject)=>{const a=new Image();a.onload=()=>resolve(a);a.onerror=reject;a.src='./layout-assets/worn_grass.webp';});}
export function paintNaturalPaths(ctx,bounds,routes,worn,styleName){
 const {width:W,height:H}=ctx.canvas,[x0,x1,z0,z1]=bounds,sx=W/(x1-x0),sz=H/(z1-z0),style=PATH_STYLES[styleName]??PATH_STYLES.meadow;
 const act=(x,z)=>[(x-x0)*sx,(z-z0)*sz];
 const pattern=(m,color,filter)=>{const b=document.createElement('canvas');b.width=Math.max(8,Math.round(m*sx));b.height=Math.max(8,Math.round(m*sz));const dc=b.getContext('2d');dc.filter=filter??'none';dc.drawImage(worn,0,0,b.width,b.height);dc.filter='none';if(color){dc.globalCompositeOperation='color';dc.fillStyle=color;dc.fillRect(0,0,b.width,b.height);dc.globalCompositeOperation='source-over'}return ctx.createPattern(b,'repeat')};
 const rim=pattern(3.1,style.edge,style.edge?(style.soft?'grayscale(1) contrast(.40) brightness(1.42)':'grayscale(1) contrast(.66) brightness(1.33)'):null),dirt=pattern(3.3,style.center,style.soft?'grayscale(1) contrast(.48) brightness(1.45)':'grayscale(1) contrast(.72) brightness(1.3)');
 const stroke=(p,w,pat)=>{ctx.beginPath();p.pts.forEach(([x,z],i)=>{const [a,b]=act(x,z);i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=w*sx;ctx.strokeStyle=pat;ctx.stroke()};
 ctx.save();ctx.globalAlpha=style.opacity??1;
 for(const p of routes){if(p.pts.length<2)continue;ctx.filter=`blur(${Math.max(2,.39*sx)}px)`;stroke(p,p.width*2+.65,rim);ctx.filter=`blur(${Math.max(1,.16*sx)}px)`;stroke(p,p.width*2-.15,dirt);ctx.filter='none'}
 // The approved forest uses small, low-contrast irregular particles in the shoulders.
 let seed=3241;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(const p of routes)for(let i=1;i<p.pts.length;i++){const a=p.pts[i-1],b=p.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;for(let j=0;j<Math.ceil(l*7);j++){let t=rnd(),off=(rnd()<.5?-1:1)*p.width*(.66+.65*rnd()),[X,Z]=act(a[0]+dx*t-dz/l*off,a[1]+dz*t+dx/l*off);if(X<0||X>W||Z<0||Z>H)continue;ctx.fillStyle=rnd()<.55?style.light:style.dark;ctx.beginPath();ctx.ellipse(X,Z,Math.max(.7,(.07+rnd()*(style.soft?.10:.23))*sx),Math.max(.6,(.05+rnd()*(style.soft?.08:.16))*sz),rnd()*6.28,0,6.28);ctx.fill()}}
 ctx.restore();
}
// For terrain whose baked vertex colors must be retained, use a transparent path
// texture on the very same ground geometry (not a raised strip). Only the textured
// pixels are rendered. Original terrain index and route data remain identical.
export async function paintOnTerrain(T,mesh,routes,styleName){
 const pos=mesh.geometry.attributes.position;let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
 const c=document.createElement('canvas'),max=2048,scale=Math.min(12,max/Math.max(x1-x0,z1-z0));c.width=Math.max(64,Math.round((x1-x0)*scale));c.height=Math.max(64,Math.round((z1-z0)*scale));
 const ctx=c.getContext('2d');const normalized=routes.map(p=>Array.isArray(p)?{pts:p,width:1.05}:p);paintNaturalPaths(ctx,[x0,x1,z0,z1],normalized,await loadWorn(),styleName);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 // Clone only the geometry object and assign its own UVs. Existing ground color stays visible under feathered alpha.
 const g=mesh.geometry.clone(),uv=[];for(let i=0;i<pos.count;i++)uv.push((pos.getX(i)-x0)/(x1-x0),1-(pos.getZ(i)-z0)/(z1-z0));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const overlay=new T.Mesh(g,new T.MeshLambertMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,alphaTest:.007}));overlay.name='Natural terrain-blended '+styleName+' paths';overlay.renderOrder=1;mesh.parent.add(overlay);return overlay;
}
