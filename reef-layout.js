import { floorAt, onPlazaFloor, onPlaza } from './reef-plaza-floor.js';
import { homeLots, seabedFrame } from './reef-seabed-layout.js';
import { OLD_LAYOUT } from './layout-switch.js';
import { HUB_SHOPS } from './hub-shops.js';
import { HUB_HOME } from './hub-world.js';

// The Underwater Plaza replaced the old Homebase island, so these spots sit on its platforms:
// the cottage on the north-west one, the crafting table on the north-east one, the two garden
// beds on the big south platform, and Luma beside Moonlace Reef on the east one.
const farm = onPlaza(-6.6,8);
const cottage = onPlaza(-16.5,-4);
const jelly = onPlaza(-.2,2.9);
const shelf = { x: 13, z: -1.5 };
const moonlacePearl = { x: 14.9, z: -2.88 };
const station = onPlaza(-.4,-3.6);
const grotto = { x: 16.6, z: -5.2 };
const glass = { x: 9.45, z: -4.6 };
const secondBed = onPlaza(-3,8.3);
const wardrobe = { x: -114.60, z: -1.93 };
const kitchen = { x: -112, z: -2.25 };
const nook = onPlaza(-16.8,5);
// Cleared map: the player's room is entered through the front door of her Player Home V6 past the street arch.
const cottageDoor = OLD_LAYOUT ? onPlaza(-16.5,-1.72) : { x: seabedFrame.x+HUB_HOME.door.x, z: seabedFrame.z+HUB_HOME.door.z };
const cottageExit = { x: cottageDoor.x, z: cottageDoor.z + 1.27 };
const cottageLanding = OLD_LAYOUT ? onPlaza(-16.18,.4) : { x: cottageExit.x, z: cottageExit.z + .4 };
// The boutique's front door: the purple-roofed town-kit shop west of the plaza, facing the Everlasting Bloom.
// (It used to sit at the old Rosewood Boutique spot, which is now the end of the west stream bridge, so crossing the bridge pulled you inside.)
// Cleared map: the boutique is the Connected Townhouses on the north-west of Joyce's hub plaza; its front door faces south (+z).
const hubBoutique=HUB_SHOPS.boutique.door;
const boutiqueDoor = OLD_LAYOUT ? { x: -33.46, z: 5.46 } : { x: seabedFrame.x+hubBoutique[0], z: seabedFrame.z+hubBoutique[1]+.55 };
const boutiqueExit = OLD_LAYOUT ? { x: -32.3, z: 5.16 } : { x: boutiqueDoor.x, z: boutiqueDoor.z+1.2 };
const boutiqueExitHeading = OLD_LAYOUT ? 1.82 : 0;
const boutiqueRoom = { x: -112, z: 40, arrival:{x:-112,z:42.45}, bounds:{left:-115.4,right:-108.6,back:38.72,front:42.85} };
const farmDock = {x:32,z:98.3}; // end of the south lake pier, world coordinates // the pier on the south east pond, where Farm Island is reached
const farmWest = -95; // the Homebase sits well away from the plaza, reached by the long bridge path
// The Pearl Reef Sanctuary: one Meshy island, scaled by `scale`. Model coordinates times the
// scale give metres from the island centre (x,z). Plots follow its 4 + 4 + 3 brown tiles.
const farmIsland = {
  x:farmWest,z:4.2,scale:28,
  arrival:{x:farmWest+8.84,z:5.6},
  bounds:{left:farmWest-13.8,right:farmWest+12.6,back:4.2-12.6,front:4.2+5.6},
  ellipse:{rx:11.2,rz:11.7}
};
// Joyce's Conch Shell Home sits at the back of the Homebase island. Offsets are metres from the island centre.
// The Conch Shell Home is retired: the Homebase is meadow now. Set farmHome back to this object to bring it back.
const farmHome={x:farmWest+2.5,z:4.2-7.6,scale:3.4,radius:2.9,yaw:0};
// Cleared map: the 800 m biome map (local -392..392, the seabed frame is (-20,2)).
const outdoorBounds=OLD_LAYOUT?{left:-128-20,back:-126,front:158,right:130}:{left:-392-20,back:-392+2,front:392+2,right:392-20};
const onFarmIsland=({x,z})=>{
  const {left,right,back,front}=farmIsland.bounds;
  return x>=left&&x<=right&&z>=back&&z<=front;
};
const cottageRoom = { x: -112, z: 0, arrival:{x:-112,z:2.45}, bounds:{left:-115.8,right:-108.2,back:-2.6,front:3.1} };
// Twelve plots. The model has 11 (rows of 4, 4 and 3); the 12th sits in the open spot at the end of row 3.
const plotYaw=-Math.atan2(.0128,.0655);
const plotModel=[
  [-.3369,-.1176],[-.2715,-.1049],[-.2060,-.0926],[-.1415,-.0784],
  [-.3501,-.0463],[-.2847,-.0342],[-.2206,-.0207],[-.1545,-.0074],
  [-.3627,.0274],[-.2986,.0398],[-.2332,.0527],[-.1677,.0655]
];
const fieldPlots=plotModel.map(([mx,mz],index)=>{
  const x=farmIsland.x+mx*farmIsland.scale,z=farmIsland.z+mz*farmIsland.scale;
  return {x,z,number:index+1,approach:{x,z:z+1.08},yaw:plotYaw,added:index===11};
});
// Plots are drawn small, to the Siren's size, so they sit closer together round the middle of the field.
{
  const cx=fieldPlots.reduce((s,p)=>s+p.x,0)/fieldPlots.length,cz=fieldPlots.reduce((s,p)=>s+p.z,0)/fieldPlots.length,k=.58;
  fieldPlots.forEach(p=>{p.x=cx+(p.x-cx)*k;p.z=cz+(p.z-cz)*k;p.approach={x:p.x,z:p.z+.72};});
}
// Six more plots beside the player's own village lot, so the home garden grows right where the game now starts.
// They are the last six fieldPlots (index 12 to 17) and share the same save slots, stages and actions as the farm.
fieldPlots.forEach(p=>{p.retired=true;}); // the old island plots are retired; the home garden is the farm
const gardenLot=homeLots.find(l=>l.id==='lot3');
export const HOME_GARDEN_FIRST=fieldPlots.length;
export const FREE_PLOT_COUNT=24;
const UNPLACED=1e5;   // an unused crop slot sits far away, so nothing ever finds it nearby
{
  // Cleared map: the garden is in the yard west of the Player Home (village x -36..-34, z -62..-58.7), beside its fruit tree spots.
  const gx=OLD_LAYOUT?seabedFrame.x+gardenLot.x+8.6:seabedFrame.x-36,gz=OLD_LAYOUT?seabedFrame.z+gardenLot.z-1.65:seabedFrame.z-62;
  // Four rows of three. The first two rows are open from the start; the others open as you level up, like Heartopia's plant boxes.
  const unlockAt=[1,1,3,5];
  if(OLD_LAYOUT)for(let r=0;r<4;r++)for(let c=0;c<3;c++){
    const x=gx+c*1.0,z=gz+r*1.1;
    fieldPlots.push({x,z,number:fieldPlots.length+1,approach:{x,z:z+.6},yaw:0,home:true,unlock:unlockAt[r]});
  }
  // Cleared map, like Animal Crossing: no garden beds. Holding the shovel she digs a hole wherever there is grass, and a
  // seed goes in the hole. These are the 24 crop slots; a slot has a place only while its hole is there (placePlot).
  else for(let i=0;i<FREE_PLOT_COUNT;i++)fieldPlots.push({x:UNPLACED,z:UNPLACED,number:fieldPlots.length+1,approach:{x:UNPLACED,z:UNPLACED},yaw:0,home:true,free:true,unlock:1});
}
export function placePlot(index,x,z){const p=fieldPlots[index];if(!p?.free)return;p.x=x;p.z=z;p.approach={x,z:z+.55};p.placed=true;}
export function clearPlot(index){const p=fieldPlots[index];if(!p?.free)return;p.x=p.z=UNPLACED;p.approach={x:UNPLACED,z:UNPLACED};p.placed=false;}
const homeGarden=OLD_LAYOUT?{x:seabedFrame.x+gardenLot.x+9.6,z:seabedFrame.z+gardenLot.z,r:5}:{x:seabedFrame.x-35,z:seabedFrame.z-60.4,r:5};
const travelLandings = {
  home: {x:-20,z:11}, // south of the fountain, on the plaza deck
  reef: { x: 12, z: -1.5 }
};
const displaySpots = [
  { ...onPlaza(-12.8,1.8), name: 'Fountain steps' },
  { ...onPlaza(-6.9,-6.6), name: 'Garden overlook' }
];

// Joyce is replacing the cottage and the crafting table, so neither is drawn on the plaza for now.
// Their spots (door, landing, table) stay in place so the story and the Life menu keep working.
const homeVisible = false;

export const reefLayout = {
  farm, farmHome:null, cottage, cottageLanding, cottageDoor, cottageExit, boutiqueDoor, boutiqueExit, boutiqueExitHeading, boutiqueRoom, farmDock, farmIsland, outdoorBounds, onFarmIsland, cottageRoom, fieldPlots, homeGarden,
  homeVisible, floorAt, onPlazaFloor, jelly, shelf, moonlacePearl, station, grotto, glass, secondBed, wardrobe, kitchen, nook, displaySpots, travelLandings
};
