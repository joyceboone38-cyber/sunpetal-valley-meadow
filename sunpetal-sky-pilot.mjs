// Outdoor sky controls and shader. This visual setting never alters saves or game time.
export function skyTransition(value, night, dt, reduceMotion=false) {
  const target=night?1:0;
  if(reduceMotion)return target;
  const next=value+(target-value)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*2.7));
  return Math.abs(next-target)<.002?target:next;
}
export function createSkyControls(doc) {
  const controls=doc.getElementById('sky-pilot');
  const day=doc.getElementById('sky-pilot-day'),night=doc.getElementById('sky-pilot-night');
  const horizon=doc.getElementById('sky-pilot-horizon');
  let nightOn=false, skyFraming=false;
  horizon?.addEventListener('click',()=>{
    skyFraming=!skyFraming;
    horizon.setAttribute('aria-pressed',String(skyFraming));
  });
  function select(value){
    nightOn=value;
    day?.setAttribute('aria-pressed',String(!value));
    night?.setAttribute('aria-pressed',String(value));
  }
  day?.addEventListener('click',()=>select(false));
  night?.addEventListener('click',()=>select(true));
  return {selection:()=>nightOn, skyFraming:()=>skyFraming, visible(value){if(controls&&controls.hidden===value)controls.hidden=!value;}};
}

export const PILOT_SKY_FRAGMENT=`
varying vec3 vDir;
uniform vec3 sunDir, sunColor, moonDir, top, mid, low;
uniform vec3 dayTop,dayMid,dayLow,nightTop,nightMid,nightLow;
uniform float nightBlend, pilotEnabled;
float pilotHash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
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
  float h=max(0.,direction.y);
  float rise=smoothstep(0.,.28,h), zenith=smoothstep(.14,.91,h);
  vec3 day=mix(mix(dayLow,dayMid,rise),dayTop,zenith);
  float sun=max(dot(direction,sunDir),0.);
  day+=sunColor*(pow(sun,10.)*.13+pow(sun,70.)*.18);
  day=mix(day,vec3(1.,.96,.81),smoothstep(.9993,.99965,sun)*.94);
  vec3 night=mix(mix(nightLow,nightMid,rise),nightTop,zenith);
  if(nightBlend>.001){
    float facing=dot(direction,moonDir);
    vec3 u=normalize(cross(vec3(0.,1.,0.),moonDir));
    vec3 v=cross(moonDir,u);
    vec2 p=vec2(dot(direction,u),dot(direction,v));
    if(facing>.92){
      const float r=.022;
      float sunlit=1.-smoothstep(r-.0015,r+.0015,length(p));
      float shadow=1.-smoothstep(r*.93,r*1.03,length(p-vec2(.009,.004)));
      night+=vec3(.50,.27,.075)*exp(-length(p)*43.)*.20;
      night=mix(night,vec3(1.51,1.20,.59),sunlit*(1.-shadow));
    }
    vec2 coord=vec2(atan(direction.x,-direction.z)*.15915494+.5,h)*vec2(154.,54.);
    vec2 id=floor(coord);
    vec2 jitter=vec2(pilotHash(id+3.),pilotHash(id+18.))*.5+.25;
    float key=pilotHash(id);
    float star=(1.-smoothstep(.021,.089,length(fract(coord)-jitter)))*step(.86,key);
    night+=vec3(.82,.86,1.)*star*smoothstep(.035,.19,h)*(.35+.32*key)*(1.-smoothstep(.995,1.,facing));
  }
  gl_FragColor=vec4(mix(day,night,nightBlend),1.);
  #include <colorspace_fragment>
}`;
