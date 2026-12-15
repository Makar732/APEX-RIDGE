import {DynamicCamera} from './dynamicCamera.js';
import {releaseField} from './irradiance.js';
import {coachCaps} from './compound.js';
import {drivingLights,trafficBeams} from './roadLights.js';
import {finishBody,setDaylight} from './coachLight.js';
import {orbit} from './orbit.js';
import {drawEvent,testEvent,stepEvent,eventPay,titles} from './events.js';
import {eventView} from './eventView.js';
import {format,count,chain,stunt,observe,prizes} from './fun.js';
import {record} from './pace.js';
import {watch,pose,sample,payout,startCup,showroom,goalTimes,pilots} from './career.js';
import {frameMeter} from './fps.js';
import {load as readSave,save,resetSave,safeMode} from './save.js';
import {balance as cfg} from './balance.js';
import {build,buy,tuneCost,repair,service,settle} from './economy.js';
let profile=readSave(),saved=true;const persist=()=>saved=save(profile);
import {route,tracks,useRoute,point,wrap,height,rad,width,bend,delta} from './routes.js';
import {Heat} from './race.js';
import {files as sounds} from './audioFiles.js';
import {sound,levels,authors} from './audio.js';
import {pack,clock} from './pack.js';
const audio=sound(profile.options);
for(let type of ['pointerdown','keydown','touchend','click'])window.addEventListener(type,e=>{audio.unlock();if(type==='click'&&e.target.closest?.('button')&&e.target.id!=='confirmBuy')audio.cue('click')},true);
let raceLaps=count(profile.options.laps,3),raceBots=count(profile.options.bots,5);
let competitive=false,level=1,shake=true,blur=true,music=true;
({level=1,shake=true,blur=true,music=true,competitive=false}=profile.options);if(![0,1,2].includes(level))level=1;
import { bodywork, effects } from "./impact.js";
import { Vehicle, step } from "./physics.js";
let manual = false,
  assist = matchMedia("(any-pointer:coarse)").matches?2:1,
  gameOn = false;
function syncGame() {
  if(paused||document.hidden)audio.mute();
  let on = manual && !paused && !document.hidden;
  if (!sdk || gameOn === on) return;
  gameOn = on;
  try {
    sdk.features?.GameplayAPI?.[on ? "start" : "stop"]();
  } catch {}
}
import * as T from "three";
import {vehicle,cars} from './auto.js';
import {skyMap,thumb} from './sky.js';
import {createRegionMap} from './regionmap.js';
import {dispose} from './kit.js';
import {hangar} from './studio.js';
let extraUI=()=>{}, selectionDirty=true;
const routeName=i=>(en?['Sunset Pass','Forest Rally','Neon City']:['Закатный перевал','Лесное ралли','Ночной город'])[i];
const palette=[0xff5408,0xd30c24,0xecf2f6,0x1680ff,0x38ce93,0xffbb00,0x292d36,0x9448ea];
const selection={index:profile.index,zone:profile.zone,studio:false,colors:[...profile.colors],
  get color(){return this.colors[this.index]},
  get location(){return this.studio ? -1 : this.zone}
};
function saveGarage(){if(profile.owned[selection.index])profile.index=selection.index;profile.zone=selection.zone;profile.colors=[...selection.colors];persist();
}

import {tailPose,tailEnergy,bodyHeight,flashEnergy} from './surfaces.js';
import {optics} from './optic.js';
import {october} from './sunbreak.js';
import { world, road, align, angle, sunDir } from "./world.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  dialog = $("dialog"),
  V = T.Vector3,
  { sin, cos, min, max, PI } = Math;
let sdk,
  ready = false,
  en = false,
  q = 1,
  steerSens = 1,
  padScale = 1,
  padFlip = false,
  s = 0,
  mode = 0,
  ride = false,
  paused = false,
  yaw = .858,
  pitch = .134,
  zoom = 1,
  redraw = true,
  down = null;
const tr = (r, e) => (en ? e : r);
window.sdkBoot = async () => {
  try {
    sdk = await window.YaGames.init();
    en = sdk.environment.i18n.lang === "en";
    ui();
    if (ready) sdk.features?.LoadingAPI?.ready();
    syncGame();
  } catch {}
};
if (window.YaGames) window.sdkBoot();
q=[0,1,2].includes(profile.options.q)?profile.options.q:1;en=!!profile.options.en;if([0,1,2].includes(profile.options.assistMode))assist=profile.options.assistMode;
steerSens=[.75,1,1.25].includes(profile.options.steerSens)?profile.options.steerSens:1;
padScale=[.85,1,1.18].includes(profile.options.padScale)?profile.options.padScale:1;
padFlip=!!profile.options.padFlip;
const syncPad=()=>{document.documentElement.style.setProperty('--touch-scale',padScale);document.body.classList.toggle('touch-flip',padFlip)};
syncPad();
if(safeMode()){selection.zone=0;q=0}
function ui() {
  document.body.classList.toggle("manual", manual);
  $("#auto").textContent = tr("Автопроезд", "Auto drive");

  $("#unit").textContent = tr("КМ/Ч", "KM/H");
  $("#guide").innerHTML = tr(
    "W A S D  /  Стрелки &nbsp; · &nbsp; Пробел — ручник<br>C — камера &nbsp; · &nbsp; R — ремонт · V — осмотр · T — возврат &nbsp; · &nbsp; Esc — пауза",
    "W A S D  /  Arrows &nbsp; · &nbsp; Space — handbrake<br>C — camera &nbsp; · &nbsp; R — repair · V — inspect &nbsp; · &nbsp; Esc — pause",
  );
  $("[data-key=gas]").textContent = tr("Газ", "Gas");
  $("[data-key=brake]").textContent = tr("Тормоз", "Brake");
  $("[data-key=hand]").textContent = tr("Ручник", "Handbrake");
  $("#reset").title = tr("Ремонт на ходу", "Repair while driving")+' · '+cfg.repair;
  $("#pause").title = tr("Пауза", "Pause");
  document.documentElement.lang = en ? "en" : "ru";
  document.body.classList.toggle("moving", ride);

  $("#tag").textContent = ride
    ? tr("Автопроезд", "Auto drive") +
      "  ·  " +
      Math.round((s / route.length) * 100) +
      "%"
    : tr("Горный серпантин", "Mountain route") + "   /   01";
  $(".hint").innerHTML =
    tr("Потяните, чтобы осмотреть", "Drag to orbit") +
    "<span>•</span>" +
    tr("Камера: C", "Camera: C");
  $("#timeline").hidden = !ride;
  $("#play").innerHTML =
    '<svg viewBox="0 0 24 24">' +
    (ride && !paused
      ? '<path d="M5 3h5v18H5zm9 0h5v18h-5z"/>'
      : '<path d="M4 2v20L22 12Z"/>') +
    "</svg>" +
    (ride
      ? paused
        ? tr("Продолжить", "Resume")
        : tr("Пауза", "Pause")
      : tr("За руль", "Drive"));
  if(!selectionDirty)extraUI();
  for (let [id, r, e] of [
    ["cam", "Камера", "Camera"],
    ["settings", "Настройки", "Settings"],
    ["info", "Авторы", "Credits"],
  ]) {
    $("#" + id).title = tr(r, e);
    $("#" + id).ariaLabel = tr(r, e);
  }
}
ui();
const progress = (n) => {
  $("progress").value = n;
  $("#pct").innerText = Math.round(n) + "%";
};
import {prepare} from './surfaces.js';
async function load() {
  await prepare();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  coachCaps(renderer);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(42, 1, 0.065, 1450),
    scene = new T.Scene();
  const hemi=new T.HemisphereLight(0xfff2db,0x655975,.8),sun=new T.DirectionalLight(0xffcca2,3.35);sun.castShadow=true;Object.assign(sun.shadow.camera,{near:1,far:127,left:-21,right:21,top:21,bottom:-21});sun.shadow.normalBias=.055;sun.shadow.bias=-.00031;scene.add(hemi,sun,sun.target);
  let kickLight,fillLight,updateWorld,area,env,sky,car=new T.Group(),model,wheels,panels,lamps,parked;
  const shadowRight=new T.Vector3(),shadowUp=new T.Vector3();
  const beamsMount=new T.Group();car.add(beamsMount);scene.add(car);const pm=new T.PMREMGenerator(renderer);
  let rebuilding=false;
  function loadZone(){
   rebuilding=true;
   useRoute(selection.zone);
   const {zone,studio}=selection;
   if(area){area.userData.clean?.();dispose(area);env.dispose();sky.dispose();updateWorld=null;parked=null;
    // Studio has no world receiver. Never release the incoming world's maps.
    if(studio)releaseField();
   }
   const alpine=zone===0&&!studio;
   renderer.toneMappingExposure=alpine?1.01:1.08;
   sunDir.set(-.838,alpine?.20:.093,.545).normalize();
   sun.shadow.normalBias=alpine?.026:.055;sun.shadow.bias=alpine?-.000157:-.00031;
   sun.shadow.camera.far=alpine?152:127;sun.shadow.camera.updateProjectionMatrix();
   const night=zone===2;area=new T.Group();area.userData.location=selection.location;scene.add(area);sky=studio?hangar(area,q):skyMap(zone).map;scene.background=sky;env=pm.fromEquirectangular(sky);scene.environment=env.texture;scene.environmentIntensity=[.78,.78,2.23][zone];scene.backgroundIntensity=.83;
   beamsMount.visible=night&&!studio;
   scene.fog=new T.FogExp2([0xb8aba2,0x7c8985,0x29264a][zone],[.00252,.00585,.0078][zone]);
   sun.color.set([0xffc790,0xffd49e,0x809eff][zone]);sun.intensity=[5.12,3.77,.86][zone];hemi.color.set(night?0x8391ff:alpine?0xd6e4ff:0xd4e4ff);hemi.intensity=night?.78:zone===1?.91:alpine?.81:.9;
   hemi.groundColor.setHex(alpine?0x8b755c:0x655975);
   kickLight=fillLight=null;
   if(night&&!studio){kickLight=new T.PointLight(0x65acff,91,15);fillLight=new T.PointLight(0xff6194,67,15);area.add(kickLight,fillLight)}
   if(studio){scene.environmentIntensity=2.4;scene.fog=null;sun.intensity=1.2;sun.color.set(0xd9eaff);hemi.intensity=1.1;updateWorld=()=>{};loadFleet()}else updateWorld=world(area,zone);rebuilding=false;
  }
  function loadCar(){
    const next=vehicle(selection.index,selection.color);
    const body=bodywork(next.model,next.wheels);
    finishBody(next.model);
    if(model){panels.repair();dispose(model)}
    ({model,wheels}=next); panels=body;
    model.userData.variant=selection.index;
    // A single rubber silhouette per wheel casts onto the road, not every spoke and drill hole.
    for(const {mount} of wheels)mount.traverse(o=>{if(o.isMesh)o.castShadow=o.material.name==='Sidewall'});
    lamps=[];
    model.traverse(o=>{if(o.material?.name==='Brakelight')lamps.push(o.material)});
    beamsMount.clear();drivingLights(beamsMount,selection.index);car.add(model);
    if(selection.studio)loadFleet();
  }
  // The showroom stages the rest of the fleet in side bays (MEDIUM/HIGH).
  function loadFleet(){
    if(parked){dispose(parked);parked=null}
    if(!selection.studio)return;
    const n=[0,3,6][q];
    if(!n||!area)return;
    const spots=[[-1,-.6],[1,-.6],[-1,-5.6],[1,-5.6],[-1,4.4],[1,4.4]];
    parked=new T.Group();
    for(let k=1;k<=n;k++){
      const idx=(selection.index+k)%cars.length;
      const show=vehicle(idx,selection.colors[idx],true);
      show.model.userData.raise?.(1);finishBody(show.model,true);
      const [sx,z]=spots[(k-1)%spots.length];
      show.model.position.set(sx*7.9,.02,z);
      show.model.rotation.y=sx<0?Math.PI/2-.35:-Math.PI/2+.35;
      parked.add(show.model);
    }
    area.add(parked);
  }
  // Stage only geometry that changed, before simulation or drawing this frame.
  function syncScene(){
    if(!selectionDirty)return;
    const changeWorld=area.userData.location!==selection.location;
    const changeModel=model.userData.variant!==selection.index;
    if(changeWorld)loadZone();
    if(changeModel)loadCar();
    if(changeWorld&&selection.studio)model.userData.open?.();
    model.traverse(o=>{if(o.material?.name==='Paint')o.material.color.setHex(selection.color)});
  }
  progress(12);await new Promise(r=>requestAnimationFrame(r));loadZone();progress(74);loadCar();
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  let ctx = c.getContext("2d");
  ctx.filter = "blur(23px)";ctx.globalAlpha=.45;
  ctx.beginPath();ctx.roundRect(18,40,220,431,60);ctx.fill();ctx.globalAlpha=1;
  ctx.filter = "blur(11px)";
  ctx.beginPath();ctx.roundRect(27,48,202,418,48);ctx.fill();
  ctx.filter = "blur(4px)";
  for (let xx of [39, 217])
    for (let yy of [120, 388]) ctx.fillRect(xx - 16, yy - 25, 32, 50);
  const contact = new T.Mesh(
    new T.PlaneGeometry(3.05, 6.15),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      opacity: 0.89,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -PI / 2;
  contact.position.y = 0.014;
  car.add(contact);
  progress(93);
  const optic=optics(renderer,scene,camera,sun);
  function resize() {
    let w = innerWidth,
      h = innerHeight;
    // Bound the cost of the multisampled HDR and depth surfaces on dense displays.
    const pixelBudget=[1650000,2450000,4100000][q];
    renderer.setPixelRatio(min(Math.sqrt(pixelBudget/Math.max(1,w*h)),
      [
        0.95,
        min(1.65, max(1, devicePixelRatio)),
        min(1.95, max(1.22, devicePixelRatio)),
      ][q]),
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    let res = [1024, 2048, 2048][q];
    sun.shadow.mapSize.setScalar(
      min(res, renderer.capabilities.maxTextureSize),
    );
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    optic.resize(q);
    redraw = true;
  }
  window.onresize = resize;
  resize();
  const fx=effects(scene,camera),field=pack(scene),ev=eventView(scene);
  function toggleEvents(force){
    const bar=$('#eventTools');bar.hidden=force===undefined?!bar.hidden:!force;
    if(!bar.hidden)bar.innerHTML=titles.map((name,k)=>`<button data-incident="${k}">${name[+en]}</button>`).join('');
  }
  $('#eventTools').onclick=e=>{
    const k=e.target.dataset.incident;if(k==null||!manual||!competitive||paused||stage.finish)return;
    ev.clear();heat.incident=testEvent(+k,sim);redraw=true;
  };
  let heat=null,stage={count:0,slow:0,finish:0},lastLap=1;
  const opts=()=>{Object.assign(profile.options,{shake,blur,music,q,en,level,competitive,laps:raceLaps,bots:raceBots,steerSens,padScale,padFlip});persist()};
  let inspect = false,
    lastHit = null;
  const drawn=new Set(),statsMeter=frameMeter($('#frameStats'));let fpsOn=profile.options.fps===true;
  function toggleFPS(){profile.options.fps=fpsOn=!fpsOn;persist();statsMeter.reset();$('#frameStats').hidden=!fpsOn;redraw=true}
  function returnCar(){if(manual&&!paused&&!stage.count&&!stage.finish&&sim.rescue()){clearInput();$('#recoverCar').hidden=true;redraw=true}}
  $('#recoverCar').onclick=returnCar;
  const motion=new DynamicCamera();
  const sim = new Vehicle(),
    keys = new Set(),
    touches = new Map();
  let accumulator = 0,
    chase = 0;

  function meter() {
    const kmh = Math.hypot(sim.speed, sim.side) * 3.6;
    $("#speed").textContent = Math.round(kmh);
    const pctDamage = Math.min(100, Math.floor(sim.damage * 100));
    $("#health span").textContent = 100 - pctDamage + "%";
    $("#health").style.setProperty(
      "--state",
      sim.damage > 0.55 ? "#ff6942" : sim.damage > 0.01 ? "#ffc376" : "#8bebb9",
    );
    $("#health small").textContent = inspect
      ? tr("Закрыть", "Close")
      : tr("Осмотр", "Inspect");
    const wait=Math.ceil((stage.until||stage.next)-sim.time);$('#reset').textContent=wait>0?(stage.until?'⚒ ':'')+wait:'↻';$('#reset').disabled=wait>0;
    $("#failure").hidden = !sim.wreck||!!stage.until;
    $("#failure").textContent = tr(
      "Машина разбита · R / ↻ для ремонта",
      "Wrecked · R / ↻ to repair",
    );
    $("#live").innerHTML =
      sim.notice > 0
        ? `<b>${tr("Торможение", "Braking")}</b>  ${Math.round(sim.entrySpeed * 3.6)} → ${Math.round((sim.wasBraking ? kmh : sim.exitKmh) || 0)} · ${sim.brakeDistance.toFixed(1)} ${tr("м", "m")}`
        : sim.time - sim.lastHit < 1.35 && lastHit?.loss
          ? `<b>${tr("Удар", "Impact")}</b> −${lastHit?.loss || 0}%`
          : sim.damage > cfg.wearFrom
            ? tr("Снижена мощность", "Reduced power")
            : "";
    $("#flash").style.opacity = inspect ? 0 : sim.hitPulse * 0.77;
    $("#gear").textContent = sim.gear < 0 ? "R" : sim.gear;
    $("#rpm").style.width = Math.min(100, sim.rpm / 78) + "%";
    $("#rpm").style.background = sim.rpm > 6400 ? "#ff572a" : "#fff";
    $("#rev").textContent = Math.round(sim.rpm / 100) * 100 + " RPM";
    const pct = Math.max(0, Math.floor((competitive?sim.z/(route.length*sim.laps):Math.max(0,sim.z)%route.length/route.length)*100));
    $("#fill").style.width = pct + "%";
    $("#percent").textContent = inspect
      ? tr("Осмотр · Вращайте машину", "Inspect · Drag to orbit")
      : (competitive?tr("Гонка", "Race"):tr("Свободный заезд", "Free drive")) + "  /  " + pct + "%";
  }
  function driveView() {
    const Y=sim.yaw+angle(s);
    car.position.copy(point(s,sim.x));car.position.y=sim.heave+.005;
    car.rotation.set(-sim.pitch, Y, sim.roll, "YXZ");
    for (let [i, { mount, w, base }] of wheels.entries()) {
      const tire = sim.wheels[i];
      mount.position.y = 0.384 + tire.offset;
      w.rotation.x = base + tire.spin;
      mount.rotation.y = i < 2 ? sim.steer : 0;
    }
    // +X is driver left: the top of the rim moves towards +X on a left turn.
    model.userData.turn?.(-sim.steer);
    const ground=height(s,sim.x);
    contact.position.y = ground - sim.heave + 0.01;
    contact.rotation.set(-PI / 2, 0, 0);
    contact.visible = mode !== 3;

    const distant = mode === 2,
      hood = mode === 3,
      lift=[.03,0,.67,.06,.12,.58,.08][selection.index],dist = hood ? -1.58 : (distant ? 10.5 : 7.45)+lift*1.55;
    const velocity=min(1,Math.abs(sim.speed)/48),bank=angle(s),veer=rad(chase),nose=stage.surge*9||0;
    const intro=stage.count>3?(stage.count-3)/1.6:0;
    camera.fov=(hood?67:distant?56:50)+velocity*9.25+fx.vehicles.acceleration*1.38+nose+min(32,max(0,(1.22-camera.aspect)*41));
    const dynamic=shake&&!inspect&&!hood&&!stage.finish&&!stage.count;
    const k=dynamic?(distant?.78:1):0;
    camera.fov+=k*motion.fov;
    let x=sim.x,back=dist+intro*3.2+k*motion.pull;
    let lateral=max(-4.4*width(s),min(4.4*width(s),x-back*sin(veer)*.54-k*back*motion.turn+3.55*sin(intro*2.25)));
    camera.position.copy(point(s-back,lateral));
    camera.position.y+=hood?1.16:(distant?4.1:2.52)+lift+velocity*.37+intro*3.7;
    if(hood){camera.position.copy(car.position).add(new V(1.54*sin(Y),1.15+sim.pitch*1.53,1.54*cos(Y)))}
    let ahead=hood?14:distant?5.2:4.4;
    let aim=point(s+ahead,sim.x*(hood?.65:.85)+sin(veer)*1.18,hood?1.06:distant?1.36:1.04);
    if(!hood){camera.position.y=max(camera.position.y,ground+1.85);aim.y=min(ground+1.83,aim.y)}
    if(dynamic){
      camera.position.y=max(ground+1.74,camera.position.y+k*motion.lift);
      aim.y+=k*(motion.height*.56+motion.compression*.22);
      aim.addScaledVector(new V(cos(bank),0,-sin(bank)),ahead*k*motion.turn*.58);
    }
    if(stage.finish>0){let a=angle(s)+stage.finish*.55;camera.position.copy(car.position).add(new V(-6.6*sin(a),2.12,-6.6*cos(a)));aim.copy(car.position);aim.y+=.87}
    camera.lookAt(aim);camera.rotateZ(max(-.072,min(.072,sim.side*.008)));
    if(!hood&&!inspect&&innerHeight<560&&camera.aspect>1)camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.072,innerWidth,innerHeight);
    if(dynamic)camera.rotateZ(k*motion.roll);
    if (hood) camera.rotateZ(sim.roll * 0.5);
    fx.group.visible = !inspect;
    if (inspect) {
      // Inspect the damaged model in a clear space; the simulation stays at the crash site.
      align(car, s, 0, 0.006);
      contact.position.y = 0.014;
      contact.visible = true;
      for (const w of wheels) w.mount.position.y = 0.384;
      const az = yaw - angle(s),
        L = 7.1 * zoom,
        center = road(s, 0, 0.52);
      camera.position
        .copy(center)
        .add(
          new V(
            sin(az) * cos(pitch),
            sin(pitch),
            -cos(az) * cos(pitch),
          ).multiplyScalar(L),
        );
      const local=camera.position.clone().sub(center);const right=new V(cos(angle(s)),0,-sin(angle(s)));const e=local.dot(right),limit=4.6*width(s);if(Math.abs(e)>limit)camera.position.addScaledVector(right,Math.sign(e)*limit-e);
      camera.fov = Math.min(
        110,
        (Math.atan(Math.tan(0.37) / Math.min(1, camera.aspect / 1.32)) * 360) /
          Math.PI,
      );
      camera.lookAt(center);
    } else if(shake) {
      const t = sim.time,
        h = sim.hitPulse,
        b = sim.bump;
      camera.position.y += velocity*velocity*.019*sin(t*65)+ 0.17 * h * sin(t * 81) + b * 0.064 * sin(t * 65);
      camera.rotateX(.00124*fx.vehicles.acceleration*sin(t*93)+0.041 * h * cos(t * 83) + 0.012 * b * sin(t * 53));
      camera.rotateZ(0.053 * h * sin(t * 55));
    }
    if(shake&&!inspect&&stage.jolt>0){const j=stage.jolt;camera.rotateY(.018*j*sin(72*sim.time));camera.rotateX(.014*j*cos(85*sim.time))}

    meter();
  }
  function clearInput() {
    keys.clear();
    touches.clear();
    document
      .querySelectorAll(".held")
      .forEach((b) => b.classList.remove("held"));
  }
  const controls = {
    KeyW: "gas",
    ArrowUp: "gas",
    KeyS: "brake",
    ArrowDown: "brake",
    KeyA: "left",
    ArrowLeft: "left",
    KeyD: "right",
    ArrowRight: "right",
    Space: "hand", ShiftLeft:"nitro",ShiftRight:"nitro",
  };
  function advance(dt) {
    if(stage.finish>0){stage.finish+=dt;heat.bots(dt*.21,sim);
      const coast=max(0,sim.speed)*.21*dt;s+=coast;sim.heave+=height(s,sim.x)-height(s-coast,sim.x);for(const tire of sim.wheels)tire.spin+=coast/.384;redraw=true;if(stage.finish>2.22)finish();return}
    if(stage.count>0){let n=Math.ceil(stage.count);stage.count=max(0,stage.count-dt);if(n!==Math.ceil(stage.count))audio.cue(stage.count?'tick':'go');redraw=true;return}
    let input = {};
    for (let key of keys) input[controls[key]] = true;
    for (let val of touches.values()) input[val] = true;
    // Touch steering sensitivity: fractional turn reads as analog lock in physics.
    if(steerSens!==1){if(input.left)input.left=steerSens;if(input.right)input.right=steerSens}
    const slowed=min(stage.slow,dt);stage.slow-=slowed;
    accumulator += Math.min(0.125,dt)-slowed*.64;
    while (accumulator >= step && !sim.done) {
      heat.input(sim,input,step);if(!sim.boost&&heat.boost)audio.cue('boost');sim.boost=heat.boost;sim.launch=competitive&&sim.time<.65;
      if(sim.launch&&input.gas)input.boost=true;
      sim.tick(input,assist);heat.tick(sim,step);stage.worst=max(stage.worst,sim.damage);
      stage.surge+=((heat.boost?1:0)-stage.surge)*step*(heat.boost?13:6);
      stage.jolt=max(0,stage.jolt-step*3.4);if(sim.hitPulse>stage.jolt)stage.jolt=sim.hitPulse;
      stepEvent(heat.incident,sim,heat,audio.cue);
      observe(stage.chain,sim,heat,step);
      for(const event of stage.chain.events){if(!event.played){event.played=true;audio.cue(event.k)}}
      if(service(stage,sim)){panels.repair();lastHit=null;sim.hits.length=0}
      const split=sample(profile,stage,sim,heat,step,route.length);if(split?.pb&&!sim.done)persist();
      const lap=1+Math.floor(max(0,sim.z)/route.length);if(lap>lastLap&&!sim.done&&!competitive){lastLap=lap;let reward=settle(profile,{race:false,time:sim.time-(stage.lastSplit||0),zone:selection.zone});stage.lastSplit=sim.time;persist();field.notify(sim.time,tr('КРУГ ','LAP ')+(lap-1)+' · '+clock(reward.best)+' · +'+reward.total+(split?.prize?' · '+split.earned.map(medalName).join(' + ')+' +'+split.prize:''))}else if(lap>lastLap&&!sim.done){lastLap=lap;field.notify(sim.time,lap===sim.laps?tr('ПОСЛЕДНИЙ КРУГ','FINAL LAP'):tr('КРУГ ','LAP ')+lap)}
      const h = sim.hits.at(-1);
      if (h && lastHit !== h) {
        lastHit = h;stage.jolt=min(.8,.21+h.severity);audio.impact(h.severity);
        panels.dent(h);
        fx.hit(h,q);
      }
      fx.tick(sim,selection.zone,q,stage,audio);if(selection.zone===1)panels.dirt.value=Math.min(1,panels.dirt.value+Math.abs(sim.speed)*step*.0038);
      accumulator -= step;
      motion.tick(sim,height(sim.z,sim.x),step);
      chase += Math.atan2(sin(sim.yaw - chase), cos(sim.yaw - chase)) * 0.078;
    }
    s = sim.z;
    redraw = true;
    if(sim.done){stage.rank=heat.position(sim.z);award();stage.finish=.001;fx.clear();audio.cue('win');sim.boost=false}
  }
  function reset(start = false) {
    if(!start){if(manual&&!paused&&!stage.count&&!stage.finish&&repair(profile,stage,sim)){persist();field.notify(sim.time,tr('РЕМОНТ','REPAIR')+' · −'+stage.lastPaid)}return}
    panels.repair();
    fx.clear();
    lastHit = null;
    let elapsed = sim.time;
    sim.laps=competitive?stage.format.laps:Infinity;
    sim.wet=sim.deep=false;sim.splashAt=0;for(let i=0;i<4;i++)sim["ripple"+i]=0;sim.boost=sim.launch=false;sim.reset(start?(competitive?-19:0):sim.z);
    fx.vehicles.bind(sim,{model,wheels},heat.ai,field.views);
    stage.dropsAt=-10;
    if(competitive&&sim.time===0&&stage.count>0)sim.x=-2;
    if (!start) sim.time = elapsed;
    s = sim.z;
    motion.reset();
    chase = sim.yaw;
    accumulator = 0;
    redraw = true;
  }
  function begin() {
    if(!ready||selection.studio)return;if(!profile.owned[selection.index])return shop();
    removeGhost();
    if(championship){let c=startCup(profile,level);level=c.level;selection.zone=c.stage;selectionDirty=true;saveGarage();persist()}
    syncScene();
    manual = ride = true;

    paused = false;
    mode = 1;
    clearInput();
    const rules=format(raceLaps,raceBots,championship);
    audio.unlock();audio.theme(null);lastLap=1;heat=new Heat(selection.index,level,competitive,undefined,rules);sim.setup=build(selection.index,profile.tune[selection.index],selection.zone);heat.match(sim.setup,profile.form);field.init(heat);
    heat.event=k=>stunt(stage.chain,k,sim.time);
    heat.news=(a,k)=>{
      const lines={wide:[a.id===0?'вылетела!':'на обочине!','ran wide!'],spin:['разворот!','spun out!'],late:['позднее торможение!','braked late!'],slide:['в заносе!','sliding!']};
      if(sim.time>(stage.newsAt||0)){field.notify(sim.time,a.name+' · '+lines[k][+en]);stage.newsAt=sim.time+1.5}
    };
    heat.crash=(a,b,j,player,k)=>{
      const z=a?a.z:sim.z,d=Math.abs(delta(z-sim.z));if(stage.finish||(!player&&d>46))return;
      const x=a?a.x:sim.x,hard=j>=4100,force=hard?max(.42,min(.99,j/12800)):min(.29,j/13100+.07);
      const at=b?z+delta(b.z-z)*.5:z+2,side=b?(x+b.x)*.5:x;
      if(k!==2){
       fx.hit({z:at,x:side,y:height(at,side)+.31,severity:force,side:x>side?1:-1,slide:6,time:sim.time},q);
       if(hard)fx.shatter(at,side,sim.time,a?.color??0xff9326);
      }
      audio.impact(force);
      if(hard){stage.jolt=max(stage.jolt,force*(player?1:.48));if(k!=null&&a){a.swirl=heat.time;a.direction=1}}
      if(j>=9900&&(player||d<17)&&!stage.cinema&&profile.options.cinema!==false){stage.cinema=true;stage.slow=.5}
    };
    stage={format:competitive?rules:null,chain:chain(),surge:0,jolt:0,paceSetup:competitive?sim.setup:null,...watch(selection.zone,selection.index,championship),next:0,paid:0,worst:0,count:competitive?4.6:0,slow:0,finish:0};
    for(let a of heat.ai){let r=profile.career.rivals[a.name];if(r.last)a.intro=a.name+(r.last===1?tr(' ждёт реванша',' wants revenge'):tr(' · реванш?',' · rematch?'))}
    ev.clear();toggleEvents(false);heat.incident=competitive?drawEvent(rules.laps):null;
    reset(true);
    ui();
    syncGame();
  }
  let wheelTimer;
  const hex=n=>'#'+n.toString(16).padStart(6,'0');
  function prizeText(){
   const {color,credits}=stage.prizes;
   return color===null?'+'+money(credits)+' '+tr('кр.','cr.'):`<i class="paintchip" style="background:${hex(color)}"></i> ${tr('Новый цвет в гараже','New garage paint')} · ${hex(color).toUpperCase()}`;
  }
  function finish(){
    if(stage.wheelShown)return;
    stage.wheelShown=true;
    const r=stage,{slices,index,paint}=r.prizes;
    const sectors=slices.map((n,j)=>`<b style="transform:rotate(${45*j}deg) translateY(calc(var(--size)*-.348))">${n<0?`<i class="paintchip" style="background:${hex(paint)}"></i>`:'+'+n}</b>`).join('');
    show(`<section class="luck"><h2>${tr('Колесо удачи','Lucky wheel')}</h2><div class="rotor"><div id="wheel" style="--landing:${1440-index*45}deg">${sectors}</div></div><div class="reveal">${prizeText()}</div><button id="skipWheel" class="option on">${tr('Пропустить','Skip')}</button></section>`);
    wheelTimer=setTimeout(()=>{if(stage===r&&dialog.open&&$('#wheel'))results()},2500);
  }
  function results(){
    clearTimeout(wheelTimer);
    lastLap=sim.laps;
    audio.theme('music_results');

    const rows=stage.order,pos=rows.findIndex(v=>v.player)+1;
    let title=competitive?(pos===1?tr('Победа!','Victory!'):`${pos} / ${rows.length} · ${tr('Финиш','Finish')}`):tr('Круг пройден','Lap complete');
    show(`<h2>${title} <em>+${money(stage.summary.total)}</em></h2><button class="option on bigRetry" id="retry">${stage.summary.cup&&!stage.summary.cup.final?tr('Следующий этап','Next stage'):tr('Ещё раз','Drive again')}</button>${summary()}<p>${routeName(selection.zone)} · ${route.length*sim.laps} ${tr('м','m')} · DRIFT ${heat.score+Math.floor(heat.combo)}</p><table>${rows.map((a,i)=>`<tr class="${a.player?'me':''}"><td>0${i+1}</td><td>${a.player?tr('Вы','You'):a.name}</td><td><small>${cars[a.player?selection.index:a.car]} ${a.player?'':'· '+(en?a.en:a.ru)}</small></td><td>${a.finish?clock(a.finish):'DNF'}</td></tr>`).join('')}</table>${receipt()}<button class="option" id="end">${tr('В меню','Menu')}</button>`);
  }
  function pauseMenu() {
    if (!manual || dialog.open||stage.finish) return;
    show(
      `<h2>${tr("Пауза", "Paused")}</h2><button class="option on" id="resume">${tr("Продолжить", "Resume")}</button><button class="option" id="retry">${tr("Заново", "Restart")}</button><button class="option" id="end">${tr("В меню", "Menu")}</button>`,
    );
  }
  function survey(on) {
    if (!manual || dialog.open||stage.finish||stage.count) return;
    inspect = on;
    document.body.classList.toggle("inspect", on);
    clearInput();
    paused = on;
    syncGame();
    redraw = true;
    if (on) {
      const h = lastHit;
      const normal = h
        ? Math.sign(h.b || 1) * (h.a > 1 ? 2.43 : h.a < -0.8 ? 0.72 : 1.23)
        : 0.72;
      yaw = normal;
      pitch = 0.24;
      zoom = 1;
      $("#resumeDrive").textContent = tr("К заезду", "Back to drive");
      $("#fix").textContent = tr("Ремонт · R", "Repair · R")+" · "+min(cfg.repair,profile.credits);
    }
  }
  $("#health").onclick = () => survey(!inspect);
  $("#resumeDrive").onclick = () => survey(false);
  $("#fix").onclick = () => {
    survey(false);
    reset();
  };
  $("#reset").onclick = () => {if(!stage.finish)reset()};
  $("#pause").onclick = pauseMenu;
  for (let btn of document.querySelectorAll("[data-key]")) {
    btn.onpointerdown = (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, btn.dataset.key);
      btn.classList.add("held");
    };
    btn.onpointerup =
      btn.onlostpointercapture =
      btn.onpointercancel =
        (e) => {
          touches.delete(e.pointerId);
          btn.classList.remove("held");
        };
    btn.oncontextmenu = (e) => e.preventDefault();
  }
  function draw() {
    camera.clearViewOffset();
    if (manual) driveView();
    else {
      contact.visible = true;
      contact.position.y = 0.014;
      for (let { mount } of wheels) mount.position.y = 0.384;
      for (let m of lamps) m.emissiveIntensity = 1.45;
      align(car, s, 0, 0.004);
      if(selection.studio)car.rotation.set(0,0,0);
      for (let { mount, w, base } of wheels) {
        w.rotation.x = base + s / 0.384;
        mount.rotation.y = w.userData.front
          ? angle(s + 2.8) - angle(s)
          : 0;
      }
      model.userData.turn?.(-wheels[0].mount.rotation.y);
      let dir = angle(s),
        az = yaw - dir,
        dist = (mode === 1 ? 8.5 : mode === 2 ? 9 : 7.94) * zoom;
      let center = road(s, 0, .682);
      camera.fov = mode ? 52 : 39;
      let aspect = camera.aspect;
      if (aspect < 1.38)
        camera.fov =
          (2 *
            Math.atan(
              Math.tan((camera.fov * PI) / 360) * Math.pow(1.38 / aspect, 0.83),
            ) *
            180) /
          PI;
      camera.position
        .copy(center)
        .add(
          new V(
            sin(az) * cos(pitch),
            sin(pitch),
            -cos(az) * cos(pitch),
          ).multiplyScalar(dist),
        );
      if(!selection.studio){
        camera.position.copy(orbit(s,yaw,pitch,dist));
        const range=camera.position.distanceTo(center);
        camera.fov=Math.min(115,Math.atan(Math.tan(camera.fov*PI/360)*Math.max(1,6.85/range))*360/PI);
      }
      if (mode === 1) center.lerp(road(s + 4, 0, 1.13), 0.55);
      camera.lookAt(center);
      if(!ride&&!mode){let w=innerWidth,h=innerHeight;camera.setViewOffset(w,h,aspect>1.25?-w*.069:0,aspect<1?h*-.005:0,w,h)}
    }
    camera.updateProjectionMatrix();
    setDaylight(selection.location,q,0);
    // Adapt sky irradiance to the covered section; keep the exterior sun fixed.
    if(selection.location===0){
      const [start,end]=route.tunnel,at=wrap(s),darkness=T.MathUtils.smoothstep(min(at-start,end-at),-2.8,7.5);
      setDaylight(0,q,darkness);
      scene.environmentIntensity=.695-.445*darkness;
      hemi.intensity=.76-darkness*(.29+.035*cos((at-start)*1.570796));
      renderer.toneMappingExposure=.966+.058*darkness;
    }
    if(selection.location>=0){
      bodyHeight.value=car.position.y;
      tailPose.value.set(car.position.x,car.position.z,sin(car.rotation.y),cos(car.rotation.y));
      flashEnergy.value=manual&&!inspect?fx.vehicles.flash:0;
      tailEnergy.value=.255*Math.min(6.1,lamps[0]?.emissiveIntensity??1);
    }
    sun.target.position.copy(car.position);
    const incoming=selection.zone===1&&!selection.studio?october:sunDir;
    // Match the CSM texel lock on the one-map presets without moving the camera.
    if(q<2&&!selection.studio){
      shadowRight.set(incoming.z,0,-incoming.x).normalize();shadowUp.crossVectors(incoming,shadowRight);
      const pitch=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x;
      for(const axis of [shadowRight,shadowUp]){const t=car.position.dot(axis);sun.target.position.addScaledVector(axis,Math.round(t/pitch)*pitch-t)}
    }
    sun.position.copy(sun.target.position).addScaledVector(incoming,65);
    updateWorld(s,q,performance.now()*.001,heat?.ai,manual?sim.speed:ride?20:0,manual?sim.x:0);
    if(kickLight){let anchor=s+3.4;kickLight.position.copy(road(anchor,4,4.6));fillLight.position.copy(road(s,-4.8,4.6));fillLight.intensity=55+24*sin(s*.4)}
    if(model.userData.raise){model.userData.openTime??=performance.now();let t=min(1,(performance.now()-model.userData.openTime)/860);model.userData.raise(t);if(t===1)model.userData.raise=null}
    if(manual&&competitive)ev.draw(heat.incident,sim,en,stage.format.scale);
    replay();if(manual){stage.blur=blur;field.draw(sim,camera,q,inspect);fx.draw(sim.time);field.hud(sim,step,q,stage,en)}
    $('#recoverCar').hidden=!manual||paused||!!stage.finish||!sim.stuck;
    $('#recoverCar').textContent=tr('T — вернуться на трассу','T — return to track');
    $('#guide').classList.toggle('faded',manual&&!paused&&sim.time>=8);
    if(kickLight){
      trafficBeams(manual?field.views:[]);fillLight.color.setHex(0xff6194);
      const show=manual&&competitive?heat.incident:null;
      if(show?.k===4&&show.flare>.015){fillLight.position.copy(show.origin);fillLight.position.y-=7;fillLight.color.setRGB(...show.tint).multiplyScalar(.24);fillLight.intensity=830*show.flare;fillLight.distance=36}else fillLight.distance=15;
    }
    const direct=renderer.renderBufferDirect;
    if(fpsOn){
      renderer.info.autoReset=false;renderer.info.reset();drawn.clear();
      renderer.renderBufferDirect=function(cam,sc,g,m,o,group){
        if(cam===camera)drawn.add(o.id);
        return direct.call(this,cam,sc,g,m,o,group);
      };
    }
    try{
    optic.draw(selection.location,blur&&manual&&!inspect?Math.abs(sim.speed):0);
    }finally{if(fpsOn){renderer.renderBufferDirect=direct;renderer.info.render.objects=drawn.size;renderer.info.autoReset=true;drawn.clear()}}
    // Publish DOM and canvas in the same animation frame, after the render call.
    if(selectionDirty){
      if(deadline&&performance.now()>deadline)throw Error('Scene load timeout');
      selectionDirty=false;
      refresh();
      $('#shade').classList.remove('active');
      deadline=0;clearTimeout(loadTimer);good={zone:selection.zone,index:selection.index,colors:[...selection.colors]};
    }
    redraw = !!model.userData.raise;
  }

  function view(i) {
    mode = i;
    yaw = [.858, 0, -0.54, 2.52][i];
    pitch = [.134, 0.214, 0.4, 0.17][i];
    zoom = 1;
    redraw = true;
  }
  function stop() {
    if(championship&&stage.summary){championship=false}
    ev.clear();toggleEvents(false);clearTimeout(wheelTimer);removeGhost();$('#recoverCar').hidden=true;field.reset();heat=null;stage={count:0,finish:0,slow:0};fx.group.visible=true;
    inspect = false;
    document.body.classList.remove("inspect");
    panels.repair();
    fx.clear();
    $("#flash").style.opacity = 0;
    $("#failure").hidden = true;
    manual = ride = paused = false;
    clearInput();
    syncGame();
    s = 0;
    view(0);
    ui();
  }
  function pause() {
    if (ride) {
      paused = true;statsMeter.pause();$("#guide").classList.remove("faded");$("#recoverCar").hidden=true;
      clearInput();
      syncGame();
      ui();
    }
  }
  $("#auto").onclick = () => {
    if(!ride&&!selection.studio&&profile.owned[selection.index]){syncScene();toggle()}
  };
  $("#play").onclick = () => {
    if (!ride) begin();
    else toggle();
  };
  function toggle() {
    if (!ride) {
      ride = true;
      paused = false;
      $("#fill").style.width = "0%";
      view(1);
    } else paused = !paused;
    ui();
    redraw = true;
  }
  $("#cam").onclick = () => view(manual ? (mode % 3) + 1 : (mode + 1) % 4);
  function show(str) {
    pause();
    $("#panel").innerHTML = str;dialog.scrollTop=0;
    if (!dialog.open) dialog.showModal();
  }
  $("#info").onclick = () =>
    !stage.finish&&show(
      `<h2>Apex Ridge</h2><p>${tr("За руль: WASD или стрелки. Для заднего хода удерживайте тормоз до остановки и дальше. Пробел — ручник, C — камера, R — ремонт · V — осмотр · T — возврат, Esc — пауза.", "Drive with WASD or arrows. Hold the brake through the stop for reverse. Space: handbrake, C: camera, R: recover, Esc: pause.")}</p><b>${tr("Авторы", "Credits")}</b><p>Apex Ridge · ${tr("Графика проекта и CC0-ресурсы Poly Haven и ambientCG.","Original graphics and CC0 assets from Poly Haven and ambientCG.")}<br>Three.js · MIT</p>${ride ? '<button class="option" id="end">' + tr("Завершить проезд", "End drive") + "</button>" : ""}`,
    );
 const money=n=>n.toLocaleString('ru-RU'),balanceText=()=>`${money(profile.credits)} ${tr('кредитов','credits')}${saved?'':tr(' · без сохранения',' · session only')}`;
 function bars(a,b=a){
  const values=s=>[s.acc*100,s.limit*3.6,s.turn*100,s.grip*100,100*(1+(s.capacity-1)*cfg.nitro.capacityWeight)];
  const v=values(b),label=en?['Thrust','km/h','Steering','Grip','N₂O tank']:['Тяга','км/ч','Руль','Сцепление','Бак N₂O'];
  const diff=(x,y)=>x===y?x:x+' → '+y;
  return `<div class="rating">${diff(a.rank+' '+a.rating,b.rank+' '+b.rating)}</div><small>${diff(a.mass,b.mass)} ${tr('кг','kg')}</small>`+values(a).map((x,k)=>{
    const pct=n=>min(100,100*n/(k===1?285:cfg.barMax));
    return `<div class="spec"><span>${label[k]}</span><div><i style="width:${pct(v[k])}%"></i><b style="width:${pct(x)}%"></b></div><strong>${diff(Math.round(x),Math.round(v[k]))}${k===1?'':'%'}</strong></div>`
  }).join('');
 }
 function shop(k=-1){if(ride||selectionDirty)return;const i=selection.index,own=profile.owned[i],lv=profile.tune[i],a=build(i,lv,selection.zone),next=[...lv],label=en?['Engine','Tyres & suspension','Nitro','Weight reduction']:['Двигатель','Шины и подвеска','Нитро','Облегчение'];
 if(k>=0)next[k]++;const cost=k<0?a.cost:tuneCost(i,lv[k]);
 const button=(id,title,on=false)=>`<button class="option ${on?'on':''}" id="${id}">${title}</button>`;
 let lines=own&&k<0?label.map((name,j)=>`<button class="option" data-up="${j}" ${lv[j]===3?'disabled':''}>${name} · ${lv[j]}/3 &nbsp; ${lv[j]===3?'MAX':money(tuneCost(i,lv[j]))}</button>`).join(''):
 `${k>=0?'<p>'+label[k]+' · '+next[k]+'/3</p>':''}<button class="option on" id="confirmBuy" data-car="${i}" data-level="${lv[k]||0}" data-k="${k}" ${profile.credits<cost?'disabled':''}>${k>=0?tr('Улучшить','Upgrade'):tr('Купить','Buy')} · ${money(cost)}</button>${profile.credits<cost?'<p>'+tr('Не хватает: ','Short by: ')+money(cost-profile.credits)+'</p>':''}${k>=0?button('upBack',tr('Назад','Back')):''}`;
 show(`<h2>${cars[i]}</h2><p>${balanceText()}</p>${bars(a,k<0?a:build(i,next,selection.zone))}${lines}`);dialog.scrollTop=0;
 }
 $('#workshop').onclick=()=>shop();
 function shopUI(i,studio){let a=build(i,profile.tune[i],selection.zone),own=profile.owned[i];$('#wallet').textContent=balanceText()+' · '+a.rank+' '+a.rating;
 $('#performance').innerHTML=studio?bars(a):'';
 $('#workshop').textContent=own?tr('Улучшить','Tune'):tr('Купить · ','Buy · ')+money(a.cost);
 if(!ride){$('#auto').disabled=!own;if(!own)$('#play').textContent=tr('Купить · ','Buy · ')+money(a.cost)}
 }
 let championship=false,ghost;
 const C=cfg.career;
 function removeGhost(){if(ghost){dispose(ghost.model);ghost=null}}
 function replay(){
  if(ghost)ghost.model.visible=false;
  if(!manual||stage.count||stage.finish||inspect||profile.options.ghost===false||stage.from==null)return;
  const frame=pose(profile.career.records[stage.zone+':'+stage.car],sim.time-stage.from);
  if(!frame)return;
  const [z,x,yaw,h,pitch,roll]=frame;
  if(Math.abs(delta(z-sim.z))>160)return;
  if(!ghost){ghost=vehicle(stage.car,selection.color);ghost.model.userData.raise?.(1);finishBody(ghost.model,true);
   ghost.model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false;let m=o.material;m.transparent=true;m.depthWrite=false;m.opacity=.22;m.side=T.FrontSide}});scene.add(ghost.model)}
  const g=ghost.model;g.visible=true;g.position.copy(point(z,x));g.position.y=h+.005;g.rotation.set(-pitch,angle(z)+yaw,roll,'YXZ');
  for(const {w,base} of ghost.wheels)w.rotation.x=base+z/.384;
 }
 const dec=t=>Math.max(.1,t).toFixed(1).replace('.',en?'.':','),lapText=t=>{let n=Math.round(t*10);return Math.floor(n/600)+':'+String(Math.floor(n/10)%60).padStart(2,'0')+(en?'.':',')+n%10};
 const taskName=id=>{
 const n=C.tasks[id][0];return ({passes:tr(`${n} обгонов за гонку`,`${n} passes in a race`),draft:tr(`Слипстрим · ${n} с`,`Draft · ${n} s`),drift:tr(`Дрифт · ${n} с`,`Drift · ${n} s`),clean:tr('Чистые обгоны','Clean passes'),nitro:tr(`Нитро · ${n} с`,`Boost · ${n} s`),noWall:tr('Финиш без стен','Avoid walls'),podium:tr('Финиш в топ-3','Podium'),hard:tr('Топ-3 · Сложно','Top 3 · Hard'),starter:tr('Победа на Lume 62','Win in Lume 62'),noBoost:tr('Топ-3 без нитро','Top 3 without boost'),tours:tr('Финиш на всех трассах','Finish all tracks'),places:tr('Финиши в топ-4','Top 4 finishes'),passesTotal:tr('Обгоны суммарно','Total passes'),wins:tr('Победа на всех трассах','Win all tracks'),finish:tr('Заверши гонки','Finish races')})[id]};
 const medalName=i=>(en?['Bronze','Silver','Gold']:['Бронза','Серебро','Золото'])[i];
 const medalIcons=rank=>`<span class="badges">${['#df9262','#d7e3fa','#ffcf46'].map((color,j)=>`<i style="color:${rank>j?color:'#89929f'}">${rank>j?'●':'○'}</i>`).join('')}</span>`;
 function careerMenu(i,z){
  const c=profile.career,rec=c.records[z+':'+i],times=goalTimes(z,i);
  $('#jobs').innerHTML=`<b>${tr('Задания','Challenges')} <em>↗</em></b>`+c.active.map(a=>`<span>${taskName(a.id)}<strong>${a.value}/${C.tasks[a.id][0]} <em>+${Math.floor(C.tasks[a.id][1]*min(1,format(raceLaps,raceBots,championship).scale))}</em></strong></span>`).join('');
  routeButtons.forEach((b,k)=>{let r=c.records[k+':'+i];b.innerHTML=`<strong>${routeName(k)}</strong><small>${r?lapText(r.time):'–:––'} · ${c.places[k]?'#'+c.places[k]:'–'} ${medalIcons(r?.rank||0)}</small>`});
  $('#targetLap').innerHTML=medalIcons(rec?.rank||0)+(rec?tr('Лучший круг ','Best lap ')+lapText(rec.time)+' · '+(rec.rank===3?tr('Золото взято','Gold earned'):rec.time<=times[2]?tr('зачёт 3 × 5','qualify 3 × 5'):tr('до золота ','to gold ')+dec(rec.time-times[2])+tr(' с',' s')):tr('Круг — · золото ','Lap — · gold ')+lapText(times[2]))+' ↗';
  const cup=c.cup;$('#cup').textContent=tr('Чемпионат','Cup')+(cup?' '+(cup.stage+1)+'/3':'');$('#cup').classList.toggle('sel',championship);
  $('#level').disabled=!!(championship&&cup);if(championship)$('#level').textContent+=' · '+tr('этап ','stage ')+((cup?.stage||0)+1)+'/3';
 }
 $('#jobs').onclick=$('#targetLap').onclick=()=>{
  const i=selection.index,z=selection.zone,c=profile.career,rec=c.records[z+':'+i];
  show(`<h2>${tr('Задания','Challenges')}</h2><p>${tr('В гонках и чемпионате. Первые две цели — за одну гонку (показан лучший результат), третья — накопительная.','Races and cups only. Best single race for the first two, cumulative for the third.')}</p>${$('#jobs').innerHTML.replace(/<b>.*?<\/b>/,'').replaceAll('<span>','<div class="jobrow">').replaceAll('</span>','</div>')}<h3>${routeName(z)} · ${cars[i]}</h3><p>${tr('Медали: финиш в гонке на 3 круга с 5 соперниками или в чемпионате. Рекорд круга — в любом режиме.','Medals: finish 3 laps against 5 rivals or a cup stage. Lap records: all modes.')}</p><p>${$('#targetLap').textContent.slice(3,-1)}</p>`+goalTimes(z,i).map((t,k)=>`<div class="jobrow">${medalName(k)} · ${clock(t)} <strong>${rec?.rank>k?'✓':'+'+C.medalPay[k]}</strong></div>`).join('')+`<h3>${tr('Чемпионат · рекорд','Cup · best')} ${c.champ?'#'+c.champ.place+' · '+c.champ.points+'/30':'—'}</h3><p>${C.points.join(' / ')} · ${tr('очки за этап','stage points')}<br>${C.podium.join(' / ')} · ${tr('приз за серию','series reward')}</p><h3>${tr('Личные встречи','Head to head')}</h3><table><tr><th>${tr('Пилот','Driver')}</th><th>${tr('Счёт','Score')}</th><th>${tr('Толчки','Hits')}</th><th>${tr('Обогнал','Last pass')}</th></tr>${pilots.map(name=>{const r=c.rivals[name];return `<tr><td>${name}</td><td>${r.up}–${r.down}</td><td>${r.hits}</td><td>${r.pass===1?tr('Вы','You'):r.pass===-1?name:'—'}</td></tr>`}).join('')}</table>${c.lastOvertakenBy?`<p>${tr('Последним тебя обогнал','Last to pass you')}: ${c.lastOvertakenBy}</p>`:''}<button class="option" disabled>${tr('Таблица рекордов Яндекса','Yandex leaderboard')}</button>`);
 };
 function selectCup(){championship=competitive=true;let cup=profile.career.cup;if(cup)level=cup.level;opts();let z=cup?.stage||0;if(selection.zone!==z)select('zone',z);else refresh()}
 $('#cup').onclick=selectCup;
 function award(){
  if(stage.summary)return;
  Object.assign(stage,{race:true,level,time:sim.time,place:stage.rank,clean:heat.clean,passes:heat.passes,impacts:sim.impacts,pushes:heat.pushes,score:heat.score+Math.floor(heat.combo)});
  // Досчёт на копии: зрелищный выкат настоящих машин не прыгает к финишу.
  const copy=Object.assign(Object.create(Heat.prototype),heat,{ai:heat.ai.map(a=>({...a,laps:[...a.laps]}))});
  copy.crash=copy.news=null;stage.order=copy.results(sim);payout(profile,stage,stage.order);record(profile,stage);
  toggleEvents(false);stage.eventBonus=eventPay(heat.incident,stage.format.scale);profile.credits+=stage.eventBonus;
  const got=prizes(profile,stage);stage.summary.total=stage.eventBonus+stage.receipt.total+stage.summary.extra+stage.medals+got.credits+got.bonus;
  if(got.color!==null)paintButton(got.color);persist();
 }
 function summary(){
  const {rival:r,goals,cup,more,near,total}=stage.summary,{next,percent,can}=showroom(profile);
  let out=`<div class="outcome"><b>${balanceText()}</b>`;
  out+=`<div>${tr('Колесо удачи','Lucky wheel')} · ${prizeText()}</div><div>${tr('Комбо','Combo')} ×${stage.chain.peak} · +${stage.prizes.bonus}</div>`;
  if(heat.incident?.passed)out+=`<div>${titles[heat.incident.k][+en]} · ${heat.incident.test?'TEST':!stage.eventBonus?tr('Без премии','No bonus'):tr('Чистый проезд','Clean pass')+' +'+stage.eventBonus}</div>`;
  if(can.length)out+=`<div>${tr('Можно купить: ','Available: ')}${can.map(a=>cars[a.i]).join(', ')}</div>`;
  if(next)out+=`<div>${tr('До следующей машины','Next car')} · ${cars[next.i]}: ${tr('осталось ','')}${money(next.cost-profile.credits)} ${tr('кредитов','credits left')} (${percent}%)</div><div class="bar"><i style="width:${percent}%"></i></div>`;
  else if(!can.length)out+=tr('Все машины куплены','Garage complete');
  if(stage.place>1)out+=`<div>${tr('1-е место принесло бы','First place would add')} +${money(more)} ${tr('кредитов','credits')}</div>`;
  if(near!=null)out+=`<div>${tr('Не хватило ','Just ')}${dec(near)} ${tr('с до '+(stage.place-1)+' места','s to #'+(stage.place-1))}</div>`;
  out+=`<b>${tr('Ты','You')} vs ${r.name}: ${r.up}–${r.down}</b>`;
  if(r.peerPrize)out+=` · ${tr('Победил соперника-ровню','Beat a peer')} · ${r.peerName} +${r.peerPrize}`;
  if(r.rev)out+=` · ${tr('Реванш','Revenge')} · ${r.revName} +${r.rev}`;
  out+=`<div>${tr('Круг','Lap')} ${lapText(Math.min(...stage.lapTimes))} ${stage.earned.map(i=>' · '+medalName(i)+' +'+C.medalPay[i]).join('')}</div></div>`;
  if(cup)out+=`<h3>${tr('Чемпионат','Cup')} · ${cup.stage}/3 ${cup.prize?' · +'+cup.prize:''}</h3><table>${cup.ids.map((id,j)=>`<tr class="${id===5?'me':''}"><td>${j+1}</td><td>${pilots[id]||tr('Вы','You')}</td><td>${cup.points[id]}</td></tr>`).join('')}</table>`;
  return out+`<h3>${tr('Задания','Challenges')}</h3>`+goals.map(g=>`<div class="jobrow">${taskName(g.id)} · ${g.value}/${g.goal}<strong>${g.plus?'+'+g.plus+tr(' к заданию',' progress'):''}${g.prize?' ✓ +'+g.prize:''}</strong></div>${g.next?'<small>→ '+taskName(g.next)+'</small>':''}`).join('');
 }
 function receipt(){let {rows,total,mult,best}=stage.receipt;const names=competitive?(en?['Place','Clean passes','Drift','Low damage','Shoves']:['Место','Чистые обгоны','Дрифт','Без сильных повреждений','Толчки']):[tr('Круг · лимит в день ','Lap · daily cap ')+cfg.dailyLimit];return `<div class="prize">${rows.map((n,i)=>`<div>${names[i]}<b>${money(n)}</b></div>`).join('')}<div>${tr('Обычная награда','Base payout')} ×${+mult.toFixed(3)}<b>+${money(total)}</b></div>${stage.paid?`<div>${tr('Ранее списано за ремонт','Repairs already paid')}<b>−${stage.paid}</b></div>`:''}<p>${balanceText()} · ${tr('Рекорд круга','Best lap')} ${clock(best)}</p></div>`}
  function mixer(){return levels.map((key,i)=>{const value=profile.options[key]??sounds[key];return `<label class="vol">${(en?['Master','Effects','Music','Ambience']:['Общая','Эффекты','Музыка','Окружение'])[i]}<input type="range" min="0" max="100" value="${value}" data-mix="${key}"><output>${value}</output></label>`}).join('')+`<button class="option" id="authors">${tr('Авторы','Credits')}</button>`}
  dialog.oninput=e=>{const k=e.target.dataset.mix;if(levels.includes(k)){profile.options[k]=+e.target.value;e.target.nextElementSibling.textContent=e.target.value;audio.volume();persist()}};
  function settings() {
    show(
      `<h2>${tr("Графика", "Graphics")}</h2>` +
        [tr("Низкая", "Low"), tr("Средняя", "Medium"), tr("Высокая", "High")]
          .map(
            (n, i) =>
              `<button class="option ${q === i ? "on" : ""}" data-q="${i}">${n}</button>`,
          )
          .join("") +
        `<div class="duo">${[['shake',tr('Тряска','Shake'),shake],['blur',tr('Размытие','Blur'),blur],['music',tr('Музыка','Music'),music]].map(([id,text,val])=>`<button class="option ${val?'on':''}" id="${id}">${text} ${val?'✓':'–'}</button>`).join('')}</div><button class="option" id="assist">${tr("Помощь руления", "Steering assist")}: ${[tr("Выкл","Off"),tr("Лёгкая","Light"),tr("Полная","Full")][assist]}</button>` +
        `<button class="option" id="steerSens">${tr('Чувствительность руля','Steering sensitivity')}: ${['75%','100%','125%'][steerSens===.75?0:steerSens===1.25?2:1]}</button><button class="option" id="padScale">${tr('Размер кнопок','Touch button size')}: ${['S','M','L'][padScale===.85?0:padScale===1.18?2:1]}</button><button class="option ${padFlip?'on':''}" id="padSide">${tr('Кнопки слева / руль справа','Pedals left / wheel right')} ${padFlip?'✓':'–'}</button>` +
        `<button class="option" id="lang">${en ? "Русский" : "English"}</button>` +
        `<button class="option ${profile.options.cinema!==false?'on':''}" id="cinema">${tr('Замедление при ударе','Crash slow motion')} ${profile.options.cinema!==false?'✓':'–'}</button><button class="option ${profile.options.ghost!==false?'on':''}" id="ghost">${tr('Призрак лучшего круга','Best lap ghost')} ${profile.options.ghost!==false?'✓':'–'}</button><button class="option ${fpsOn?'on':''}" id="fpsOn">${tr('Показывать FPS','Show FPS')} ${fpsOn?'✓':'–'}</button><button class="option" id="clearFPS">${tr('Сбросить статистику','Reset statistics')}</button>`+mixer()+
        (manual&&competitive?`<button class="option" id="debugEvents">F3 · ${tr('Отладка событий','Debug events')}</button>`:'')+
        (!ride?`<button class="option" id="wipe">${tr('Сбросить прогресс','Reset progress')}</button>`:'')+
        (ride
          ? '<button class="option" id="end">' +
            tr("Завершить проезд", "End drive") +
            "</button>"
          : ""),
    );
  }
  $("#settings").onclick=()=>{if(!stage.finish)settings()};
  $("#close").onclick = () => $('#wheel')?results():dialog.close();
  dialog.oncancel=e=>{if($('#wheel')){e.preventDefault();results()}};
  dialog.onclick = (e) => {
    let t = e.target;
    if(t.id==='debugEvents'){field.toggleDebug();toggleEvents();dialog.close();return}
    if(t.disabled)return;if(t.id==='skipWheel')return results();
    if(t.id==='ghost'){profile.options.ghost=profile.options.ghost===false;persist();settings();redraw=true;return}
    if(t.id==='fpsOn'){toggleFPS();settings();return}if(t.id==='clearFPS'){statsMeter.reset();return}
    if(t.id==='authorsBack')return settings();
    if(t.id==='authors'){show(`<h2>${tr('Авторы','Credits')}</h2><p>Apex Ridge · Three.js (MIT)</p><div id="authorsList">…</div><button class="option" id="authorsBack">${tr('Назад','Back')}</button>`);const list=$('#authorsList');authors().then(text=>{list.textContent=text.trim().split(/\r?\n/).map(line=>line.split('|').map(v=>v.trim()).join(' · ')).join('\n\n')||tr('Внешние записи не указаны.','No external recordings listed.')});return}
    if(t.id==='wipe')return show(`<h2>${tr('Удалить весь прогресс?','Erase all progress?')}</h2><p>${tr('Кредиты, покупки, рекорды и настройки будут удалены.','This deletes credits, purchases, records and settings.')}</p><button class="option" id="cancelWipe">${tr('Отмена','Cancel')}</button><button class="option on" id="erase">${tr('Да, сбросить','Reset')}</button>`);
    if(t.id==='cancelWipe')return settings();
    if(t.id==='erase'&&!ride){profile=resetSave();location.reload();return}
    if(t.id==='upBack')return shop();if(t.dataset.up!=null)return shop(+t.dataset.up);
    if(t.id==='confirmBuy'){const i=+t.dataset.car;if(!ride&&selection.index===i&&buy(profile,i,+t.dataset.k,+t.dataset.level)){audio.cue('buy');saveGarage();refresh();if(+t.dataset.k<0)dialog.close();else shop()}return}
    if(t.id==='cinema'){profile.options.cinema=profile.options.cinema===false;if(!profile.options.cinema)stage.slow=0;persist();settings();return}
    if(['shake','blur','music'].includes(t.id)){if(t.id==='shake')shake=!shake;if(t.id==='blur')blur=!blur;if(t.id==='music')music=!music;opts();settings();return}
    if (t.id === "assist") {
      assist = (assist+1)%3;
      settings();
    } else if (t.id === "steerSens") {
      steerSens = steerSens===.75?1:steerSens===1?1.25:.75;
      opts();settings();
    } else if (t.id === "padScale") {
      padScale = padScale===.85?1:padScale===1?1.18:.85;
      syncPad();opts();settings();
    } else if (t.id === "padSide") {
      padFlip = !padFlip;
      syncPad();opts();settings();
    } else if (t.id === "retry") {
      dialog.close();
      begin();
    } else if (t.id === "resume") {
      dialog.close();
    } else if (t.id === "lang") {
      en = !en;
      ui();
      settings();
    } else if (t.id === "end") {
      stop();
      dialog.close();
    } else if (t.dataset.q !== undefined) {
      q = +t.dataset.q;
      resize();
      dialog.close();
    }
    if(t.id==='assist')profile.options.assistMode=assist;opts();
  };
  dialog.onclose = () => {
    if(dialog.open)return;
    if (manual) {
      if (sim.done) {
        stop();
        return;
      }
      if (document.hidden || !document.hasFocus()) {
        pauseMenu();
        return;
      }
      paused = false;
      syncGame();
      redraw = true;
    }
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onkeydown = (e) => {
    if(e.code==='F2'&&ready){e.preventDefault();if(!e.repeat){toggleFPS();if(dialog.open&&$('#fpsOn'))settings()}return}
    if (dialog.open || !ready) return;
    if(e.code==='KeyT'&&!e.repeat){returnCar();return}
    if(e.code==='F3'&&manual&&competitive){e.preventDefault();if(!e.repeat){field.toggleDebug();toggleEvents();redraw=true}return}
    if (controls[e.code]) {
      e.preventDefault();
      if (!ride && controls[e.code] === "gas") begin();
      if (manual && !paused) keys.add(e.code);
      return;
    }
    if (e.repeat) return;
    if (e.code === "KeyV" && manual) {
      survey(!inspect);
      return;
    }
    if (inspect) {
      if (e.code === "Escape") survey(false);
      if (e.code === "KeyR") $("#fix").click();
      return;
    }
    if(e.code==="Escape"&&selection.studio){$("#back").click();return}if (e.code === "KeyC") $("#cam").click();
    if (e.code === "KeyR" && manual&&!stage.finish) reset();
    if (e.code === "Escape" || e.code === "KeyP") {
      if (manual) pauseMenu();
      else stop();
    }
  };
  function suspend() {
    audio.mute();
    clearInput();
    if (manual && !inspect) pauseMenu();
    else pause();
    syncGame();
  }
  document.onvisibilitychange = () => {
    statsMeter.pause();if (document.hidden) suspend();
    redraw = true;
  };
  window.onblur = suspend;
  canvas.onpointerdown = (e) => {
    if (manual && !inspect) return;
    canvas.setPointerCapture(e.pointerId);
    down = [e.clientX, e.clientY, yaw, pitch];
  };
  canvas.onpointermove = (e) => {
    if (down) {
      yaw = down[2] - (e.clientX - down[0]) * 0.007;
      pitch = max(0.055, min(0.86, down[3] + (e.clientY - down[1]) * 0.005));
      redraw = true;
    }
  };
  canvas.onlostpointercapture = () => (down = null);
  canvas.onwheel = (e) => {
    zoom = max(0.76, min(1.42, zoom + e.deltaY * 0.001));
    redraw = true;
  };
 let deadline=0,loadTimer,good=null,failed=false,recovering=false;
 function recover(err){
   console.error(err);deadline=0;clearTimeout(loadTimer);$('#shade').classList.remove('active');
   try{audio.mute();if(failed||recovering||!ready)throw err;
     recovering=true;dialog.close();stop();renderer.setRenderTarget(null);
     if(good){Object.assign(selection,good,{studio:false,colors:[...good.colors]});saveGarage()}
     if(rebuilding)area.userData.location=-99;
     selectionDirty=true;syncScene();draw();recovering=false;
   }catch(e){failed=true;window.ridgeFail()}
 }
 function armLoad(){deadline=performance.now()+25000;clearTimeout(loadTimer);loadTimer=setTimeout(()=>{if(selectionDirty)recover(Error('Scene load timeout'))},25000)}
 const routeButtons=[...document.querySelectorAll('.routes button')];
 const pictures=[0,1,2].map(thumb);
 const trackPicker=$('#trackSelect');
 let regionMap=null,browseZone=selection.zone;
 const trackCopy=[
  {eyebrow:['ЗАКАТНЫЙ АЛЬПИЙСКИЙ ПЕРЕВАЛ','SUNSET ALPINE PASS'],type:['ГОРНЫЙ СЕРПАНТИН','MOUNTAIN SWITCHBACKS'],surface:['АСФАЛЬТ · ВЫСОТА','TARMAC · ALTITUDE'],description:['Связки скоростных поворотов, каменные уступы и тёплый свет над хребтом.','Fast linked corners, rocky shoulders and warm light across the ridge.']},
  {eyebrow:['ЛЕСНОЙ МАРШРУТ','WOODLAND STAGE'],type:['ЛЕСНОЕ РАЛЛИ','WOODLAND RALLY'],surface:['ГРУНТ · ГРАВИЙ · ГРЯЗЬ','DIRT · GRAVEL · MUD'],description:['Плотная зелень, рыхлые обочины и мокрые участки, где важен каждый метр.','Dense tree cover, loose shoulders and wet sections where every metre counts.']},
  {eyebrow:['НОЧНОЙ ГОРОДСКОЙ КРУГ','AFTER-DARK CITY LOOP'],type:['ГОРОДСКОЙ НОЧНОЙ ЗАЕЗД','CITY AFTER DARK'],surface:['АСФАЛЬТ · НЕОН','TARMAC · NEON'],description:['Городская петля после заката: стекло, световые линии и быстрые улицы.','A city loop after dark: glass, light trails and fast streets.']}
 ];


 function updateTrackSelector(zone=selection.zone){
  const r=trackCopy[zone],isEn=en;
  $('#trackEyebrow').textContent=isEn?'REGION MAP  /  03 LOCATIONS':'КАРТА РЕГИОНА  /  03 ЛОКАЦИИ';
  $('#trackSelectTitle').textContent=isEn?'Choose your next run':'Выбери следующий заезд';
  $('#trackIntro').textContent=isEn?'One region. Three stages. Pick a marker on the map.':'Один регион. Три трассы. Выбери точку прямо на карте.';
  $('#trackOrder').textContent=(isEn?'SELECTED LOCATION  /  ':'ВЫБРАННАЯ ЛОКАЦИЯ  /  ')+`0${zone+1}`;
  $('#trackName').textContent=routeName(zone);$('#trackDescription').textContent=r.description[isEn?1:0];
  $('#trackType').textContent=r.surface[isEn?1:0];
  $('#trackDistance').textContent=Math.round(tracks[zone].length).toLocaleString(isEn?'en-US':'ru-RU')+(isEn?' M LAP':' М КРУГ');
  const rec=profile.career.records[zone+':'+selection.index];
  $('#trackBest').textContent=rec?.time>0?(isEn?'BEST LAP · ':'ЛУЧШИЙ КРУГ · ')+clock(rec.time):'';
  $('#driveTrackLabel').textContent=isEn?'GET IN & DRIVE':'К ЗАЕЗДУ';
  $('#trackControls').textContent=isEn?'PICK A MARKER · ESC TO CLOSE':'ВЫБЕРИ ТОЧКУ · ESC — ЗАКРЫТЬ';
  $('#showRoutes b').textContent=isEn?'MAP':'КАРТА';
  $('#trackArt').style.backgroundImage=`url("${pictures[zone]}")`;
  document.querySelectorAll('.map-pin').forEach((pin,i)=>{
   pin.classList.toggle('on',i===zone);
   pin.setAttribute('aria-pressed',String(i===zone));
   pin.querySelector('span').textContent=routeName(i);
  });
 }
 function openTrackPicker(){
  if(ride||!ready)return;
  trackPicker.hidden=false;
  if(!regionMap){
   regionMap=createRegionMap($('#mapCanvas'),i=>{browseZone=i;updateTrackSelector(i)});
   document.querySelectorAll('.map-pin').forEach((pin,i)=>{pin.onclick=()=>regionMap.select(i)});
  }
  browseZone=selection.zone;
  updateTrackSelector(browseZone);
  regionMap.select(browseZone,false);
  $('#closeTracks').focus({preventScroll:true});
 }
 function closeTrackPicker(){trackPicker.hidden=true;const opener=$('#showRoutes');if(opener.getClientRects().length)opener.focus({preventScroll:true})}
 $('#showRoutes').onclick=openTrackPicker;$('#closeTracks').onclick=closeTrackPicker;
 $('#driveTrack').onclick=()=>{
  closeTrackPicker();
  if(browseZone!==selection.zone){
   routeButtons[browseZone].click();
   let tries=0;
   const go=()=>{if(!selectionDirty&&!rebuilding&&ready)$('#play').click();else if(tries++<140)setTimeout(go,250)};
   setTimeout(go,250);
  }else $('#play').click();
 };
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!trackPicker.hidden){e.preventDefault();closeTrackPicker()}});
 // Reduce every click immediately, preserving order even within one frame.
 // The frame loop coalesces the expensive builds, not the input events.
 function select(action,value){
   if(ride||!ready)return;
   const st=selection;
   switch(action){
     case 'step':st.index=(st.index+value+cars.length)%cars.length;break;
     case 'color':st.colors[st.index]=value;break;
     case 'zone':st.zone=value;st.studio=false;view(0);break;
     case 'studio':st.studio=value;view(0);break;
     default:return;
   }
   if(action!=='studio')saveGarage();
   selectionDirty=redraw=true;
   if(action!=='color'){$('#shade').classList.add('active');armLoad()}
 }
 routeButtons.forEach((b,i)=>{
   b.style.backgroundImage=`linear-gradient(#05071525,transparent 34%,#070814ed),url(${pictures[i]})`;
   b.onclick=()=>{championship=false;select('zone',i);updateTrackSelector(i)};
 });
 function refresh(){
  const {index:which,zone,studio,color}=selection;
  $('#driveTitle').textContent=$('h1').textContent=routeName(zone);
  $('#race').textContent=tr('Гонка','Race');$('#free').textContent=tr('Свободный заезд','Free drive');$('#race').classList.toggle('sel',competitive&&!championship);$('#free').classList.toggle('sel',!competitive);$('#raceSetup').hidden=!competitive;$('#laps').hidden=$('#rivals').hidden=championship;$('#laps').textContent=raceLaps+tr(raceLaps===1?' круг':raceLaps===5?' кругов':' круга',raceLaps===1?' lap':' laps');$('#rivals').textContent=raceBots+tr(raceBots===1?' соперник':raceBots===5?' соперников':' соперника',raceBots===1?' rival':' rivals');$('#level').textContent=[tr('Легко','Easy'),tr('Средне','Normal'),tr('Сложно','Hard')][level]+(championship?' · 3 '+tr('круга','laps'):'');
  document.body.classList.toggle('studio',studio);
  $('#carN').innerHTML=tr('Автомобиль','Vehicle')+' <em>0'+(which+1)+' / '+String(cars.length).padStart(2,'0')+'</em>';
  let [name,t]=cars[which].split(' ');$('#carTitle').innerHTML=name+' <i>'+t+'</i>';
  $('#garage span').textContent=tr('Гараж','Garage');$('#back').textContent=tr('← Карта трасс','← Route map');$('#locationLabel').innerHTML=tr('Локация','Location')+' <span id="km"> / '+route.length+' '+tr('м','m')+'</span>';$('#studioHint').textContent=tr('Вращайте машину и выбирайте цвет','Drag to orbit and select a finish');
  routeButtons.forEach((b,i)=>{b.classList.toggle('on',zone===i);b.firstChild.textContent=routeName(i)});
  updateTrackSelector(zone);
  $('#auto').title=tr('Автопроезд','Auto drive');$('#auto').ariaLabel=$('#auto').title;$('#auto').innerHTML='<svg viewBox="0 0 28 28"><path d="M5 9a11 11 0 1 1-1 8M5 3v6h6"/><path d="m12 10 7 4-7 4Z" fill="white"/></svg>';
  if(!ride)$('#play').innerHTML=tr('За руль','Drive')+'<svg viewBox="0 0 24 24"><path d="m4 4 7 8-7 8M13 4l7 8-7 8"/></svg>';
  careerMenu(which,zone);shopUI(which,studio);
  document.querySelectorAll('.paints button').forEach(b=>b.classList.toggle('on',+b.dataset.paint===color));
 }
 $('#prev').onclick=()=>select('step',-1);
 $('#next').onclick=()=>select('step',1);
 for(let color of [...palette,...profile.unlocked])paintButton(color);
 function paintButton(color){if(document.querySelector(`[data-paint="${color}"]`))return;let b=document.createElement('button');b.dataset.paint=color;b.style.background=`linear-gradient(150deg,#ffffff82,transparent 48%,#0006),#${color.toString(16).padStart(6,'0')}`;b.ariaLabel='#'+color.toString(16);b.onclick=()=>select('color',color);$('.paints').appendChild(b)}
 $('#garage').onclick=()=>select('studio',true);
 $('#back').onclick=()=>{select('studio',false);openTrackPicker()};
 $('#race').onclick=()=>{championship=false;competitive=true;opts();if(!selectionDirty)refresh()};$('#free').onclick=()=>{championship=false;competitive=false;opts();if(!selectionDirty)refresh()};$('#level').onclick=()=>{level=(level+1)%3;opts();if(!selectionDirty)refresh()};
 $('#laps').onclick=()=>{raceLaps=raceLaps%5+1;opts();refresh()};
 $('#rivals').onclick=()=>{raceBots=raceBots%5+1;opts();refresh()};
 extraUI=refresh;

  draw();
  progress(100);
  await new Promise((r) =>
    requestAnimationFrame(() => requestAnimationFrame(r)),
  );
  $("#loading").hidden = true;
  if(!profile.hint){profile.hint=true;persist();refresh();const hint=$('#welcome');hint.textContent=tr('Заработай кредиты в гонках, купи новую машину и улучши её в гараже','Earn credits in races, buy a new car and upgrade it in the garage.');hint.hidden=false;setTimeout(()=>hint.hidden=true,7500);window.addEventListener('pointerdown',()=>hint.hidden=true,{once:true})}
  ready = true;clearTimeout(window.ridgeBoot);$('#rescue').hidden=true;
  window.addEventListener('error',e=>{if(!failed)recover(e.error||e.message)});
  window.addEventListener('unhandledrejection',e=>{if(!failed)recover(e.reason)});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;audio.mute();window.ridgeFail()});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  sdk?.features?.LoadingAPI?.ready();
  let scenicFrame=0,prev = performance.now();
  function frame(t) {
    if(failed)return;
    try{
    let dt = min(0.10, (t - prev) / 1000);
    prev = t;
    if (!document.hidden) {
      syncScene();
      if (manual && !paused) advance(dt);
      else if (ride && !paused) {
        s += dt * (19 - 6 * Math.abs(cos(s / 38)));
        $("#fill").style.width = s * 100 / route.length + "%";
        $("#tag").textContent =
          tr("Автопроезд", "Auto drive") + "  ·  " + Math.floor(s * 100 / route.length) + "%";
        if (s >= route.length) stop();
        redraw = true;
      }
      audio.tick(manual?sim:null,!paused,music,stage.finish>0||(manual&&sim&&1+Math.floor(max(0,sim.z)/route.length)>=sim.laps),selection.zone,selection.studio,selection.index,keys.has('KeyW')||keys.has('ArrowUp')||[...touches.values()].includes('gas'),heat?.contacts);
      if(!ride&&!paused&&!selection.studio&&!dialog.open&&t-scenicFrame>65){scenicFrame=t;redraw=true}
      if(redraw)draw();
      if(fpsOn)statsMeter.sample(t,true,paused,renderer.info.render);
    }
    }catch(err){recover(err)}finally{if(!failed)requestAnimationFrame(frame)}
  }
  requestAnimationFrame(frame);
}
load().catch(e=>{console.error(e);clearTimeout(window.ridgeBoot);window.ridgeFail()});
