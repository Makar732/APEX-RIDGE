import {vehicleVFX} from './vehicleVFX.js';
import {point,angle} from './routes.js';
import * as T from "three";
const { sin, cos, min, max, abs, exp, random, hypot } = Math;
const V = T.Vector3;
// Map every painted panel to the same car-relative coordinates. A shared
// displacement field keeps both sides of a door seam together.
export function bodywork(model, wheels) {
  model.updateMatrixWorld(true);
  const dirt={value:0};
  const parts = [],
    skip = new Set(wheels.map((w) => w.mount));
  const inverse = new T.Matrix4().copy(model.matrixWorld).invert();
  function scan(m) {
    if (skip.has(m)) return;
    if (
      m.isMesh &&
      !/Interior|Floormat|Dashboard|Rim|Tire|Brake$|Disc/.test(m.material.name)
    ) {
      const mat = m.material,
        painted = /Paint|Panel/.test(mat.name);
      const local = inverse.clone().multiply(m.matrixWorld),
        inv = local.clone().invert();
      const geom = m.geometry,
        src = geom.attributes.position;
      const // Immutable rest coordinates. Only transformed child panels need their own array.
        localIsBody = local.equals(new T.Matrix4()),
        base = localIsBody ? src.array : new Float32Array(src.count * 3),
        v = new V(),
        bounds = new T.Box3();
      for (let i = 0; i < src.count; i++) {
        v.fromBufferAttribute(src, i).applyMatrix4(local);
        bounds.expandByPoint(v);
        if(!localIsBody)v.toArray(base, i * 3);
      }
      const p = { m, geom, base, local, inv, bounds, painted };
      parts.push(p);
      if (painted) {
        m.material = mat.clone();
        m.material.onBeforeCompile = (shader) => {
          shader.uniforms.grime=dirt;shader.vertexShader =
            "attribute float abrasion; attribute vec3 panelCoord; varying float wear; varying vec3 sheet;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\n wear=abrasion; sheet=panelCoord;",
            );
          shader.fragmentShader =
            "uniform float grime; varying float wear; varying vec3 sheet;\n" +
            shader.fragmentShader
              .replace(
                "#include <color_fragment>",
                `#include <color_fragment>
        if(grime>.001){vec3 sp=floor(sheet*vec3(42.,91.,37.));float spots=fract(sin(dot(sp,vec3(2.2,12.,27.17)))*331.31);float streak=fract(sin(floor(sheet.x*156.)+floor(sheet.z*182.)*47.)*921.627);float cover=smoothstep(.04,.5,grime*(.91-sheet.y+.24*streak+.34*spots));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.061,.025)*(.54+spots*.76),.86*cover);}
        if(wear>0.001){ float y=sheet.y*480.+sheet.z*9.+sheet.x*5.;float cut=fract(sin(floor(y)*71.31)*437.7);float fleck=fract(sin(dot(floor(sheet*300.),vec3(42.7,11.9,38.1)))*113.3);
          float steel=smoothstep(.9,1.125,cut*.75+wear*.40+fleck*.17);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.30,.28),steel);
          diffuseColor.rgb*=1.-.53*wear*(.7+fleck*.3);
        }`,
              )
              .replace(
                "#include <roughnessmap_fragment>",
                "#include <roughnessmap_fragment>\n roughnessFactor=min(.95,roughnessFactor+wear*.54);",
              );
        };
        geom.setAttribute("panelCoord", localIsBody ? src : new T.BufferAttribute(base, 3));
        geom.setAttribute(
          "abrasion",
          new T.BufferAttribute(new Float32Array(src.count), 1),
        );
      }
    }
    m.children.forEach(scan);
  }
  scan(model);
  function repair() {
    dirt.value=0;for (const p of parts) {
      if (p.m.geometry !== p.geom) {
        p.m.geometry.dispose();
        p.m.geometry = p.geom;
      }
    }
  }
  function dent(hit) {
    const { a, b, nx, nz, severity: k } = hit;
    const target = new V(b, 0.53, a),
      radius = 0.84 + 0.98 * k,
      v = new V(),
      home = new V();
    for (let p of parts) {
      if (p.bounds.distanceToPoint(target) > radius) continue;
      if (p.m.geometry === p.geom) {
        const g = p.geom.clone(),
          n = p.base.length / 3;
        g.deleteAttribute("normal");
        g.deleteAttribute("tangent");
        const attr = g.attributes.position;
        for (let i = 0; i < n; i++) {
          v.fromArray(p.base, 3 * i).applyMatrix4(p.inv);
          attr.setXYZ(i, v.x, v.y, v.z);
        }
        // clone() separates position from the original panelCoord, so dents stay local.
        p.m.geometry = g;
      }
      const g = p.m.geometry,
        attr = g.attributes.position,
        scar = g.attributes.abrasion;
      for (let i = 0; i < attr.count; i++) {
        home.fromArray(p.base, i * 3);
        let { x, y, z } = home;
        const d =
          ((x - b) ** 2 + (z - a) ** 2 + 1.72 * (y - 0.53) ** 2) / radius ** 2;
        if (d >= 1) continue;
        let f = (1 - d) ** 2 * min(1, max(0, (1.24 - y) * 2.1));
        v.fromBufferAttribute(attr, i).applyMatrix4(p.local);
        const fold = (d, w) => max(0, 1 - abs(d) / w);
        const u = x - b,
          vz = z - a;
        const crease =
          fold(y - 0.55 + 0.46 * u - 0.25 * vz, 0.09) -
          0.84 * fold(y - 0.39 - 0.12 * u + 0.2 * vz, 0.13) +
          0.68 * fold(vz - 0.61 * u + 0.19 + 0.35 * y, 0.085) -
          0.38 * fold(u + 0.13 + 0.33 * y, 0.14);
        const crush = (0.018 + 0.445 * k) * f * (1 + 0.2 * crease);
        v.x -= nx * crush;
        v.z -= nz * crush;
        v.y += f * k * (0.072 + 0.088 * crease + 0.026 * fold(vz + 0.32, 0.16));
        const len = v.distanceTo(home);
        if (len > 0.55) v.lerp(home, 1 - 0.55 / len);
        v.applyMatrix4(p.inv);
        attr.setXYZ(i, v.x, v.y, v.z);
        if (scar) scar.setX(i, min(1, scar.getX(i) + f * (0.64 + k * 1.42)));
      }
      attr.needsUpdate = true;
      if (scar) scar.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    }
  }
  return { dent, repair,dirt };
}
export function effects(scene,camera) {
  const group = new T.Group();
  scene.add(group);
  let last=0;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  let ctx = c.getContext("2d");
  for (let i = 0; i < 65; i++) {
    const x = 35 + random() * 58,
      y = 35 + random() * 58,
      r = 13 + random() * 22;
    let grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,.22)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  function feather(ctx,r,smoke){
    const g=ctx.createRadialGradient(r,r,0,r,r,r);
    for(let [stop,alpha] of [[0,1],[.33,.89],[.64,.35],[.89,.045],[1,0]])g.addColorStop(stop,`rgba(255,255,255,${alpha})`);
    ctx.globalCompositeOperation=smoke?'destination-in':'source-over';ctx.fillStyle=g;ctx.fillRect(0,0,r*2,r*2);
    return new T.CanvasTexture(ctx.canvas)
  }
  let tex = feather(ctx,64,true),
    pool = Array.from({ length: 38 }, () => {
      let p = new T.Sprite(
        new T.SpriteMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
        }),
      );
      p.visible = false;
      group.add(p);
      return p;
    }),
    idx = 0;
  function haze(x, y, z, t, amount, engine = false) {
    const p = pool[idx++ % pool.length];
    p.position.set(x, y, z);
    p.material.color.set(engine ? 0x565457 : 0xc6c1bd);
    p.material.rotation = random() * 6;
    p.userData = {
      start: t,
      x,
      y,
      z,
      amount,
      lifetime: engine ? 2.1 : 1.28,
      dx: random() - 0.5,
    };
    p.visible = true;
  }
  const sp = new T.BufferGeometry(),
    pos = new T.Float32BufferAttribute(new Float32Array(56 * 6), 3),
    col = new T.Float32BufferAttribute(new Float32Array(56 * 6), 3);
  sp.setAttribute("position", pos);
  sp.setAttribute("color", col);
  const sparks = new T.LineSegments(
    sp,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sparks.frustumCulled = false;
  group.add(sparks);
  let burst = [];
  function hit(h,q) {
    let az=angle(h.z);let v=point(h.z,h.x);h={...h,x:v.x,z:v.z};
    burst = [];
    for (let i = 0; i < min(q?56:17, 10 + h.severity * 65); i++){
      burst.push({
        h,
        vx: -h.side * (random() * 3 + 0.2),
        vy: random() * 5,
        vz: h.slide * random() * 0.78 + (random() - 0.5) * 6,
        life: 0.15 + random() * 0.41,
      });
      let a=burst.at(-1),x=a.vx,z=a.vz;a.vx=x*cos(az)+z*sin(az);a.vz=z*cos(az)-x*sin(az);
    }if(h.severity>.32)haze(h.x, h.y, h.z, h.time, 0.7);
  }
 const chips=new T.InstancedMesh(new T.TetrahedronGeometry(.114),new T.MeshBasicMaterial(),18),tmp=new T.Object3D();chips.frustumCulled=false;chips.count=0;group.add(chips);
 let debris=[];
 function shatter(z,x,t,color){
  const p=point(z,x,.47);debris=[];
  for(let i=0;i<18;i++){
   chips.setColorAt(i,new T.Color(i%3?color:0x282538));
   debris.push({p,t,vx:(i%2?1:-1)*(3+random()*6),vy:1+random()*5,vz:random()*9-4.5});
  }chips.instanceColor.needsUpdate=true;haze(p.x,p.y,p.z,t,.95,true);
 }
 function pieces(t){
  chips.count=0;for(const d of debris){let u=t-d.t,h=u*(d.vy-6*u);if(h<-.35)continue;
   tmp.position.set(d.p.x+d.vx*u,d.p.y+h,d.p.z+d.vz*u);tmp.scale.set(.64+.28*cos(d.vx),.23,1.4);tmp.rotation.set(8*u,d.vy+14*u,d.vx*u);tmp.updateMatrix();chips.setMatrixAt(chips.count++,tmp.matrix)}
  if(chips.count)chips.instanceMatrix.needsUpdate=true;
 }
 const vehicles=vehicleVFX(group,camera);
 function tick(sim,zone,q,stage,audio) {
    let t=sim.time;if(t-last<.022)return;last=t;
    vehicles.tick(sim,zone,q,stage,audio);
    if(sim.motor<=.38)return;
    const at=point(sim.z,sim.x);sim={motor:sim.motor,x:at.x,z:at.z,heave:sim.heave,yaw:angle(sim.z)+sim.yaw};
    if (sim.motor > 0.38 && random() < 0.26)
      haze(
        sim.x + 1.65 * sin(sim.yaw),
        sim.heave + 0.7,
        sim.z + 1.65 * cos(sim.yaw),
        t,
        0.44,
        true,
      );
  }
  function draw(t) {
    pieces(t);
    vehicles.draw(t);
    for (let p of pool) {
      if (!p.visible) continue;
      let { start, x, y, z, amount, lifetime, dx } = p.userData;
      let u = (t - start) / lifetime;
      if (u >= 1) {
        p.visible = false;
        continue;
      }
      p.position.set(x + dx * u, y + 1.28 * u, z - 0.45 * u);
      p.scale.setScalar(0.42 + u * 2.15);
      p.material.opacity = amount * (1 - u) ** 2;
    }
    let n = 0;
    for (let b of burst) {
      let { h, vx, vy, vz, life } = b,
        u = t - h.time;
      if (u >= life) continue;
      for (let k = 0; k < 2; k++) {
        let q = max(0, u + 0.025 - k * 0.022);
        pos.setXYZ(
          n,
          h.x + vx * q,
          h.y + 0.27 + vy * q - 6 * q * q,
          h.z + vz * q,
        );
        let f = (1 - u / life) * (k ? 0.34 : 1);
        col.setXYZ(n++, 6 * f, 2.4 * f, 0.42 * f);
      }
    }
    sp.setDrawRange(0, n);
    pos.needsUpdate = col.needsUpdate = true;
  }
  function clear() {
    vehicles.clear();last=0;burst=[];debris=[];
    pool.forEach((p) => (p.visible = false));
    draw(0);
  }
  return { vehicles, group, shatter, hit, tick, draw, clear };
}
