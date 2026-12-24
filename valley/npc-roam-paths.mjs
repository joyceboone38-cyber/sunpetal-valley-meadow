// Waypoints follow existing paved sidewalks and authored regional trails.
// Out-and-back paths repeat reversed intermediates rather than invent a diagonal
// shortcut across props. Runtime validates every segment against live collisions.
const thereBack=p=>p.length>2?[...p,...p.slice(1,-1).reverse()]:p;
export const RESIDENT_PATHS=Object.freeze({
 anwen:[[13,-8],[13,-2],[17,-2],[17,-8]],
 eira:[[-12,12],[-12,18],[-8,18],[-8,12]],
 sorrel:[[-6,22],[-6,29],[-8,26],[-8,22]],
 iona:thereBack([[18,-17],[16,-17],[13,-17],[13,-18]]),
 willa:[[18,7],[15,7],[14,4],[17,4]],
 thorn:thereBack([[-183.5,139.2],[-187.5,138.3],[-191.5,138.5],[-194,138.5]]),
 isolde:thereBack([[-256,31],[-253,31],[-252,33],[-255,34]]),
 farah:thereBack([[-91,-205],[-98,-210],[-108,-211]]),
 nyx:[[-11,-19],[-9,-17],[-9,-13],[-12,-14],[-12,-18]],
 ava:[[-18,6],[-15,4],[-14,7],[-15,10],[-18,12]],
 daisy:[[-9,-4],[-9,0],[-8,1],[-6,0],[-6,-3]],
 clara:[[-8,-30],[-8,-34],[-3,-34],[-3,-30]],
 penny:[[4,-19],[4,-24],[7.6,-24],[8,-20]],
 sunny:thereBack([[5,86],[0,92],[0,95],[4,98],[7,99]]),
 workshop:[[-18,-17],[-15,-18],[-15,-16],[-18,-16]],
});
export const KESI_REGIONS=Object.freeze(['village','meadow','forest','marsh','hills','desert','mountain','festival','beach']);
export const KESI_SLOT_MS=10*60*1000;
export const KESI_PATHS=Object.freeze({
 village:[[4,31],[4,23],[9,22],[8,25],[8,31]],
 meadow:thereBack([[19,94],[23,92],[29,90]]),
 forest:thereBack([[-166,141],[-160,142.2],[-151,144]]),
 marsh:thereBack([[-12,145],[-14.4,153.1],[-17,162],[-20,172]]),
 hills:thereBack([[145,15],[151,7],[156,-1]]),
 desert:thereBack([[-108,-211],[-112,-214],[-116,-218]]),
 mountain:thereBack([[-266,31],[-270,33],[-271,36]]),
 festival:thereBack([[-263,42],[-268,42],[-272,43],[-275,43]]),
 beach:thereBack([[28.2,269.25],[35,271.33],[42.2,272.7]]),
});
export const KESI_REGION_NAMES=Object.freeze({village:'Village square',meadow:'Sunpetal Meadow',forest:'Forest Path',marsh:'Willowfen Marsh',hills:'East Hills',desert:'Sunstone Desert',mountain:'Snowy Mountain',festival:'Winter Festival',beach:'Beach & Sea'});
export function kesiSchedule(now=Date.now()){
 const slot=Math.floor(now/KESI_SLOT_MS),i=((slot%KESI_REGIONS.length)+KESI_REGIONS.length)%KESI_REGIONS.length;
 const region=KESI_REGIONS[i];return {slot,region,path:KESI_PATHS[region],until:(slot+1)*KESI_SLOT_MS,next:KESI_REGIONS[(i+1)%KESI_REGIONS.length]}
}
export const residentPace=Object.freeze({kesi:.94,anwen:.79,eira:1.03,sorrel:.91,iona:.76,willa:.85,thorn:1.06,isolde:.86,farah:.98,nyx:.81,ava:.91,daisy:.68,clara:.77,penny:1.01,sunny:.87,workshop:.83});
