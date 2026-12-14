// Player home interiors. The inside of Player Home V6 is a separate scene, like Animal Crossing and Heartopia:
// her front door loads it. Whoever models the interior only has to follow the naming contract below
// (environment/player-home/interior/INTERIOR_CONTRACT.md); the game reads everything else from the model itself.
//
//   ROOM_<Name> or ROOM_<Name>__<cost>   invisible box: a walkable room. Its bottom is the floor height. A cost locks the room
//                                        until she pays that many shells (start small, unlock rooms). No cost = open from day one.
//   STAIRS + STAIRS_BOTTOM + STAIRS_TOP  invisible box where the stairs are walkable, plus two empties at the foot and the top step.
//   COL_<anything>                       invisible box she cannot walk through (kitchen island, bed, built-in furniture).
//   SPAWN, EXIT                          empties: where she appears coming in, and where she stands to go back outside.
//   STATION_Bed / STATION_Wardrobe / STATION_Kitchen   empties: where she stands to sleep, dress, and cook.
//   LEVEL_1                              everything upstairs; hidden while she is downstairs so the camera sees the ground floor.
//   FADE_<anything>                      walls that face the camera (front wall); hidden while she is inside.
import * as T from './vendor/three.module.min.js';

const STORE='sunpetal-home-rooms-v1';
export const unlockedRooms=()=>{try{return new Set(JSON.parse(localStorage.getItem(STORE)||'[]'));}catch{return new Set();}};
const saveUnlocked=set=>{try{localStorage.setItem(STORE,JSON.stringify([...set]));}catch{}};

export function loadHomeInterior(room,load,url){
  return load(url).then(gltf=>{
    const model=gltf.scene;model.name='Player Home interior';
    room.add(model);room.updateMatrixWorld(true);
    const inv=new T.Matrix4().copy(room.matrixWorld).invert();
    const local=o=>new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
    const boxOf=o=>{const b=new T.Box3().setFromObject(o);b.min.applyMatrix4(inv);b.max.applyMatrix4(inv);return b;};
    const find=name=>model.getObjectByName(name);
    const named=prefix=>{const out=[];model.traverse(o=>{if(o.name.startsWith(prefix))out.push(o);});return out;};
    const hide=o=>{o.visible=false;};

    const rooms=named('ROOM_').filter(o=>o.isMesh).map(o=>{
      const [name,cost]=o.name.slice(5).split('__'),b=boxOf(o);hide(o);
      return {name,cost:+(cost||0)||0,y:b.min.y,level:b.min.y>1.2?1:0,x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z};
    });
    if(!rooms.length)throw new Error('interior has no ROOM_ boxes');
    let stairs=null;
    const sBox=find('STAIRS'),sBot=find('STAIRS_BOTTOM'),sTop=find('STAIRS_TOP');
    if(sBox&&sBot&&sTop){const b=boxOf(sBox);hide(sBox);stairs={x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,from:local(sBot),to:local(sTop)};}
    const solids=named('COL_').filter(o=>o.isMesh).map(o=>{const b=boxOf(o);hide(o);return {x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,level:b.min.y>1.2?1:0};});
    const point=name=>{const o=find(name);if(!o)return null;const p=local(o);const d=new T.Vector3(0,0,1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion()));return {x:p.x,z:p.z,heading:Math.atan2(d.x,d.z)};};
    const stations={};for(const s of ['Bed','Wardrobe','Kitchen']){const p=point('STATION_'+s);if(p)stations[s]=p;}
    const fades=named('FADE_');fades.forEach(hide);
    const upstairs=find('LEVEL_1');
    const inRect=(r,x,z,m=0)=>x>r.x0+m&&x<r.x1-m&&z>r.z0+m&&z<r.z1-m;
    // Stairs belong to the room at their top: locked upstairs means locked stairs.
    const topRoom=stairs?rooms.find(r=>r.level===1&&inRect(r,stairs.to.x,stairs.to.z,-.6))||null:null;
    const unlocked=unlockedRooms();
    const isOpen=r=>!r||!r.cost||unlocked.has(r.name);
    const stairT=(x,z)=>{const f=stairs.from,t=stairs.to,dx=t.x-f.x,dz=t.z-f.z,len=dx*dx+dz*dz||1;return Math.min(1,Math.max(0,((x-f.x)*dx+(z-f.z)*dz)/len));};
    const all=[...rooms.map(r=>[r.x0,r.x1,r.z0,r.z1]),...(stairs?[[stairs.x0,stairs.x1,stairs.z0,stairs.z1]]:[])];
    const bounds={left:Math.min(...all.map(r=>r[0]))+.3,right:Math.max(...all.map(r=>r[1]))-.3,back:Math.min(...all.map(r=>r[2]))+.3,front:Math.max(...all.map(r=>r[3]))-.3};
    const margin=.28;
    return {
      model,rooms,stairs,stations,bounds,
      spawn:point('SPAWN')||{x:(bounds.left+bounds.right)/2,z:bounds.front-.6,heading:Math.PI},
      exit:point('EXIT')||{x:(bounds.left+bounds.right)/2,z:bounds.front},
      // Floor height and floor number under her (room-local x,z).
      floor(x,z,level){
        if(stairs&&inRect(stairs,x,z)&&isOpen(topRoom)){
          const t=stairT(x,z),y=T.MathUtils.lerp(stairs.from.y,stairs.to.y,t);
          return {y,level:t>=.93?1:t<=.04?0:level};
        }
        const r=rooms.find(r=>r.level===level&&inRect(r,x,z))||rooms.find(r=>r.level===0&&inRect(r,x,z));
        return {y:r?r.y:0,level:r?r.level:level};
      },
      // Can she stand here? Returns {ok} or {ok:false,locked:room} when a locked room is in the way.
      allowed(x,z,level){
        if(stairs&&inRect(stairs,x,z)){if(!isOpen(topRoom))return {ok:false,locked:topRoom};return {ok:true};}
        if(solids.some(s=>s.level===level&&inRect(s,x,z,-margin)))return {ok:false};
        const r=rooms.find(r=>r.level===level&&inRect(r,x,z,margin));
        if(!r)return {ok:false};
        if(!isOpen(r))return {ok:false,locked:r};
        return {ok:true};
      },
      lockedRooms:()=>rooms.filter(r=>!isOpen(r)),
      // The locked room she is standing at: the foot of stairs leading up to it, or the edge of a locked room on her floor.
      lockedNear(x,z,level){
        if(stairs&&!isOpen(topRoom)&&level===0&&Math.hypot(x-stairs.from.x,z-stairs.from.z)<1.4)return topRoom;
        return rooms.find(r=>!isOpen(r)&&r.level===level&&!(stairs&&r===topRoom)&&inRect(r,x,z,-.8))||null;
      },
      unlock(name){unlocked.add(name);saveUnlocked(unlocked);},
      // Upstairs only shows while she is up there, so the camera can see the ground floor.
      showLevel(level){if(upstairs)upstairs.visible=level>=1;}
    };
  });
}
