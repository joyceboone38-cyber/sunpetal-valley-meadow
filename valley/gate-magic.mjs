// Lightweight world-space particles and translucent shimmer. No new textures,
// models, gate geometry, full-scene post-processing, or persistent lights.
import {REGIONS} from './world-travel.mjs';
export function createGateMagic(T,scene,id,y){
 const g=REGIONS[id],group=new T.Group();group.position.set(g.x,y,g.z);group.rotation.y=g.yaw;group.visible=false;scene.add(group);
 const village=id==='village',w=village?2.15:1.65,h=village?3.7:2.45;
 const plane=new T.PlaneGeometry(w,h,1,1);
 const shimmer=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:{value:0},strength:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vUv;uniform float time;uniform float strength;void main(){vec2 p=(vUv-.5)*2.;float m=1.-smoothstep(.65,1.,length(vec2(p.x,p.y*.89)));float wave=.5+.5*sin(p.x*19.+p.y*14.-time*5.+sin(p.y*10.+time));float bands=pow(wave,5.);float edge=exp(-pow((length(vec2(p.x,p.y*.89))-.77)*10.,2.));float a=(.085+.13*bands+.14*edge)*m*strength;gl_FragColor=vec4(1.,.79,.36,a);}`});
 const sheet=new T.Mesh(plane,shimmer);sheet.position.y=h*.51;group.add(sheet);
 const n=42,geo=new T.BufferGeometry(),pos=new Float32Array(n*3),colors=new Float32Array(n*3),c=new T.Color();for(let i=0;i<n;i++){c.set(i%3===0?'#fff8d1':i%3===1?'#fbd57f':'#ffbd85');colors.set([c.r,c.g,c.b],i*3)}geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(colors,3));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d');const gr=ctx.createRadialGradient(16,16,1,16,16,15);gr.addColorStop(0,'#fff9dc');gr.addColorStop(.4,'#fff5bcd9');gr.addColorStop(1,'#ffe7a000');ctx.fillStyle=gr;ctx.fillRect(0,0,32,32);const tex=new T.CanvasTexture(canvas);
 const points=new T.Points(geo,new T.PointsMaterial({size:.17,map:tex,vertexColors:true,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending}));points.frustumCulled=false;group.add(points);
 let start=0,active=false;function begin(){start=performance.now();active=true;group.visible=true;update();}function end(){active=false;group.visible=false;}
 function update(){if(!active)return;const t=(performance.now()-start)/1000,k=Math.min(1,t/.55);shimmer.uniforms.time.value=t;shimmer.uniforms.strength.value=k;points.material.opacity=k*.95;
 for(let i=0;i<n;i++){const a=i*2.39996+t*(.72+(i%4)*.13),p=((i/n+t*.12)%1),r=.80+.2*Math.sin(i*1.4+t*2.1);pos[i*3]=Math.sin(a)*w*.51*r;pos[i*3+1]=.12+p*h;pos[i*3+2]=Math.cos(a)*.31+.12*Math.sin(t+i)}geo.attributes.position.needsUpdate=true;}
 return {begin,update,end};
}
