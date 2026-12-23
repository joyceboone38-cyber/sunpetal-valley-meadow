export const key='sunpetal:private-biome-gate-test:v1';
export const unlocked=(store)=>{try{return store.getItem(key)==='1'}catch{return false}};
export const light=(store)=>{try{if(!unlocked(store))store.setItem(key,'1');return unlocked(store)}catch{return false}};
export const resident=(url,isLit)=>isLit&&new URL(url).searchParams.get('zone')==='winter'?'winter':'plaza';
export const linkTo=(url,zone)=>{const u=new URL(url);u.search='';u.hash='';u.searchParams.set('zone',zone);return u.toString()};
