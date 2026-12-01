import * as T from './vendor/three.module.min.js';
import {buildLot,makeBuildLot} from './reef-build-lot.js';

export function createBuildPreview(canvas){
  const scene=new T.Scene();
  scene.background=new T.Color('#d4dfc9');
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const camera=new T.OrthographicCamera(-4.6,4.6,4.6,-4.6,.1,50);
  const extent=buildLot.size*buildLot.cell;
  const {x,z}=buildLot;
  const ground=new T.Mesh(new T.PlaneGeometry(50,50),new T.MeshStandardMaterial({color:'#a8ba8a'}));
  ground.rotation.x=-Math.PI/2;
  ground.position.set(x,-.028,z);
  scene.add(ground);
  const grid=new T.GridHelper(extent,buildLot.size,'#788b66','#8a9d77');
  grid.position.set(x,.009,z);
  scene.add(grid);
  scene.add(new T.HemisphereLight('#fff5df','#aeb99a',2));
  const sun=new T.DirectionalLight('#fff3dd',2);
  sun.position.set(x+4,9,z+6);
  scene.add(sun);

  let angle=0,overhead=false,cutaway=false,frame=0,lastLayout;
  function render(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width||!height)return;
      const pixelRatio=renderer.getPixelRatio();
      if(canvas.width!==Math.floor(width*pixelRatio)||canvas.height!==Math.floor(height*pixelRatio))renderer.setSize(width,height,false);
      const aspect=width/height;
      camera.right=4.6*Math.max(1,aspect);
      camera.left=-camera.right;
      camera.top=4.6*Math.max(1,1/aspect);
      camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      const heading=overhead?angle:angle+Math.PI/4;
      const radius=overhead?.001:8;
      camera.position.set(x+Math.sin(heading)*radius,overhead?13:7,z+Math.cos(heading)*radius);
      camera.lookAt(x,overhead?0:.7,z);
      renderer.render(scene,camera);
    });
  }
  const lot=makeBuildLot(scene,{initialLayout:null,onModelReady:render});
  const resize=new ResizeObserver(render);
  resize.observe(canvas);
  const ray=new T.Raycaster();
  const groundPlane=new T.Plane(new T.Vector3(0,1,0),-.025);
  const hit=new T.Vector3();
  return {
    update(layout){
      if(lastLayout!==layout){lastLayout=layout;lot.set(layout);}
      lot.show(true,cutaway?x:x+extent,z);
      render();
    },
    turn(){angle+=Math.PI/2;render();},
    setOverhead(value){overhead=value;render();},
    setCutaway(value){cutaway=value;lot.show(true,value?x:x+extent,z);render();},
    point(event,clamp=false){
      const rect=canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);
      if(!ray.ray.intersectPlane(groundPlane,hit))return null;
      const point=[(hit.x-x+extent/2)/buildLot.cell,(hit.z-z+extent/2)/buildLot.cell];
      if(!clamp&&point.some(value=>value<0||value>=buildLot.size))return null;
      return point.map(value=>Math.max(0,Math.min(buildLot.size-.0001,value)));
    },
    dispose(){
      resize.disconnect();
      cancelAnimationFrame(frame);
      lot.dispose();
      for(const mesh of [ground,grid]){mesh.geometry.dispose();mesh.material.dispose();}
      renderer.dispose();
    }
  };
}
