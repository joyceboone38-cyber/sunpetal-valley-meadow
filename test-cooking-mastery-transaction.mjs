import assert from 'node:assert/strict';
import {completeRecipe,readRecipeMastery,recipeMastery,RECIPE_MASTERY_KEY,COMMERCE_KEY,RECIPE_STAR_THRESHOLDS,RECIPE_XP_PER_COOK} from './valley/cooking-gameplay.mjs';
class Storage{m=new Map();fail=null;getItem(k){return this.m.get(k)??null}setItem(k,v){if(this.fail===k)throw Error('simulated storage write failure');this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}
const storage=new Storage();let who='joy',bag={blueberry:3},saveFails=false;
const read=()=>({player:who,bag:{...bag}});
const save=({bag:next})=>{if(saveFails){saveFails=false;throw Error('simulated bag failure')}bag={...next}};
const wallet={version:1,shells:72,larder:{eggs:80,butter:80,salt:80},dishes:{'scrambledEggs:1':6},seeds:{carrot:5},stash:{table:1},owned:{outfits:['old']},kesiPurchases:{test:true}};
const resetWallet=()=>storage.setItem(COMMERCE_KEY,JSON.stringify(wallet));
resetWallet();
assert.deepEqual(readRecipeMastery('joy',storage),{}); // Six purchased/held dishes do not count as known cooks.
let result=completeRecipe('scrambledEggs',{storage,read,save});assert.ok(result.ok);assert.equal(result.mastery.gainedXP,10);assert.equal(result.mastery.stars,1);assert.equal(result.mastery.previousStars,0);assert.equal(readRecipeMastery('joy',storage).scrambledEggs,10);assert.deepEqual(JSON.parse(storage.getItem(COMMERCE_KEY)).seeds,wallet.seeds);assert.equal(JSON.parse(storage.getItem(COMMERCE_KEY)).shells,72);
let snap=()=>({wallet:storage.getItem(COMMERCE_KEY),mastery:storage.getItem(RECIPE_MASTERY_KEY),bag:{...bag}});
let before=snap();storage.fail=RECIPE_MASTERY_KEY;result=completeRecipe('scrambledEggs',{storage,read,save});storage.fail=null;assert(!result.ok);assert.deepEqual(snap(),before);
before=snap();storage.fail=COMMERCE_KEY;result=completeRecipe('scrambledEggs',{storage,read,save});storage.fail=null;assert(!result.ok);assert.deepEqual(snap(),before);
before=snap();saveFails=true;result=completeRecipe('scrambledEggs',{storage,read,save});assert(!result.ok);assert.deepEqual(snap(),before);
before=snap();result=completeRecipe('scrambledEggs',{storage,read,save,profile:'taylor'});assert(!result.ok);assert.deepEqual(snap(),before);
before=snap();result=completeRecipe('not-real',{storage,read,save});assert(!result.ok);assert.deepEqual(snap(),before);
// Cap progress even with more successful meals; preserve another profile and recipe.
for(let i=0;i<15;i++){resetWallet();result=completeRecipe('scrambledEggs',{storage,read,save});assert.ok(result.ok)}
assert.equal(result.mastery.stars,4);assert.equal(result.mastery.gainedXP,0);assert.equal(readRecipeMastery('joy',storage).scrambledEggs,120);
who='taylor';resetWallet();result=completeRecipe('scrambledEggs',{storage,read,save});assert.ok(result.ok);assert.equal(result.mastery.stars,1);assert.equal(readRecipeMastery('joy',storage).scrambledEggs,120);assert.equal(readRecipeMastery('taylor',storage).scrambledEggs,10);
// A second recipe earns its own XP, never changing the first recipe's record.
storage.setItem(COMMERCE_KEY,JSON.stringify({...wallet,larder:{...wallet.larder,mint:3,cheese:3}}));
result=completeRecipe('herbOmelette',{storage,read,save});assert.ok(result.ok);assert.equal(readRecipeMastery('taylor',storage).herbOmelette,10);assert.equal(readRecipeMastery('taylor',storage).scrambledEggs,10);assert.equal(readRecipeMastery('joy',storage).herbOmelette,undefined);
// Bad persisted records do not bypass cap or manufacture progress.
storage.setItem(RECIPE_MASTERY_KEY,JSON.stringify({version:1,profiles:{joy:{scrambledEggs:9999,random:123,herbOmelette:-20},taylor:{scrambledEggs:'100'}}}));
assert.equal(readRecipeMastery('joy',storage).scrambledEggs,120);assert.equal(readRecipeMastery('joy',storage).random,undefined);assert.equal(readRecipeMastery('joy',storage).herbOmelette,undefined);assert.deepEqual(readRecipeMastery('taylor',storage),{});
assert.equal(recipeMastery(0).stars,0);assert.equal(recipeMastery(9).stars,0);
assert.deepEqual(RECIPE_STAR_THRESHOLDS,[10,30,70,120]);assert.equal(RECIPE_XP_PER_COOK,10);
for(const [xp,star] of [[10,1],[29,1],[30,2],[69,2],[70,3],[119,3],[120,4],[150,4]])assert.equal(recipeMastery(xp).stars,star);
console.log('PASS transaction: no migration from existing dishes; storage and bag failures roll back; wrong-player/unknown recipe fail; cap/profile/record validation; exact thresholds');
