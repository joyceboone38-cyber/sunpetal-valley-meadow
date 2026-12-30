// Local meters. All buildings are assembled from modular pieces, not complete prefabs.
// +Z south. Front yaw faces the central square or its side alley.
const b=(id,name,x,z,yaw,w,d,stories,roof,shop=false,frontGable=false)=>({id,name,x,z,yaw,w,d,stories,roof,shop,frontGable});
const S=0,N=Math.PI,E=Math.PI/2,W=-Math.PI/2;
export const buildings=[
 b('boutique','Pearl Boutique',-13,-25,S,8.4,7.2,2,'rose',true),b('general','General Store',13,-25,S,8.4,7.2,2,'sage',true),
 b('northwest','North Gable',-25,-26,.16,7.2,6.8,2,'terra',false,true),b('northeast','Clockmaker Shell',26,-26,-.17,7.2,6.6,3,'slate',false,true),
 b('workshop','Craft Workshop',-24,-14,E,8.4,7.2,1,'terra',true),b('west01','Willow Row',-25,-3,E-.10,7.2,6.6,2,'sage',false,true),b('bakery','Roseberry Bakery',-24,9,E,8.4,7.2,2,'rose',true),b('west02','Honey Gable',-25,21,E+.13,7.2,6.8,1,'terra',false,true),
 b('flower','Petal Flower Shop',24,-14,W,8.4,7.2,1,'sage',true),b('east01','Ivy Row',25,-2,W+.10,7.2,6.6,2,'terra',false,true),b('cafe','Sunpetal Café',24,10,W,8.4,7.2,2,'slate',true),b('east02','Blossom Gable',25,22,W-.12,7.2,6.8,1,'rose',false,true),
 b('westlane01','West Lane Cottage',-37,-15,E+.08,7.0,6.2,1,'slate'),b('westlane02','West Lane Gable',-37,-4,E-.06,7.6,6.6,2,'terra',false,true),b('westlane03','West Lane Row',-37,8,E+.05,7.2,6.3,1,'sage'),b('westlane04','West Lane Cottage II',-37,20,E-.08,7.0,6.6,2,'rose',false,true),
 b('eastlane01','East Lane Cottage',37,-15,W-.07,7.0,6.2,2,'rose',false,true),b('eastlane02','East Lane Gable',37,-3,W+.08,7.6,6.6,1,'sage'),b('eastlane03','East Lane Row',37,10,W-.05,7.2,6.3,2,'terra',false,true),b('eastlane04','East Lane Cottage II',37,22,W+.07,7.0,6.6,1,'slate'),
 b('southwest','South Row Cottage',-13,30,N+.10,8.4,7.2,2,'terra',false,true),b('southeast','South Row Cottage II',13,30,N-.10,8.4,7.2,2,'terra',false,true),
 b('southwest2','West Arrival Shell',-26,33,N-.18,7.2,6.4,1,'sage'),b('southeast2','East Arrival Shell',26,33,N+.18,7.2,6.4,1,'rose')
];
// Small attached rear wings, sized separately from the original house modules.
export const annexIds=new Set(['northwest','northeast','westlane01','westlane03','eastlane02','eastlane04','southwest2','southeast2']);
export const extraObstacles=[];
export const gates={arrival:[0,44,0],homes:[0,-42,0]};
export const boundaries={x:[-48,48],z:[-48,48]};
// Residential arch footprints are supplied by the loaded actual replacement model.
let residentialGateFootprints=null,residentialFenceSegments=[],rearNeighborhoodFootprints=[],rearBoundary=-74;
export function setRearNeighborhood(rects,minZ=-108){rearNeighborhoodFootprints=Array.isArray(rects)?rects.map(r=>({...r})):[];rearBoundary=Number.isFinite(minZ)?Math.max(-108,Math.min(-74,minZ)):-74;}
export const residentialWorldMinZ=()=>rearBoundary;
export function rearNeighborhoodBlocked(x,z,r=.20){return rearNeighborhoodFootprints.some(b=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r);}
export function setResidentialGateFootprints(rects){residentialGateFootprints=Array.isArray(rects)?rects.map(r=>({...r})):null;if(!residentialGateFootprints)residentialFenceSegments=[];}
export const HOME_FENCE_LINES=Object.freeze([-1,1].map(side=>[[3.43,0],[5.45,0],[7.48,0],[9.50,0],[11.52,0],[13.50,0],[15.42,-.65],[17.02,-1.95],[18.22,-3.80],[19,-6]].map(([x,z])=>[side*x,z-42])));
export function setResidentialFenceEnabled(on){residentialFenceSegments=on?HOME_FENCE_LINES.flatMap(line=>line.slice(1).map((p,i)=>({a:line[i],b:p}))):[];}
function fenceDistance(x,z,{a,b}){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}

export function residentialGateBlocked(x,z,r=.20){return (residentialGateFootprints?.some(b=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r)??false)||residentialFenceSegments.some(s=>fenceDistance(x,z,s)<r+.17);}
export const homeLots=[{player:'joy',name:'Joy’s home lot',x:-16,z:-62,w:25,d:24},{player:'tay',name:'Taylor’s home lot',x:16,z:-62,w:25,d:24}];
let playerHomeObstacle=()=>false,residentHomes=[];
export function setResidentHomes(homes=[]){residentHomes=homes.slice()}
export function residentShellReplaced(id){return residentHomes.some(h=>h.shell===id)}
function residentObstacle(x,z,r){return residentHomes.some(h=>{const [a,b]=local(h,x,z),[[x0,z0],[x1,z1]]=h.collision;return a>x0-r&&a<x1+r&&b>z0-r&&b<z1+r})}
export function setPlayerHomeObstacle(fn){playerHomeObstacle=typeof fn==='function'?fn:()=>false;}
export const OPEN_W=1.05,AVATAR_R=.20,WALL_H=2.75;
export function local(b,x,z){const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw);return [dx*c-dz*s,dx*s+dz*c]}
export function world(b,x,z){const c=Math.cos(b.yaw),s=Math.sin(b.yaw);return [b.x+x*c+z*s,b.z-x*s+z*c]}
export function doorPoint(b,out=0){return world(b,0,b.d/2+out)}
// A real opening in the front wall. Decorative shells have closed collision footprints.
export function walkable(x,z,{skipPlayerHome=false}={}){if(x<-48+.24||x>48-.24||z>48-.24||z<rearBoundary+.24)return false;if(Math.hypot(x,z)<4.8)return false;if(!skipPlayerHome&&playerHomeObstacle(x,z,AVATAR_R)||residentObstacle(x,z,AVATAR_R)||rearNeighborhoodBlocked(x,z,AVATAR_R))return false;
 for(const o of extraObstacles)if(Math.hypot(x-o.x,z-o.z)<o.r+AVATAR_R)return false;
 for(const b of buildings){if(residentShellReplaced(b.id))continue;const [a,c]=local(b,x,z),hw=b.w/2,hd=b.d/2,r=AVATAR_R;if(annexIds.has(b.id)&&Math.abs(a-(b.x<0?-1:1))<1.65+r&&Math.abs(c+hd+1.35)<1.45+r)return false;
  if(Math.abs(a)>hw+r+.15||Math.abs(c)>hd+r+.15)continue;
  if(!b.shop)return false;
  if(Math.abs(a)>hw-r-.18||c<-hd+r+.18)return false;
  if(c>hd-r-.18&&Math.abs(a)>OPEN_W/2-r)return false;
  for(const p of b.interiorBlocks??[])if(Math.abs(a-p[0])<p[2]+r&&Math.abs(c-p[1])<p[3]+r)return false;
 }
 if(Math.abs(z+48)<.30&&Math.abs(x)>4&&Math.abs(x)<36)return false;
 // gates have side pillars, open central lane. Wall boundaries are outdoors and stay clear.
 for(const [key,[gx,gz]] of Object.entries(gates)){if(key==='homes'&&residentialGateFootprints){if(residentialGateBlocked(x,z,AVATAR_R))return false;continue;}if(Math.abs(z-gz)<1.4&&Math.abs(x-gx)>1.1&&Math.abs(x-gx)<3.5)return false;}
 return true;
}
export function insideShop(x,z){return buildings.find(b=>b.shop&&(()=>{const [a,c]=local(b,x,z);return Math.abs(a)<b.w/2-.25&&Math.abs(c)<b.d/2-.15})())??null;}
