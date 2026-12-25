import assert from 'node:assert/strict';
import {mountNPCs} from './npc-runtime.mjs';
import {readNPCFriendship} from './npc-friendship.mjs';
import {readGateState,WAYGATE_KEY} from './waygate-quests.mjs';
import {mountWaygateJournal} from './waygate-ui.mjs';
import {readTravelState,saveTravelState} from './world-travel.mjs';
import * as T from './vendor/three.module.min.js';
const camel=k=>k.replace(/-([a-z])/g,(_,v)=>v.toUpperCase());class Style{m=new Map;setProperty(k,v){this.m.set(k,v)}getPropertyValue(k){return this.m.get(k)||''}}
class E{
 constructor(tag='div'){this.tag=tag;this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.attrs={};this.dataset={};this.className='';this.style=new Style;this.textContent='';this.handlers={};this.hidden=false;this.inert=false;this.classList={add:n=>this.className=[...new Set([...this.className.split(' '),n])].join(' '),toggle:(n,on)=>{let a=new Set(this.className.split(' '));on?a.add(n):a.delete(n);this.className=[...a].join(' ')}}}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='class')this.className=String(v);if(k==='id')this.id=String(v);if(k.startsWith('data-'))this.dataset[camel(k.slice(5))]=String(v)}
 getAttribute(k){return k==='id'?this.id??null:k.startsWith('data-')?this.dataset[camel(k.slice(5))]??null:this.attrs[k]??null}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f)}removeEventListener(k,f){this.handlers[k]=(this.handlers[k]??[]).filter(x=>x!==f)}fire(k,e={}){for(const f of this.handlers[k]??[])f(e)}
 get firstElementChild(){return this.children[0]??null}get lastElementChild(){return this.children.at(-1)??null}get childNodes(){return this.children}
 remove(){if(this.parentElement){const p=this.parentElement;p.children=p.children.filter(x=>x!==this);this.parentElement=null}}
 append(...nodes){for(const e of nodes){e.remove();e.parentElement=this;this.children.push(e)}}prepend(...nodes){for(const e of nodes.reverse()){e.remove();e.parentElement=this;this.children.unshift(e)}}
 after(n){const p=this.parentElement;if(!p)return;n.remove();n.parentElement=p;p.children.splice(p.children.indexOf(this)+1,0,n)}
 insertBefore(n,target){n.remove();n.parentElement=this;let i=this.children.indexOf(target);this.children.splice(i<0?this.children.length:i,0,n)}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 focus(){} scrollIntoView(){}
 set innerHTML(html){this.children=[];let stack=[this];for(const t of html.matchAll(/<\/?[a-zA-Z][^>]*>|[^<]+/g)){const s=t[0];if(s.startsWith('</')){if(stack.length>1)stack.pop()}else if(s.startsWith('<')){const m=s.match(/^<([a-zA-Z0-9]+)(.*)>$/),e=new E(m[1].toLowerCase());for(const a of m[2].matchAll(/([\w:-]+)="([^"]*)"/g))e.setAttribute(a[1],a[2]);stack.at(-1).append(e);if(!['input','link','br'].includes(e.tag))stack.push(e)}else stack.at(-1).textContent+=s}}
 matches(s){if(s.includes(','))return s.split(',').some(k=>this.matches(k.trim()));if(s.startsWith('.'))return this.className.split(' ').includes(s.slice(1));if(s.startsWith('#'))return this.id===s.slice(1);if(s.startsWith('[')){const m=s.match(/^\[([^=\]]+)(?:="?([^"\]]+)"?)?\]$/);return !!m&&(m[2]===undefined?this.getAttribute(m[1])!==null:this.getAttribute(m[1])===m[2])}return this.tag===s}
 closest(s){return this.matches(s)?this:this.parentElement?.closest(s)}
 querySelectorAll(s){if(s.includes(','))return [...new Set(s.split(',').flatMap(x=>this.querySelectorAll(x.trim())))];if(s===':scope > button')return this.children.filter(c=>c.tag==='button');const all=this.children.flatMap(c=>[c,...c.querySelectorAll('*')]);if(s==='*')return all;if(s.includes('>')){let [a,b]=s.split('>').map(x=>x.trim());return all.filter(e=>e.matches(b)&&e.parentElement?.matches(a))}if(s.includes(' ')){let [h,...r]=s.split(' ');return all.filter(e=>e.matches(h)).flatMap(e=>e.querySelectorAll(r.join(' ')))}return all.filter(e=>e.matches(s))}
 querySelector(s){return this.querySelectorAll(s)[0]??null}
}

const doc=new E('document'),body=new E('body'),head=new E('head'),stage=new E('section'),win=new E('window');doc.body=body;doc.head=head;doc.createElement=t=>{const x=new E(t);x.ownerDocument=doc;if(t==='canvas')x.getContext=()=>new Proxy({}, {get:(a,k)=>a[k]??(()=>{}),set:(a,k,v)=>(a[k]=v,true)});return x};doc.defaultView=win;win.Event=Event;doc.append(body,head);body.append(stage);stage.ownerDocument=doc;win.CustomEvent=class{constructor(type,{detail}){this.type=type;this.detail=detail}};win.dispatchEvent=e=>win.fire(e.type,e);doc.dispatchEvent=e=>doc.fire(e.type,e);globalThis.window=win;globalThis.CustomEvent=win.CustomEvent;globalThis.document=doc;win.parent=win;globalThis.location={href:"http://localhost/valley/town-square.html"};globalThis.requestAnimationFrame=()=>1;globalThis.addEventListener=()=>{};globalThis.cancelAnimationFrame=()=>{};
class Store{m=new Map;getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,v)}removeItem(k){this.m.delete(k)}}globalThis.localStorage=new Store;globalThis.sessionStorage=new Store;


const aside=doc.createElement('aside'),quick=doc.createElement('div');quick.className='sunpetal-quick-menu';aside.append(quick);body.append(aside);
localStorage.setItem('sunpetal-player-profile-v1','joy');localStorage.setItem(WAYGATE_KEY,JSON.stringify({joy:{quests:{meadow:{stage:'complete'}}}}));
localStorage.setItem('sunpetal-npc:joy:sunny',JSON.stringify({points:4,day:'2026-12-23'}));saveTravelState({bag:{blueberry:2,mooncap:1}});
mountWaygateJournal({aside,stage,region:'meadow'});
// Actual scene runtime/UI, using a lightweight mock visual model and real Three.js to avoid WebGL in Node.
const scene=new T.Scene(),loader={loadAsync:async()=>{const g=new T.Group();g.add(new T.Mesh(new T.BoxGeometry(.4,1.4,.3),new T.MeshBasicMaterial()));return {scene:g,animations:['Idle','Walking','Talking','Wave'].map(n=>new T.AnimationClip(n,1,[]))}}};
const api=await mountNPCs({T,scene,loader,stage,region:'meadow',playerKey:()=>readTravelState().player,canMove:()=>true});
await new Promise(r=>setTimeout(r,20));const sunny=scene.children.find(o=>o.name==='NPC: Sunny');assert(sunny);
const actor={position:sunny.position.clone(),visible:true};api.update(.01,actor,true);
const talk=stage.querySelectorAll('button').find(b=>b.textContent==='Talk to Sunny');assert(talk&&!talk.hidden);talk.onclick();assert(api.visible);
let find=txt=>stage.querySelectorAll('button').find(b=>b.textContent.includes(txt));
find('Accept quest').onclick();assert.equal(readGateState('joy').quests.forest.stage,'accepted');
find('Give gift').onclick();assert.equal(readTravelState().bag.blueberry,1);assert.equal(readNPCFriendship(localStorage,'joy','sunny').points,7);
find('Receive Tomato seed').onclick();assert.equal(JSON.parse(localStorage.getItem('sunpetal-plaza-commerce-preview-v1')).seeds.tomato,1);
find('See you later').onclick();assert(!api.visible);
doc.dispatchEvent(new CustomEvent('sunpetal-gameplay',{detail:{action:'harvest',item:'tomato',count:1,region:'meadow'}}));
assert.equal(readGateState('joy').quests.forest.stage,'return');
api.update(.01,actor,true);talk.onclick();find('Finish the request').onclick();assert.equal(readGateState('joy').quests.forest.stage,'clue');assert.equal(readNPCFriendship(localStorage,'joy','sunny').points,10);assert.deepEqual(readNPCFriendship(localStorage,'joy','sunny').claimed,[5]);assert(stage.querySelectorAll('div').some(x=>x.textContent.includes('♡ Friendship 10')));
actor.position.x+=10;api.update(.01,actor,true);assert(!api.visible);
console.log('PASS actual NPC runtime and mounted quest journal: Talk to Sunny, accept, give real bag item, claim milestone seed, leave, real harvest event, return and complete, updated friendship receipt and preserved reward claim, walking away closes dialogue.');
