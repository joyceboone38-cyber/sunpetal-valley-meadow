// Shops in Joyce's Hub V18: which building each shop is, where the shopkeeper stands while open,
// and the house they hang out in front of when they are off. Hub local metres (x east, z south from the Bloom).
// Hours run on the real clock like Animal Crossing (Nook's Cranny 8-22, Able Sisters 9-21), longer than Stardew's 9-5
// so the shops are open when she plays after work.
export const HUB_SHOPS={
 "bakery": {
  "shop": "asset_09",
  "door": [
   -11.46,
   13.93
  ],
  "work": [
   -10.97,
   11.17,
   2.967
  ],
  "home": "asset_32",
  "homeDoor": [
   -11.46,
   36.93
  ],
  "homeSpot": [
   -12.11,
   34.88,
   2.967
  ],
  "open": 7,
  "close": 19
 },
 "cafe": {
  "shop": "asset_11",
  "door": [
   11.41,
   14.64
  ],
  "work": [
   11.13,
   13.07,
   3.316
  ],
  "home": "asset_34",
  "homeDoor": [
   12.46,
   36.93
  ],
  "homeSpot": [
   11.14,
   35.23,
   3.316
  ],
  "open": 8,
  "close": 22
 },
 "flower_shop": {
  "shop": "asset_14",
  "door": [
   17.23,
   0.54
  ],
  "work": [
   15.64,
   0.34,
   -1.693
  ],
  "home": "asset_37",
  "homeDoor": [
   31.85,
   -11.72
  ],
  "homeSpot": [
   29.87,
   -12.56,
   -1.484
  ],
  "open": 9,
  "close": 20
 },
 "general_store": {
  "shop": "asset_06",
  "door": [
   12.45,
   -16.21
  ],
  "work": [
   11.97,
   -12.85,
   -0.14
  ],
  "home": "asset_29",
  "homeDoor": [
   14.49,
   -31.88
  ],
  "homeSpot": [
   15.78,
   -30.16,
   0.157
  ],
  "open": 8,
  "close": 22
 },
 "boutique": {
  "shop": "asset_05",
  "door": [
   -16.75,
   -15.15
  ],
  "work": [
   -16.75,
   -13.55,
   0.0
  ],
  "home": "asset_25",
  "homeDoor": [
   -23.34,
   -29.91
  ],
  "homeSpot": [
   -21.97,
   -28.26,
   0.209
  ],
  "open": 9,
  "close": 21
 },
 "craft_workshop": {
  "shop": "asset_15",
  "door": [
   -16.26,
   -7.34
  ],
  "work": [
   -14.68,
   -7.06,
   1.396
  ],
  "home": "asset_41",
  "homeDoor": [
   -31.85,
   -11.72
  ],
  "homeSpot": [
   -29.87,
   -12.56,
   1.484
  ],
  "open": 10,
  "close": 20
 }
};
const fmt=h=>(h%12||12)+(h<12||h===24?' AM':' PM');
export const shopHours=id=>{const s=HUB_SHOPS[id];return s?fmt(s.open)+' to '+fmt(s.close):'';};
export function shopOpen(id,now=new Date()){const s=HUB_SHOPS[id];if(!s)return true;const h=now.getHours()+now.getMinutes()/60;return h>=s.open&&h<s.close;}
// Where the shopkeeper should be right now: [x,z] in hub local metres.
export const shopkeeperSpot=(id,now)=>{const s=HUB_SHOPS[id];return shopOpen(id,now)?s.work:s.homeSpot;};
