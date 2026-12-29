// Shape pass, built from the Drive modular village roof, dormer, arch, timber and stone pieces.
// Ground-floor wall modules, position and existing shop openings stay intact.
export const SHAPES={
 boutique:{form:'mansard',rise:3.0,dormers:2,bay:-1,arch:true,description:'Elegant mansard with two dormers and a projecting upper display bay'},
 general:{form:'cross',rise:2.3,setback:[.68,-.60],bays:0,description:'Asymmetrical stepped mercantile with a lower side roof'},
 workshop:{form:'saltbox',rise:3.1,chimney:'tall',description:'Broad asymmetrical saltbox roof and tall forge chimney'},
 bakery:{form:'cross',rise:2.6,bay:1,chimney:'tall',description:'Cross-gabled bakery with a lower polygonal display bay'},
 flower:{form:'hip',rise:1.85,conservatory:1,description:'Low hipped flower shop with a glazed projecting conservatory'},
 cafe:{form:'hip',rise:2.2,tower:-1,description:'Corner café with a round projecting bay and a turret roof'},
 northwest:{form:'dutch',rise:2.6,description:'Stepped gable townhouse'},
 northeast:{form:'hip',rise:2.2,bell:true,description:'Tall clockmaker’s bell tower'},
 west01:{form:'concave',rise:2.65,dormers:1,description:'Swept concave roof and dormer'},
 west02:{form:'saltbox',rise:2.4,description:'Asymmetric cottage roof'},
 east01:{form:'mansard',rise:2.45,dormers:1,description:'Mansard townhouse'},
 east02:{form:'hip',rise:1.75,description:'Low country cottage'},
 westlane01:{form:'convex',rise:2.05,description:'Rounded curved eaves and a small wing'},
 westlane02:{form:'dutch',rise:2.35,description:'Stepped gabled lane house'},
 westlane03:{form:'saltbox',rise:2.4,description:'Long sloping country cottage'},
 westlane04:{form:'gable',rise:3.1,dormers:1,description:'Tall narrow gable'},
 eastlane01:{form:'cross',rise:2.2,description:'Intersecting gable house'},
 eastlane02:{form:'hip',rise:1.9,description:'Low hip-roof cottage with wing'},
 eastlane03:{form:'gambrel',rise:3.0,dormers:1,description:'Two-slope gambrel roof'},
 eastlane04:{form:'concave',rise:2.0,description:'Swept slate cottage'},
 southwest:{form:'cross',rise:2.75,description:'Double-gabled arrival row'},
 southeast:{form:'dutch',rise:2.5,description:'Stepped-gable arrival row'},
 southwest2:{form:'saltbox',rise:2.55,description:'Asymmetrical lower arrival cottage'},
 southeast2:{form:'convex',rise:2.1,description:'Curved eaves and attached wing'}
};
export const EXTRA_KIT=['Roof_Concave_Side_Eave','Roof_Convex_Side_Eave','Kit_Window_Upper_Convex','Kit_Window_Upper_Straight','Stone_Arch_Outer','Wall_Prop_Bell_1'];
export function buildShape(ctx,b,top,roofG,upper,front){
 const {T,box,material,wood,trim,stone,tileRoofMat,fitted,part,roofMaterial,windowPane,windowMat,registerBay}=ctx, q=SHAPES[b.id]||{form:'gable',rise:2.35}, hw=b.w/2,hd=b.d/2;
 const stucco=material('#e5d6b9');stucco.side=T.DoubleSide;const plaster=material('#dfcfad'), slate=material('#667e7c'), copper=material('#a56447');
 function group(p,x=0,y=0,z=0,yaw=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;p.add(g);return g;}
 function beam(p,a,b,r=.12,m=wood){const va=new T.Vector3(...a),vb=new T.Vector3(...b),delta=vb.clone().sub(va);const o=new T.Mesh(new T.BoxGeometry(r,Math.max(.01,delta.length()),r),m);o.position.copy(va.add(vb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());p.add(o);return o}
 function plane(p,points,m){const g=new T.BufferGeometry(),pos=points.flat(),uv=points.length===3?[0,0,1,0,.5,1]:[0,0,1,0,1,1,0,1];g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3]);g.computeVertexNormals();const o=new T.Mesh(g,m);p.add(o);return o;}
 function tile(p,pts,key){const v=new T.Vector3(...pts[0]),w=v.distanceTo(new T.Vector3(...pts[1])),d=Math.max(v.distanceTo(new T.Vector3(...pts.at(-1))),.4);plane(p,pts,tileRoofMat(key,w,d));}
 function ridge(p,w,d,rise,key,{offset=0,breakpoint=null}={}){
  const A=-w/2-.12,B=w/2+.12,C=-d/2-.12,D=d/2+.12,z=offset;const front=[A,.06,D],frontB=[B,.06,D],back=[A,.06,C],backB=[B,.06,C],rA=[A,rise,z],rB=[B,rise,z];
  if(breakpoint){let {height,t}=breakpoint;const nf=[A,height,D+(z-D)*t],nfB=[B,height,D+(z-D)*t],nb=[A,height,C+(z-C)*t],nbB=[B,height,C+(z-C)*t];tile(p,[front,frontB,nfB,nf],key);tile(p,[nf,nfB,rB,rA],key);tile(p,[backB,back,nb,nbB],key);tile(p,[nbB,nb,rA,rB],key);for(const x of [A+.12,B-.12]){plane(p,[[x,0,C+.12],[x,height,nb[2]],[x,height,nf[2]],[x,0,D-.12]],stucco);plane(p,[[x,height,nb[2]],[x,rise,z],[x,height,nf[2]]],stucco);beam(p,[x,0,C+.12],[x,height,nb[2]],.13);beam(p,[x,height,nb[2]],[x,rise,z],.13);beam(p,[x,rise,z],[x,height,nf[2]],.13);beam(p,[x,height,nf[2]],[x,0,D-.12],.13);}}
  else{tile(p,[front,frontB,rB,rA],key);tile(p,[backB,back,rA,rB],key);for(const x of [A+.12,B-.12]){plane(p,[[x,0,C+.12],[x,rise,z],[x,0,D-.12]],stucco);beam(p,[x,.06,C+.12],[x,rise,z],.15);beam(p,[x,rise,z],[x,.06,D-.12],.15);beam(p,[x,0,z],[x,rise,z],.13);}}
  beam(p,rA,rB,.18);beam(p,front,frontB,.17);beam(p,back,backB,.17);
 }
 function hip(p,w,d,rise,key,base=0){const X=w/2+.13,Z=d/2+.13,r=Math.max(.22,X-Z*.78);const A=[-X,base,Z],B=[X,base,Z],C=[X,base,-Z],D=[-X,base,-Z],R=[r,base+rise,0],L=[-r,base+rise,0];tile(p,[A,B,R,L],key);tile(p,[B,C,R],key);tile(p,[C,D,L,R],key);tile(p,[D,A,L],key);for(const [a,b] of [[A,B],[B,C],[C,D],[D,A],[A,L],[B,R],[C,R],[D,L],[L,R]])beam(p,a,b,.115);}
 function mansard(p,w,d,rise,key){const X=w/2+.14,Z=d/2+.14,xx=X*.68,zz=Z*.66,Y=rise*.74;let a=[[-X,.02,Z],[X,.02,Z],[X,.02,-Z],[-X,.02,-Z]],b=[[-xx,Y,zz],[xx,Y,zz],[xx,Y,-zz],[-xx,Y,-zz]];for(let i=0;i<4;i++){let j=(i+1)%4;tile(p,[a[i],a[j],b[j],b[i]],key);beam(p,a[i],a[j],.13);beam(p,b[i],b[j],.12);beam(p,a[i],b[i],.11);}hip(p,xx*2-.18,zz*2-.18,rise-Y,key,Y);}
 function curved(p,w,d,rise,key,variant){const n=Math.max(2,Math.round(w/2.0)),c=w/n;for(let i=0;i<n;i++){const x=-w/2+(i+.5)*c;for(const side of [-1,1])part(p,variant==='concave'?'Roof_Concave_Side_Eave':'Roof_Convex_Side_Eave',x,0,side*d/4,side===1?-Math.PI/2:Math.PI/2,[d/2,rise/.7,c+.023],m=>roofMaterial(m,key));}beam(p,[-w/2,rise,0],[w/2,rise,0],.18);}
 function dormer(p,x,z,base,kind){const name=kind==='curved'?'Kit_Window_Upper_Convex':'Kit_Window_Upper_Straight';const obj=fitted(p,name,x,base,z,1.25,2.00,1.65,-Math.PI/2);obj.traverse(o=>{if(o.isMesh){if(/^Window/.test(o.material.name))o.material=windowMat;else roofMaterial(o,b.roof)}});}
 function dutchFacade(p,w,d,rise){const Z=d/2+.16;const widths=[.98,.78,.56,.34],heights=[.45,.42,.46,.46];let y=.14;for(let i=0;i<widths.length;i++){const W=w*widths[i],H=heights[i];box(p,W,H,.36,0,y+H/2,Z,stucco);box(p,W+.10,.12,.45,0,y+H,Z+.012,trim);y+=H*.99;}windowPane(p,0,.8,Z+.2,0,.72,.70);}
 function tower(p,x,z,base,h,r,key,{bell=false,bay=false,glass=false}={}){const n=8,sideMat=glass?material('#a8c8bc',.4):plaster;
  const points=[];for(let i=0;i<n;i++){const a=2*Math.PI*(i+.5)/n;points.push([x+Math.sin(a)*r,z+Math.cos(a)*r]);}for(let i=0;i<n;i++){const a=points[i],c=points[(i+1)%n],mX=(a[0]+c[0])/2,mZ=(a[1]+c[1])/2;if(glass){for(const [lo,hi] of [[base,base+.44],[base+h-.22,base+h]])plane(p,[[a[0],lo,a[1]],[c[0],lo,c[1]],[c[0],hi,c[1]],[a[0],hi,a[1]]],new T.MeshStandardMaterial({color:plaster.color,roughness:.85,side:T.DoubleSide}));}else plane(p,[[a[0],base,a[1]],[c[0],base,c[1]],[c[0],base+h,c[1]],[a[0],base+h,a[1]]],new T.MeshStandardMaterial({color:sideMat.color,roughness:.85,side:T.DoubleSide}));beam(p,[a[0],base,a[1]],[a[0],base+h,a[1]],.13,wood);beam(p,[a[0],base+.1,a[1]],[c[0],base+.1,c[1]],.15);beam(p,[a[0],base+h,a[1]],[c[0],base+h,c[1]],.15);let dx=mX-x,dz=mZ-z;const len=Math.hypot(dx,dz)||1;if(dz>-.35||glass){const yaw=Math.atan2(dx,dz),width=Math.hypot(c[0]-a[0],c[1]-a[1])*(glass?.91:.73);for(const y of (h>4?[base+1.3,base+3.45]:[glass?base+(h+.22)/2:base+h*.57]))windowPane(p,mX+dx/len*.027,y,mZ+dz/len*.027,yaw,width,glass?h-.66:Math.min(1.25,h*.48),glass);}}
  const cap=h<2.6?.64:1.8;for(let i=0;i<n;i++){let a=points[i],c=points[(i+1)%n],aa=[x+(a[0]-x)*1.12,base+h+.04,z+(a[1]-z)*1.12],bb=[x+(c[0]-x)*1.12,base+h+.04,z+(c[1]-z)*1.12],v=[x,base+h+cap,z];tile(p,[aa,bb,v],key);beam(p,aa,bb,.11);}
  const topCap=new T.Mesh(new T.SphereGeometry(.12,8,6),copper);topCap.position.set(x,base+h+cap+.09,z);p.add(topCap);
  if(bell)fitted(p,'Wall_Prop_Bell_1',x,base+h-1.0,z+r+.08,.76,.83,.55,-Math.PI/2);
 }
 const rr=group(roofG,0,top,0),key=b.roof;
 const orientation=b.frontGable?Math.PI/2:0;
 function oriented(form){let a=group(rr,0,0,0,orientation),w=b.frontGable?b.d:b.w,d=b.frontGable?b.w:b.d;switch(form){case 'hip':hip(a,w,d,q.rise,key);break;case 'mansard':mansard(a,w,d,q.rise,key);break;case 'gambrel':ridge(a,w,d,q.rise,key,{breakpoint:{height:q.rise*.70,t:.30}});break;case 'saltbox':ridge(a,w,d,q.rise,key,{offset:d*.19});break;case 'concave':case 'convex':curved(a,w,d,q.rise,key,form);break;default:ridge(a,w,d,q.rise,key);}}
 if(!ctx.modularRoof){
 if(q.form==='cross'){ridge(rr,b.w,b.d,q.rise,key);const cross=group(rr,0,.14,hd*.48,Math.PI/2);ridge(cross,b.d*.54+.28,b.w*.48,q.rise*.86,key);}
 else if(q.form==='dutch'){const a=group(rr,0,0,0,Math.PI/2);ridge(a,b.d,b.w,q.rise,key);dutchFacade(rr,b.w,b.d,q.rise);}
 else oriented(q.form);
 if(q.dormers){for(let i=0;i<q.dormers;i++){const x=q.dormers===1?0:(i===0?-1.75:1.75);dormer(rr,x,hd*.80,q.form==='mansard'?1.03:.82,q.form==='mansard'||q.form==='concave'?'curved':'straight');}}
 // A fitted modular chimney is reused, but each silhouette receives a different height/position.
 if(q.chimney==='tall')fitted(rr,'Roof_Prop_Chimney_Stone',-hw*.64,q.rise*.30,-hd*.18,1.03,3.7,1.03,0);
 else if(b.stories>1||b.shop)fitted(rr,'Roof_Prop_Chimney_Stone',hw*.62,q.rise*.28,-hd*.25,.78,1.72,.78,0);
 }
 if(q.bay){const x=q.bay*2.65,z=hd+.29,base=b.id==='boutique'?2.85:.09,h=b.id==='boutique'?2.1:2.45;tower(b.id==='boutique'?upper:front,x,z,base,h,.86,key,{bay:true});if(base<.15)registerBay(b,x,z,.88);}
 if(q.conservatory){const x=q.conservatory*2.66,z=hd+.29;tower(front,x,z,.09,2.38,1.00,'sage',{glass:true});registerBay(b,x,z,1.02);}
 if(q.tower){const x=q.tower*2.55,z=hd+.22;tower(front,x,z,.09,5.95,1.18,'slate');registerBay(b,x,z,1.2);}
 if(q.bell){tower(roofG,0,-hd*.15,top-.40,q.rise+1.7,1.03,key,{bell:true});}
 if(q.arch){fitted(front,'Stone_Arch_Outer',0,.1,hd+.18,1.05,2.7,2.25,-Math.PI/2);}
 return q;
}
export function lowerShoulders(ctx,parent,b,upperSpec,y){const {T,wood,tileRoofMat}=ctx;const A=-b.w/2,B=b.w/2,C=-b.d/2,D=b.d/2,ux=upperSpec.x,uw=upperSpec.w;for(const [outer,inner] of [[A,ux-uw/2],[B,ux+uw/2]]){const points=[[outer,y+.04,C],[outer,y+.04,D],[inner,y+.60,D],[inner,y+.60,C]],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();parent.add(new T.Mesh(g,tileRoofMat(b.roof,b.d,Math.abs(inner-outer))));}}
