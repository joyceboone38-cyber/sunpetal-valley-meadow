// Layered storybook atmosphere. No panorama texture is projected around
// the player: each painted cloud has its own plane in three-dimensional space.
export const LAYERED_SKY_GLSL = `
float cloudHash(vec3 p){p=fract(p*.3183099+vec3(.1,.19,.43));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float softNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(cloudHash(i),cloudHash(i+vec3(1,0,0)),f.x),mix(cloudHash(i+vec3(0,1,0)),cloudHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(cloudHash(i+vec3(0,0,1)),cloudHash(i+vec3(1,0,1)),f.x),mix(cloudHash(i+vec3(0,1,1)),cloudHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 celestial(float a,float e){return vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));}
float disc(vec3 d,vec3 c,float r){return 1.-smoothstep(r-.0015,r+.0015,length(d-c));}
vec3 skyPhase(vec3 d,float phase,float t){
 float h=max(d.y,0.);
 vec3 low,mid,zen;
 if(phase<.5){low=vec3(1.,.56,.30);mid=vec3(.64,.36,.52);zen=vec3(.25,.24,.58);}
 else if(phase<1.5){low=vec3(.46,.71,.89);mid=vec3(.15,.43,.75);zen=vec3(.035,.19,.44);}
 else if(phase<2.5){low=vec3(1.,.39,.21);mid=vec3(.53,.22,.46);zen=vec3(.16,.11,.36);}
 else{low=vec3(.078,.102,.245);mid=vec3(.021,.036,.143);zen=vec3(.007,.009,.043);}
 vec3 c=mix(low,mid,smoothstep(0.,.38,h));c=mix(c,zen,smoothstep(.24,1.,h));
 if(phase<2.5){
  vec3 sun=phase<.5?celestial(-.62,.17):phase<1.5?celestial(.05,.59):celestial(.72,.15);
  float r=length(d-sun);
  vec3 su=normalize(cross(vec3(0.,1.,0.),sun));vec3 sv=cross(sun,su);
  float angle=atan(dot(d,sv),dot(d,su));
  // A soft atmospheric scattering halo with irregular, subdued rays.
  float rays=pow(.5+.5*sin(angle*12.+.6*sin(angle*5.)),5.);
  float rayMask=exp(-r*r*(phase==1.?30.:13.))*smoothstep(.032,.070,r);
  c+=vec3(.94,.58,.26)*rays*rayMask*(phase==1.?.037:.092);
  c+=vec3(.92,.40,.14)*exp(-r*r*(phase==1.?8.:3.))*(phase==1.?.15:.48);
  c+=vec3(1.,.74,.29)*exp(-r*r*86.)*.52;
  c+=vec3(1.,.73,.34)*exp(-r*r*1100.)*.65;
  c=mix(c,vec3(1.,.96,.79),disc(d,sun,phase==1.?.032:.043));
 }else{
  // Angularly round moon: the crescent is carved in its own tangent plane.
  vec3 moon=celestial(-.30,.57);vec3 right=normalize(cross(vec3(0.,1.,0.),moon));vec3 up=cross(moon,right);
  vec2 p=vec2(dot(d,right),dot(d,up));float front=dot(d,moon);
  if(front>.95){float r=.051;float body=1.-smoothstep(r-.0012,r+.0012,length(p));
   float shade=1.-smoothstep(r*.97,r*1.015,length(p-vec2(-.023,.006)));
   float glow=length(d-moon);c+=vec3(.22,.29,.46)*exp(-glow*glow*35.)*.16;
   c+=vec3(.68,.54,.24)*exp(-glow*glow*230.)*.29;
   float texture=softNoise(vec3(p*125.,4.))*.65+softNoise(vec3(p*365.,8.))*.35;
   float maria=smoothstep(.27,.58,texture);
   float rim=smoothstep(r*.81,r*.99,length(p));
   vec3 moonSilver=mix(vec3(.60,.65,.68),vec3(1.,.94,.76),maria*.66+.34);
   moonSilver=mix(moonSilver,vec3(1.,.98,.86),rim*.55);
   c=mix(c,moonSilver,body*(1.-shade));}
  // A two-scale star field. Small stars are stable; a few larger stars
  // breathe softly, without any screen-space streaks or blinking.
  vec3 sp=d*151.;vec3 cell=floor(sp);vec3 q=fract(sp)-.5;
  float key=cloudHash(cell);float star=(1.-smoothstep(.065,.21,length(q)))*step(.938,key);
  vec3 sp2=d*64.;vec3 cell2=floor(sp2);vec3 q2=fract(sp2)-.5;
  float k2=cloudHash(cell2+vec3(9.,2.,6.));float twinkle=.82+.18*sin(t*.65+k2*45.);
  float point=step(.965,k2)*(1.-smoothstep(.035,.15,length(q2)));
  float glowStar=step(.989,k2)*exp(-length(q2)*16.);
  c+=mix(vec3(.74,.84,1.),vec3(1.,.86,.62),key*.45)*star*(.45+.55*key)*smoothstep(.09,.23,h);
  c+=vec3(.88,.93,1.)*(point*.85+glowStar*.22)*twinkle*smoothstep(.08,.24,h);
  // Aurora curtains have a bright lower hem, delicate rays and a soft
  // upward fading veil. All angular terms are periodic around the globe.
  float a=atan(d.x,-d.z);
  float band=.42+.15*sin(a*2.+.8)+.052*sin(a*5.-t*.047);
  float band2=.66+.095*sin(a*3.-1.7)+.035*cos(a*7.+t*.039);
  float da=h-band;
  float envelope=.35+.65*smoothstep(-.75,.85,sin(a*2.+.85));
  float pleat=.29+.71*pow(.5+.5*sin(a*44.+4.*sin(a*7.+.3)+h*12.-t*.12),3.);
  float curtain=exp(-abs(da)*7.)*smoothstep(-.065,.015,da)*(.38+.62*pleat)*envelope;
  float hem=exp(-pow(da*39.,2.))*(.47+.53*sin(a*13.+t*.08)*sin(a*13.+t*.08))*envelope;
  float violet=exp(-pow((h-band2)*14.,2.))*(.33+.67*softNoise(d*12.));
  c+=vec3(.044,.60,.38)*curtain*.36+vec3(.055,.94,.63)*hem*.17+vec3(.29,.08,.63)*violet*.30;
  // A soft luminous galactic path adds depth behind the moving aurora.
  float neb=exp(-pow((d.y-(.66+.16*d.x-.16*d.z))*10.,2.));
  float dust=softNoise(d*17.)*.64+softNoise(d*54.)*.36;
  c+=vec3(.14,.13,.32)*neb*pow(dust,2.)*.68;

 }
 return c;
}
`;

export function createPaintedCloudField(T,paintWeights,onReady){
 const group=new T.Group();group.name='Independent painted cloud layers';group.visible=false;
 const texture=new T.TextureLoader().load(new URL('./painted-clouds.webp',import.meta.url).href,tex=>{
   tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;onReady?.(true);
 },undefined,()=>onReady?.(false));
 const geo=new T.PlaneGeometry(1,1);
 const vs='varying vec2 cloudUV;varying vec3 cloudRay;void main(){cloudUV=uv;vec4 wp=modelMatrix*vec4(position,1.);cloudRay=wp.xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const fs=`
 varying vec2 cloudUV;varying vec3 cloudRay;uniform sampler2D atlas;uniform vec2 tile;uniform float alpha;uniform vec4 phases;uniform float flipX;
 void main(){
   vec2 q=vec2(mix(cloudUV.x,1.-cloudUV.x,flipX),1.-cloudUV.y);
   vec4 s=texture2D(atlas,(tile+clamp(q,.004,.996))*.5);
   if(s.a<.012)discard;
   float l=dot(s.rgb,vec3(.25,.62,.13));
   float light=smoothstep(.08,.90,l);
   vec3 ray=normalize(cloudRay);
   vec3 keyDir=normalize(vec3(-.57,.17,-.79)*phases.x+vec3(.04,.56,-.83)*phases.y+vec3(.65,.15,-.74)*phases.z+vec3(-.25,.54,-.80)*phases.w);
   float facing=smoothstep(-.25,.95,dot(ray,keyDir));
   float edgeLight=pow(light,2.1)*(.30+.70*facing);
   vec3 dawn=mix(vec3(.22,.16,.40),vec3(.98,.62,.46),light);
   dawn+=vec3(.16,.11,.035)*edgeLight;
   vec3 day=mix(vec3(.24,.31,.54),vec3(.98,.97,.96),light);
   day+=vec3(.065,.036,.009)*edgeLight;
   vec3 dusk=mix(vec3(.20,.095,.32),vec3(.92,.39,.28),light);
   dusk+=vec3(.28,.19,.05)*edgeLight;
   vec3 night=mix(vec3(.018,.026,.105),vec3(.29,.35,.66),light);
   night+=vec3(.19,.21,.23)*edgeLight;
   vec3 tint=dawn*phases.x+day*phases.y+dusk*phases.z+night*phases.w;
   // Leave the original painterly texture's color variations visible.
   tint+=clamp(s.rgb-vec3(l),-.15,.15)*(.25+.12*phases.y);
   tint*=mix(.88,1.04,facing);
   float edge=smoothstep(0.,.035,q.x)*smoothstep(0.,.035,1.-q.x)*smoothstep(0.,.035,q.y)*smoothstep(0.,.035,1.-q.y);
   gl_FragColor=vec4(tint,s.a*alpha*edge);
   #include <colorspace_fragment>
 }`;
 const mats=[];
 const matFor=(tile,opacity,flip)=>{
   const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{atlas:{value:texture},tile:{value:new T.Vector2(tile%2,Math.floor(tile/2))},alpha:{value:opacity},phases:{value:paintWeights},flipX:{value:flip?1:0}},toneMapped:false,fog:false,depthTest:false,depthWrite:false,transparent:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,side:T.DoubleSide});
   mats.push(m);return m;
 };
 const layers=[];
 function ring(name,count,radius,elev,width,height,tileFor,opacity,offset){
   const layer=new T.Group();layer.name=name;group.add(layer);layers.push(layer);
   for(let i=0;i<count;i++){
     const a=i/count*2*Math.PI+offset+.15*Math.sin(i*3.17+offset);
     const el=elev+.105*Math.sin(i*4.41+offset);
     const w=width*(.74+.49*(.5+.5*Math.sin(i*2.61+offset)));
     const hh=w/2.; // exact source sprite aspect; uniform scale, never stretch
     const m=new T.Mesh(geo,matFor(tileFor(i),opacity*(.87+.13*(.5+.5*Math.sin(i*3.4+offset))),i%3===0));
     m.position.set(Math.sin(a)*Math.cos(el)*radius,Math.sin(el)*radius,-Math.cos(a)*Math.cos(el)*radius);
     m.lookAt(0,0,0);m.scale.set(w,hh,1);
     m.renderOrder=-8+layers.length*.1;layer.add(m);
   }
   return layer;
 }
 ring('High feathered clouds',8,96,.88,68,30,()=>3,.68,.12);
 ring('Distant horizon banks',11,92,.06,66,34,i=>i%3===0?1:2,.89,.07);
 ring('Sculpted cloud towers',9,82,.31,75,37.5,i=>i%2,.94,.45);
 ring('Higher drifting accents',5,77,.76,47,23.5,i=>i%2===0?3:2,.83,.8);
 return {group,update(time,reducedMotion){for(let i=0;i<layers.length;i++)layers[i].rotation.y=reducedMotion?0:Math.sin(time*(.010+i*.003))*(.022+i*.012);},dispose(){texture.dispose();geo.dispose();mats.forEach(m=>m.dispose());}};
}
