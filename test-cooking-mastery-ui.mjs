import assert from 'node:assert/strict';import {mountCooking,COMMERCE_KEY,RECIPE_MASTERY_KEY,readRecipeMastery} from './valley/cooking-gameplay.mjs';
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
 focus(){}
 set innerHTML(html){this.children=[];let stack=[this];for(const t of html.matchAll(/<\/?[a-zA-Z][^>]*>|[^<]+/g)){const s=t[0];if(s.startsWith('</')){if(stack.length>1)stack.pop()}else if(s.startsWith('<')){const m=s.match(/^<([a-zA-Z0-9]+)(.*)>$/),e=new E(m[1].toLowerCase());for(const a of m[2].matchAll(/([\w:-]+)="([^"]*)"/g))e.setAttribute(a[1],a[2]);stack.at(-1).append(e);if(!['input','link','br'].includes(e.tag))stack.push(e)}else stack.at(-1).textContent+=s}}
 matches(s){if(s.includes(','))return s.split(',').some(k=>this.matches(k.trim()));if(s.startsWith('.'))return this.className.split(' ').includes(s.slice(1));if(s.startsWith('#'))return this.id===s.slice(1);if(s.startsWith('[')){const m=s.match(/^\[([^=\]]+)(?:="?([^"\]]+)"?)?\]$/);return !!m&&(m[2]===undefined?this.getAttribute(m[1])!==null:this.getAttribute(m[1])===m[2])}return this.tag===s}
 closest(s){return this.matches(s)?this:this.parentElement?.closest(s)}
 querySelectorAll(s){if(s.includes(','))return [...new Set(s.split(',').flatMap(x=>this.querySelectorAll(x.trim())))];if(s===':scope > button')return this.children.filter(c=>c.tag==='button');const all=this.children.flatMap(c=>[c,...c.querySelectorAll('*')]);if(s==='*')return all;if(s.includes('>')){let [a,b]=s.split('>').map(x=>x.trim());return all.filter(e=>e.matches(b)&&e.parentElement?.matches(a))}if(s.includes(' ')){let [h,...r]=s.split(' ');return all.filter(e=>e.matches(h)).flatMap(e=>e.querySelectorAll(r.join(' ')))}return all.filter(e=>e.matches(s))}
 querySelector(s){return this.querySelectorAll(s)[0]??null}
}

const doc=new E('document'),body=new E('body'),head=new E('head'),stage=new E('section'),win=new E('window');doc.body=body;doc.head=head;doc.createElement=t=>new E(t);doc.defaultView=win;doc.append(body,head);body.append(stage);stage.ownerDocument=doc;win.CustomEvent=class{constructor(type,{detail}){this.type=type;this.detail=detail}};win.dispatchEvent=e=>win.fire(e.type,e);doc.dispatchEvent=e=>doc.fire(e.type,e);globalThis.window=win;globalThis.document=doc;win.parent=win;
class Store{m=new Map;getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,v)}removeItem(k){this.m.delete(k)}}globalThis.localStorage=new Store;globalThis.sessionStorage=new Store;

const start={version:1,shells:10,larder:{eggs:30,butter:17,salt:17},dishes:{},seeds:{},stash:{},owned:{outfits:[]}};
localStorage.setItem(COMMERCE_KEY,JSON.stringify(start));let p={x:1,y:0,z:1},events=[],economic=[];
doc.addEventListener('sunpetal-gameplay',e=>events.push(e.detail));win.addEventListener('sunpetal-economy-changed',e=>economic.push(e.detail));
const options={stage,region:'meadow',position:()=>p,isWalking:()=>true,stations:[{id:'stove',x:1,y:0,z:1,label:'Test stove'}]};
let api=mountCooking(options);
const setProfile=who=>localStorage.setItem('sunpetal-player-profile-v1',who);
setProfile('joy');api.update();assert.equal(stage.querySelector('.cooking-near').hidden,false);stage.querySelector('.cooking-near').onclick();assert(api.visible);
const row=(id='scrambledEggs')=>stage.querySelectorAll('.cooking-recipe').find(e=>e.dataset.recipeId===id);
const cook=()=>row().children.at(-1),stars=()=>row().querySelector('.cooking-stars').textContent,caption=()=>row().querySelector('.cooking-mastery-caption').textContent,progress=()=>row().querySelector('.cooking-mastery-meter');
const finish=()=>{for(let i=0;i<100;i++)api.update(.25)};
assert.equal(stars(),'☆☆☆☆');assert.equal(caption(),'0 XP · 10 to next');assert.equal(progress().getAttribute('aria-label'),'Buttery scrambled eggs recipe mastery');
cook().onclick();api.update(.2);stage.querySelector('.cooking-cancel').onclick();
assert.deepEqual(JSON.parse(localStorage.getItem(COMMERCE_KEY)),start);assert.equal(localStorage.getItem(RECIPE_MASTERY_KEY),null);assert.equal(events.length,0);
for(let n=1;n<=13;n++){
 const stock=JSON.parse(localStorage.getItem(COMMERCE_KEY));stock.larder={eggs:30,butter:17,salt:17};localStorage.setItem(COMMERCE_KEY,JSON.stringify(stock));
 assert(!cook().disabled);cook().onclick();finish();
 const expected=Math.min(n*10,120),s=n>=12?4:n>=7?3:n>=3?2:1;
 assert.equal(readRecipeMastery('joy').scrambledEggs,expected);
 assert.equal(stars(),'★'.repeat(s)+'☆'.repeat(4-s));
 assert.equal(row('herbOmelette').querySelector('.cooking-stars').textContent,'☆☆☆☆');
 assert.equal(events.length,n);assert.equal(economic.length,n);
 if([1,3,7,12].includes(n))console.log('UI star milestone',n,stars(),caption(),stage.querySelector('.cooking-message').textContent);
}
assert.equal(caption(),'Mastered · 120 XP');assert.equal(progress().getAttribute('aria-valuenow'),'100');assert.ok(!stage.querySelector('.cooking-message').textContent.includes('+10'));
p.x=20;api.update();assert(!api.visible);assert(stage.querySelector('.cooking-near').hidden);api.dispose();
p.x=1;api=mountCooking({...options,region:'village'});api.update();stage.querySelector('.cooking-near').onclick();assert.equal(stars(),'★★★★');
api.close();setProfile('taylor');api.update();stage.querySelector('.cooking-near').onclick();assert.equal(stars(),'☆☆☆☆');assert.equal(caption(),'0 XP · 10 to next');
cook().onclick();finish();assert.equal(stars(),'★☆☆☆');assert.equal(readRecipeMastery('joy').scrambledEggs,120);assert.equal(readRecipeMastery('taylor').scrambledEggs,10);assert.equal(events.at(-1).region,'village');
// Real timer completion fails when ingredients vanish mid-cook; no XP and no quest event.
const before=events.length;cook().onclick();api.update(.25);let stock=JSON.parse(localStorage.getItem(COMMERCE_KEY));stock.larder={};localStorage.setItem(COMMERCE_KEY,JSON.stringify(stock));finish();
assert.equal(readRecipeMastery('taylor').scrambledEggs,10);assert.equal(events.length,before);assert.ok(cook().disabled);assert.ok(stage.querySelector('.cooking-message').textContent.includes('ingredients'));
console.log('PASS mounted cookbook: proximity/open, cancel, 13 successful timers with all 4 milestones, capped XP, recipe independence, remount across region and profile, mid-cook stock loss, one quest event per success, stock preserved on cancellation');
