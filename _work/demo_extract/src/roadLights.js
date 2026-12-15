import * as T from 'three';
// The two low beams are parented to the sprung chassis, not to the camera.
export function drivingLights(root,variant){
 const [x,y,z]=[[.69,.52,2.46],[.69,.52,2.56],[.69,.52,2.46],[.67,.735,2.23],[.74,.73,2.46],[.72,.73,2.38],[.76,.81,2.45]][variant];
 for(const side of [-1,1]){
  const beam=new T.SpotLight(0xeaf3ff,164,44,.353,.79,1.69);beam.position.set(x*side,y,z);beam.target.position.set(1.66*side,-.51,24);root.add(beam,beam.target);
 }
}
// Road-only fill for distant cars avoids five pairs of scene lights.
export const beams={value:Array.from({length:5},()=>new T.Vector4(0,0,0,0))};
export const trafficTail={value:new Float32Array(5)};
export function trafficBeams(cars){
 for(let i=0;i<5;i++){let g=cars[i]?.group,p=beams.value[i];trafficTail.value[i]=g?.visible?Math.min(1.45,(cars[i].lamps[0]?.emissiveIntensity??0)*.242):0;if(!g?.visible){p.set(0,0,0,0);continue}
 let m=g.matrix.elements;g.updateMatrix();p.set(g.position.x,g.position.z,m[8],m[10])}
}
