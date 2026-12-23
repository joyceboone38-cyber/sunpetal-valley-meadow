import { LAYERED_SKY_GLSL } from './layered-sky.mjs?v=2';
// Outdoor sky controls and shader. This visual setting never alters saves or game time.
export function skyTransition(value, night, dt, reduceMotion=false) {
  const target=night?1:0;
  if(reduceMotion)return target;
  const next=value+(target-value)*(1-Math.exp(-Math.max(0,Math.min(1.5,dt))*2.7));
  return Math.abs(next-target)<.002?target:next;
}
export function createSkyControls(doc) {
  const controls=doc.getElementById('sky-pilot');
  const day=doc.getElementById('sky-pilot-day'),night=doc.getElementById('sky-pilot-night');
  const horizon=doc.getElementById('sky-pilot-horizon');
  const params=new URLSearchParams(doc.defaultView?.location.search||'');
  const stages=['dawn','day','dusk','night'];
  let phase=Math.max(0,stages.indexOf(params.get('sky')||'day')), skyFraming=params.get('look')==='1', queuedTurn=0;
  horizon?.setAttribute('aria-pressed',String(skyFraming));
  doc.getElementById("sky-pilot-turn")?.addEventListener("click",()=>{queuedTurn+=Math.PI/2;});
  const dawn=doc.getElementById('sky-pilot-dawn'),dusk=doc.getElementById('sky-pilot-dusk');
  horizon?.addEventListener('click',()=>{
    skyFraming=!skyFraming;
    horizon.setAttribute('aria-pressed',String(skyFraming));
  });
  function select(value){phase=value;for(const [button,i] of [[dawn,0],[day,1],[dusk,2],[night,3]])button?.setAttribute('aria-pressed',String(i===phase));}
  select(phase);
  day?.addEventListener('click',()=>select(1));
  night?.addEventListener('click',()=>select(3));
  dawn?.addEventListener('click',()=>select(0));dusk?.addEventListener('click',()=>select(2));
  return {selection:()=>phase===3, phase:()=>phase, skyFraming:()=>skyFraming, consumeTurn(){const turn=queuedTurn;queuedTurn=0;return turn;}, visible(value){if(controls&&controls.hidden===value)controls.hidden=!value;}};
}

export const PILOT_SKY_FRAGMENT=`
varying vec3 vDir;
uniform vec3 sunDir, sunColor, moonDir, top, mid, low;
uniform vec3 dayTop,dayMid,dayLow,nightTop,nightMid,nightLow;
uniform float nightBlend, pilotEnabled, paintingReady, paintTime;
uniform sampler2D livingAtlas;
uniform vec4 paintWeights;
float pilotHash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}

${LAYERED_SKY_GLSL}

void main(){
  vec3 direction=normalize(vDir);
  if(pilotEnabled<.5){
    float originalHeight=clamp(vDir.y,-.2,1.);
    vec3 originalColor=mix(low,mid,smoothstep(0.,.22,originalHeight));
    originalColor=mix(originalColor,top,smoothstep(.18,.85,originalHeight));
    float d=max(dot(direction,sunDir),0.);
    originalColor+=sunColor*(pow(d,6.)*.28+pow(d,64.)*.45);
    originalColor=mix(originalColor,vec3(1.,.98,.92),smoothstep(.9992,.9996,d));
    gl_FragColor=vec4(originalColor,1.);
    return;
  }
  vec3 color=vec3(0.);
  if(paintWeights.x>.001)color+=skyPhase(direction,0.,paintTime)*paintWeights.x;
  if(paintWeights.y>.001)color+=skyPhase(direction,1.,paintTime)*paintWeights.y;
  if(paintWeights.z>.001)color+=skyPhase(direction,2.,paintTime)*paintWeights.z;
  if(paintWeights.w>.001)color+=skyPhase(direction,3.,paintTime)*paintWeights.w;
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`;

