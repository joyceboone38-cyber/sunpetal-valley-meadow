// Sunpetal Texture Starter V1 on the biome map and in the village: painted ground tiles and four animated waters.
// Ground: her seven 512 px tiles live in one texture array. Two baked weight maps (tools/build-surface.mjs, one texel per
// 2.5 m) say which tiles show where; in the shader a soft noise breaks every edge so no tile boundary or grid square shows,
// and each tile is sampled at two scales and angles, blended by a slow noise, so the repeat never lines up.
// Snow, rock, sand, the beach, the dirt paths and water beds keep the baked map colours (the weight map says how much is painted).
// Water: sea, river, pond and lake each get their own colour tile, ripple speed and clarity. The ground height under the water
// comes from a small height texture, so depth (clear shallows, deeper colour, shoreline foam) is worked out per pixel
// on any water mesh. Rivers flow along their own direction. Reflections are a soft sky fresnel plus moving glints.
// Lily pads, rocks and reeds stay separate 3D models (world-nature.js); nothing is baked into these textures.
import * as T from './vendor/three.module.min.js';
import { SURFACE_TILES } from './world-terrain.js';
import { HUB, HUB_HEIGHTS } from './hub-layout.js';

const DIR='./environment/textures-v1/';
const TILE_M=3.4;          // one ground tile every ~3.4 m (her pack suggests 3 to 5 m): clover leaves come out palm-sized next to her
const WORLD={o:-400,n:321,step:2.5};

async function bitmap(url){
  const blob=await (await fetch(url)).blob();
  return createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
}
function pixels(img,size){
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(img,0,0,size,size);return g.getImageData(0,0,size,size).data;
}

// ---------------------------------------------------------------- shared textures
let shared=null;
export function loadSurfaces(){
  if(shared)return shared;
  shared=(async()=>{
    const S=512;
    const tiles=await Promise.all(SURFACE_TILES.map(n=>bitmap(DIR+n+'.webp')));
    const data=new Uint8Array(S*S*4*tiles.length);
    tiles.forEach((im,i)=>data.set(pixels(im,S),i*S*S*4));
    const ground=new T.DataArrayTexture(data,S,S,tiles.length);
    ground.format=T.RGBAFormat;ground.type=T.UnsignedByteType;ground.colorSpace=T.SRGBColorSpace;
    ground.wrapS=ground.wrapT=T.RepeatWrapping;ground.magFilter=T.LinearFilter;ground.minFilter=T.LinearMipmapLinearFilter;
    ground.generateMipmaps=true;ground.anisotropy=2;ground.needsUpdate=true;
    const weight=async n=>{const t=new T.Texture(await bitmap('./environment/world/'+n+'.png'));t.colorSpace=T.NoColorSpace;t.flipY=false;
      t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;};
    const tex=async(n,color)=>{const t=new T.Texture(await bitmap(DIR+n+'.webp'));t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;};
    const [wa,wb,wc,normal,glint,sea,river,pond,lake]=await Promise.all([weight('surface_a'),weight('surface_b'),weight('surface_c'),tex('ripple_normal'),tex('ripple_highlight_mask'),
      tex('sea_color',true),tex('river_color',true),tex('pond_color',true),tex('lake_color',true)]);
    return {ground,wa,wb,wc,normal,glint,water:{sea,river,pond,lake}};
  })();
  return shared;
}

// cheap value noise, shared by ground and water shaders
const NOISE=`
float svHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float svNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(svHash(i),svHash(i+vec2(1,0)),f.x),mix(svHash(i+vec2(0,1)),svHash(i+vec2(1,1)),f.x),f.y);}
`;

// ---------------------------------------------------------------- ground
// a small tileable noise texture, four independent channels: one fetch gives four tiles their edge wobble
let noiseTex=null;
function makeNoiseTexture(){
  if(noiseTex)return noiseTex;
  const N=64,G=8,data=new Uint8Array(N*N*4);
  for(let c=0;c<4;c++){
    const grid=Array.from({length:G*G},()=>Math.random());
    const at=(i,j)=>grid[((j%G+G)%G)*G+((i%G+G)%G)];
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const fx=x/N*G,fy=y/N*G,i=Math.floor(fx),j=Math.floor(fy);let u=fx-i,v=fy-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
      const val=(at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
      data[(y*N+x)*4+c]=Math.round(val*255);}
  }
  noiseTex=new T.DataTexture(data,N,N,T.RGBAFormat);noiseTex.wrapS=noiseTex.wrapT=T.RepeatWrapping;
  noiseTex.magFilter=T.LinearFilter;noiseTex.minFilter=T.LinearFilter;noiseTex.needsUpdate=true;return noiseTex;
}
// frame: where seabed-local (0,0) is in the world, so world-space positions map onto the baked weight maps.
export function makeGroundMaterial(S,frame,{vertexColors=true}={}){
  const mat=new T.MeshStandardMaterial({vertexColors,roughness:.96,metalness:0});
  const u={uTiles:{value:S.ground},uWA:{value:S.wa},uWB:{value:S.wb},uWC:{value:S.wc},uFrame:{value:new T.Vector2(frame.x,frame.z)},
    uMap:{value:new T.Vector3(WORLD.o,WORLD.step*(WORLD.n-1),WORLD.n)},uNoise:{value:makeNoiseTexture()},uTone:{value:new T.Vector3(.9,1.0,.86)}};
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,u);
    // the two slow noises (which sampling of a tile shows, and the cloud-shade drift) change over tens of metres,
    // so they are worked out per vertex, not per pixel
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 uFrame;varying vec2 vSurf;varying vec2 vSlow;\n'+NOISE)
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvSurf=(modelMatrix*vec4(transformed,1.)).xz;{vec2 q=vSurf-uFrame;vSlow=vec2(smoothstep(.38,.62,svNoise(q*.045)),.92+.16*svNoise(q*.018+3.1));}');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform highp sampler2DArray uTiles;uniform sampler2D uWA,uWB,uWC,uNoise;uniform vec2 uFrame;uniform vec3 uMap,uTone;varying vec2 vSurf;varying vec2 vSlow;
${NOISE}
vec3 svTile(float layer,vec2 uvA,vec2 uvB,float mixAB,vec2 gA,vec2 gB,vec2 gC,vec2 gD){
  // most of the land is fully one sampling or the other: only the soft bands between pay for both
  if(mixAB<.01)return textureGrad(uTiles,vec3(uvA,layer),gA,gB).rgb;
  if(mixAB>.99)return textureGrad(uTiles,vec3(uvB,layer),gC,gD).rgb;
  vec3 a=textureGrad(uTiles,vec3(uvA,layer),gA,gB).rgb,b=textureGrad(uTiles,vec3(uvB,layer),gC,gD).rgb;return mix(a,b,mixAB);}
vec3 svGround(out float paint){
  vec2 p=vSurf-uFrame;
  vec2 wuv=((p-uMap.x)/uMap.y*(uMap.z-1.)+.5)/uMap.z;
  vec3 wa=texture2D(uWA,wuv).rgb,wb=texture2D(uWB,wuv).rgb,wc=texture2D(uWC,wuv).rgb;paint=wc.g;
  float w[7];w[0]=wa.r;w[1]=wa.g;w[2]=wa.b;w[3]=wb.r;w[4]=wb.g;w[5]=wb.b;w[6]=wc.r;
  // break the edges: every tile's weight wobbles with its own noise, then the strongest win
  float sum=0.;
  // (only tiles that are present pay for their noise: most pixels have two or three)
  vec4 nA=texture2D(uNoise,p*.026),nB=texture2D(uNoise,p*.031+.37);   // one noise tile = ~38 m, two offset fetches, no repeat lines up
  float nz[7];nz[0]=nA.r;nz[1]=nA.g;nz[2]=nA.b;nz[3]=nA.a;nz[4]=nB.r;nz[5]=nB.g;nz[6]=nB.b;
  for(int i=0;i<7;i++){w[i]=w[i]>.002?max(0.,w[i]*1.35+(nz[i]-.5)*.6-.08):0.;w[i]*=w[i];sum+=w[i];}
  // two samplings of each tile: one at its own scale, one turned and a little larger, blended by a slow noise
  vec2 uvA=p/${TILE_M.toFixed(2)},uvB=mat2(.8,-.6,.6,.8)*p/${(TILE_M*1.63).toFixed(2)}+vec2(.37,.71);
  float mixAB=vSlow.x;
  vec2 gA=dFdx(uvA),gB=dFdy(uvA),gC=dFdx(uvB),gD=dFdy(uvB);
  vec3 c=vec3(0);
  // the strongest tile is always drawn, so no pixel can end up with no tile (that was the black seams on iPhone)
  int top=0;for(int i=1;i<7;i++)if(w[i]>w[top])top=i;
  if(sum<1e-4){top=0;w[0]=1.;sum=1.;}
  // the marsh muds are toned down a little from her tiles' orange so the marsh reads brown and boggy, not red
  const float SAT[7]=float[7](1.,1.,1.,1.,.66,.7,.92);const float VAL[7]=float[7](1.,1.,1.,1.,.9,.88,1.);
  float used=0.;for(int i=0;i<7;i++){if(i==top||w[i]>.02*sum){used+=w[i];vec3 t=svTile(float(i),uvA,uvB,mixAB,gA,gB,gC,gD);t=mix(vec3(dot(t,vec3(.3,.59,.11))),t,SAT[i])*VAL[i];c+=t*w[i];}}
  c/=max(used,1e-5);
  // a very slow light and dark drift over the land, like cloud shade, so big fields never look flat
  c*=vSlow.y;
  return c*uTone;
}`)
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>',vertexColors
        ?'#include <color_fragment>\n{float paint;vec3 g=svGround(paint);diffuseColor.rgb=mix(diffuseColor.rgb,g,paint);}'
        :'{float paint;diffuseColor.rgb=svGround(paint);}');
  };
  mat.customProgramCacheKey=()=>'sv-ground-'+vertexColors;
  return mat;
}

// The village's meadow (her Hub V18 "Meadow preview" pieces) gets the same ground, so the hub edge has no seam.
export function dressHubMeadow(hubRoot,S,frame){
  const mat=makeGroundMaterial(S,frame,{vertexColors:false});let n=0;
  hubRoot.traverse(o=>{if(o.isMesh&&/Meadow/i.test(o.material?.name||'')){o.material=mat;n++;}});
  return n;
}

// ---------------------------------------------------------------- water
// Each kind: colour tile size (m), ripple scale and speed, how far you see into it, and foam.
export const WATER_KINDS={
  sea:  {tile:9, ripple:5.5,speed:.045,strength:.55,clearDepth:2.4,shallowA:.45,deepA:.93,foam:.42,foamOn:1,glint:.55,sky:'#cfe9ff',edge:.08},
  river:{tile:5, ripple:3.2,speed:.32, strength:.45,clearDepth:.75,shallowA:.62,deepA:.93,foam:.1,foamOn:.35,glint:.45,sky:'#d4ecff',edge:.16},
  pond: {tile:4, ripple:2.6,speed:.02, strength:.22,clearDepth:.7, shallowA:.6,deepA:.92,foam:.08,foamOn:.25,glint:.3,sky:'#d8eef7',edge:.18},
  lake: {tile:7, ripple:4.0,speed:.03, strength:.32,clearDepth:1.2,shallowA:.58,deepA:.93, foam:.18,foamOn:.6,glint:.4,sky:'#d4ecff',edge:.18}
};
// Ground heights for depth: the biome map, or her hub terrain for the village river.
export function heightTexture(kind,world){
  let w,h,src,o,size;
  if(kind==='hub'){w=HUB.nx;h=HUB.nz;src=HUB_HEIGHTS;o=new T.Vector4(HUB.x0,HUB.z0,HUB.nx-1,HUB.nz-1);}
  else{w=h=world.N;src=world.H;o=new T.Vector4(world.O,world.O,world.STEP*(world.N-1),world.STEP*(world.N-1));}
  const data=new Uint16Array(w*h);for(let i=0;i<w*h;i++)data[i]=T.DataUtils.toHalfFloat(src[i]);
  const t=new T.DataTexture(data,w,h,T.RedFormat,T.HalfFloatType);t.magFilter=t.minFilter=T.LinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;
  return {tex:t,box:o,n:new T.Vector2(w,h)};
}
const clock={t:{value:0}};
export function tickWater(time){clock.t.value=time;}

export function makeWaterMaterial(kind,S,heights,frame){
  const K=WATER_KINDS[kind];
  const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.14,metalness:0,transparent:true,depthWrite:false});
  mat.name='Water '+kind;
  const u={uTime:clock.t,uCol:{value:S.water[kind]},uNrm:{value:S.normal},uGlint:{value:S.glint},uH:{value:heights.tex},uHBox:{value:heights.box},uHN:{value:heights.n},
    uFrame:{value:new T.Vector2(frame.x,frame.z)},uSky:{value:new T.Color(K.sky)},
    uK:{value:new T.Vector4(K.tile,K.ripple,K.speed,K.strength)},uK2:{value:new T.Vector4(K.clearDepth,K.shallowA,K.deepA,K.foam)},uK3:{value:new T.Vector3(K.foamOn,K.glint,K.edge)}};
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 flow;varying vec2 vFlow;varying vec3 vWP;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vFlow=flow;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform float uTime;uniform sampler2D uCol,uNrm,uGlint,uH;uniform vec4 uHBox,uK,uK2;uniform vec2 uHN,uFrame;uniform vec3 uK3;uniform vec3 uSky;varying vec2 vFlow;varying vec3 vWP;
${NOISE}
float svGroundH(vec2 p){vec2 uv=((p-uHBox.xy)/uHBox.zw*(uHN-1.)+.5)/uHN;return texture2D(uH,uv).r;}
vec3 svRipple(sampler2D t,vec2 uv){return texture2D(t,uv).xyz*2.-1.;}
`)
      .replace('#include <map_fragment>',`
vec2 p=vWP.xz-uFrame;
float depth=vWP.y-svGroundH(p)+(svNoise(p*1.7+uTime*.3)-.5)*.05;
vec3 wcol=texture2D(uCol,p/uK.x+uTime*uK.z*.05).rgb;
// ripples: rivers run two half-offset phases along their flow (no stretching), still water drifts two layers apart
vec2 rp=p/uK.y;vec3 nt;float gl;
if(dot(vFlow,vFlow)>.01){
  vec2 d=normalize(vFlow);float ph0=fract(uTime*uK.z),ph1=fract(uTime*uK.z+.5),bw=abs(1.-2.*ph0);
  vec2 a=rp-d*ph0*1.6,b=rp-d*ph1*1.6+vec2(.5);
  nt=mix(svRipple(uNrm,a),svRipple(uNrm,b),1.-bw)+svRipple(uNrm,rp*.53-d*uTime*uK.z*.35)*.5;
  gl=mix(texture2D(uGlint,a*.8).r,texture2D(uGlint,b*.8).r,1.-bw);
}else{
  vec2 a=rp+vec2(uTime*uK.z,uTime*uK.z*.6),b=rp*.71*mat2(.8,-.6,.6,.8)-vec2(uTime*uK.z*.7,-uTime*uK.z*.4);
  nt=svRipple(uNrm,a)+svRipple(uNrm,b);
  gl=texture2D(uGlint,a*.9).r*texture2D(uGlint,b*1.1+.3).r*1.6;
}
vec3 wn=normalize(vec3(nt.x*uK.w,1.,nt.y*uK.w));
// shoreline foam from depth, broken by a slow moving noise so it laps rather than drawing a line
float shore=1.-smoothstep(0.,uK2.w,depth);
float lap=svNoise(p*1.3+vec2(uTime*.25,-uTime*.18))*.6+svNoise(p*4.+uTime*.6)*.4;
float foam=smoothstep(.35,.75,shore*(.55+.75*lap))*uK3.x;
diffuseColor.rgb=mix(wcol*1.03+vec3(.02,.03,.01),wcol,smoothstep(0.,uK2.x,depth));
diffuseColor.a=mix(uK2.y,uK2.z,smoothstep(.0,uK2.x,depth));
`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(wn,0.)).xyz);')
      .replace('#include <opaque_fragment>',`
// gentle sky reflection at grazing angles, moving glints, then foam on top
{vec3 V=normalize(cameraPosition-vWP);float fr=pow(1.-max(dot(wn,V),0.),3.);
 outgoingLight=mix(outgoingLight,uSky,fr*.45);
 outgoingLight+=vec3(1.,.98,.9)*smoothstep(.55,1.,gl)*uK3.y*(.4+.6*fr);
 outgoingLight=mix(outgoingLight,vec3(.97,.99,1.),foam*.85);
 // the very edge fades out so the bank shows through and the waterline follows the ground, not the mesh
 diffuseColor.a=max(diffuseColor.a*smoothstep(0.,uK3.z,depth),foam*.8*smoothstep(-.02,.04,depth));}
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'sv-water';
  return mat;
}
// a flow of (0,0) on every vertex: still water
export function stillFlow(geo){geo.setAttribute('flow',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));return geo;}
