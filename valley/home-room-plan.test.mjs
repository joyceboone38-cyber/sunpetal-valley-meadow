import test from 'node:test';
import assert from 'node:assert/strict';
import {planConstruction,samePlanPiece} from './home-room-plan.mjs';
test('room drag generates complete perimeter and one door',()=>{
 const r=planConstruction('room',{x:-4,z:-4},{x:2,z:2});
 assert.equal(r.items.filter(x=>x.kind==='floor').length,9);
 assert.equal(r.items.filter(x=>x.kind==='wall').length,11);
 assert.equal(r.items.filter(x=>x.kind==='door').length,1);
 assert.equal(r.width,6);assert.equal(r.depth,6);
});
test('one-tile rooms at lot edge stay inside the wall margin',()=>{
 for(const edge of [-12,12]){
  const r=planConstruction('room',{x:edge,z:edge},{x:edge,z:edge});
  assert.equal(r.items.length,5);
  assert(r.items.every(x=>Math.abs(x.x)<=10&&Math.abs(x.z)<=10));
 }
});
test('floor strokes and wall strokes snap correctly',()=>{
 const floor=planConstruction('floor',{x:3.1,z:5.8},{x:-2.2,z:2.3},{level:1});
 assert(floor.items.every(x=>x.offset===3&&Math.abs(x.x%2)===1&&Math.abs(x.z%2)===1));
 const wall=planConstruction('wall',{x:0,z:-2},{x:.2,z:8},{level:1});
 assert.equal(wall.items.length,5);assert(wall.items.every(x=>x.yaw===Math.PI/2&&x.offset===3.2));
});
test('existing wall openings are never overwritten by adjoining room stroke',()=>{
 const existing={part:'window',current:{x:1,z:2,yaw:0},offset:.2};
 assert(samePlanPiece({kind:'wall',x:1,z:2,yaw:0,offset:.2},existing));
 assert(!samePlanPiece({kind:'wall',x:1,z:2,yaw:Math.PI/2,offset:.2},existing));
 assert(!samePlanPiece({kind:'wall',x:1,z:2,yaw:0,offset:3.2},existing));
});
