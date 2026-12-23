import {createScooter} from './sunpetal-scooter.mjs?v=scooter-1';
import {createDishPop} from './reef-dish-pop.js';
import { createField } from './reef-field.js';
import { loadReefModel } from './reef-model-loader.js';
import { outdoorHearth, buildOutdoorHearth } from './outdoor-hearth.mjs';
import {createBiomeCookouts} from './biome-cookout-runtime.mjs';
import {createTwinklehoof} from './sunpetal-twinklehoof.mjs?v=1';
import {natureBlock as twinklehoofTreeBlock} from './world-nature.js';
import {buildLot,makeBuildLot,retargetBuildLot,loadBuildLot} from './reef-build-lot.js';
import { buildBoutiqueRoom } from './reef-boutique-room.js';
import * as T from './vendor/three.module.min.js';
import { makeCompactRender,compactX,compactZ } from './sunpetal-compact-map.mjs';
import { createReefRenderer } from './reef-renderer.js';
import { createPaintedCloudField } from './layered-sky.mjs?v=2';
import { createSkyControls, skyTransition, PILOT_SKY_FRAGMENT } from './sunpetal-sky-pilot.mjs?v=sky-layers-2';
import { buildOpalCottage } from './opal-cottage.js';
import { buildLuma } from './luma.js';
import { createGlimmer } from './reef-glimmer.js';
import { addReefLife } from './reef-life.js';
import { makeReefMaterials, makeUnderwaterProbe } from './reef-surfaces.js';
import { glam } from './reef-glam.js'; // [sunpetal-glam]
import { buildHomeStations, buildGlassfin, growCoastalCover, loadEnvironmentArt } from './reef-landmarks.js';
import { createAvatar } from './reef-avatar.js?v=biome-cookouts-1';
import { buildMoonlacePearl } from './reef-keepsake.js';
import { createStaticReefAssets, hasReefModel } from './reef-model-loader.js';
import { createRegionalArt } from './reef-region-art.js';
import { buildFarmIsland,buildCottageRoom } from './reef-homestead.js';
import { buildSeabed as buildPlaza } from './reef-seabed.js?v=wild-fish-4';
import { buildTownKit } from './reef-town-kit.js';
import { createCaretaker } from './story/caretaker.js?v=townie-polish-2';
import { createForestLife } from './reef-forests.js';
import { createPatrolNpc } from './story/patrol-npc.js';
import { STORY_CONFIG } from './story/story-config.js';
import { seabedFrame } from './reef-seabed-layout.js';
import { setTownSolids } from './reef-town-solids.js';
import { plazaLeft } from './reef-plaza-floor.js?v=compact-coast-1';
import { createUnderwaterEnvironment } from './underwater-environment.js?v=storybook-sky-1';
import { loadSeaLife } from './sea-life.js';
import { createFurniture } from './reef-furniture.js?v=cottage-table-food-1';
import {makeTableFoodView} from './reef-table-food.js?v=cottage-table-food-1'; // [sunpetal-shop]
import { createJuice } from './reef-juice.js';
import { createProps } from './reef-props.js';
import { OLD_LAYOUT } from './layout-switch.js';
import { HUB_SHOPS } from './hub-shops.js';
import { attachTownieSchedule, safeSpot, TOWNIE_ROLES, towniePhase } from './sunpetal-townies.mjs?v=compact-coast-1';
import { hubSolids as townieHubSolids } from './hub-world.js';
import { loadHomeInterior } from './home-interior.js';

const tau = Math.PI*2;
const material = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .82, ...options });
const glow = color => material(color, { emissive: color, emissiveIntensity: .95, roughness: .3 });
const mesh = (parent, geometry, mat, x=0,y=0,z=0) => {
  const object = new T.Mesh(geometry,mat);
  object.position.set(x,y,z);
  parent.add(object);
  return object;
};
const box = (parent, mat, x,y,z,w,h,d) => mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
const orb = (parent,mat,x,y,z,sx,sy,sz,detail=1) => {
  const object = mesh(parent,new T.IcosahedronGeometry(1,detail),mat,x,y,z);
  object.scale.set(sx,sy,sz);
  return object;
};
function rod(parent,mat,a,b,r1,r2=r1) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b);
  const delta = end.clone().sub(start);
  const shaft = mesh(parent,new T.CylinderGeometry(r2,r1,delta.length(),7),mat);
  shaft.position.copy(start).lerp(end,.5);
  shaft.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  return shaft;
}
function tube(parent,mat,points,radius,segments=20) {
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return mesh(parent,new T.TubeGeometry(path,segments,radius,7,false),mat);
}
function seeded() {
  let seed = 17513;
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

export function createReef(canvas, places) {
  const { farm, cottage, cottageLanding, jelly, shelf, moonlacePearl, station, grotto, glass, secondBed, displaySpots } = places;
  const random = seeded();
  let quality=places.quality??'high';
  const renderer = places.rendererOverride ?? createReefRenderer(canvas,{quality,simpleGraphics:places.simpleGraphics});
  const scene = new T.Scene();
  // The old Homebase island and its scenery were replaced by the Underwater Plaza. That code
  // still runs so Moonlace Reef keeps its exact random layout; what it builds for the old town
  // is dropped from the scene right away.
  const dropOldTown=from=>{
    for(const object of scene.children.slice(from))scene.remove(object);
  };
  const artFallbacks={coral:{home:[],reef:[]},kelp:{home:[],reef:[]},geodes:[],glowlogs:[],caves:[],arches:[],rocks:[]};
  const nearWater=new T.Color('#1b4a6b').lerp(new T.Color('#2b8fb8'),glam),deepWater=new T.Color('#252250').lerp(new T.Color('#4b2c86'),glam);
  scene.background=nearWater.clone();
  scene.fog=new T.Fog(nearWater,11,41);
  const skyFog=new T.Color('#f1dcbd'); // warm late-afternoon haze, like the valley in the video
  if(renderer.supportsHDR!==false) scene.environment=makeUnderwaterProbe();
  scene.environmentIntensity=.55+.15*glam;
  const materials=makeReefMaterials();
  const camera = new T.PerspectiveCamera(44,1,.2,OLD_LAYOUT?115:600); // the biome map is 800 m across: see the mountain from the village
  const focus = new T.Vector3(-7,.7,2);
  const gold = materials.gold;
  const amber = glow('#ffc078');
  const violet = material('#6853b8',{roughness:.53,metalness:.25});
  const wood = materials.wood;
  const soil = material('#483045');
  const teal = material('#34a696');
  const pink = glow('#ff80dc');
  const cyan = glow('#70edff');
  const rockMats = ['#354869','#464971','#405e74','#423a65','#315267'].map(materials.limestone);
  const skylight=new T.HemisphereLight(new T.Color('#ffe9cc').lerp(new T.Color('#fff0f2'),glam),new T.Color('#b9a25e').lerp(new T.Color('#d8bd84'),glam),.78+.2*glam);
  scene.add(skylight);
  // golden hour: a warmer, lower sun for longer soft shadows
  const sun = new T.DirectionalLight('#ffd49c',2.35);
  sun.position.set(-27,21,-13);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-28,right:28,bottom:-19,top:21,near:1,far:60});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.034;
  sun.shadow.bias=-.00025;
  sun.shadow.intensity=.72;
  scene.add(sun);
  // Storybook sky: a soft gradient dome with a warm sun glow and slow puffy clouds. Only shown above water.
  const sky=new T.Group();sky.renderOrder=-10;
  const sunDir=new T.Vector3(-.62,.2,-.76).normalize();
  const pilotControls=createSkyControls(document);
  let pilotNight=0,pilotLookUp=pilotControls.skyFraming()?1:0,paintReady=false,paintDisposed=false,lastSkyTime=null;
  const paintWeights=new T.Vector4(0,1,0,0),paintTarget=new T.Vector4();
  const paintedClouds=createPaintedCloudField(T,paintWeights,ready=>{paintReady=ready&&!paintDisposed;});
  sky.add(paintedClouds.group);
  const goldenSky=pilotColor=>new T.Color(pilotColor);
  const morningKey=goldenSky('#ffd2ac'),eveningKey=goldenSky('#ffbb91');
  const morningAmbient=goldenSky('#f5d5e9'),eveningAmbient=goldenSky('#d5b5e4');
  const morningFog=goldenSky('#ead0bc'),eveningFog=goldenSky('#cda6c0');
  const pilotColor=hex=>new T.Color(hex);
  const pilotPalette={
    cloudDay:pilotColor('#ffe9d8'),cloudNight:pilotColor('#a49ab8'),
    fogDay:pilotColor('#c5c6cd'),fogNight:pilotColor('#6f70a9'),
    moonKey:pilotColor('#b1c5ff'),ambientSky:pilotColor('#bec4ff'),ambientGround:pilotColor('#a096bb'),nightFill:pilotColor('#9293df')
  };
  const pilotClouds=new Map();
  const addPilotCloud=mat=>{if(!pilotClouds.has(mat))pilotClouds.set(mat,{color:mat.color.clone(),opacity:mat.opacity});};
  let pilotWasVisible=false;
  const pilotBase={sun:new T.Color(),sky:new T.Color(),ground:new T.Color(),fill:new T.Color(),fog:new T.Color(),background:new T.Color()};
  const skyMat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
    uniforms:{top:{value:new T.Color('#86bfe4')},mid:{value:new T.Color('#f3e4c8')},low:{value:skyFog.clone()},sunDir:{value:sunDir},sunColor:{value:new T.Color('#ffd79a')},time:{value:0},
      nightBlend:{value:0},pilotEnabled:{value:0},paintingReady:{value:0},paintWeights:{value:paintWeights},paintTime:{value:0},moonDir:{value:new T.Vector3(-.44,.245,-1).normalize()},
      dayTop:{value:pilotColor('#7c9de8')},dayMid:{value:pilotColor('#8cc1ea')},dayLow:{value:pilotColor('#e0e2cd')},
      nightTop:{value:pilotColor('#374489')},nightMid:{value:pilotColor('#6f75bf')},nightLow:{value:pilotColor('#989ccc')}},
    vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:PILOT_SKY_FRAGMENT
  });
  const dome=new T.Mesh(new T.SphereGeometry(104,32,16),skyMat);
  dome.renderOrder=-10;dome.frustumCulled=false;
  sky.add(dome);
  const cloudGroup=new T.Group();
  const cloudMat=new T.MeshBasicMaterial({color:'#ffffff',fog:false,depthWrite:false,transparent:true,opacity:.94});
  addPilotCloud(cloudMat);
  const puff=new T.SphereGeometry(1,14,10);
  const cloudCount=quality==='low'?7:13;
  for(let i=0;i<cloudCount;i++){
    const a=i/cloudCount*Math.PI*2+Math.sin(i*5.1)*.3,elev=.13+((i*37)%11)/11*.32;
    const cloud=new T.Group();
    const bumps=3+(i%3);
    for(let k=0;k<bumps;k++){
      const m=new T.Mesh(puff,cloudMat);
      const r=4.2+((i+k)%3)*1.3;
      m.scale.set(r*1.5,r*.8,r);
      m.position.set((k-(bumps-1)/2)*r*1.3,Math.sin(k*1.7+i)*r*.3,0);
      m.renderOrder=-9;m.frustumCulled=false;
      cloud.add(m);
    }
    const R=92;
    cloud.position.set(Math.cos(a)*R*Math.cos(elev),R*Math.sin(elev),Math.sin(a)*R*Math.cos(elev));
    cloud.lookAt(0,0,0);
    cloud.scale.setScalar((.85+((i*13)%7)/10)*.69);
    cloudGroup.add(cloud);
  }
  sky.add(cloudGroup);
  scene.add(sky);
  const compactRender=makeCompactRender(seabedFrame,scene,sky);
  // Swap the simple puffs for the pastel cloud model once it has loaded.
  loadReefModel('./environment/props/pastel-clouds.glb').then(({scene:src})=>{
    const box=new T.Box3().setFromObject(src),size=box.getSize(new T.Vector3()),mats=new Map();
    src.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      if(!mats.has(m))mats.set(m,new T.MeshBasicMaterial({map:null,color:new T.Color('#fffaf1'),fog:false,depthWrite:false,transparent:true,opacity:.97}));
      o.material=mats.get(m);addPilotCloud(o.material);o.castShadow=o.receiveShadow=false;o.renderOrder=-9;o.frustumCulled=false;
    });
    for(const c of [...cloudGroup.children])cloudGroup.remove(c);
    const n=quality==='low'?8:14;
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2+Math.sin(i*4.3)*.25,elev=.2+((i*29)%9)/9*.24,R=90;
      const model=src.clone(true),holder=new T.Group();
      const width=18+((i*17)%7)*3;
      model.scale.setScalar(width/Math.max(size.x,size.z,1e-6));
      model.position.set(-(box.min.x+box.max.x)/2*model.scale.x,-box.min.y*model.scale.y,-(box.min.z+box.max.z)/2*model.scale.z);
      holder.add(model);
      holder.position.set(Math.cos(a)*R*Math.cos(elev),R*Math.sin(elev),Math.sin(a)*R*Math.cos(elev));
      holder.rotation.y=-a+Math.PI/2+Math.sin(i*2.1)*.4;
      cloudGroup.add(holder);
    }
  }).catch(()=>{});
  const fill = new T.DirectionalLight(new T.Color('#c9b8ff').lerp(new T.Color('#c4b0ff'),glam),.45+.25*glam);
  fill.position.set(12,6,6);
  scene.add(fill);
  // Two looks. Storybook is the golden-hour valley. Studio is Blender's default viewport lighting: neutral white sun, even soft sky light,
  // soft shadows and colours true to the models.
  const LOOKS={
    storybook:{sky:skylight.color.clone(),ground:skylight.groundColor.clone(),skyI:skylight.intensity,sun:new T.Color('#ffd49c'),sunI:2.35,sunPos:[-27,21,-13],shadow:.72,fill:fill.color.clone(),fillI:fill.intensity,env:scene.environmentIntensity,haze:new T.Color('#f1dcbd')},
    studio:{sky:new T.Color('#ffffff'),ground:new T.Color('#cdd4c6'),skyI:1.25,sun:new T.Color('#fff8f0'),sunI:2.5,sunPos:[-24,30,-12],shadow:.5,fill:new T.Color('#ffffff'),fillI:.3,env:.8,haze:new T.Color('#dbe6ea')}
  };
  // Dusk is blended over whichever look is active (0 = as is, 1 = full dusk): the ending falls it in gently, and the evenings after it use a soft version.
  LOOKS.dusk={sky:new T.Color('#8f9be0'),ground:new T.Color('#6c5a82'),skyI:.85,sun:new T.Color('#ff9a66'),sunI:1.15,sunPos:[-36,8,-10],shadow:.55,fill:new T.Color('#8a9cff'),fillI:.4,env:.45,haze:new T.Color('#d58e9c')};
  const DUSK_SKY={top:new T.Color('#2f3b86'),mid:new T.Color('#f0a07c'),sun:new T.Color('#ff8f5e'),sunY:.05};
  const SKY_DEF={top:skyMat.uniforms.top.value.clone(),mid:skyMat.uniforms.mid.value.clone(),sun:skyMat.uniforms.sunColor.value.clone(),sunY:sunDir.y};
  let lookName='storybook',duskK=0,shadowK=-1,gameNightGlow=0;
  function applyLook(){
    const A=LOOKS[lookName]||LOOKS.storybook,D=LOOKS.dusk,k=duskK,mixN=(a,b)=>a+(b-a)*k;
    skylight.color.copy(A.sky).lerp(D.sky,k);skylight.groundColor.copy(A.ground).lerp(D.ground,k);skylight.intensity=mixN(A.skyI,D.skyI);
    sun.color.copy(A.sun).lerp(D.sun,k);sun.intensity=mixN(A.sunI,D.sunI);sun.position.set(mixN(A.sunPos[0],D.sunPos[0]),mixN(A.sunPos[1],D.sunPos[1]),mixN(A.sunPos[2],D.sunPos[2]));sun.shadow.intensity=mixN(A.shadow,D.shadow);
    fill.color.copy(A.fill).lerp(D.fill,k);fill.intensity=mixN(A.fillI,D.fillI);scene.environmentIntensity=mixN(A.env,D.env);skyFog.copy(A.haze).lerp(D.haze,k);
    skyMat.uniforms.top.value.copy(SKY_DEF.top).lerp(DUSK_SKY.top,k);skyMat.uniforms.mid.value.copy(SKY_DEF.mid).lerp(DUSK_SKY.mid,k);skyMat.uniforms.sunColor.value.copy(SKY_DEF.sun).lerp(DUSK_SKY.sun,k);
    sunDir.set(-.62,mixN(SKY_DEF.sunY,DUSK_SKY.sunY),-.76).normalize();
    if(Math.abs(k-shadowK)>.04||k===0||k===1){shadowK=k;renderer.refreshShadows?.();}
  }
  function setLook(name){lookName=LOOKS[name]?name:'storybook';applyLook();renderer.setLook?.(lookName);}
  function setDusk(k){const v=Math.max(0,Math.min(1,k));if(v===duskK)return;duskK=v;renderer.setDusk?.(v);applyLook();}
  const porchLight=new T.PointLight('#ffd1a5',15,9,2);
  porchLight.position.set(cottage.x+1.1,2.8,cottage.z+2.65);
  porchLight.visible=Boolean(places.homeVisible);
  scene.add(porchLight);
  const grottoLight=new T.PointLight('#a49cfc',11.5,7,2);
  grottoLight.position.set(grotto.x+.50,1.9,grotto.z-.25);
  scene.add(grottoLight);

  const stoneGeometry=Array.from({length:4},(_,variant)=>{
    const geometry=new T.IcosahedronGeometry(1,4);
    const positions=geometry.attributes.position;
    const colors=[];
    const light=new T.Color('#e3e8df');
    const dark=new T.Color('#667483');
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
      const breakup=1+.12*Math.sin(x*5.1+z*3.2+variant)*Math.cos(y*4.6-z*2.2)
        +.064*Math.sin(z*9.2+x*5.8+variant*1.7);
      const shelf=y+.085*Math.sin(x*4.6+variant)+.064*Math.cos(z*5.4);
      const grain=.76+.12*Math.sin(shelf*18.5+z*.9)+.065*Math.sin(shelf*35.5+x*.6);
      const tint=dark.clone().lerp(light,T.MathUtils.clamp(grain+(y*.18),0,1));
      positions.setXYZ(i,(x+.08*Math.sin(y*4.3+variant))*breakup,y*breakup,z*breakup);
      colors.push(tint.r,tint.g,tint.b);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeBoundingSphere();
    return geometry;
  });
  const stoneMats=rockMats.map(mat=>{
    const layered=mat.clone();
    layered.vertexColors=true;
    return layered;
  });
  function stone(index,x,y,z,sx,sy,sz){
    const rock=mesh(scene,stoneGeometry[index%stoneGeometry.length],stoneMats[index%stoneMats.length],x,y,z);
    rock.scale.set(sx,sy,sz);rock.visible=false;
    return rock;
  }

  const waterTime={value:0};
  if(OLD_LAYOUT)growCoastalCover(scene,waterTime); // cleared map: no coast
  const effects={value:quality==='low'?.45:1};
  const causticGLSL=`
    vec2 reefCell(vec2 p){
      vec2 n=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));
      return fract(sin(n)*43758.5453);
    }
    float reefNoise(vec2 p){
      vec2 cell=floor(p);
      vec2 fraction=fract(p);
      vec2 weight=fraction*fraction*(3.-2.*fraction);
      return mix(mix(reefCell(cell).x,reefCell(cell+vec2(1.,0.)).x,weight.x),
        mix(reefCell(cell+vec2(0.,1.)).x,reefCell(cell+vec2(1.,1.)).x,weight.x),weight.y);
    }
    float reefCaustics(vec2 q,float clock){
      q+=vec2(sin(q.y*.93+clock*.36),cos(q.x*.75-clock*.24))*.27;
      vec2 cell=floor(q);
      vec2 local=fract(q);
      float nearest=4.;
      float next=4.;
      for(int y=-1;y<=1;y++){
        for(int x=-1;x<=1;x++){
          vec2 offset=vec2(float(x),float(y));
          vec2 jitter=reefCell(cell+offset);
          vec2 center=.15+.70*jitter+.085*sin(jitter*6.283+clock*.42);
          vec2 delta=offset+center-local;
          float d=dot(delta,delta);
          next=min(next,max(nearest,d));
          nearest=min(nearest,d);
        }
      }
      float contour=1.-smoothstep(.014,.083,next-nearest);
      float causticMask=smoothstep(-.52,.72,sin(q.x*.57+sin(q.y*.47)*1.9+clock*.12));
      return contour*(.04+.96*causticMask);
    }
  `;
  function lightRipples(surface,strength,shore){
    surface.onBeforeCompile=shader=>{
      shader.uniforms.waterTime=waterTime;
      shader.uniforms.reefEffects=effects;
      shader.vertexShader='varying vec3 reefWorldPosition;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nreefWorldPosition=(modelMatrix*vec4(transformed,1.0)).xyz;'
      );
      shader.fragmentShader=`varying vec3 reefWorldPosition;
        uniform float waterTime;
        uniform float reefEffects;
        ${causticGLSL}
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 stoneUV=reefWorldPosition.xz;
        float grain=reefNoise(stoneUV*34.);
        float fleck=reefNoise(stoneUV*8.8);
        float pigment=reefNoise(stoneUV*.95+vec2(fleck*.47));
        float mineral=reefNoise(stoneUV*3.1+vec2(-4.2,1.7));
        vec3 stain=mix(vec3(.45,.51,.74),vec3(1.10,1.09,1.03),smoothstep(.17,.84,pigment));
        float vein=pow(.5+.5*sin(stoneUV.x*5.4+stoneUV.y*4.3+(mineral+.65*pigment)*6.),9.);
        diffuseColor.rgb*=stain*(.71+.31*mineral+.22*fleck+.11*grain);
        diffuseColor.rgb+=vec3(.057,.038,.039)*vein*(.36+.64*pigment);
        diffuseColor.rgb+=vec3(.048,.041,.038)*smoothstep(.64,.94,grain)*mineral;
        float sediment=pow(smoothstep(.30,.86,reefNoise(stoneUV*1.92+vec2(mineral*.61))),2.);
        diffuseColor.rgb*=mix(vec3(.86,.85,.97),vec3(1.15,1.08,1.03),sediment);
        ${shore ? `
          vec2 cliffCenter=vec2(${shore.x.toFixed(2)},${shore.z.toFixed(2)});
          float cliffEdge=length((stoneUV-cliffCenter)/vec2(${shore.rx.toFixed(2)},${shore.rz.toFixed(2)}));
          float algae=smoothstep(.78,.99,cliffEdge+pigment*.14)*smoothstep(.25,.74,mineral);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.16,.18)*(mineral+.46),algae*.72);
        ` : ''}
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor*(.79+.23*mineral+.14*grain),.25,1.);
      `).replace('#include <opaque_fragment>',`
        if(reefEffects>.7){
          float reefLight=reefCaustics(reefWorldPosition.xz*1.62,waterTime);
          outgoingLight+=vec3(.08,.26,.33)*reefLight*${strength.toFixed(2)};
        }
        #include <opaque_fragment>
      `);
    };
    surface.customProgramCacheKey=()=>`reef-light-ripples-${strength}-${shore?.x??0}`;
    return surface;
  }

  const sea = new T.ShaderMaterial({
    uniforms: { time: waterTime, reefEffects:effects },
    vertexShader: `varying vec3 p; varying float depth;
      void main(){
        p=position;
        vec4 view=modelViewMatrix*vec4(position,1.);
        depth=-view.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `uniform float time; uniform float reefEffects; varying vec3 p; varying float depth;
      ${causticGLSL}
      void main(){
        vec2 q=vec2(p.x,-p.y);
        vec2 distortion=vec2(reefNoise(q*.34+vec2(.0,time*.12)),reefNoise(q*.31+vec2(time*.09,4.2)));
        float caustic=reefEffects>.7?reefCaustics(q*1.19+distortion*.83,time):
          .12*pow(.5+.5*sin(q.x*1.8+q.y*.93+distortion.x*7.+time*.31),6.);
        float cloud=reefNoise(q*.18)+.19*reefNoise(q*.43+vec2(time*.05,0.));
        float purple=smoothstep(2.,20.,q.x);
        vec3 col=mix(vec3(.006,.017,.066),vec3(.019,.135,.18),cloud);
        col=mix(col,mix(vec3(.015,.011,.049),vec3(.040,.066,.165),cloud),purple*.82);
        float channelZ=1.5+sin((q.x+1.)*.27)*1.9;
        float channelDistance=(q.y-channelZ)*.33;
        float channel=exp(-channelDistance*channelDistance);
        float reach=smoothstep(-10.,-4.,q.x)*(1.-smoothstep(11.,19.,q.x));
        col+=vec3(.010,.070,.082)*channel*reach;
        float visibility=1.-smoothstep(18.,48.,depth);
        float layers=reefNoise(q*.52+vec2(time*.06,0.));
        col+=vec3(.022,.092,.121)*caustic*visibility*(.25+.48*layers+.22*channel*reach);
        float shelves=min(abs(length((q-vec2(-12.,1.))/vec2(8.5,7.2))-1.),
          abs(length((q-vec2(13.,-2.))/vec2(7.3,6.))-1.));
        shelves=min(shelves,abs(length((q-vec2(${places.farmIsland.x.toFixed(2)},${places.farmIsland.z.toFixed(2)}))/vec2(13.7,13.7))-1.));
        col*=mix(.56,1.,smoothstep(.02,.47,shelves));
        col=mix(vec3(.018,.065,.121),col,.28+.72*visibility);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const seabed = mesh(scene,new T.PlaneGeometry(240,240),sea,0,-4.8,0);
  seabed.rotation.x=-Math.PI/2;

  const lightShaftMaterial=new T.ShaderMaterial({
    uniforms:{time:waterTime},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform float time; varying vec2 vUv;
      void main(){
        float height=vUv.y;
        float angle=(1.-height)*.16;
        float x=vUv.x+angle;
        float drift=sin(time*.19+height*4.)*.006;
        float shimmer=pow(.5+.5*sin((x+drift)*87.),6.);
        float broad=pow(.5+.5*sin((x+drift*.53)*43.+1.7),3.);
        float bounds=smoothstep(.10,.32,vUv.x)*(1.-smoothstep(.68,.91,vUv.x));
        float fade=smoothstep(.07,.67,height)*(1.-smoothstep(.93,1.,height));
        gl_FragColor=vec4(.10,.54,.88,(shimmer*.25+broad*.15)*bounds*fade);
      }`
  });
  const shafts=mesh(scene,new T.PlaneGeometry(79,24),lightShaftMaterial,0,7.5,-14.5);

  // Keep the existing walkable footprint and build the ledge down into the seabed.
  function island(x,z,rx,rz,palette,phase){
    const radialSteps=96;
    const profiles=[
      { altitude:0, radius:1, tint:'#cfb0a7' },
      { altitude:-.16, radius:1.015, tint:'#a58a9f' },
      { altitude:-.44, radius:.973, tint:'#83738f' },
      { altitude:-.65, radius:1.003, tint:'#67718e' },
      { altitude:-.86, radius:1.028, tint:'#4b587b' },
      { altitude:-1.16, radius:.981, tint:'#5c6e8c' },
      { altitude:-1.44, radius:1.015, tint:'#404f73' },
      { altitude:-1.87, radius:.956, tint:'#3e5275' },
      { altitude:-2.24, radius:.982, tint:'#304461' },
      { altitude:-2.76, radius:.918, tint:'#233956' },
      { altitude:-3.67, radius:.897, tint:'#122e52' }
    ];
    const positions=[],colors=[],indices=[];
    const rim=[];
    for(let row=0;row<profiles.length;row++){
      const {altitude,radius,tint}=profiles[row];
      const color=new T.Color(tint);
      for(let i=0;i<=radialSteps;i++){
        const angle=i/radialSteps*tau;
        const scallop=1+.042*Math.sin(angle*5+phase)+.024*Math.cos(angle*11-phase);
        const carving=.015*Math.sin(angle*19+row*.56)+.013*Math.cos(angle*23-row*.43);
        const variation=1+.075*Math.sin(angle*9+phase)+.036*Math.cos(angle*29+row);
        const px=Math.cos(angle)*rx*(scallop*radius+carving);
        const pz=Math.sin(angle)*rz*(scallop*radius+carving);
        const py=altitude+Math.sin(angle*7+row*.47)*Math.min(.21,row*.038);
        positions.push(px,py,pz);
        colors.push(color.r*variation,color.g*variation,color.b*variation);
        if(row===0&&i<radialSteps) rim.push(new T.Vector2(px,-pz));
        if(row+1<profiles.length&&i<radialSteps){
          const k=row*(radialSteps+1)+i;
          indices.push(k,k+1,k+radialSteps+1,k+1,k+radialSteps+2,k+radialSteps+1);
        }
      }
    }
    const edge=new T.BufferGeometry();
    edge.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    edge.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    edge.setIndex(indices);
    edge.computeVertexNormals();
    const normals=edge.attributes.normal;
    const firstNormal=new T.Vector3(),lastNormal=new T.Vector3();
    for(let row=0;row<profiles.length;row++){
      const first=row*(radialSteps+1),last=first+radialSteps;
      firstNormal.fromBufferAttribute(normals,first).add(lastNormal.fromBufferAttribute(normals,last)).normalize();
      normals.setXYZ(first,firstNormal.x,firstNormal.y,firstNormal.z);
      normals.setXYZ(last,firstNormal.x,firstNormal.y,firstNormal.z);
    }
    const rimMaterial=material(x<0?'#dfc7f3':'#afa7e7',{vertexColors:true,roughness:.77,metalness:.08});
    mesh(scene,edge,rimMaterial,x,0,z).receiveShadow=true;
    const shelfMaterial=materials.limestone(palette);
    shelfMaterial.roughness=x<0?.90:.77;
    shelfMaterial.normalScale.setScalar(x<0?.71:.92);
    const surface=mesh(scene,new T.ShapeGeometry(new T.Shape(rim)),lightRipples(shelfMaterial,x<0?.23:.28,{x,z,rx,rz}),x,.004,z);
    surface.rotation.x=-Math.PI/2;
    surface.receiveShadow=true;
    // Preserve the random sequence used by the other scene assets.
    for(let i=0;i<288;i++) random();
  }
  const oldIsland=scene.children.length;
  island(-12,1,8.5,7.2,'#b38c8d',.24);
  dropOldTown(oldIsland);
  island(13,-2,7.3,6.0,'#3b3e65',1.16);

  const tileMats=['#d4b296','#e0b7b0','#ccaaa5','#e3bda1','#c3a3b7'].map(c=>lightRipples(materials.limestone(c),.32));
  const mortar=material('#59475c',{roughness:1});
  const oldPaving=scene.children.length;
  const paving = new T.Group();
  scene.add(paving);
  const landing = new T.Group();
  landing.name='Cottage approach landing';
  landing.position.set(cottageLanding.x,0,cottageLanding.z);
  paving.add(landing);
  const stoneRandom = seeded();
  for(let row=0;row<17;row++){
    const center=-12.8+Math.sin(row*.36)*.43;
    const section=row>=4&&row<=6?landing:paving;
    const widths=[.58+stoneRandom()*.32,.68+stoneRandom()*.24,.59+stoneRandom()*.33];
    let left=center-widths.reduce((sum,width)=>sum+width,0)/2;
    for(let column=0;column<widths.length;column++){
      const width=widths[column], depth=.43+stoneRandom()*.04;
      const cut=.07+stoneRandom()*.08;
      const stone=new T.Shape();
      stone.moveTo(-width/2+cut,-depth/2);
      stone.lineTo(width/2-cut*.7,-depth/2);
      stone.lineTo(width/2,-depth/2+cut*.7);
      stone.lineTo(width/2-.026,depth/2-cut);
      stone.lineTo(width/2-cut,depth/2);
      stone.lineTo(-width/2+cut*.6,depth/2-.018);
      stone.lineTo(-width/2,depth/2-cut);
      stone.lineTo(-width/2+.022,-depth/2+cut);
      stone.closePath();
      const geometry=new T.ExtrudeGeometry(stone,{depth:.05,bevelEnabled:true,bevelSize:.019,bevelThickness:.014,bevelSegments:1});
      const tile=mesh(section,geometry,[tileMats[(row*2+column)%5],mortar],
        left+width/2-section.position.x,.025,-1+row*.48-section.position.z);
      tile.rotation.set(-Math.PI/2,0,(stoneRandom()-.5)*.14);
      tile.receiveShadow=true;
      left+=width+.048;
    }
  }
  const mosaicStone=materials.nacre('#e4beb4');
  const mosaicInlay=materials.nacre('#9d718d');
  const mosaicCenter=new T.Vector3(-10.58,.009,1.61);
  const floorSeal=mesh(scene,new T.CircleGeometry(1.11,48),mosaicStone,...mosaicCenter.toArray());
  floorSeal.rotation.x=-Math.PI/2;
  floorSeal.receiveShadow=true;
  for(const radius of [.96,1.055]){
    const border=mesh(scene,new T.RingGeometry(radius,radius+.018,64),mosaicInlay,mosaicCenter.x,.013,mosaicCenter.z);
    border.rotation.x=-Math.PI/2;
    border.receiveShadow=true;
  }
  for(let i=0;i<6;i++){
    const heading=i*tau/6;
    const arc=Array.from({length:16},(_,step)=>{
      const t=step/15;
      const angle=heading+Math.sin(t*Math.PI)*.36;
      const radius=.10+t*.74;
      return [mosaicCenter.x+Math.cos(angle)*radius,.015,mosaicCenter.z+Math.sin(angle)*radius];
    });
    tube(scene,mosaicInlay,arc,.012,18).receiveShadow=true;
  }
  dropOldTown(oldPaving);

  const haloSize=64;
  const haloPixels=new Uint8Array(haloSize*haloSize*4);
  for(let y=0;y<haloSize;y++){
    for(let x=0;x<haloSize;x++){
      const radius=Math.hypot((2*x+1)/haloSize-1,(2*y+1)/haloSize-1);
      const index=(y*haloSize+x)*4;
      haloPixels.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-radius),2.8))],index);
    }
  }
  const haloTexture=new T.DataTexture(haloPixels,haloSize,haloSize);
  haloTexture.magFilter=T.LinearFilter;
  haloTexture.minFilter=T.LinearFilter;
  haloTexture.needsUpdate=true;
  const haloMaterials = {
    amber: new T.SpriteMaterial({map:haloTexture,color:'#ff8c39',opacity:.48,blending:T.AdditiveBlending,depthWrite:false}),
    violet: new T.SpriteMaterial({map:haloTexture,color:'#b25aff',opacity:.52,blending:T.AdditiveBlending,depthWrite:false}),
    cyan: new T.SpriteMaterial({map:haloTexture,color:'#37cfee',opacity:.43,blending:T.AdditiveBlending,depthWrite:false})
  };
  function halo(parent,x,y,z,size,mat){
    const sprite=new T.Sprite(mat);
    sprite.position.set(x,y,z);
    sprite.scale.setScalar(size);
    parent.add(sprite);
  }

  function lamp(parent,x,y,z,lightMaterial=amber) {
    rod(parent,gold,[x,y,z],[x,y+.77,z],.07,.036);
    orb(parent,lightMaterial,x,y+.82,z,.15,.23,.15,1);
    const haloMat=lightMaterial===amber?haloMaterials.amber:lightMaterial===cyan?haloMaterials.cyan:haloMaterials.violet;
    halo(parent,x,y+.84,z+.19,1.48,haloMat);
    const frame=mesh(parent,new T.TorusGeometry(.155,.023,6,10),gold,x,y+.8,z);
    frame.rotation.x=Math.PI/2;
    orb(parent,gold,x,y+1.06,z,.11,.065,.11,0);
  }

  const home = buildOpalCottage();
  home.position.set(cottage.x,.13,cottage.z);
  home.visible=places.homeVisible;
  scene.add(home);

  function gardenOutline(width,depth,curve){
    const w=width*.5,d=depth*.5;
    const shape=new T.Shape();
    shape.moveTo(-w+curve,-d);
    shape.lineTo(w-curve,-d);
    shape.quadraticCurveTo(w,-d,w,-d+curve);
    shape.lineTo(w,d-curve);
    shape.quadraticCurveTo(w,d,w-curve,d);
    shape.lineTo(-w+curve,d);
    shape.quadraticCurveTo(-w,d,-w,d-curve);
    shape.lineTo(-w,-d+curve);
    shape.quadraticCurveTo(-w,-d,-w+curve,-d);
    shape.closePath();
    return shape;
  }
  const bedOuter=gardenOutline(2.88,1.82,.25);
  const bedInner=gardenOutline(2.54,1.48,.20);
  bedOuter.holes.push(new T.Path(bedInner.getPoints(8).reverse()));
  const planterGeometry=new T.ExtrudeGeometry(bedOuter,{
    depth:.23,bevelEnabled:true,bevelThickness:.035,bevelSize:.036,bevelSegments:2,curveSegments:9
  });
  const compostGeometry=new T.ShapeGeometry(bedInner);
  const planterStone=lightRipples(materials.nacre('#b591b7'),.18);
  const compost=lightRipples(soil,.045);
  // [sunpetal-sand] soft pink sand plots with raised rows, in place of the hard stone planters
  const sandMound=new T.ExtrudeGeometry(gardenOutline(3.0,2.0,.7),{
    depth:.07,bevelEnabled:true,bevelThickness:.085,bevelSize:.15,bevelSegments:6,curveSegments:14
  });
  const sandMaterial=new T.MeshStandardMaterial({color:'#e9a9bf',roughness:.97,metalness:0,emissive:'#ff8fb8',emissiveIntensity:.05});
  const furrowMaterial=new T.MeshStandardMaterial({color:'#cf7f9e',roughness:.98});
  const furrowGeometry=new T.CapsuleGeometry(.05,2.1,4,8);
  function bed(x,z,parent=scene) {
    const bed=new T.Group();
    bed.position.set(x,0,z);
    parent.add(bed);
    const mound=mesh(bed,sandMound,sandMaterial,0,.07,0);
    mound.rotation.x=-Math.PI/2;
    mound.receiveShadow=true;
    for(const row of [-.75,-.02,.71]){
      const furrow=mesh(bed,furrowGeometry,furrowMaterial,0,.236,row);
      furrow.rotation.z=Math.PI/2;
      furrow.receiveShadow=true;
    }
    for(let i=0;i<9;i++){
      orb(bed,tileMats[i%5],(random()-.5)*2.5,.236,(random()-.5)*1.5,.03,.016,.02,0);
    }
    return bed;
  }
  const beds=[bed(farm.x,farm.z),bed(secondBed.x,secondBed.z)];
  for(const spot of beds)spot.position.y=places.floorAt(spot.position.x,spot.position.z);
  const stationFrom=scene.children.length;
  box(scene,wood,station.x,.43,station.z,1.32,.78,.76);
  box(scene,materials.nacre('#d7a3cf'),station.x,.88,station.z,1.52,.13,.91);
  rod(scene,gold,[station.x-.64,.12,station.z+.4],[station.x+.64,.12,station.z+.4],.025);
  for(const offset of [-.36,0,.36]){
    const drawer=box(scene,materials.decking('#955f7e'),station.x+offset,.48,station.z+.386,.31,.25,.036);
    drawer.receiveShadow=true;
    orb(scene,gold,station.x+offset,.48,station.z+.425,.037,.033,.022,1);
  }
  orb(scene,cyan,station.x-.32,.99,station.z,.12,.11,.12,1);
  for(const part of scene.children.slice(stationFrom)){
    part.position.y+=places.floorAt(station.x,station.z);
    part.visible=places.homeVisible;
  }
  const {region:homeStations,wardrobe,kitchen}=buildHomeStations(scene,places,materials);
  for(const [x,z] of [[9,-.1],[15.8,-.6]]) lamp(scene,x,.05,z,cyan);

  // Pearl-pink flower beds and shell lanterns echo the illustrated homebase.
  const oldDetails=scene.children.length;
  const sunpetalDetails = new T.Group();
  sunpetalDetails.name = 'Sunpetal flower gardens and shells';
  scene.add(sunpetalDetails);
  const petalMats = ['#ec97d5','#edb0ff','#ffb4a9','#a57bdf'].map(c=>new T.MeshPhysicalMaterial({
    color:c,emissive:c,emissiveIntensity:.23,metalness:.08,roughness:.36,clearcoat:.65
  }));
  const pearl = new T.MeshPhysicalMaterial({color:'#fff0d1',emissive:'#ffb56f',emissiveIntensity:.38,roughness:.17,metalness:.12,clearcoat:1});
  // Petals, centers, and stems are batched per region and material. The lush
  // flower beds stay affordable on low-power WebGL devices.
  const blossomInstances=new Map();
  const petalGeometry=new T.IcosahedronGeometry(1,1);
  const stemGeometry=new T.CylinderGeometry(1,1,1,6);
  const flowerDummy=new T.Object3D();
  function addBlossomInstance(parent,part,hue,mat,geometry,x,y,z,sx,sy,sz,ry=0,rz=0){
    const key=parent.name+':'+part+':'+hue;
    if(!blossomInstances.has(key)) blossomInstances.set(key,{parent,mat,geometry,matrices:[]});
    flowerDummy.position.set(x,y,z);
    flowerDummy.rotation.set(0,ry,rz);
    flowerDummy.scale.set(sx,sy,sz);
    flowerDummy.updateMatrix();
    blossomInstances.get(key).matrices.push(flowerDummy.matrix.clone());
  }
  function blossom(parent,x,z,size,hue,stemHeight=.34){
    addBlossomInstance(parent,'stem',0,teal,stemGeometry,x,.06+stemHeight/2,z,.033,.04+stemHeight,.033);
    const flowerY=.12+stemHeight;
    for(let a=0;a<6;a++){
      const angle=a*tau/6;
      addBlossomInstance(parent,'petal',hue%petalMats.length,petalMats[hue%petalMats.length],
        petalGeometry,x+Math.cos(angle)*size*.57,flowerY,z+Math.sin(angle)*size*.57,
        size*.56,size*.18,size*.33,-angle,Math.cos(angle)*.25);
    }
    addBlossomInstance(parent,'pearl',0,pearl,petalGeometry,x,flowerY+.045,z,size*.21,size*.17,size*.21);
  }
  for(const [x,z,n,hue] of [
    [-17.95,-.95,3,0],[-10.6,7.7,3,2],[-7.4,4.8,3,3]
  ]){
    for(let i=0;i<n;i++){
      const angle=i*2.39996, radius=.16+.14*Math.sqrt(i);
      blossom(sunpetalDetails,x+Math.cos(angle)*radius,z+Math.sin(angle)*radius,
        .20+(i%3)*.035,hue+i,.20+(i%2)*.1);
    }
  }
  function shellLantern(parent,x,z,height=1){
    const shell = new T.Group();parent.add(shell);shell.position.set(x,.04,z);shell.scale.setScalar(height);
    rod(shell,gold,[0,0,0],[0,.56,0],.085,.058);
    orb(shell,gold,0,.12,0,.18,.075,.18,1);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      const p=orb(shell,petalMats[(i+1)%4],Math.cos(a)*.22,.69,Math.sin(a)*.22,.24,.10,.32,1);
      p.rotation.y=a;
      p.rotation.z=Math.sin(a)*.18;
    }
    orb(shell,pearl,0,.73,0,.21,.23,.21,2);
    halo(shell,0,.73,.08,1.8,haloMaterials.amber);
    orb(shell,gold,0,.99,0,.09,.035,.09,0);
  }
  shellLantern(sunpetalDetails,-7.95,3.4,1);

  // The front-view concept wraps the farm in a curved, lantern-lit waterfront.
  const terrace=new T.Group();
  scene.add(terrace);
  terrace.position.set(-8.8,0,6.15);
  terrace.rotation.y=-.37;
  const decking=['#945f6a','#b78383','#87565f','#aa7777'].map(materials.decking);
  const timber=materials.decking('#493252');
  const outline=new T.Shape();
  outline.absellipse(0,0,3.35,1.72,0,tau);
  const deckBase=mesh(terrace,new T.ExtrudeGeometry(outline,{depth:.19,bevelEnabled:true,bevelThickness:.055,bevelSize:.06,bevelSegments:2,curveSegments:24}),timber,0,-.26,0);
  deckBase.rotation.x=-Math.PI/2;
  for(let row=-7;row<=7;row++){
    const z=row*.216;
    const span=3.27*Math.sqrt(1-Math.pow((Math.abs(z)+.105)/1.68,2));
    const join=Math.sin(row*2.8)*.42;
    box(terrace,decking[(row+8)%4],(join-span)*.5,-.026,z,span+join-.025,.08,.198);
    box(terrace,decking[(row+9)%4],(join+span)*.5,-.026,z,span-join-.025,.08,.198);
  }
  for(const [x,z] of [[-2.38,0],[2.38,0],[-1.4,1.08],[1.4,1.08]]){
    rod(terrace,timber,[x,-2.75,z],[x,-.16,z],.15,.19);
    mesh(terrace,new T.CylinderGeometry(.21,.21,.08,10),gold,x,-.36,z);
  }
  const railArc=[];
  for(let i=0;i<=12;i++){
    const angle=.13+i*.189;
    const x=Math.cos(angle)*3.17,z=Math.sin(angle)*1.57;
    railArc.push([x,.58,z]);
    if(i%2===0){
      rod(terrace,gold,[x,.01,z],[x,.6,z],.033,.046);
      orb(terrace,gold,x,.62,z,.075,.056,.075,1);
    }
  }
  tube(terrace,gold,railArc,.045,34);
  lamp(terrace,2.97,0,.29,amber);
  lamp(terrace,-2.05,0,1.12,amber);

  const terracePool=new T.Group();
  terracePool.position.set(-7.4,-.02,1.5);
  scene.add(terracePool);
  const poolStone=materials.nacre('#9787b1');
  poolStone.roughness=.52;
  const poolWater=material('#36bed3',{emissive:'#1a657d',emissiveIntensity:.8,roughness:.32,metalness:.17});
  mesh(terracePool,new T.CylinderGeometry(1.19,1.27,.27,18),poolStone,0,.10,0);
  const waterSurface=mesh(terracePool,new T.CircleGeometry(1.08,36),poolWater,0,.243,0);
  waterSurface.rotation.x=-Math.PI/2;
  for(let i=0;i<18;i++){
    const angle=i*tau/18;
    const coping=box(terracePool,tileMats[i%5],Math.cos(angle)*1.15,.264,Math.sin(angle)*1.15,.16,.125,.36);
    coping.rotation.y=-angle;
  }
  const poolRipples=Array.from({length:3},()=>{
    const ripple=mesh(terracePool,new T.TorusGeometry(1,.013,6,40),cyan,0,.252,0);
    ripple.rotation.x=Math.PI/2;
    return ripple;
  });
  halo(terracePool,0,.36,.16,2.9,haloMaterials.cyan);

  const crafted=new T.Group();
  crafted.position.set(-10.75,0,3.10);scene.add(crafted);
  lamp(crafted,0,0,0,pink);
  dropOldTown(oldDetails);

  const floraMats=['#ac3e91','#df5fb8','#9246b7','#469ce3','#40bda8','#cb775f'].map(c=>material(c,{flatShading:true}));
  const coralMaterial=materials.coral;
  const coralPalettes=[
    ['#6b275f','#eb73b7'],['#8d305f','#ffa196'],['#553098','#c990ee'],
    ['#214b8b','#4cd1e3'],['#1f6567','#71ddab'],['#8e404d','#f1ae85']
  ];
  function coral(x,y,z,scale,index,visible) {
    const stalkTop=1.05+random()*.45;
    const ends=Array.from({length:5},(_,branch)=>{
      const angle=branch/5*tau+.4+index*.39;
      return [Math.cos(angle)*(.41+random()*.42),.68+branch*.109+random()*.49,Math.sin(angle)*(.37+random()*.36)];
    });
    if(!visible)return;
    const vertices=[],colors=[],indices=[],uvs=[];
    const palette=coralPalettes[index%coralPalettes.length];
    const base=new T.Color(palette[0]),tip=new T.Color(palette[1]),color=new T.Color();
    function limb(points,baseWidth,tipWidth,offset){
      const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
      const sides=8, rings=10;
      const frames=curve.computeFrenetFrames(rings,false);
      const start=vertices.length/3;
      for(let step=0;step<=rings;step++){
        const t=step/rings;
        const center=curve.getPointAt(t);
        const width=(baseWidth+(tipWidth-baseWidth)*t)*Math.sqrt(Math.max(.005,1-t**10));
        for(let side=0;side<=sides;side++){
          const angle=side/sides*tau;
          const point=center.clone().addScaledVector(frames.normals[step],Math.cos(angle)*width)
            .addScaledVector(frames.binormals[step],Math.sin(angle)*width);
          vertices.push(point.x,point.y,point.z);
          uvs.push(side/sides,t*2);
          color.copy(base).lerp(tip,Math.min(1,offset+t*.68));
          color.multiplyScalar(.91+Math.cos(angle*2+offset)*.09);
          colors.push(color.r,color.g,color.b);
          if(step<rings&&side<sides){
            const i=start+step*(sides+1)+side;
            indices.push(i,i+1,i+sides+1,i+1,i+sides+2,i+sides+1);
          }
        }
      }
    }

    limb([[0,-.06,0],[.05,.40,.02],[-.07,.77,0],[-.14,stalkTop,.08]],.126,.032,0);
    for(let branch=0;branch<5;branch++){
      const y0=.20+branch*.109;
      const end=ends[branch];
      const middle=[end[0]*.66,end[1]-.24,end[2]*.64];
      limb([[0,y0,0],[middle[0]*.56,y0+.15,middle[2]*.48],middle,end],.081,.024,.16);
      limb([middle,[middle[0]+.035,middle[1]+.12,middle[2]-.09],
        [end[0]+.12,end[1]-.04,end[2]-.21]],.043,.016,.32);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const colony=mesh(scene,geometry,coralMaterial,x,y,z);
    colony.scale.setScalar(scale);
    return colony;
  }
  const homeCoral=[7,13,25,31,37];
  for(let i=0;i<42;i++){
    const a=i*.77;
    const right=i%2===0;
    const x=(right?13:-12)+Math.cos(a)*(right?6.4:7.3);
    const z=(right?-2:1)+Math.sin(a)*(right?5.1:6.3);
    const scale=.55+random()*.9;
    const object=coral(x,.06,z,scale,i,right||homeCoral.includes(i));
    if(object&&i%6<2){
      const size=scale*3.15;
      artFallbacks.coral[right?'reef':'home'].push({object,position:[x,.019,z],yaw:a,scale:[size,size,size]});
    }
  }

  // The Moonlace shelf has its own illuminated shell-stone path and distinct
  // blue-lilac blooms; this keeps the two destinations readable at a glance.
  const moonlaceDetails = new T.Group();
  moonlaceDetails.name = 'Moonlace pearl path and reef gardens';
  scene.add(moonlaceDetails);
  const opalTiles = ['#b0a1d3','#8bc6d1','#a98cb5','#a4d9ce'].map(color=>
    lightRipples(materials.nacre(color),.66));
  const shellPath=new T.CatmullRomCurve3([
    new T.Vector3(8.35,.075,1.05),new T.Vector3(10.4,.075,.15),
    new T.Vector3(12.55,.075,-1.65),new T.Vector3(14.5,.075,-3.3),
    new T.Vector3(16.25,.075,-4.92)
  ]);
  for(let i=0;i<29;i++){
    const point=shellPath.getPoint(i/28);
    const tangent=shellPath.getTangent(i/28);
    const across=new T.Vector3(-tangent.z,0,tangent.x);
    for(const side of [-1,0,1]){
      const offset=across.clone().multiplyScalar(side*.47);
      const tile=mesh(moonlaceDetails,new T.CylinderGeometry(.27,.296,.061,8),
        opalTiles[(i+side+32)%4],point.x+offset.x,.06+(.008*(i%3)),point.z+offset.z);
      tile.rotation.y=(i*.23+side*.17);
      tile.receiveShadow=true;
    }
    if(i%4===0){
      orb(moonlaceDetails,cyan,point.x+.78*across.x,.17,point.z+.78*across.z,.06,.11,.06,0);
    }
  }
  const reefBlooms=[
    [8.4,2.35,5,1],[10.05,3.1,4,2],[12.2,2.3,5,3],
    [15.3,2.2,4,0],[18.4,-.7,5,1],[18.8,-3.0,5,0],
    [16.6,-6.1,4,3],[12.1,-5.9,4,2],[8.1,-4.55,4,1]
  ];
  for(const [x,z,quantity,hue] of reefBlooms){
    for(let i=0;i<quantity;i++){
      const angle=i*2.39996, radius=.17+.22*Math.sqrt(i);
      blossom(moonlaceDetails,x+Math.cos(angle)*radius,z+Math.sin(angle)*radius,
        .24+(i%3)*.055,hue+i,.25+(i%3)*.12);
    }
  }
  shellLantern(moonlaceDetails,9.3,2.65,1.04);
  shellLantern(moonlaceDetails,17.65,-.65,.95);
  shellLantern(moonlaceDetails,15.35,-5.55,.83);
  const tidePearls=new T.Group();tidePearls.name='Moonlace opal clusters';scene.add(tidePearls);
  for(const [x,z] of [[11,-5.9],[18.8,-4.5],[17.9,2.35],[8.6,-2.9]]){
    const cluster=new T.Group();
    tidePearls.add(cluster);
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      const crystal=orb(cluster,i%2?cyan:petalMats[i%4],
        x+Math.cos(a)*.23,.24+i*.13,z+Math.sin(a)*.23,
        .13,.32+i*.055,.11,0);
      crystal.rotation.z=.2*Math.sin(a);
    }
    artFallbacks.geodes.push({object:cluster,position:[x,.02,z],yaw:x*.47,scale:[1.38,1.72,1.43]});
  }

  for(const entry of blossomInstances.values()){
    const batch=new T.InstancedMesh(entry.geometry,entry.mat,entry.matrices.length);
    for(let i=0;i<entry.matrices.length;i++) batch.setMatrixAt(i,entry.matrices[i]);
    batch.instanceMatrix.needsUpdate=true;
    batch.computeBoundingSphere();
    entry.parent.add(batch);
  }

  const fanBranchGeometry=new T.CylinderGeometry(.63,1,1,6);
  const fanBranchMaterial=material('#ffffff',{roughness:.84});
  const fanAxis=new T.Vector3(0,1,0);
  const fanPart=new T.Object3D();
  function seaFan(x,y,z,scale,heading,baseColor,tipColor){
    const group=new T.Group();
    scene.add(group);
    group.position.set(x,y,z);
    group.rotation.y=heading;
    group.scale.setScalar(scale);
    const branches=[];
    const trunk=new T.Vector3(0,.44,0);
    branches.push({start:new T.Vector3(0,0,0),end:trunk,width:.086,tint:0});
    for(let i=-4;i<=4;i++){
      const reach=i/4;
      const middle=new T.Vector3(reach*.54,1.05-Math.abs(reach)*.22,Math.sin(i)*.12);
      const end=new T.Vector3(reach*1.03,1.84-Math.abs(reach)*.52,Math.sin(i*.8)*.19);
      branches.push({start:trunk,end:middle,width:.045,tint:.33});
      branches.push({start:middle,end,width:.026,tint:.68});
      for(const side of [-1,1]){
        const fork=middle.clone().lerp(end,.46);
        const tip=end.clone().add(new T.Vector3(side*.13,-.20,side*.06));
        branches.push({start:fork,end:tip,width:.014,tint:1});
      }
    }
    const fan=new T.InstancedMesh(fanBranchGeometry,fanBranchMaterial,branches.length);
    const base=new T.Color(baseColor), tip=new T.Color(tipColor);
    const delta=new T.Vector3();
    for(let i=0;i<branches.length;i++){
      const {start,end,width,tint}=branches[i];
      delta.subVectors(end,start);
      fanPart.position.copy(start).lerp(end,.5);
      fanPart.scale.set(width,delta.length()+.009,width);
      fanPart.quaternion.setFromUnitVectors(fanAxis,delta.normalize());
      fanPart.updateMatrix();
      fan.setMatrixAt(i,fanPart.matrix);
      fan.setColorAt(i,base.clone().lerp(tip,tint));
    }
    fan.computeBoundingSphere();
    group.add(fan);
  }
  seaFan(15.1,.04,-5.75,1.28,.32,'#6e2882','#e895ff');
  seaFan(18.35,.02,-4.5,1.33,-.44,'#a72c80','#ff91ce');
  seaFan(11.1,.04,2.05,.85,-.18,'#3568a4','#67e5ec');

  const anemoneBase=material('#80537e',{roughness:.89});
  const anemoneTips=[pink,cyan,glow('#ffae81')];
  for(const [x,z,color] of [[10.72,-3.62,1],[16.25,-3.3,0],[17.08,1.48,2]]){
    const colony=new T.Group();
    scene.add(colony);
    orb(colony,anemoneBase,x,.105,z,.40,.16,.34,1);
    for(let i=0;i<8;i++){
      const angle=i/8*tau;
      const dx=Math.cos(angle),dz=Math.sin(angle);
      const height=.35+.065*Math.sin(i*2.1);
      tube(colony,anemoneBase,[[x+dx*.11,.16,z+dz*.11],[x+dx*.22,height*.82,z+dz*.22],[x+dx*.33,height,z+dz*.33]],.031,7);
      orb(colony,anemoneTips[color],x+dx*.33,height,z+dz*.33,.046,.061,.046,0);
    }
    artFallbacks.glowlogs.push({object:colony,position:[x,.021,z],yaw:.43*x,scale:[2.28,2.52,2.13]});
  }

  const backdropRocks=[];
  for(let i=0;i<27;i++){
    const x=(random()-.5)*75;
    const base=-2.05+random();
    const z=-11-random()*39;
    const width=1.5+random()*4;
    const height=1+random()*6;
    const depth=1+random()*4;
    const channelOpening=T.MathUtils.smoothstep(Math.abs(x),4,20);
    const rock=stone(i,x,base,-7*(1-channelOpening)+z,width,height*(.53+.47*channelOpening),depth);
    rock.rotation.y=random()*tau;
    if(rock.position.x>7&&rock.position.x<26) backdropRocks.push(rock);
  }
  for(const rock of backdropRocks.sort((a,b)=>b.position.z-a.position.z).slice(0,3)){
    artFallbacks.rocks.push({object:rock,position:[rock.position.x,rock.position.y-.55,rock.position.z],
      yaw:rock.rotation.y,scale:[rock.scale.x*.58,rock.scale.y*.80,rock.scale.z*.58]});
  }
  const backdrop=seeded();
  const farRock=material('#22486a',{vertexColors:true});
  const distantArch=material('#275683',{roughness:1});
  for(let i=0;i<0;i++){
    const x=-58+i*6.5+(backdrop()-.5)*4;
    const z=-25-backdrop()*16;
    const height=5+backdrop()*13;
    const pillar=mesh(scene,stoneGeometry[i%stoneGeometry.length],farRock,x,height*.34-3,z);
    const separation=T.MathUtils.smoothstep(Math.abs(x),6,19);
    pillar.scale.set(2+backdrop()*3,height*(.29+.34*separation),2.8+backdrop()*3);
    pillar.position.y-=2.8*(1-separation);
    pillar.rotation.z=(backdrop()-.5)*.36;
  }
  for(const [x,z,span,height] of []){
    const points=[[x-span*.6,-2,z],[x-span*.48,height*.6,z],[x,height,z],[x+span*.48,height*.61,z],[x+span*.62,-2,z]];
    const arch=tube(scene,distantArch,points,span*.105,24);
    if(x===18) artFallbacks.caves.push({object:arch});
    if(x===.5) artFallbacks.arches.push({object:arch});
  }

  const kelpMaterials=['#116e75','#168c88','#369f86'].map(color=>material(color,{side:T.DoubleSide,vertexColors:true,roughness:.75}));
  const wavingKelp=[];
  const kelpRandom=seeded();
  function kelpBlade(height,bend,phase){
    const bounds=[],colors=[],indices=[];
    const segments=15;
    const tint=new T.Color();
    for(let i=0;i<=segments;i++){
      const p=i/segments;
      const width=(.036+.22*Math.pow(Math.sin(Math.PI*p),.8))*(1-p*.31);
      const center=bend*p*p+Math.sin(p*5+phase)*.18*p;
      for(let side=-1;side<=1;side++){
        bounds.push(center+side*width,p*height,Math.sin(p*4+phase)*.22*p+.085*(1-Math.abs(side))*Math.sin(p*Math.PI));
        tint.setScalar(.54+p*.29+(side===0?.17:0));
        colors.push(tint.r,tint.g,tint.b);
      }
      if(i<segments){
        for(let edge=0;edge<2;edge++){
          const j=i*3+edge;
          indices.push(j,j+3,j+1,j+1,j+3,j+4);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(bounds,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  for(const [x,z] of [[-19,-2],[-7,-3],[6,-4],[17,1],[19,-4],[-19,4.65],[-6.96,7.52],[9,-6.2]]) {
    const keep=x>0;
    const cluster=new T.Group();
    cluster.position.set(x,-.06,z);
    if(keep)scene.add(cluster);
    for(let i=0;i<6;i++){
      const phase=kelpRandom()*tau;
      const height=1.8+kelpRandom()*2.25;
      const spread=(kelpRandom()-.5)*.45;
      if(!keep)continue;
      const blade=mesh(cluster,kelpBlade(height,(i-2.5)*.37,phase),kelpMaterials[i%3],(i-2.5)*.19,0,spread);
      blade.rotation.y=phase*.43;
      wavingKelp.push({blade,phase});
    }
    if(keep&&x!==6) artFallbacks.kelp[x<0?'home':'reef'].push({object:cluster,position:[x,-.048,z],
      yaw:x*.28,scale:[2.6,2.43,2.57]});
  }

  const scooter=createScooter(scene,places.floorAt);
  const {creature:luma,animate:animateLuma,emote:emoteLuma}=buildLuma();
  const tendRing=mesh(scene,new T.TorusGeometry(.66,.018,8,40),cyan);
  tendRing.rotation.x=-Math.PI/2;
  tendRing.visible=false;
  scene.add(luma);
  halo(luma,0,.02,-.3,1.1,haloMaterials.violet);   // a soft glow behind Luma, small enough that her face and colours stay clear

  const character=new T.Group();
  const body=new T.Group();
  scene.add(character);character.add(body);
  const review=places.characterReview;
  if(review){
    character.visible=false;
    scene.add(review.actor);
  }
  const skin=material('#a76566',{roughness:.76});
  const hair=material('#432757',{roughness:.63});
  const hairLight=material('#a4488e',{roughness:.54});
  const tailMat=material('#6171d8',{metalness:.34,roughness:.39});
  const finMat=material('#9a76dc',{metalness:.2,roughness:.44,side:T.DoubleSide});
  orb(body,skin,0,.41,0,.235,.35,.16,2);
  orb(body,skin,0,.9,.019,.207,.247,.184,2);
  orb(body,hair,0,1.015,-.035,.236,.216,.191,2);
  for(const sign of [-1,1]){
    tube(body,sign===1?hairLight:hair,[[sign*.18,1.04,-.035],[sign*.21,.85,-.08],[sign*.23,.59,-.2],[sign*.13,.41,-.37]],.082);
    rod(body,skin,[sign*.16,.56,0],[sign*.31,.38,-.047],.061,.042);
    rod(body,skin,[sign*.31,.38,-.047],[sign*.36,.24,-.12],.042,.032);
    orb(body,gold,sign*.19,.83,.045,.041,.073,.026,0);
    orb(body,wood,sign*.075,.925,.178,.033,.017,.017,1);
  }
  orb(body,violet,0,.45,.106,.201,.09,.085,2);
  orb(body,gold,0,.63,.12,.045,.05,.031,0);
  const tail=new T.Group();body.add(tail);
  tube(tail,tailMat,[[0,.2,0],[0,-.11,-.14],[0,-.3,-.52],[0,-.25,-.98]],.14);
  for(const sign of [-1,1]){
    const fin=orb(tail,finMat,sign*.15,-.25,-1.05,.261,.054,.296,1);
    fin.rotation.y=-sign*.55;
  }
  for(let i=0;i<6;i++) orb(tail,cyan,(i%2-.5)*.13,-.03-i*.028,-.15-i*.095,.024,.021,.034,0);

  const marker=new T.Group();scene.add(marker);
  const star=mesh(marker,new T.OctahedronGeometry(.23),amber,0,1.05,0);
  const ring=mesh(marker,new T.TorusGeometry(.53,.028,8,32),amber,0,.08,0);
  ring.rotation.x=Math.PI/2;
  const seed=mesh(scene,new T.OctahedronGeometry(.19),amber,shelf.x,.42,shelf.z);
  const pearlPickup=buildMoonlacePearl();
  pearlPickup.shell.position.set(moonlacePearl.x,.035,moonlacePearl.z);
  pearlPickup.shell.visible=false;
  halo(pearlPickup.shell,0,.28,.067,.97,haloMaterials.cyan);
  scene.add(pearlPickup.shell);
  const pearlHit=new T.Sphere(new T.Vector3(moonlacePearl.x,.24,moonlacePearl.z),.39);
  const flowers=new T.Group();scene.add(flowers);
  flowers.position.y=places.floorAt(farm.x,farm.z);
  const bloomPetals=new T.InstancedMesh(petalGeometry,petalMats[0],42);
  const bloomPearls=new T.InstancedMesh(petalGeometry,pearl,7);
  const blooms=[bloomPetals,bloomPearls];
  flowers.add(...blooms);
  for(let i=0;i<7;i++){
    const x=farm.x-.95+(i%4)*.58,z=farm.z-.27+Math.floor(i/4)*.54;
    const top=.63+.067*(i%3);
    rod(flowers,teal,[x,.27,z],[x,top,z],.025,.016);
    for(let n=0;n<6;n++){
      const angle=(n/6+i*.11)*tau;
      flowerDummy.position.set(x+Math.cos(angle)*.133,top,z+Math.sin(angle)*.133);
      flowerDummy.rotation.set(0,-angle,Math.cos(angle)*.28);
      flowerDummy.scale.set(.134,.049,.085);
      flowerDummy.updateMatrix();
      bloomPetals.setMatrixAt(i*6+n,flowerDummy.matrix);
    }
    flowerDummy.position.set(x,top+.048,z);
    flowerDummy.rotation.set(0,0,0);
    flowerDummy.scale.set(.061,.049,.061);
    flowerDummy.updateMatrix();
    bloomPearls.setMatrixAt(i,flowerDummy.matrix);
    for(let a=0;a<4;a++) orb(flowers,floraMats[4],x+.1*Math.cos(a*tau/4),.49,z+.1*Math.sin(a*tau/4),.072,.028,.072,0);
  }
  for(const batch of blooms) batch.computeBoundingSphere();
  const glassMat=material('#5acfcf',{emissive:'#248496',emissiveIntensity:.65,metalness:.36,roughness:.2});
  const glassfin=buildGlassfin(scene,grotto,materials);
  const grottoSeed=orb(scene,cyan,grotto.x,.59,grotto.z,.16,.23,.16,0);
  const tideglass=new T.Group();
  scene.add(tideglass);tideglass.position.set(glass.x,.06,glass.z);
  for(let i=0;i<4;i++){
    const shard=orb(tideglass,i===1?cyan:glassMat,i*.22-.3,.38-i*.03,(i%2)*.23,.145,.42-i*.06,.14,0);
    shard.rotation.z=(i-1.5)*.22;
  }

  const kelp=new T.Group();
  scene.add(kelp);kelp.position.set(secondBed.x,.27+places.floorAt(secondBed.x,secondBed.z),secondBed.z);
  const tips=[];
  for(let i=0;i<8;i++){
    const x=-.94+(i%4)*.59,z=-.36+Math.floor(i/4)*.66;
    const bend=i%2?.17:-.17;
    tube(kelp,teal,[[x,0,z],[x+bend,.25,z],[x-bend,.48,z+.05],[x+bend,.73,z+.11]],.045,12);
    orb(kelp,floraMats[4],x+bend,.27,z,.16,.08,.036,1).rotation.z=.5;
    tips.push(orb(kelp,cyan,x+bend,.76,z+.11,.084,.12,.078,0));
  }

  const fountain=new T.Group();
  fountain.name='Movable Tideglass Fountain';
  scene.add(fountain);
  const fountainGlass=new T.MeshPhysicalMaterial({
    color:'#65d9ef', emissive:'#145269',emissiveIntensity:.58,
    roughness:.17, metalness:.15,clearcoat:1,clearcoatRoughness:.13,
    transparent:true,opacity:.79,depthWrite:false
  });
  mesh(fountain,new T.CylinderGeometry(.56,.75,.16,12),wood,0,.08,0);
  mesh(fountain,new T.CylinderGeometry(.61,.67,.07,12),gold,0,.18,0);
  mesh(fountain,new T.CylinderGeometry(.19,.36,.44,10),fountainGlass,0,.42,0);
  const bowlProfile=[[.25,.62],[.44,.65],[.63,.73],[.75,.85],[.72,.88],[.62,.78],[.42,.7],[.25,.67]]
    .map(([radius,height])=>new T.Vector2(radius,height));
  mesh(fountain,new T.LatheGeometry(bowlProfile,32),fountainGlass);
  mesh(fountain,new T.TorusGeometry(.74,.034,8,36),gold,0,.865,0).rotation.x=Math.PI/2;
  const pool=mesh(fountain,new T.CircleGeometry(.68,32),glassMat,0,.826,0);
  pool.rotation.x=-Math.PI/2;
  for(let i=0;i<6;i++){
    const angle=i*tau/6,x=Math.cos(angle),z=Math.sin(angle);
    tube(fountain,gold,[[x*.44,.2,z*.44],[x*.26,.37,z*.26],[x*.38,.59,z*.38],[x*.61,.76,z*.61]],.024,12);
    orb(fountain,cyan,x*.66,.8,z*.66,.05,.072,.05,0);
  }
  const fountainPrism=mesh(fountain,new T.OctahedronGeometry(.16),fountainGlass,0,1.07,0);
  fountainPrism.scale.y=1.56;
  const droplets=Array.from({length:15},()=>orb(fountain,cyan,0,0,0,.031,.061,.031,0));

  // A luminous core and five gold-rimmed arcing water jets identify the crafted
  // object in both placement locations (not just the waypoint ring).
  const fountainHeart=orb(fountain,cyan,0,.98,0,.115,.17,.115,1);
  halo(fountain,0,1.02,.12,1.48,haloMaterials.cyan);
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    const vector=(radius,height)=>[Math.cos(a)*radius,height,Math.sin(a)*radius];
    tube(fountain,glassMat,[vector(.10,.96),vector(.21,1.29),vector(.46,1.23),vector(.66,.88)],.022,22);
  }

  const ripple=mesh(fountain,new T.TorusGeometry(1,.013,6,32),glow('#52bedb'),0,.839,0);
  ripple.rotation.x=Math.PI/2;
  const pads=displaySpots.map(spot=>{
    const pad=mesh(scene,new T.TorusGeometry(.77,.027,7,28),cyan,spot.x,.075+places.floorAt(spot.x,spot.z),spot.z);
    pad.rotation.x=Math.PI/2;
    return pad;
  });
  const path=new T.CatmullRomCurve3([new T.Vector3(jelly.x,.7,jelly.z),new T.Vector3(3,.58,2.75),new T.Vector3(8,.63,1.25),new T.Vector3(shelf.x-1,.72,shelf.z)]);

  const currentRibbon=new T.Group();
  currentRibbon.name='Luma current guide ribbons';
  scene.add(currentRibbon);
  const currentLines = [
    [[2.6,.2,3.1],[4,.05,2.7],[5.3,-.15,2.3],[6.9,-.37,1.6],[8.8,-.38,.35]],
    [[2.9,.15,3.5],[4.3,-.05,3.2],[5.8,-.3,2.8],[7.3,-.45,2.1],[9,-.4,1]],
    [[2.4,.1,2.7],[3.9,-.1,2.1],[5.3,-.3,1.5],[7.2,-.53,.5],[9.2,-.5,-.1]]
  ];
  const currentMat=new T.ShaderMaterial({
    uniforms:{time:waterTime,travelGlow:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      uniform float travelGlow;
      varying vec2 vUv;
      void main(){
        float ribbon=pow(max(0.,sin(vUv.y*3.14159)),1.7);
        float shimmer=.5+.5*sin(vUv.x*71.-time*6.4+sin(vUv.x*32.+time*.85)*.8);
        float pulse=.25+.75*pow(.5+.5*sin(vUv.x*24.-time*3.2),3.);
        float fade=smoothstep(0.,.14,vUv.x)*(1.-smoothstep(.81,1.,vUv.x));
        vec3 tint=mix(vec3(.014,.30,.47),vec3(.14,.87,1.17),pulse);
        gl_FragColor=vec4(tint,fade*ribbon*(.065+.34*shimmer+.23*travelGlow));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  currentLines.forEach((line,index)=>{
    const spline=new T.CatmullRomCurve3(line.map(point=>new T.Vector3(...point)));
    const positions=[],uvs=[],indices=[];
    const segmentCount=58;
    for(let i=0;i<=segmentCount;i++){
      const progress=i/segmentCount;
      const point=spline.getPoint(progress);
      const tangent=spline.getTangent(progress);
      const width=(.14+(index%2)*.12)*Math.sin(progress*Math.PI)**.6;
      for(const side of [-1,1]){
        positions.push(point.x+side*tangent.z*width,point.y,point.z-side*tangent.x*width);
        uvs.push(progress,(side+1)/2);
      }
      if(i<segmentCount){
        const j=i*2;
        indices.push(j,j+1,j+2,j+1,j+3,j+2);
      }
    }
    const ribbon=new T.BufferGeometry();
    ribbon.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    ribbon.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    ribbon.setIndex(indices);
    mesh(currentRibbon,ribbon,currentMat);
  });

  const motes=Array.from({length:24},()=>mesh(scene,new T.OctahedronGeometry(.055),cyan));
  const reefLife=addReefLife(scene,haloTexture);
  scene.traverse(o=>{if(o.name==='Reef fish school')o.visible=false;}); // the village is on land now: no fish floating over the meadow
  const farmArea=buildFarmIsland(scene,places,materials,bed);
  const plaza=buildPlaza(scene);
  plaza.ensureGround();
  // The new kit-built town (fountain plaza, ring of homes and shops, market road). Preview units are 2.3 per metre.
  const townKitScale=1/2.3,townKitGroup=new T.Group();
  townKitGroup.name='Sunpetal Town Kit';townKitGroup.position.set(seabedFrame.x,.12,seabedFrame.z);townKitGroup.scale.setScalar(townKitScale);
  scene.add(townKitGroup);
  let townWalkSurfaces=[];
  const walkRay=new T.Raycaster(),walkOrigin=new T.Vector3(),walkDown=new T.Vector3(0,-1,0);
  // The new town replaces the old seabed-town buildings, cobbles, park and planters inside its footprint.
  let caretaker=null;const shopkeepers=[];
  // Elena the Park Ranger walks a loop around the plaza; the Starry Notice Board stands at the plaza's front, facing the arriving road.
  let elena=null,noticeBoardPos=null;const forestLife=createForestLife(scene,seabedFrame);const glimmer=createGlimmer(scene);
  {const route=[];for(let i=0;i<28;i++){const a=i/28*Math.PI*2;route.push([seabedFrame.x+Math.cos(a)*8.2,seabedFrame.z+Math.sin(a)*8.2]);}
   createPatrolNpc(T,scene,{model:'./environment/meshy/elena_park_ranger.glb',name:'Elena',title:'Mail Carrier',route,speed:.9,height:1.42,y:.12,sweepName:'Elena Park Ranger'}).then(v=>{elena=v;}).catch(e=>console.warn('elena',e));}
  // (The Starry Notice Board used to stand here; Joyce asked for it to be removed, so it is not placed and its prompt never shows.)
  const SHOP_NAMES={bakery:'Baker',cafe:'Cafe Keeper',flower_shop:'Florist',general_store:'Shopkeeper',boutique:'Boutique Keeper',craft_workshop:'Crafter'};
  // Who looks like what. Shops not listed here keep the standard villager model.
  const SHOP_MODELS={boutique:'./characters/Npc_Tailor_Caramel.glb',craft_workshop:'./characters/Npc_Tailor_Gingham.glb',general_store:'./characters/Npc_Courier_Plaid.glb'};
  const placeShopkeepers=kit=>{for(const r of kit.RG||[]){if(!r.shop||!SHOP_NAMES[r.shop])continue;
    const kx=r.grp.position.x,kz=r.grp.position.z,len=Math.hypot(kx,kz)||1,inward=10;
    const wx=seabedFrame.x+(kx-kx/len*inward)*townKitScale,wz=seabedFrame.z+(kz-kz/len*inward)*townKitScale;
    createCaretaker(T,scene,{x:wx,z:wz,y:.12,model:SHOP_MODELS[r.shop]||STORY_CONFIG.caretaker.model,name:SHOP_NAMES[r.shop],range:2.4}).then(v=>{v.id=r.shop;shopkeepers.push(v);}).catch(()=>{});}};
  {const c=STORY_CONFIG.caretaker;createCaretaker(T,scene,{x:seabedFrame.x+c.position.x,z:seabedFrame.z+c.position.z,y:.12,model:c.model,name:c.displayName}).then(v=>{caretaker=v;}).catch(e=>console.warn('caretaker',e));}
  // retireOldTown keeps running for 90 s: on slow loads the old tavern used to arrive after the check stopped and stand in the plaza
  const retireOldTown=()=>{
    const seabed=scene.getObjectByName('Sunpetal Seabed Town');if(!seabed)return;
    const gone=new Set(['Shell Fountain','Sunpetal Park','Sunpetal Market Kitchen','Cottage kitchen gardens and plaza planters','Small settlement decorations','Layered cobble path','Foraging','Rosewood_Boutique.glb','Mosslight_Tavern.glb','Market_Stall.glb','creek-bakery','cloud-jelly.glb','Forest floor leaf litter']);
    const wp=new T.Vector3(),R=36;
    for(const c of seabed.children){
      if(gone.has(c.name)){c.visible=false;continue;}
      // the old plaza floor and cobbles go, but the dirt roads outside town stay: the loop road, the roads to the coast and every lot's front path
      if(c.name==='Dirt paths and plaza cobbles'){c.visible=true;for(const k of c.children)k.visible=k.name==='Dirt ribbons';continue;}
      if(!c.name||/^(bench|apple_bush|signpost|round_tree|pine_tree)$/.test(c.name)){c.getWorldPosition(wp);if(Math.hypot(wp.x-seabedFrame.x,wp.z-seabedFrame.z)<R)c.visible=false;}
    }
  };
  {let rn=0;const early=setInterval(()=>{retireOldTown();if(++rn>90)clearInterval(early);},1000);}   // hide the old town pieces as soon as they load, not only after the new kit finishes
  // Joyce's plaza buildings (six shops and three houses) replace the kit-built ones around the plaza, in the same spots and facing the tree,
  // and her three house models stand in for the eight outer cottages.
  // Each kit building stays until its model has loaded, so the plaza is never empty; entrance steps were removed so the doors are level.
  const PLAZA_MODELS={40:'bakery',106:'cafe',140:'flower_shop',180:'general_store',288:'boutique',322:'craft_workshop',72:'Lilac_Row',220:'Rosy_Lane',254:'Sage_Corner'};
  function swapPlazaBuildings(kit){
    for(const o of kit.RG){
      // the outer ring of cottages past the stream uses her house models too (to be recoloured later): the one whose door matches
      const outer=o.R>=50?(o.n===2?(o.door===1?'Lilac_Row':'Sage_Corner'):'Rosy_Lane'):null;
      const file=o.R<50?PLAZA_MODELS[o.phi]:outer;if(!file||!o.hg)continue;
      loadReefModel('./environment/plaza/'+file+'.glb').then(({scene:src})=>{
        const m=src.clone(true);m.name='Plaza '+file;m.scale.setScalar(2); // the pack's models are made for the kit at x2
        m.traverse(q=>{if(q.isMesh){q.castShadow=true;q.receiveShadow=true;}});
        o.grp.add(m);o.hg.visible=false;
      }).catch(e=>console.warn('plaza building unavailable',file,e));
    }
  }
  // Reuse the six legacy identities for stories and saved friendships, not six additional actors.
  if(!OLD_LAYOUT){
    const frame=seabedFrame,world=p=>[p[0]+frame.x,p[1]+frame.z];
    const boxes=townieHubSolids(frame),ground=(x,z)=>places.floorAt(x,z);
    const clear=(x,z)=>{
      if(!places.onPlazaFloor(x,z)||places.worldBuildBlocked?.(x,z,.38)||Math.hypot(x-frame.x,z-frame.z)<3.13||twinklehoofTreeBlock(x-frame.x,z-frame.z))return false;
      for(const b of boxes){const dx=x-b.x,dz=z-b.z,lx=dx*b.c-dz*b.s,lz=dx*b.s+dz*b.c,m=.35;
       if(lx>b.x0-m&&lx<b.x1+m&&lz>b.z0-m&&lz<b.z1+m)return false;}
      return true;
    };
    for(const [id,shop] of Object.entries(HUB_SHOPS)){
      const role=TOWNIE_ROLES[id];if(!role)continue;
      const day=world(role.day??shop.work),porch=world(shop.homeSpot),door=world(shop.homeDoor);
      const phase=towniePhase(shop,new Date()),seed=phase==='day'?day:porch,spot=safeSpot(seed,clear)??porch;
      const [x,z]=spot;
      createCaretaker(T,scene,{x,z,y:ground(x,z),model:'./characters/townies/'+role.file,name:role.name,range:2.4,scale:1.12,townie:true}).then(v=>{
        v.id=id;attachTownieSchedule(v,{shop,day,porch,door,faceDay:role.faceDay&&world(role.faceDay),via:(role.via??[]).map(world),ground,clear});shopkeepers.push(v);
      }).catch(error=>console.warn('townie unavailable',id,error));
    }
    retireOldTown();
  }
  if(OLD_LAYOUT)buildTownKit(townKitGroup,{base:'./town/'}).then(kit=>{townWalkSurfaces=kit.walkSurfaces||[];townKitGroup.updateMatrixWorld(true);setTownSolids(kit,{x:seabedFrame.x,z:seabedFrame.z},townKitScale);placeShopkeepers(kit);swapPlazaBuildings(kit);retireOldTown();let n=0;const again=setInterval(()=>{retireOldTown();if(++n>60)clearInterval(again);},1500);}).catch(error=>console.error('town kit',error));
  const homeBuild=makeBuildLot(scene);
  const syncGrass=()=>plaza.setGrassLot?.(buildLot.id,(x,z)=>homeBuild.covered(x,z));
  syncGrass();
  const lotHalf=buildLot.size*buildLot.cell/2;
  const clearBuildLot=hidden=>plaza.hideBuildLotCottage(buildLot.propertyId,buildLot.x,buildLot.z,lotHalf,hidden);
  // Sims-style wall view for your home: Auto, Walls up, Cutaway, Walls down.
  const WALL_MODES=[['auto','Walls: Auto'],['up','Walls up'],['cut','Cutaway'],['down','Walls down']];
  let wallsMode='auto',wallsShown=false;
  try{const saved=localStorage.getItem('sunpetal-walls-v1');if(WALL_MODES.some(([k])=>k===saved))wallsMode=saved;}catch{}
  const wallsButton=document.createElement('button');
  wallsButton.type='button';wallsButton.id='walls-toggle';wallsButton.hidden=true;
  wallsButton.setAttribute('aria-label','Change how the walls of your home are shown');
  wallsButton.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom,0px));z-index:30;padding:.5rem 1.1rem;border-radius:999px;border:2px solid #f3b7d2;background:#fff8fb;color:#7a3556;font:800 .82rem/1 system-ui,sans-serif;box-shadow:0 3px 0 #f3b7d2,0 6px 14px rgba(120,60,90,.18);touch-action:manipulation';
  const wallsLabel=()=>{wallsButton.textContent=WALL_MODES.find(([k])=>k===wallsMode)[1];};
  wallsLabel();
  wallsButton.addEventListener('click',()=>{
    const i=WALL_MODES.findIndex(([k])=>k===wallsMode);
    wallsMode=WALL_MODES[(i+1)%WALL_MODES.length][0];wallsLabel();
    try{localStorage.setItem('sunpetal-walls-v1',wallsMode);}catch{}
  });
  document.body.append(wallsButton);
  const buildGrid=new T.GridHelper(lotHalf*2,buildLot.size,'#fbdf96','#dfce9c');
  buildGrid.position.set(buildLot.x,buildLot.y+.105,buildLot.z);
  const buildCursor=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:'#ffe2a1',transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide
  }));
  buildCursor.rotation.x=-Math.PI/2;
  buildCursor.visible=false;
  buildGrid.visible=false;
  scene.add(buildGrid,buildCursor);
  let buildWalk=false,walkPlayer=null;
  let editingLot=false,lastDraftLayout=null,buildAngle=0,buildOverhead=true,buildCutaway=true,buildFloor=1;
  let clearedBuild=false;
  // The world around the town: painted 360 degree backdrop, sunbeams, bubbles and sparkles.
  const seaCenter=new T.Vector3(-20,0,2); // the middle of the seabed town
  const underwater=createUnderwaterEnvironment(scene,{center:seaCenter,radius:34,floorY:-3,lights:false,ownFog:false,quality});
  // Sea creatures (needs assets/sea-life/*.glb; the game runs fine without them).
  // The old plaza (coral beds, Moonlace path, plots, courtyard bits) overlaps the new seabed town, so it is parked far below once.
  let oldPlazaRetired=false;
  const keepNames=new Set(['Sunpetal World Build Mode','Everlasting Bloom','Village Caretaker','Luma','Pearl Reef Sanctuary (farm)','Farm Island crossing','Sunpetal effects','Player-built home','Sunpetal Town Kit','Starry Notice Board','Elena Park Ranger','Forest life','Baker','Cafe Keeper','Florist','Shopkeeper','Boutique Keeper','Crafter',...Object.values(TOWNIE_ROLES).map(r=>r.name)]);
  let retireFrame=0;
  const retireOldPlaza=()=>{
    const townBox=new T.Box3(new T.Vector3(-74,-20,-46),new T.Vector3(34,60,64));
    const box=new T.Box3(),size=new T.Vector3();
    for(const child of [...scene.children]){
      if(child.isLight||child.isCamera||keepNames.has(child.name)||child===plaza.group||child===farmArea.group)continue;
      if(child.name==='Sunpetal Seabed Town'||/sea life|underwater/i.test(child.name))continue;
      box.setFromObject(child);
      if(box.isEmpty())continue;
      box.getSize(size);
      if(size.x>85||size.z>85)continue;
      if(box.intersectsBox(townBox)&&!(box.max.x<-44&&box.min.x>-72&&box.min.z>-12&&box.max.z<18))child.position.y-=1000;
    }
  };
  let seaLife=null,seaRequested=false;
  const startSeaLife=()=>{
    if(seaRequested)return;
    seaRequested=true;
    loadSeaLife(scene,{center:seaCenter,radius:24,floorY:-2,basePath:'./assets/sea-life/',quality}).then(life=>{seaLife=life;scene.traverse(o=>{if(o.name==='Sea life'||o.name==='Jellyfish')o.visible=false;});}).catch(()=>{});
  };
  // The home garden: the plots beside the player's own lot, drawn in the village with the same field look as the farm.
  const homePlots=places.fieldPlots.filter(p=>p.home);
  if(!OLD_LAYOUT)farmArea.group.visible=false; // cleared map: no farm field (its game logic stays)
  const homeField=createField(scene,homePlots,{x:0,z:0},{overlay:false,scale:.36*places.farmIsland.scale/16*.8,surface:.1,ground:plot=>places.floorAt(plot.x,plot.z)});
  homeField.group.visible=false;
  const farmBedBoxes=places.fieldPlots.map(({x,z})=>new T.Box3(
    new T.Vector3(x-.55,-.1,z-.55),new T.Vector3(x+.55,.9,z+.55)
  ));
  const farmBedGlow=mesh(farmArea.group,new T.TubeGeometry(new T.CatmullRomCurve3(
    gardenOutline(1.0,1.0,.2).getPoints(16).slice(0,-1).map(point=>new T.Vector3(point.x,0,point.y)),true
  ),64,.017,6,true),new T.MeshBasicMaterial({color:'#a7ffeb',transparent:true,opacity:.82}));
  farmBedGlow.visible=false;
  const crossing=new T.Group();
  crossing.name='Farm Island crossing';
  scene.add(crossing);crossing.visible=false; // the town is no longer joined to the Homebase by a bridge
  const dock=places.farmDock;
  for(let index=0;index<8;index++){
    box(crossing,wood,dock.x-.23-index*.28,.058,dock.z,.25,.095,1.54);
  }
  for(const side of [-1,1])shellLantern(crossing,dock.x-1.90,dock.z+side*.87,.69);
  const buoys=[];
  const crossingStart=dock.x-2.35,crossingEnd=places.farmIsland.arrival.x+1.38;
  for(const [index,fraction] of [.18,.50,.82].entries()){
    const x=T.MathUtils.lerp(crossingStart,crossingEnd,fraction);
    const z=dock.z+(index%2===0?.48:-.48);
    const holder=new T.Group();
    holder.position.set(x,.44,z);
    crossing.add(holder);
    orb(holder,cyan,0,0,0,.09,.105,.09,1);
    const rim=mesh(holder,new T.TorusGeometry(.116,.012,6,18),gold);
    rim.rotation.x=Math.PI/2;
    halo(holder,0,0,0,.48,haloMaterials.cyan);
    buoys.push(holder);
  }
  const cottageArea=buildCottageRoom(scene,places,materials,kitchen,wardrobe);
  // Cleared map: the inside of her Player Home V6 is its own interior model (environment/player-home/interior), read through
  // the naming contract in home-interior.js. The old code-built room is hidden; its lights stay, and the wardrobe mirror
  // and kitchen station move to the model's STATION_ spots.
  let homeInterior=null;
  if(!OLD_LAYOUT){
    const oldRoom=[...cottageArea.children].filter(c=>c!==kitchen&&c!==wardrobe&&!c.isLight);
    loadHomeInterior(cottageArea,loadReefModel,'./environment/player-home/interior/Player_Home_Interior.glb').then(home=>{
      for(const c of oldRoom)c.visible=false;
      for(const [name,obj,spot] of [['Wardrobe',wardrobe,places.wardrobe],['Kitchen',kitchen,places.kitchen]]){
        const st=home.stations[name];if(!st)continue;
        obj.position.x=st.x;obj.position.z=st.z;obj.rotation.y=st.heading;
        spot.x=places.cottageRoom.x+st.x;spot.z=places.cottageRoom.z+st.z;
      }
      Object.assign(places.cottageRoom.bounds,{left:places.cottageRoom.x+home.bounds.left,right:places.cottageRoom.x+home.bounds.right,back:places.cottageRoom.z+home.bounds.back,front:places.cottageRoom.z+home.bounds.front});
      Object.assign(places.cottageRoom.arrival,{x:places.cottageRoom.x+home.spawn.x,z:places.cottageRoom.z+home.spawn.z});
      homeInterior=home;
    }).catch(e=>console.error('home interior',e));
  }
  const boutiqueArea=buildBoutiqueRoom(scene,places,materials);
  const furniture=createFurniture(cottageArea);
  const tableFood=makeTableFoodView(cottageArea,furniture);
  let tableFoodActive=false;
  halo(scene,places.cottageDoor.x,.18,places.cottageDoor.z,.55,haloMaterials.amber);
  halo(scene,places.boutiqueDoor.x,.18,places.boutiqueDoor.z,.55,haloMaterials.amber);
  const staticArt=typeof document==='undefined'?null:createStaticReefAssets();
  const hearthSite=outdoorHearth(places);
  const hearth=!review&&staticArt?buildOutdoorHearth(T,scene,hearthSite,places.floorAt,staticArt.load):null;
  const biomeCookouts=createBiomeCookouts(T,scene,seabedFrame,{enabled:!OLD_LAYOUT&&!review&&Boolean(staticArt)});
  const twinklehoof=createTwinklehoof(T,scene,seabedFrame,{enabled:!OLD_LAYOUT&&!review&&Boolean(staticArt),floorAt:places.floorAt,treeBlocked:twinklehoofTreeBlock});
  // The old Homebase had its own coral and kelp scatter; the plaza brings its own.
  artFallbacks.coral.home.length=0;
  artFallbacks.kelp.home.length=0;
  const environment=staticArt?loadEnvironmentArt(scene,{home,wardrobe,kitchen,beds,crafted,landing},places,renderer,staticArt.load):null;
  const regionalArt=staticArt&&OLD_LAYOUT?createRegionalArt(scene,staticArt.load,waterTime,artFallbacks,renderer):null;
  let lastArea,lastSpace;
  const avatar=places.playerOutfit&&!review?createAvatar(scene):null;
  // If a Christmas character cannot load, keep the player visible on a known rig.
  const avatarReady=(async()=>{
    if(!avatar)return false;
    for(const id of new Set([places.playerOutfit,places.fallbackPlayerOutfit,'Sunpetal_Rigged_Base_Skirt_V1','Sunpetal_Braids_Teal'])){
      if(id&&await avatar.equip(id))return true;
    }
    return false;
  })();
  // [sunpetal-juice] effects and drop-in props
  const juice=createJuice(scene);
  juice.setQuality(quality);
  const props=staticArt?createProps({scene,farmGroup:farmArea.group,cottageGroup:cottageArea,load:staticArt.load,hasModel:hasReefModel}):null;
  const lastPose={x:0,z:0};
  let bedPulse=0,wasCooking=false,wakeClock=0,steamClock=0,effectsReduced=false;
  const dishPop=createDishPop(scene);

  const pickRay = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0,1,0),0);
  for(const structure of [home,terrace]){
    structure.traverse(object=>{
      if(!object.isMesh) return;
      object.receiveShadow=true;
      if(object.geometry.type==='BoxGeometry'||object.geometry.type==='ExtrudeGeometry'||object.material.isMeshPhysicalMaterial){
        object.castShadow=true;
      }
    });
  }
  let viewWidth=0,viewHeight=0;
  let channelFraming=0,floorFollow=0,camHillLift=0;
  let lumaFollow=0;let lumaGuideBlend=0,lumaGuideX=0,lumaGuideZ=0;
  let fitting=false,fittingBlend=0,cookingBlend=0,fittingHeading=.15,fittingFrame=null,fittingZoom=1,viewShifted=false;   // frame: where on screen she should stand (0..1), so an open phone never covers her
  const aim=new T.Vector3(),offset=new T.Vector3();
  const cookingAim=new T.Vector3(),cookingCamera=new T.Vector3(),outdoorOrbit=new T.Vector3();
  let outdoorCookBlend=0;
  const wrapAngle=angle=>T.MathUtils.euclideanModulo(angle+Math.PI,tau)-Math.PI;
  const outdoorZoom=.66; // the avatar is the fixed size reference, so the outdoor camera sits closer
  let yaw=0,pitch=0,zoom=outdoorZoom,targetYaw=0,targetPitch=0,targetZoom=outdoorZoom;
  function rotateCamera(horizontal,vertical=0){
    targetYaw=lastSpace==='cottage'?T.MathUtils.clamp(targetYaw+horizontal,-.94,.94):wrapAngle(targetYaw+horizontal);
    targetPitch=T.MathUtils.clamp(targetPitch+vertical,-.46,.55);
  }
  function zoomCamera(factor){
    targetZoom=T.MathUtils.clamp(targetZoom*factor,lastSpace==='cottage'?.24:.07,lastSpace==="cottage"?1.8:1.3);
  }
  function resetCamera(){
    targetYaw=targetPitch=0;
    targetZoom=lastSpace==='cottage'?1:outdoorZoom;
  }
  function setQuality(value){
    if(quality===value) return;
    quality=value;
    effects.value=quality==='low'?.45:1;
    renderer.setQuality?.(quality);
    juice.setQuality(quality);
  }
  let cineCam=null;
  let huntOn=false,huntBlend=0;const huntFocus=new T.Vector3(),huntCamTo=new T.Vector3(),huntAimTo=new T.Vector3(),projV=new T.Vector3();
  function render({ player, quest, step, dt, time, display, current, cooking, outdoorCooking=false,outdoorCookMethod,outdoorCookoutId=null,placedCookout=null,peerCookoutId=null,peerCookoutMethod=null,outdoorServe=false, reduceMotion, crops=[],style={},lumaWork,lumaGuide=false,farmBed=-1,farmTargets=[],tableDishes=[] }) {
    effectsReduced=Boolean(reduceMotion);
    caretaker?.update(dt||.016,player.x,player.z);elena?.update(dt||.016,player.x,player.z);if(OLD_LAYOUT)forestLife.update(dt||.016,player.x,player.z);glimmer.update(time,player);for(const s of shopkeepers)s.update(dt||.016,player.x,player.z);
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(width!==viewWidth||height!==viewHeight){
      viewWidth=width;viewHeight=height;
      renderer.resize(width,height);
      const pixelHeight=Math.round(height*Math.min(window.devicePixelRatio||1,2));
      farmArea.setViewHeight?.(pixelHeight);
      plaza.setViewHeight(pixelHeight);
      camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();
    }
    const t=reduceMotion?0:time;
    waterTime.value=t;
    const space=player.space??'outdoor';
    const inCottage=space==='cottage';
    tableFoodActive=inCottage&&player.room!=='boutique'&&(player.level|0)===0;
    tableFood.update(tableDishes,tableFoodActive);
    if(inCottage!==(lastSpace==='cottage')||lastSpace===undefined&&space==='farm'){
      plaza.group.visible=!inCottage; // inside a building the town is hidden so the room sits on open water
      crossing.visible=false;
      cottageArea.visible=inCottage&&player.room!=='boutique';
      boutiqueArea.visible=inCottage&&player.room==='boutique';
      focus.set(player.x,.7,player.z-1.8);
      resetCamera();
      yaw=pitch=0;
      zoom=targetZoom=inCottage?1:outdoorZoom;
      fitting=false;
      fittingBlend=0;
      cookingBlend=0;
      channelFraming=0;
    }
    farmArea.group.visible=OLD_LAYOUT&&!inCottage&&!player.forestVisit;
    lastSpace=space;
    if(!inCottage){
      farmArea.update(crops,reduceMotion);
      const islandCount=places.fieldPlots.length-homePlots.length;
      farmArea.setTargets?.(farmTargets.filter(i=>i<islandCount));
      homeField.setTargets(farmTargets.filter(i=>i>=islandCount).map(i=>i-islandCount));
      homeField.group.visible=space==='outdoor'&&homePlots.length>0;   // the home garden: on the cleared map it is beside the Player Home
      if(homeField.group.visible){homeField.update(crops.slice(crops.length-homePlots.length));homeField.tick(dt,t);}
      farmArea.tick?.(dt,t);
      plaza.tick(t,player.x,player.z);
      underwater.update(t,camera,{domElement:canvas});
      seaLife?.update(t,dt);
      farmBedBoxes.forEach((box,index)=>{box.max.y=(crops[index]?.s??0)>=2?.95:.5;});
    }
    const featuredBed=places.fieldPlots[farmBed];
    farmBedGlow.visible=Boolean(featuredBed);
    if(featuredBed){
      farmBedGlow.position.set(featuredBed.x-places.farmIsland.x,.1,featuredBed.z-places.farmIsland.z);
      farmBedGlow.rotation.y=featuredBed.yaw??0;
    }
    for(const [index,buoy] of buoys.entries())buoy.position.y=.44+Math.sin(t*1.9+index*.65)*.09;
    const area=player.x<-1?'home':'reef';
    if(!inCottage&&area!==lastArea){
      lastArea=area;
      regionalArt?.ensure(area);
    }
    const depth=T.MathUtils.smoothstep(player.x,0,16);
    const fi=places.farmIsland;
    const farmFraming=inCottage||!OLD_LAYOUT?0:1-T.MathUtils.smoothstep(player.x,fi.x+9,fi.x+21);   // the old farm island framing; the cleared map has no farm island (it locked the camera low on the mountain)
    scene.fog.color.copy(nearWater).lerp(deepWater,depth*.82);
    const townOpen=space==='outdoor'?T.MathUtils.smoothstep(player.x,-50,-40):0;
    scene.fog.near=11+13*townOpen;
    scene.fog.far=42-depth*6+farmFraming*30+30*townOpen;
    // Sunny magic: in the town and on the Homebase the haze clears to a bright sky, the sea life stays.
    const sunny=inCottage?0:1;
    scene.fog.color.lerp(skyFog,sunny*.92);
    scene.fog.near=T.MathUtils.lerp(scene.fog.near,45,sunny);
    scene.fog.near=T.MathUtils.lerp(scene.fog.near,OLD_LAYOUT?45:80,sunny);
    scene.fog.far=T.MathUtils.lerp(scene.fog.far,OLD_LAYOUT?165:380,sunny);
    underwater.setSunny?.(sunny);
    scene.background.copy(scene.fog.color);
    sky.visible=sunny>.5;
    if(sky.visible){
      sky.position.copy(camera.position);
      cloudGroup.rotation.y=reduceMotion?0:t*.006;
    }
    shafts.visible=quality!=='low';
    environment?.animate(t);
    for(let i=0;i<poolRipples.length;i++){
      const size=.17+((t*.24+i/3)%1)*.83;
      poolRipples[i].scale.set(size,size,1);
    }
    const smoothing=1-Math.exp(-dt*(reduceMotion?16:5));
    const lookAhead=current?2.6:player.vx*.31;
    const homeFraming=T.MathUtils.smoothstep(-player.x,6,11);
    const middle=1-T.MathUtils.smoothstep(Math.abs(player.x-1.5),2.5,11);
    const targetFraming=reduceMotion?0:Math.max(middle,current?.88:0);
    channelFraming+=(targetFraming-channelFraming)*smoothing*.65;
    // Outdoors the camera locks on her: no look-ahead and no framing offsets, so she stays in the middle of the screen.
    const lock=space==='outdoor'||space==='farm'?1:0,free=1-lock;
    const focusSmooth=1-Math.exp(-dt*(reduceMotion?16:lock?20:5));
    focus.x+=(player.x+free*(lookAhead-homeFraming*.9)-focus.x)*focusSmooth;
    focus.z+=(player.z-free*(1.8+homeFraming*1.65-player.vz*.18+channelFraming*1.65)-focus.z)*focusSmooth;
    // Swimmer and camera ride the plaza's floors, bridges and stairs.
    let floorNow=space==='outdoor'?places.floorAt(player.x,player.z):0;
    let onTownSurface=false;
    if(space==='outdoor'&&townKitGroup.visible&&townWalkSurfaces.length){
      walkOrigin.set(player.x,Math.max(2,floorNow+1),player.z);
      walkRay.set(walkOrigin,walkDown);
      walkRay.far=4;
      const hit=walkRay.intersectObjects(townWalkSurfaces,false)[0];
      if(hit){onTownSurface=true;floorNow=Math.max(floorNow,hit.point.y);}
    }
    if(space==='outdoor'&&homeBuild.active){
      const lot=homeBuild.floorHeight(player.x,player.z,player.level|0);
      player.level=lot.level;
      floorNow=Math.max(floorNow,lot.y);
    }else if(space==='cottage'&&player.room!=='boutique'&&homeInterior){
      const f=homeInterior.floor(player.x-places.cottageRoom.x,player.z-places.cottageRoom.z,player.level|0);
      player.level=f.level;floorNow=f.y;homeInterior.showLevel(f.level);
    }else if(player.level)player.level=0;
    floorFollow+=(floorNow-floorFollow)*(1-Math.exp(-dt*(reduceMotion?16:6)));
    const tight=camera.aspect<.9?1.27:1;
    camera.position.set(focus.x,(8.5-3.15*channelFraming)*tight+floorFollow,focus.z+(12.9-1.3*channelFraming)*tight);
    aim.set(focus.x,.55+homeFraming*.36+channelFraming*.21+floorFollow,focus.z);
    if(farmFraming>0){
      const position=places.farmIsland;
      const farmX=focus.x;
      const farmZ=focus.z;
      camera.position.set(
        T.MathUtils.lerp(camera.position.x,farmX,farmFraming),
        T.MathUtils.lerp(camera.position.y,9.2*tight,farmFraming),
        T.MathUtils.lerp(camera.position.z,farmZ+13.4*tight,farmFraming)
      );
      aim.set(T.MathUtils.lerp(aim.x,farmX,farmFraming),T.MathUtils.lerp(aim.y,.44,farmFraming),
        T.MathUtils.lerp(aim.z,farmZ,farmFraming));
    }
    if(inCottage){
      const position=player.room==='boutique'?places.boutiqueRoom:places.cottageRoom;
      const x=T.MathUtils.lerp(position.x,player.x,.28);
      camera.position.set(x,4.4*tight+floorFollow,position.z+6.8*tight);
      aim.set(x,.85+floorFollow,position.z-.58);
    }
    const tending=!current&&lumaWork;
    animateLuma(t,current||Boolean(tending),{
      dist:Math.hypot(luma.position.x-player.x,luma.position.z-player.z),
      speed:Math.hypot(player.vx,player.vz)
    });
    const following=current&&!reduceMotion?.76:0;
    lumaFollow=reduceMotion?0:T.MathUtils.lerp(lumaFollow,following,smoothing*.60);
    currentMat.uniforms.travelGlow.value=reduceMotion?0:lumaFollow;
    const lumaX=T.MathUtils.lerp(jelly.x,player.x+.83,lumaFollow),lumaZ=T.MathUtils.lerp(jelly.z,player.z-.72,lumaFollow);
    // First goal: Luma floats a few metres ahead of her toward the Caretaker at the plaza, and goes home when she gets close.
    const gc=STORY_CONFIG.caretaker.position,gdx=seabedFrame.x+gc.x-player.x,gdz=seabedFrame.z+gc.z-player.z,gd=Math.hypot(gdx,gdz);
    const guiding=lumaGuide&&!current&&!lumaWork&&gd>7&&player.space==='outdoor';
    lumaGuideBlend=T.MathUtils.lerp(lumaGuideBlend,guiding?1:0,smoothing*.5);
    if(guiding){const tx=player.x+gdx/gd*3.2-gdz/gd*.6,tz=player.z+gdz/gd*3.2+gdx/gd*.6;lumaGuideX=lumaGuideBlend<.05?lumaX:T.MathUtils.lerp(lumaGuideX,tx,smoothing*.6);lumaGuideZ=lumaGuideBlend<.05?lumaZ:T.MathUtils.lerp(lumaGuideZ,tz,smoothing*.6);}
    else{lumaGuideX=lumaX;lumaGuideZ=lumaZ;}
    const lumaFX=T.MathUtils.lerp(lumaX,lumaGuideX,lumaGuideBlend),lumaFZ=T.MathUtils.lerp(lumaZ,lumaGuideZ,lumaGuideBlend);
    luma.position.set(lumaFX,1.55+Math.sin(t*1.83)*.175+places.floorAt(lumaFX,lumaFZ),lumaFZ);
    luma.rotation.y=lumaGuideBlend>.05?Math.atan2(gdx,gdz):Math.sin(t*.58)*.22;
    tendRing.visible=Boolean(tending&&tending.pulse>0);
    if(tending){
      luma.position.set(tending.x,1.28+Math.sin(t*2)*.12+places.floorAt(tending.x,tending.z),tending.z);
      luma.rotation.y=tending.heading;
      if(tendRing.visible){
        tendRing.position.set(tending.x,.31+places.floorAt(tending.x,tending.z),tending.z);
        tendRing.scale.setScalar(.27+tending.pulse);
      }
    }
    reefLife.animate(t,height,player);
    for(const {blade,phase} of wavingKelp){
      blade.rotation.z=Math.sin(t*1.12+phase)*.074;
      blade.rotation.x=Math.sin(t*.71+phase)*.042;
    }
    marker.visible=false; // quests are switched off for now
    if(quest) marker.position.set(quest.x,.23+places.floorAt(quest.x,quest.z),quest.z);
    star.position.y=1.0+Math.sin(t*3)*.13;star.rotation.y=t*1.6;
    seed.visible=step===2;seed.rotation.y=t;
    pearlPickup.shell.visible=!review&&step>=2&&!style.pearlFound;
    if(pearlPickup.shell.visible) pearlPickup.animate(t);
    flowers.visible=step===4||step===5;
    for(const bloom of blooms) bloom.visible=step===5;
    crafted.visible=step>=7;
    grottoSeed.visible=step===7;
    grottoSeed.position.y=.57+Math.sin(t*3)*.13;
    grottoSeed.rotation.y=t*1.5;
    tideglass.visible=step<=8;
    kelp.visible=step===10||step===11;
    kelp.scale.y=step===11?1:.55;
    for(const tip of tips) tip.visible=step===11;
    fountain.visible=display>=0;
    if(fountain.visible){
      const spot=displaySpots[display];
      fountainPrism.rotation.y=t*.91;
      ripple.scale.setScalar(.14+(t*.47%1)*.52);
      fountain.position.set(spot.x,places.floorAt(spot.x,spot.z),spot.z);
      for(let i=0;i<droplets.length;i++){
        const angle=Math.floor(i/3)/5*tau;
        const phase=(t*.86+i%3/3)%1;
        const radius=.07+phase*.54;
        droplets[i].position.set(Math.cos(angle)*radius,.91+Math.sin(phase*Math.PI)*.49,Math.sin(angle)*radius);
      }
    }
    for(let i=0;i<pads.length;i++) pads[i].visible=step>=13&&i!==display;
    currentRibbon.visible=true;
    for(let i=0;i<motes.length;i++){
      const mote=motes[i];
      mote.visible=step>=1||current;
      if(mote.visible) {
        path.getPoint((i/motes.length+t*.23)%1,mote.position);
        mote.scale.setScalar(step===1||current?1:.52);
      }
    }
    retireFrame++;
    if(retireFrame<=60||retireFrame===240||retireFrame===900||(space!=='farm'&&!oldPlazaRetired)){oldPlazaRetired=true;retireOldPlaza();}
    const editing=editingLot;
    walkPlayer=player;
    const camEditing=editing&&!buildWalk;   // Walk mode builds with the normal chase camera instead of the overhead one
    buildGrid.visible=editing;
    homeBuild.show(editing||space==='outdoor',player.x,player.z,{level:player.level|0,editing,cutaway:buildCutaway,floor:buildFloor,walls:wallsMode,camX:camera.position.x,camZ:camera.position.z});
    {
      const near=!editing&&space==='outdoor'&&homeBuild.active&&Math.abs(player.x-buildLot.x)<lotHalf+5&&Math.abs(player.z-buildLot.z)<lotHalf+5;
      if(near!==wallsShown){wallsShown=near;wallsButton.hidden=!near;}
    }
    if(space!=='farm'){
      const villageReady=plaza.ensureLoaded();
      if(homeBuild.active&&!clearedBuild){
        clearedBuild=true;
        clearBuildLot(true);
        villageReady.then(()=>clearBuildLot(homeBuild.active));
      }
      if(OLD_LAYOUT)startSeaLife();
    } // the town and its sea life load once she leaves her Homebase
    const overPlaza=player.x>=plazaLeft-1&&player.x<24;
    // The town is a walkable meadow: she only swims over the lagoon, the pond, the open sea beyond it, or on Luma's current.
    const inWater=space==='outdoor'&&!onTownSurface&&!places.onPlazaFloor(player.x,player.z)||Boolean(current);
    player.swimY=space==="outdoor"&&!current?-.78:undefined;
    if(current||cooking||Math.hypot(player.vx,player.vz)>.34) fitting=false;
    fittingBlend+=((fitting?1:0)-fittingBlend)*(1-Math.exp(-dt*(reduceMotion?18:5.6)));
    const scooterPose=scooter.update(space==='outdoor'?(player.riding?player:player.parkedScooter):null,player.riding&&space==='outdoor',dt,reduceMotion);
    if(avatar){
      const pose=scooterPose?{...player,scooterPose}:fitting?{...player,heading:fittingHeading}:player;
      const loaded=avatar.update(pose,time,dt,inWater,current,reduceMotion,style.charmEquipped,outdoorCooking?'outdoor':cooking,floorNow);
      character.visible=!loaded&&avatar.usePlaceholder();
    }
    lastPose.x=player.x;lastPose.z=player.z;
    if(!reduceMotion&&inWater&&Math.hypot(player.vx,player.vz)>2.2){
      wakeClock+=dt;
      if(wakeClock>.14){
        wakeClock=0;
        juice.bubbles({x:player.x-Math.sin(player.heading)*.5,y:.55,z:player.z-Math.cos(player.heading)*.5});
      }
    }
    const biomeSite=biomeCookouts.get(outdoorCookoutId);
    const cookSite=placedCookout||biomeSite||hearthSite;
    const hand=biomeSite?.hand;
    const cookPoint=placedCookout?.hand??(hand?{x:biomeSite.x+hand[0],y:biomeSite.padY+hand[1],z:biomeSite.z+hand[2]}:null);
    twinklehoof.update(player,dt,{reduce:reduceMotion});
    biomeCookouts.update(player,dt,{activeId:outdoorCookoutId,lit:outdoorCooking,method:outdoorCookMethod,peerId:peerCookoutId,peerMethod:peerCookoutMethod,night:duskK,reduce:reduceMotion});
    hearth?.update(!inCottage,outdoorCooking&&!biomeSite&&!placedCookout,outdoorCookMethod,t,dt,reduceMotion);
    if(cooking&&(inCottage||outdoorCooking)&&!reduceMotion){
      const stove=places.kitchen;
      const pot=outdoorCooking&&(cookPoint||hearth)?(cookPoint||hearth.effect(outdoorCookMethod)):{x:stove.x+.10,y:1.0,z:stove.z+.10};
      if(!wasCooking){
        ['#ffd9f2','#b9ffe0','#fff0a6','#f4c6ff','#ffc2dd'].forEach((color,index)=>{
          juice.toss({x:player.x+(index-2)*.12,y:1.05,z:player.z},pot,color);
        });
      }
      steamClock+=dt;
      if(steamClock>.09){steamClock=0;juice.steam(pot);}
    }else steamClock=0;
    wasCooking=Boolean(cooking);
    dishPop.update(outdoorServe&&!inCottage?(cookPoint?{...cookPoint,y:cookPoint.y+.24}:{x:hearthSite.x,y:places.floorAt(hearthSite.x,hearthSite.z)+1.28,z:hearthSite.z+.40}):inCottage?{x:places.kitchen.x+.10,y:1.0,z:places.kitchen.z+.10}:null);
    bedPulse=Math.max(0,bedPulse-dt*2.4);
    farmBedGlow.scale.setScalar((1+bedPulse*.22)*places.farmIsland.scale/16);
    props?.update(t);
    juice.update(dt,{reduce:reduceMotion,viewHeight:height,fov:camera.fov});
    furniture.tick(dt);
    if(cottageArea.visible)furniture.fadeWalls(player.x-places.cottageRoom.x,player.z-places.cottageRoom.z,dt);
    character.position.set(player.x,.28+floorFollow+Math.sin(t*3.4)*.06+(current?Math.sin(t*5)*.12+.24:0),player.z);
    character.rotation.y=player.heading;
    const swim=Math.min(1,Math.hypot(player.vx,player.vz)/6);
    body.rotation.x=-.12-swim*.38;
    tail.rotation.y=Math.sin(t*(3+swim*7))*(.08+swim*.26);
    tail.rotation.x=Math.sin(t*(3+swim*7))*.11;
    if(review){
      review.actor.position.set(player.x,.084,player.z);
      review.actor.rotation.y=player.heading;
      if(review.faceView){
        const distance=Math.max(.50,.48/Math.min(camera.aspect,1));
        camera.position.set(player.x+.11,review.eyeHeight+.026,player.z+distance);
        aim.set(player.x,review.eyeHeight-.019,player.z);
      } else if(review.closeUp){
        const distance=Math.max(2.06,2.07/Math.min(camera.aspect,1));
        camera.position.set(player.x+.52,1.34,player.z+distance);
        aim.set(player.x,.78,player.z);
      }
    } else if(fittingBlend>.002){
      const distance=Math.max(2.8,2.9/camera.aspect**.51)*fittingZoom;
      camera.position.lerp(new T.Vector3(player.x+(fittingFrame?0:.52),1.56,player.z+distance),fittingBlend);
      aim.lerp(new T.Vector3(player.x,.80,player.z),fittingBlend);
    }
    if(!review){
      targetYaw=wrapAngle(targetYaw+pilotControls.consumeTurn());
      const response=reduceMotion?1:1-Math.exp(-dt*15);
      yaw=wrapAngle(yaw+wrapAngle(targetYaw-yaw)*response);
      pitch=T.MathUtils.lerp(pitch,targetPitch,response);
      zoom=T.MathUtils.lerp(zoom,targetZoom,response);
      pilotLookUp=skyTransition(pilotLookUp,pilotControls.skyFraming()&&sky.visible&&!camEditing&&!cineCam&&!fitting&&!huntOn,dt,reduceMotion);
      if(Math.abs(yaw)+Math.abs(pitch)+Math.abs(zoom-1)+pilotLookUp>.0001){
        offset.subVectors(camera.position,aim);
        const distance=Math.max(lastSpace==='cottage'?2.55:1.15,offset.length()*zoom);
        const azimuth=Math.atan2(offset.x,offset.z)+yaw;
        const elevation=T.MathUtils.clamp(Math.atan2(offset.y,Math.hypot(offset.x,offset.z))+pitch-pilotLookUp*.52,.18,1.27);
        const centered=T.MathUtils.smoothstep(zoom,.12,.5);
        aim.x=T.MathUtils.lerp(player.x,aim.x,centered);
        aim.y=T.MathUtils.lerp(.79,aim.y,centered);
        aim.z=T.MathUtils.lerp(player.z,aim.z,centered);
        camera.position.copy(aim).add(offset.setFromSphericalCoords(distance,Math.PI/2-elevation,azimuth));
        camera.position.y=Math.max(lastSpace==='cottage'?1.02:.55,camera.position.y);
      }
    }
    // Dress Up: slide the picture so she stands in the part of the screen the phone leaves free.
    if(fittingFrame&&fittingBlend>.002){
      const w=viewWidth||canvas.clientWidth,h=viewHeight||canvas.clientHeight;
      camera.setViewOffset(w,h,(w/2-fittingFrame.x*w)*fittingBlend,(h/2-fittingFrame.y*h)*fittingBlend,w,h);viewShifted=true;
    }else if(viewShifted){camera.clearViewOffset();viewShifted=false;}
    const cookingTarget=inCottage&&cooking?1:0;
    cookingBlend=T.MathUtils.lerp(cookingBlend,cookingTarget,reduceMotion?1:1-Math.exp(-dt*6.3));
    if(cookingBlend>.002){
      const stove=places.kitchen;
      const narrow=Math.max(1,Math.min(1.48,(1.1/camera.aspect)**.53));
      // aimed between the stove and where she stands, and a little low, so both clear the cooking panel at the bottom of the screen
      cookingAim.set(stove.x+.02,.58,stove.z+.45);
      cookingCamera.set(cookingAim.x+3.0*narrow,1.5+.20*(narrow-1),cookingAim.z+1.5*narrow);
      camera.position.lerp(cookingCamera,cookingBlend);
      aim.lerp(cookingAim,cookingBlend);
    }
    if(inCottage||camEditing||cineCam)outdoorCookBlend=0;
    else outdoorCookBlend=T.MathUtils.lerp(outdoorCookBlend,outdoorCooking?1:0,reduceMotion?1:1-Math.exp(-dt*4.2));
    if(outdoorCookBlend>.002){
      // Orbit from the normal chase view to a front three-quarter angle.
      // Polar motion goes around the hearth instead of crossing through it.
      const f=outdoorCookBlend, floor=biomeSite?biomeSite.padY+biomeSite.cook.position[1]:places.floorAt(hearthSite.x,hearthSite.z);
      if(biomeSite)cookingAim.set(biomeSite.x+biomeSite.cook.position[0],floor+1.05,biomeSite.z+biomeSite.cook.position[2]-.38);
      else cookingAim.set(hearthSite.x-.20,floor+.97,hearthSite.z+.66);
      outdoorOrbit.copy(camera.position).sub(cookingAim);
      const az0=Math.atan2(outdoorOrbit.x,outdoorOrbit.z),az1=biomeSite?Math.atan2(-2.5,3.25):Math.atan2(-2.95,-2.22);
      const a=az0+Math.atan2(Math.sin(az1-az0),Math.cos(az1-az0))*f;
      const radius=T.MathUtils.lerp(Math.hypot(outdoorOrbit.x,outdoorOrbit.z),biomeSite?4.6:3.45,f);
      camera.position.set(cookingAim.x+Math.sin(a)*radius,T.MathUtils.lerp(camera.position.y,floor+1.72,f),cookingAim.z+Math.cos(a)*radius);
      aim.lerp(cookingAim,f);
    }
    if(camEditing){
      const range=Math.max(1,Math.min(1.9,1/Math.max(.45,camera.aspect)));
      const zoom=lotHalf/3;
      const distance=buildOverhead?.01:9.4*range*zoom;
      const heading=buildAngle+(buildOverhead?0:Math.PI/5);
      aim.set(buildLot.x,buildLot.y+(buildOverhead?0:1),buildLot.z);
      camera.position.set(aim.x+Math.sin(heading)*distance,(buildOverhead?13.4:5.8)*range*zoom,aim.z+Math.cos(heading)*distance);
    }
    // Hunting: the camera eases in over her shoulder toward the animal she is aiming at, and eases back when the hunt ends.
    huntBlend+=((huntOn?1:0)-huntBlend)*(reduceMotion?1:1-Math.exp(-dt*3.4));
    if(huntBlend>.002&&!camEditing){
      const dx=huntFocus.x-player.x,dz=huntFocus.z-player.z,dl=Math.max(.001,Math.hypot(dx,dz)),ux=dx/dl,uz=dz/dl;
      const floor=Math.max(0,places.floorAt(player.x,player.z));
      huntCamTo.set(player.x-ux*3.3-uz*.9,floor+1.85,player.z-uz*3.3+ux*.9);
      huntAimTo.set(huntFocus.x,huntFocus.y+.4,huntFocus.z);
      camera.position.lerp(huntCamTo,huntBlend);aim.lerp(huntAimTo,huntBlend);
    }
    if(cineCam){const c=cineCam(dt,{pos:camera.position.toArray(),look:aim.toArray()});if(c){camera.position.set(c.pos[0],c.pos[1],c.pos[2]);aim.set(c.look[0],c.look[1],c.look[2]);}else cineCam=null;}   // cutscene camera
    // Hills: the camera never sits in the ground, and the ground never comes between her and the camera. Sample the terrain along the line from her to the camera and lift just enough to clear it.
    if(!cineCam&&space==='outdoor'&&!camEditing&&outdoorCookBlend<.25){
      let need=0;
      for(let k=3;k<=5;k++){   // only the far part of the line: the ground right beside her is never the problem
        const f=k/5,sx=aim.x+(camera.position.x-aim.x)*f,sz=aim.z+(camera.position.z-aim.z)*f;
        const ground=Math.max(0,places.floorAt(sx,sz)),rayY=aim.y+(camera.position.y-aim.y)*f;
        need=Math.max(need,(ground+(k===5?1.3:.7)-rayY)/f);
      }
      need=Math.min(2.6,Math.max(0,need));   // a small lift at most, so the view never swings to top-down and zoom always works
      camHillLift+=(need-camHillLift)*(1-Math.exp(-dt*(need>camHillLift?14:3)));
      camera.position.y+=Math.max(0,camHillLift);
    }else camHillLift=0;
    if(pilotLookUp>.001&&sky.visible&&!camEditing&&!cineCam&&!fitting&&!huntOn&&!outdoorCooking){
      camera.position.y+=pilotLookUp*1.6;
      aim.y+=pilotLookUp*9.2;
    }
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    const showPilot=sky.visible&&!editing&&(!cineCam||document.body.classList.contains('sv-world-building'));
    const skyDt=lastSkyTime===null?dt:Math.min(1.5,Math.max(0,time-lastSkyTime));lastSkyTime=time;
    const canPreview=showPilot&&!fitting&&!huntOn&&!outdoorCooking&&!document.body.classList.contains('title-open')&&document.getElementById('game-ui')?.hidden===false;
    pilotControls.visible(canPreview);
    pilotNight=skyTransition(pilotNight,pilotControls.selection(),skyDt,reduceMotion);
    // Preserve the native indoor and cutscene state; visual mutations are scoped to this draw.
    skyMat.uniforms.pilotEnabled.value=showPilot?1:0;
    skyMat.uniforms.paintingReady.value=showPilot&&paintReady?1:0;
    skyMat.uniforms.paintTime.value=reduceMotion?0:t;
    const phase=pilotControls.phase();
    paintTarget.set(phase===0?1:0,phase===1?1:0,phase===2?1:0,phase===3?1:0);
    paintWeights.lerp(paintTarget,reduceMotion?1:1-Math.exp(-Math.min(1.5,Math.max(0,skyDt))*2.7));
    if(Math.abs(paintWeights.x-paintTarget.x)+Math.abs(paintWeights.y-paintTarget.y)+Math.abs(paintWeights.z-paintTarget.z)+Math.abs(paintWeights.w-paintTarget.w)<.002)paintWeights.copy(paintTarget);
    cloudGroup.visible=!showPilot||!paintReady;
    paintedClouds.group.visible=showPilot&&paintReady;
    paintedClouds.update(t,reduceMotion);
    // The older mermaid backdrop must not draw over the new outdoor sky.

    if(showPilot)sky.position.copy(camera.position);
    if(!showPilot){
      gameNightGlow=0;plaza.setNightGlow?.(0);
      if(pilotWasVisible){
        for(const [mat,base] of pilotClouds){mat.color.copy(base.color);mat.opacity=base.opacity;}
        pilotWasVisible=false;
      }
      skyMat.uniforms.nightBlend.value=0;
      compactRender.render(camera,aim,space==='outdoor'&&!OLD_LAYOUT,(s,c)=>renderer.draw(s,c));
      return;
    }
    pilotWasVisible=true;
    const q=pilotNight;
    gameNightGlow=q;plaza.setNightGlow?.(q);
    skyMat.uniforms.nightBlend.value=q;
    for(const mat of pilotClouds.keys()){
      mat.color.copy(pilotPalette.cloudDay).lerp(pilotPalette.cloudNight,q);
      mat.opacity=.72-.27*q;
    }
    const sunI=sun.intensity,ambientI=skylight.intensity,fillI=fill.intensity,envI=scene.environmentIntensity,shadowI=sun.shadow.intensity;
    pilotBase.sun.copy(sun.color);pilotBase.sky.copy(skylight.color);pilotBase.ground.copy(skylight.groundColor);
    pilotBase.fill.copy(fill.color);pilotBase.fog.copy(scene.fog.color);pilotBase.background.copy(scene.background);
    sun.color.lerp(morningKey,paintWeights.x*.75).lerp(eveningKey,paintWeights.z*.83).lerp(pilotPalette.moonKey,q);
    sun.intensity*=1-.16*paintWeights.x-.30*paintWeights.z;
    skylight.color.lerp(morningAmbient,paintWeights.x*.50).lerp(eveningAmbient,paintWeights.z*.55);
    scene.fog.color.lerp(morningFog,paintWeights.x*.44).lerp(eveningFog,paintWeights.z*.50);
    sun.intensity*=1-.77*q;
    skylight.color.lerp(pilotPalette.ambientSky,q);skylight.groundColor.lerp(pilotPalette.ambientGround,q);
    skylight.intensity*=1-.13*q;
    fill.color.lerp(pilotPalette.nightFill,q);fill.intensity*=1+.06*q;
    scene.environmentIntensity*=1-.30*q;
    sun.shadow.intensity*=1-.28*q;
    scene.fog.color.lerp(pilotPalette.fogDay,.39).lerp(pilotPalette.fogNight,q);
    scene.background.copy(scene.fog.color);
    const priorBackdrop=underwater.setBackdropVisible(false);
    try{
      compactRender.render(camera,aim,space==='outdoor'&&!OLD_LAYOUT,(s,c)=>renderer.draw(s,c));
    }finally{
      underwater.setBackdropVisible(priorBackdrop);
      sun.color.copy(pilotBase.sun);sun.intensity=sunI;
      skylight.color.copy(pilotBase.sky);skylight.groundColor.copy(pilotBase.ground);skylight.intensity=ambientI;
      fill.color.copy(pilotBase.fill);fill.intensity=fillI;scene.environmentIntensity=envI;sun.shadow.intensity=shadowI;
      scene.fog.color.copy(pilotBase.fog);scene.background.copy(pilotBase.background);
    }
  }

  const buildPlaneBase=-(.12+buildLot.y); // picking plane sits on the lot's pad
  const buildPlane=new T.Plane(new T.Vector3(0,1,0),buildPlaneBase);
  const buildHit=new T.Vector3();

  function screenRay(x,y,visual=false){
    const rect=canvas.getBoundingClientRect();
    pickRay.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),compactRender.camera()??camera);
    if(!visual)compactRender.rayToLogical(pickRay.ray);
    return pickRay;
  }
  function worldBuildPick(x,y,objects){
    const ray=screenRay(x,y,true).ray.clone(), a=new T.Vector3();
    const terrainAt=(X,Z)=>places.buildTerrainAt?.(X,Z)??places.floorAt(X,Z);
    const sample=t=>{ray.at(t,a);compactRender.unpack(a);return a.y-terrainAt(a.x,a.z);};
    let hi=1,lo=0;
    while(hi<580&&sample(hi)>0){lo=hi;hi+=Math.max(1,hi*.047);}
    let ground=null;
    if(hi<580){for(let i=0;i<14;i++){const m=(hi+lo)*.5; if(sample(m)>0)lo=m;else hi=m;}
      sample(hi);ground={x:a.x,y:a.y,z:a.z};}
    if(!objects)return ground;
    objects.updateMatrixWorld(true);
    const cast=screenRay(x,y,true),origin=cast.ray.origin.clone();let best=null;
    for(const obj of objects.children){
      if(!obj.visible||!obj.userData.worldBuildId)continue;
      const v=obj.getWorldPosition(new T.Vector3()),lx=v.x-seabedFrame.x,lz=v.z-seabedFrame.z;
      const offset=compactRender.enabled?new T.Vector3(compactX.map(lx)-lx,0,compactZ.map(lz)-lz):new T.Vector3();
      cast.ray.origin.copy(origin).sub(offset);
      for(const hit of cast.intersectObject(obj,true)){
        if(best&&hit.distance>=best.distance)continue;
        const hitV=hit.point;
        if(ground&&hitV.y<ground.y-.35)continue;
        best={id:obj.userData.worldBuildId,x:hitV.x,y:hitV.y,z:hitV.z,ground,distance:hit.distance};
      }
    }
    cast.ray.origin.copy(origin);
    if(best)return best;
    return ground;
  }
  function pick(x,y){
    return compactRender.unpack(screenRay(x,y,true).ray.intersectPlane(plane,new T.Vector3()));
  }
  const bedHit=new T.Vector3();
  function pickFarmBed(x,y){
    if(!farmArea.group.visible&&!homeField.group.visible)return -1;
    const ray=screenRay(x,y).ray;
    let picked=-1,nearest=Infinity;
    farmBedBoxes.forEach((box,index)=>{
      if(places.fieldPlots[index].retired||!ray.intersectBox(box,bedHit))return;
      const distance=ray.origin.distanceToSquared(bedHit);
      if(distance<nearest){nearest=distance;picked=index;}
    });
    return picked;
  }
  function hitsWardrobe(x,y){
    return cottageArea.visible&&screenRay(x,y).intersectObject(wardrobe,true).length>0;
  }
  function hitsKitchen(x,y){
    return cottageArea.visible&&screenRay(x,y).intersectObject(kitchen,true).length>0;
  }
  function hitsMoonlacePearl(x,y){
    return pearlPickup.shell.visible&&screenRay(x,y).ray.intersectsSphere(pearlHit);
  }
  function inspect() {
    let objects=0,meshes=0,lights=0;
    scene.traverse(object=>{objects++;if(object.isMesh)meshes++;if(object.isLight)lights++;});
    const regionDetails=Object.fromEntries(
      [sunpetalDetails,moonlaceDetails,currentRibbon,fountain,homeStations,glassfin].map(group=>{
        let childMeshes=0,instances=0;
        group.traverse(object=>{
          if(object.isMesh) childMeshes++;
          if(object.isInstancedMesh) instances+=object.count;
        });
        return [group.name,{meshes:childMeshes,instances}];
      })
    );
    return {
      objects,meshes,lights,regionDetails,imported:{...environment?.imported,...regionalArt?.imported},avatar:avatar?.appearance(),
      landmarks: [home.name,sunpetalDetails.name,moonlaceDetails.name,currentRibbon.name,fountain.name],
      placements: displaySpots.map(spot=>({name:spot.name,x:spot.x,z:spot.z})),
      fountain: {visible:fountain.visible,x:fountain.position.x,z:fountain.position.z},
      moonlacePearl:{visible:pearlPickup.shell.visible,x:moonlacePearl.x,z:moonlacePearl.z},
      homestead:{farmVisible:farmArea.group.visible,beds:places.fieldPlots.length,kitchenVisible:cottageArea.visible,
        kitchenAsset:kitchen.children[0]?.name,wardrobeAsset:wardrobe.children[0]?.name,wardrobeInside:wardrobe.parent===cottageArea},
      camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw,pitch,zoom}
    };
  }
  // Doors: finds the door leaf of whichever building stands at a doorway (a node named like Door, not its frame or handle) and swings it open or shut.
  const doorSwings=[],doorPoint=new T.Vector3();
  function swingDoor(x,z,open){
    let best,bd=4.5;
    plaza.group.traverse(o=>{
      if(!/door/i.test(o.name)||/frame|knob|handle|mat|step|sign|window|lantern|light|arch/i.test(o.name))return;
      o.getWorldPosition(doorPoint);const d=Math.hypot(doorPoint.x-x,doorPoint.z-z);
      if(d<bd){bd=d;best=o;}
    });
    if(!best)return;
    if(best.userData.closedY===undefined)best.userData.closedY=best.rotation.y;
    doorSwings.push({node:best,from:best.rotation.y,to:best.userData.closedY+(open?-1.6:0),t:0});
  }
  function updateDoors(dt){
    for(let i=doorSwings.length-1;i>=0;i--){
      const s=doorSwings[i];s.t=Math.min(1,s.t+dt/.45);const e=s.t*s.t*(3-2*s.t);
      s.node.rotation.y=s.from+(s.to-s.from)*e;
      if(s.t>=1)doorSwings.splice(i,1);
    }
  }
  return {
    setCinematic(fn){cineCam=fn||null;},
    worldBuildPick,nightGlowLevel:()=>gameNightGlow,
    focusSeaLoop(x,z){focus.x=x;focus.z=z;lastPose.x=x;lastPose.z=z;},
    // aim the camera at an animal (world metres), or release it
    huntView(on,x=0,y=0,z=0){huntOn=!!on;if(on)huntFocus.set(x,y,z);},
    // where a world point lands on the screen, in page pixels; null when it is behind the camera
    project(x,y,z){
      if(!compactRender.project(projV,x,y,z))projV.set(x,y,z).project(camera);if(projV.z>1||projV.z<-1)return null;
      const r=canvas.getBoundingClientRect();return {x:r.left+(projV.x*.5+.5)*r.width,y:r.top+(-projV.y*.5+.5)*r.height};
    },
    get caretaker(){return caretaker;},get elena(){return elena;},get noticeBoard(){return noticeBoardPos;},get shopkeepers(){return shopkeepers;},get scene(){return scene;},
    playFarm:(...args)=>avatar?.playFarm(...args),
    playEmote:name=>avatar?.playEmote(name)??false,
    stopEmote:()=>avatar?.stopEmote(),
    isEmoting:()=>avatar?.isEmoting()??false,
    cancelFarm:()=>avatar?.cancelFarm(),
    fishPose:name=>avatar?.fishPose(name)??false,
    fishTip:out=>avatar?.fishTip(out)??false,
    huntPose:name=>avatar?.huntPose(name)??false,
    huntShot:(p,d)=>avatar?.huntShot(p,d)??false,
    isFarming:()=>avatar?.isFarming(),
    canJump:()=>avatar?.canJump(),
    hasOutdoorHearth:()=>hearth?.loaded??false,
    biomeCookout:id=>biomeCookouts.get(id),
    nearbyBiomeCookout:(p,seat)=>biomeCookouts.nearby(p,seat),
    canPicnicSit:p=>avatar?.canPicnicSit(p)??false,
    hitsBiomeCookout:(x,y,p)=>biomeCookouts.hit(screenRay(x,y).ray,p),
    biomeCookoutBlocked:(x,z,margin)=>biomeCookouts.blocked(x,z,margin),
    closestBiomeCookout:p=>biomeCookouts.closestDistance(p),
    hitsOutdoorHearth:(x,y)=>hearth?.hit(screenRay(x,y).ray)??false,
    swingDoor,updateDoors,render,pick,pickFarmBed,hitsWardrobe,hitsKitchen,hitsMoonlacePearl,inspect,setQuality,setFitting:(value,{heading=.15,frame=null,zoom=1}={})=>{fitting=value;fittingHeading=heading;fittingFrame=frame;fittingZoom=zoom;},
    prepareScooter:scooter.prepare,scooterStatus:scooter.status,
    rotateCamera,zoomCamera,resetCamera,cameraHeading:()=>yaw,setLook,setDusk,duskLevel:()=>duskK,
    prepareArea:area=>regionalArt?.ensure(area),
    isBuildLotActive:()=>homeBuild.active,
    homeInterior:()=>homeInterior,
    // Point Build Mode at the home the player owns.
    setBuildHome(house){
      if(!OLD_LAYOUT)return; // cleared map: the Build Mode lot stays on its pad in her hub
      if(!house||buildLot.id===house.id)return;
      clearBuildLot(false);
      retargetBuildLot(house);
      homeBuild.moveTo(buildLot.x,buildLot.z);
      buildGrid.position.set(buildLot.x,buildLot.y+.105,buildLot.z);
      homeBuild.set(loadBuildLot());syncGrass();
      clearedBuild=false;
    },
    buildLotBlocked:(x,z,level)=>homeBuild.blocked(x,z,level|0),
    toggleHomeDoor:(key)=>homeBuild.toggleDoor(key),
    beginBuild(){
      editingLot=true;buildWalk=false;
      lastDraftLayout=null;
      buildAngle=0;
      buildOverhead=true;
      buildCutaway=true;
    },
    draftBuild(layout){
      if(lastDraftLayout!==layout){
        lastDraftLayout=layout;
        homeBuild.set(layout);syncGrass();
        clearedBuild=false;
      }
    },
    endBuild(saved){
      editingLot=false;buildWalk=false;
      lastDraftLayout=null;
      buildCursor.visible=false;
      buildGrid.visible=false;
      homeBuild.set(saved);syncGrass();
      clearBuildLot(!!saved);
      clearedBuild=false;
      resetCamera();
    },
    // Walk mode: she moves around her lot with the chase camera, and a cursor sits a step and a half in front of her.
    walkBuild(on){buildWalk=!!on&&editingLot;resetCamera();},
    get walkingBuild(){return buildWalk;},
    walkPoint(){
      if(!buildWalk||!walkPlayer)return null;
      const h=walkPlayer.heading||0,reach=buildLot.cell*1.5;
      const x=(walkPlayer.x+Math.sin(h)*reach-buildLot.x+lotHalf)/buildLot.cell,z=(walkPlayer.z+Math.cos(h)*reach-buildLot.z+lotHalf)/buildLot.cell;
      if(x<0||z<0||x>=buildLot.size||z>=buildLot.size)return null;
      return [x,z];
    },
    turnBuild(){buildAngle+=Math.PI/2;},
    overheadBuild(value){buildOverhead=value;},
    cutawayBuild(value){buildCutaway=value;},
    // Which floor Build Mode is editing (1 or 2). The picking plane and the grid rise with it.
    setBuildFloor(n){buildFloor=n===2?2:1;buildPlane.constant=buildFloor===2?-(.12+2.2+buildLot.y):buildPlaneBase;buildGrid.position.y=buildLot.y+(buildFloor===2?2.2:0)+.105;},
    buildPoint(event,clamp){
      const ray=screenRay(event.clientX,event.clientY).ray;
      const hit=ray.intersectPlane(buildPlane,buildHit);
      if(!hit)return null;
      const point=[(hit.x-buildLot.x+lotHalf)/buildLot.cell,(hit.z-buildLot.z+lotHalf)/buildLot.cell];
      if(!clamp&&point.some(value=>value<0||value>=buildLot.size))return null;
      return point.map(value=>Math.max(0,Math.min(buildLot.size-.0001,value)));
    },
    highlightBuild(point,axis){
      buildCursor.visible=!!point;
      if(!point)return;
      const [x,z]=point;
      buildCursor.position.set(buildLot.x-lotHalf+x*buildLot.cell,buildLot.y+.12+(buildFloor===2?2.2:0),buildLot.z-lotHalf+z*buildLot.cell);
      buildCursor.scale.set(buildLot.cell*(axis==='v'?.18:.92),buildLot.cell*(axis==='h'?.18:.92),1);
    },
    dispose(){
      paintDisposed=true;paintedClouds.dispose();
      scooter.dispose();
      homeBuild.dispose();wallsButton.remove();
      for(const object of [buildGrid,buildCursor]){object.geometry.dispose();object.material.dispose();}
      hearth?.dispose();
      biomeCookouts.dispose();
      plaza.disposeAmbientWildlife?.();
      twinklehoof.dispose();
      juice.dispose();
      regionalArt?.dispose();
      environment?.dispose();
      staticArt?.dispose();
      tableFood.dispose();
      renderer.dispose?.();
    },
    celebrate(kind,detail={}){
      if(effectsReduced)return;
      const bed=detail.bed>=0?places.fieldPlots[detail.bed]:undefined;
      if(bed){
        juice.celebrate(kind,{x:bed.x,y:.3,z:bed.z,color:detail.color});
        bedPulse=1;
      }else if(kind!=='ask'){
        juice.celebrate(kind,{x:lastPose.x,y:.2,z:lastPose.z,color:detail.color});
      }
      if(kind==='meal')avatar?.react('taste');
      else if(kind==='plant'||kind==='harvest'||kind==='pearl'||kind==='charm')avatar?.react('cheer');
      if(kind==='harvest'||kind==='meal'||kind==='ask'||kind==='pearl'||kind==='charm')emoteLuma?.('excited');
    },
    equip:id=>avatar?.equip(id),
    setFurniture:(items,selected)=>furniture.setLayout(items,selected),
    tableFoodSlots:()=>tableFoodActive?furniture.tableSurfaces():[],
    furnitureSolids:()=>cottageArea.visible?furniture.solids():[],
    pickFurniture:(x,y)=>cottageArea.visible?furniture.pick(screenRay(x,y).ray):'',
    ready:Promise.all([environment?.ready,avatarReady])
  };
}


