// Glimmer dust: soft pastel sparkles that drift slowly through the whole village, like sea light caught in the air.
// A fixed cloud follows the player and wraps around them, so it is everywhere without costing anything far away.
import * as T from './vendor/three.module.min.js';

export function createGlimmer(scene){
  const N=340,R=30,up=[],ph=[],hue=[],sz=[];
  for(let i=0;i<N;i++){
    const a=Math.sin(i*12.9898)*43758.5453,b=Math.sin(i*78.233)*12345.6789,c=Math.sin(i*39.346)*24680.1357;
    const f=v=>v-Math.floor(v);
    up.push((f(a)*2-1)*R,f(b)*5.2,(f(c)*2-1)*R);
    ph.push(f(a*3.1+b));hue.push(f(b*1.7+c));sz.push(.6+f(c*2.3)*.9);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(up,3));
  g.setAttribute('phase',new T.Float32BufferAttribute(ph,1));
  g.setAttribute('hue',new T.Float32BufferAttribute(hue,1));
  g.setAttribute('size',new T.Float32BufferAttribute(sz,1));
  const u={clock:{value:0},center:{value:new T.Vector3()},scale:{value:600},R:{value:R}};
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,scale,R;uniform vec3 center;
      attribute float phase,hue,size;varying float vA;varying vec3 vC;
      void main(){
        vec3 p=position;
        p.x+=sin(clock*.18+phase*6.28)*1.6;p.z+=cos(clock*.15+phase*5.1)*1.6;
        p.y=mod(p.y+clock*(.08+.06*phase),5.2)+.25;
        vec2 rel=p.xz-center.xz;
        rel=mod(rel+R,2.*R)-R;
        vec3 w=vec3(center.x+rel.x,center.y+p.y,center.z+rel.y);
        vec4 v=modelViewMatrix*vec4(w,1.);
        gl_Position=projectionMatrix*v;
        float tw=.5+.5*sin(clock*(1.2+phase*1.6)+phase*20.);
        gl_PointSize=clamp(scale*(.17*size)/max(1.,-v.z),3.,18.);
        float edge=1.-smoothstep(R*.62,R,length(rel));
        vA=(.25+.75*tw)*edge*smoothstep(0.,.5,p.y-.25)*(1.-smoothstep(4.4,5.2,p.y));
        vC=mix(mix(vec3(1.,.72,.88),vec3(.72,.82,1.),smoothstep(0.,.5,hue)),vec3(1.,.92,.68),smoothstep(.6,1.,hue));
      }`,
    fragmentShader:`
      varying float vA;varying vec3 vC;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float core=exp(-38.*dot(q,q));
        float cross=exp(-90.*q.x*q.x)*exp(-6.*abs(q.y))+exp(-90.*q.y*q.y)*exp(-6.*abs(q.x));
        vec3 col=mix(vC,vec3(1.),clamp(core*.9,0.,1.));
        gl_FragColor=vec4(col,clamp(vA*(core+cross*.7)*1.5,0.,.95));
        #include <colorspace_fragment>
      }`
  });
  const pts=new T.Points(g,m);pts.name='Glimmer dust';pts.frustumCulled=false;pts.renderOrder=4;scene.add(pts);
  return {update(time,player){u.clock.value=time;u.center.value.set(player.x,player.y||0,player.z);u.scale.value=Math.max(400,(typeof innerHeight==='number'?innerHeight:720)*.78);}};
}
