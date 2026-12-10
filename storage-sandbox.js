// Wardrobe test copy only: keep this copy's saves apart from the real game.
// The live game and this copy share one web address (github.io), so without this
// they would read and overwrite each other's saves. Every key is stored under a
// separate prefix here. On first visit the real save is copied in once (read only),
// so testing starts from Joyce's current progress and never writes back to it.
(function(){
  var P='sunpetal-wardrobe-test::';
  var S=Storage.prototype;
  var get=S.getItem,set=S.setItem,rem=S.removeItem,key=S.key,clr=S.clear;
  var lenGet=Object.getOwnPropertyDescriptor(S,'length').get;
  function rawKeys(st){var out=[],n=lenGet.call(st);for(var i=0;i<n;i++)out.push(key.call(st,i));return out;}
  function mine(st){return rawKeys(st).filter(function(k){return k&&k.indexOf(P)===0;}).map(function(k){return k.slice(P.length);});}
  try{
    var ls=window.localStorage;
    if(get.call(ls,P+'__seeded')===null){
      rawKeys(ls).forEach(function(k){
        if(k&&k.indexOf('sunpetal-')===0&&k.indexOf(P)!==0)set.call(ls,P+k,get.call(ls,k));
      });
      set.call(ls,P+'__seeded','1');
    }
  }catch(e){}
  S.getItem=function(k){return get.call(this,P+k);};
  S.setItem=function(k,v){return set.call(this,P+k,v);};
  S.removeItem=function(k){return rem.call(this,P+k);};
  S.key=function(i){var m=mine(this).filter(function(k){return k!=='__seeded';});return i<m.length?m[i]:null;};
  S.clear=function(){var st=this;mine(st).forEach(function(k){if(k!=='__seeded')rem.call(st,P+k);});};
  Object.defineProperty(S,'length',{configurable:true,get:function(){return mine(this).filter(function(k){return k!=='__seeded';}).length;}});
})();
