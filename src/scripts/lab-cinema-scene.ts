import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { pdMission } from '../lib/pd-mission';

type V = [number,number,number];
type M = THREE.Material;
const v=(a:V)=>new THREE.Vector3(...a);
const mix=(a:V,b:V,t:number)=>v(a).lerp(v(b),THREE.MathUtils.smoothstep(t,0,1));
const clamp=(n:number)=>THREE.MathUtils.clamp(n,0,1);
const color=(n:number)=>new THREE.Color(n);

/**
 * Original, procedural cutaway data-center set. The highlighted cables and HBM
 * tiles are a logical overlay, not a hardware wiring/CAD diagram or a benchmark.
 */
export class LabCinema {
  scene=new THREE.Scene();
  renderer:THREE.WebGLRenderer;
  camera=new THREE.PerspectiveCamera(39,1,.05,100);
  controls:OrbitControls;
  materials:Record<string,M>={};
  geometries:THREE.BufferGeometry[]=[];
  instanced=new Map<M,{matrix:THREE.Matrix4[]}>();
  boxes=new THREE.BoxGeometry(1,1,1);
  slots:THREE.Mesh[]=[];
  sourceSlots:THREE.Mesh[]=[];
  lamps:THREE.Mesh[]=[];
  data!:THREE.CatmullRomCurve3;
  control!:THREE.CatmullRomCurve3;
  packet!:THREE.Group;
  controlPacket!:THREE.Group;
  observer:ResizeObserver;
  userView=false;
  disposed=false;
  env:THREE.WebGLRenderTarget;
  raf=0;
  last:{k:number,c:number,t:number}={k:20,c:120,t:0};
  resizeRequested=true;
  hasContext=true;
  constructor(public host:HTMLElement,public onLost:()=>void){
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.08;
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
    this.renderer.domElement.setAttribute('role','img');
    this.renderer.domElement.setAttribute('aria-label','机房三维教学场景；蓝光表示当前在途 KV，青绿光表示独立控制消息。');
    host.append(this.renderer.domElement);
    this.scene.background=color(0x142632);this.scene.fog=new THREE.FogExp2(0x243540,.028);
    const pmrem=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.env=pmrem.fromScene(room,.025);this.scene.environment=this.env.texture;this.scene.environmentIntensity=.55;room.dispose();pmrem.dispose();
    this.scene.add(new THREE.HemisphereLight(0xbbd5e7,0x23323e,.72));
    const key=new THREE.DirectionalLight(0xf0f8ff,2.4);key.position.set(-4,6.8,8);key.castShadow=true;
    key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.5,far:35});key.shadow.bias=-.00045;this.scene.add(key);
    const fill=new THREE.DirectionalLight(0x8abacd,1.10);fill.position.set(9,5.5,-8);this.scene.add(fill);
    const rim=new THREE.PointLight(0xffd8a3,80,18,2);rim.position.set(-7.5,5.5,4);this.scene.add(rim);
    for(const x of [-4.25,4.25]){const lamp=new THREE.SpotLight(0xd2eaff,64,15,Math.PI/4,.55,1.7);lamp.position.set(x,6.7,3.8);lamp.target.position.set(x,1.5,2.8);this.scene.add(lamp,lamp.target);}
    for(const z of [-4,-12,-20]){const lamp=new THREE.PointLight(0xd0e9ff,36,11,2);lamp.position.set(0,7,z);this.scene.add(lamp);}
    this.makeMaterials();this.makeSet();this.flushInstances();
    this.camera.position.set(11,8,16);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(0,2.2,0);this.controls.enablePan=false;this.controls.minDistance=3;this.controls.maxDistance=28;this.controls.maxPolarAngle=Math.PI*.49;this.controls.enabled=false;this.controls.update();
    this.controls.addEventListener('change',()=>{if(this.userView&&!this.disposed)this.renderer.render(this.scene,this.camera);});
    this.observer=new ResizeObserver(()=>{this.resizeRequested=true;this.draw(this.last.k,this.last.c,this.last.t);});this.observer.observe(host);
    this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.hasContext=false;this.onLost();});
    this.draw(20,120,0);
  }
  standard(c:number,metalness=.2,roughness=.55,emissive=0x000000,intensity=0){return new THREE.MeshStandardMaterial({color:c,metalness,roughness,emissive,emissiveIntensity:intensity});}
  makeMaterials(){
    const m=this.materials;
    m.rack=this.standard(0x101a21,.5,.42);m.frame=this.standard(0x44535e,.65,.39);m.panel=this.standard(0x17222d,.52,.43);m.vent=this.standard(0x111d26,.25,.55);m.rail=this.standard(0x8c9da2,.75,.36);m.silver=this.standard(0xadbcc4,.75,.34);m.steel=this.standard(0x5c6d76,.7,.4);m.gold=this.standard(0xceaa5b,.75,.35);m.copper=this.standard(0xb87945,.72,.42);m.pcb=this.standard(0x27574b,.25,.46);m.pcbDark=this.standard(0x1e3938,.32,.45);m.chip=this.standard(0x293844,.6,.4);m.die=this.standard(0x345966,.65,.25);m.trace=this.standard(0x728c63,.66,.48);m.led=this.standard(0x5dcb9b,.3,.25,0x1ecb86,2);m.blueLed=this.standard(0x5abdf0,.26,.28,0x39abef,2.2);m.cream=this.standard(0xc6d0d2,.4,.55);m.ceiling=this.standard(0x586a72,.2,.72);m.glass=new THREE.MeshPhysicalMaterial({color:0x81afc2,transparent:true,opacity:.13,roughness:.15,metalness:.2,depthWrite:false});
    m.light=new THREE.MeshBasicMaterial({color:0xe4f5ff,toneMapped:false});m.darkCable=this.standard(0x1c3945,.25,.57);m.dataCable=this.standard(0x256c99,.5,.45,0x186b9d,.18);m.ctrlCable=this.standard(0x276a62,.4,.43,0x1a7c6e,.18);
    m.tile=this.standard(0x7c9198,.20,.36);
    const rackTex=this.texture('rack'),metalTex=this.texture('metal'),floorTex=this.texture('floor'),pcbTex=this.texture('pcb');
    m.rackFace=new THREE.MeshStandardMaterial({color:0xc9d3d8,map:rackTex,bumpMap:rackTex,bumpScale:.012,metalness:.54,roughness:.56});
    (m.silver as THREE.MeshStandardMaterial).map=metalTex;(m.silver as THREE.MeshStandardMaterial).bumpMap=metalTex;(m.silver as THREE.MeshStandardMaterial).bumpScale=.005;
    (m.tile as THREE.MeshStandardMaterial).map=floorTex;(m.pcb as THREE.MeshStandardMaterial).map=pcbTex;
m.slotBlue=this.standard(0x3f81a8,.6,.31,0x217cce,.52);m.slotEmpty=this.standard(0x343e49,.6,.43);m.slotReady=this.standard(0x488d6b,.5,.37,0x1caa60,.76);m.statusWait=this.standard(0xd0a35b,.4,.35,0xdf8d22,.8);m.statusReady=this.standard(0x55d78a,.3,.3,0x2bde79,1.25);
  }
  texture(kind:string){
    const canvas=document.createElement('canvas');canvas.width=kind==='rack'?1024:512;canvas.height=kind==='rack'?128:512;const ctx=canvas.getContext('2d')!,w=canvas.width,h=canvas.height;
    let seed=73;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    if(kind==='rack'){
      const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#52616c');grad.addColorStop(.15,'#27333d');grad.addColorStop(.86,'#252e38');grad.addColorStop(1,'#687680');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      // Dense perforated air grille, two handle recesses, equipment IDs and screws.
      for(let y=14;y<h-12;y+=8)for(let x=92;x<w-163;x+=9){ctx.fillStyle=(Math.floor(y/8)%2)?'#111a21':'#1a242a';ctx.beginPath();ctx.arc(x+(Math.floor(y/8)%2?4:0),y,2.8,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle='#17212a';ctx.fillRect(14,17,46,94);ctx.fillRect(w-143,18,129,94);ctx.strokeStyle='#71818a';ctx.strokeRect(17,20,40,88);ctx.strokeRect(w-140,21,123,88);
      for(let i=0;i<4;i++){ctx.fillStyle=i===0?'#59ae97':'#3c6571';ctx.fillRect(w-132+i*24,29,10,6);}
      ctx.fillStyle='#c6d5d6';ctx.font='15px monospace';ctx.fillText('GPU NODE',w-131,69);ctx.fillStyle='#8697a3';ctx.font='11px monospace';ctx.fillText('BMC  /  LINK',w-131,91);
      for(const x of [8,w-8])for(const y of [8,h-8]){ctx.fillStyle='#9baab2';ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#3c454a';ctx.beginPath();ctx.moveTo(x-2,y);ctx.lineTo(x+2,y);ctx.stroke();}
    }else if(kind==='metal'){
      ctx.fillStyle='#ced4d5';ctx.fillRect(0,0,w,h);for(let i=0;i<1800;i++){ctx.strokeStyle=`rgba(34,53,62,${rnd()*.08})`;const y=rnd()*h;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y+(rnd()-.5)*.8);ctx.stroke();}
    }else if(kind==='floor'){
      ctx.fillStyle='#a6b4b7';ctx.fillRect(0,0,w,h);for(let i=0;i<8500;i++){const g=145+Math.floor(rnd()*65);ctx.fillStyle=`rgba(${g},${g+3},${g+4},.35)`;ctx.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2);}ctx.strokeStyle='#83939a';ctx.lineWidth=3;ctx.strokeRect(2,2,w-4,h-4);
    }else{
      ctx.fillStyle='#72958b';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#587b70';ctx.lineWidth=1;for(let i=0;i<190;i++){const x=rnd()*w,y=rnd()*h;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+20+rnd()*55,y);ctx.lineTo(x+55+rnd()*35,y+15);ctx.stroke();}
      for(let i=0;i<140;i++){ctx.fillStyle='#a2b49b';ctx.fillRect(rnd()*w,rnd()*h,2,2);}
    }
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());return tex;
  }
  box(size:V,pos:V,mat:M,rotation=0){
    let a=this.instanced.get(mat);if(!a){a={matrix:[]};this.instanced.set(mat,a);}
    const obj=new THREE.Object3D();obj.position.set(...pos);obj.scale.set(...size);obj.rotation.y=rotation;obj.updateMatrix();a.matrix.push(obj.matrix.clone());
  }
  single(size:V,pos:V,mat:M){const mesh=new THREE.Mesh(this.boxes,mat);mesh.position.set(...pos);mesh.scale.set(...size);mesh.castShadow=true;mesh.receiveShadow=true;this.scene.add(mesh);return mesh;}
  mesh(geo:THREE.BufferGeometry,mat:M,pos:V){const mesh=new THREE.Mesh(geo,mat);mesh.position.set(...pos);mesh.castShadow=true;mesh.receiveShadow=true;this.geometries.push(geo);this.scene.add(mesh);return mesh;}
  flushInstances(){for(const [mat,a] of this.instanced){const mesh=new THREE.InstancedMesh(this.boxes,mat,a.matrix.length);a.matrix.forEach((x,i)=>mesh.setMatrixAt(i,x));mesh.castShadow=true;mesh.receiveShadow=true;mesh.instanceMatrix.needsUpdate=true;this.scene.add(mesh);}}
  sign(s:string,pos:V,width:number,style='dark'){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;const ctx=canvas.getContext('2d')!;ctx.fillStyle=style==='light'?'#dbe8ed':'#112632';ctx.fillRect(0,0,1024,192);ctx.fillStyle=style==='light'?'#193844':'#d3e9f3';ctx.font='bold 76px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(s,512,96,960);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});this.mesh(new THREE.PlaneGeometry(width,width*192/1024),mat,pos);
  }
  cylinder(radius:number,length:number,pos:V,mat:M,axis='z'){const g=new THREE.CylinderGeometry(radius,radius,length,16);const mesh=this.mesh(g,mat,pos);if(axis==='z')mesh.rotation.x=Math.PI/2;return mesh;}
  tube(points:V[],radius:number,mat:M){const curve=new THREE.CatmullRomCurve3(points.map(v),false,'centripetal');this.mesh(new THREE.TubeGeometry(curve,120,radius,8,false),mat,[0,0,0]);return curve;}
  rack(x:number,z:number,hero=false,index=0){
    const m=this.materials, w=hero?3.5:2.72,h=6.2,d=2.15,front=z+d/2;
    this.box([w,.18,d],[x,.18,z],m.rack);this.box([w,.18,d],[x,h,z],m.rack);
    for(const side of [-1,1]){this.box([.15,h,d],[x+side*w/2,h/2,z],m.frame);this.box([.08,h,.18],[x+side*(w/2-.16),h/2,front+.05],m.rail);this.box([.18,.14,d],[x+side*w/2,.1,z],m.panel);}
    this.box([w,h,.11],[x,h/2,z-d/2],m.rack);
    for(let u=0;u<12;u++){
      const y=.55+u*.46;
      if(hero&&u>=2&&u<=4)continue;
      this.box([w-.25,.42,d-.15],[x,y,z],m.panel);
      this.box([w-.2,.38,.085],[x,y,front+.01],m.rackFace);
      this.box([.32,.08,.04],[x+w/2-.46,y,front+.07],m.vent);this.box([.07,.07,.035],[x+w/2-.31,y-.10,front+.075],m.frame);
      this.box([.055,.045,.045],[x+w/2-.21,y+.08,front+.08],(u+index)%3===0?m.blueLed:m.led);
      this.box([.11,.27,.07],[x-w/2+.19,y,front+.08],m.rail);
    }
    if(hero){this.sign(index===0?'P / PREFILL':'D / DECODE',[x,h-.38,front+.09],w-.45);for(const side of [-1,1])for(let n=0;n<12;n++)this.box([.045,.045,.035],[x+side*(w/2-.11),.48+n*.47,front+.155],m.silver);}
    else this.box([w-.45,.24,.05],[x,h-.35,front+.07],m.vent);
  }
  tray(x:number,target:boolean){
    const m=this.materials,z=2.8,y=1.53;
    this.box([3.17,.17,3.8],[x,y-.15,z],m.silver);
    this.box([3.02,.08,3.58],[x,y,z],m.pcb);
    for(const side of [-1,1]){this.box([.12,.27,3.8],[x+side*1.62,y,z],m.rail);this.box([3.15,.08,.15],[x,y+.1,z+side*1.86],m.steel);}
    this.box([2.9,.25,.18],[x,y+.12,z+1.87],m.steel);
    // Main cutaway package in the center; four HBM logical teaching tiles at its edge.
    this.box([2.35,.11,1.95],[x,y+.10,z],m.pcbDark);this.box([1.05,.20,1.05],[x,y+.22,z],m.chip);
    this.mesh(new RoundedBoxGeometry(.89,.07,.89,3,.025),m.die,[x,y+.36,z]);
    for(let i=0;i<6;i++)for(let j=0;j<6;j++)this.box([.085,.012,.085],[x-.35+i*.14,y+.402,z-.35+j*.14],m.trace);
    for(const side of [-1,1])for(let j=0;j<2;j++){
      const sx=x+side*.84,sz=z-.45+j*.9;
      for(let i=0;i<6;i++)this.box([.49,.037,.55],[sx,y+.19+i*.045,sz],i%2?m.chip:m.silver);
      const top=this.mesh(new RoundedBoxGeometry(.49,.075,.55,3,.02),target?m.slotEmpty:m.slotBlue,[sx,y+.48,sz]);
      if(target)this.slots.push(top);else this.sourceSlots.push(top);
    }
    // Numerous metal fins, phase inductors, copper contacts & traces.
    for(let i=0;i<18;i++){this.box([.06,.10,.13],[x-1.24+i*.144,y+.11,z-1.28],m.gold);this.box([.07,.10,.13],[x-1.24+i*.144,y+.11,z+1.28],m.gold);}
    for(let i=0;i<11;i++){this.box([.12,.16,.19],[x-1.22+i*.24,y+.13,z-1.55],i%2?m.steel:m.chip);this.box([.032,.011,.47],[x-1.22+i*.24,y+.047,z+.99],m.trace);}
    for(const side of [-1,1]){
      for(let i=0;i<15;i++)this.box([.44,.16,.034],[x+side*1.23,y+.18,z-.98+i*.065],m.silver);
      for(let i=0;i<5;i++)this.box([.12,.02,.11],[x+side*(.32+i*.19),y+.05,z-1.01],m.copper);
    }
    const nicX=x+(target?-1:1)*1.08;
    this.box([.55,.14,.65],[nicX,y+.15,z+1.49],m.pcbDark);
    this.box([.40,.18,.26],[nicX,y+.28,z+1.62],m.silver);this.box([.22,.13,.10],[nicX,y+.28,z+1.80],m.vent);
    const light=this.single([.22,.08,.085],[x,y+.27,z+1.96],target?m.statusWait:m.statusReady);this.lamps.push(light);
    // Two front fans on the pulled tray; dark body, silver rim, eight stamped blades.
    for(const fx of [x-.94,x+.94]){
      this.cylinder(.30,.15,[fx,y+.25,z+1.79],m.vent);
      const ring=this.mesh(new THREE.TorusGeometry(.28,.028,6,24),m.rail,[fx,y+.25,z+1.89]);
      for(let i=0;i<8;i++){const theta=i*Math.PI/4;const blade=this.mesh(new THREE.BoxGeometry(.065,.15,.035),m.steel,[fx+Math.cos(theta)*.13,y+.25+Math.sin(theta)*.13,z+1.91]);blade.rotation.z=theta+Math.PI/2;}
      this.cylinder(.075,.08,[fx,y+.25,z+1.95],m.silver);
    }
    this.sign(target?'D / HBM':'P / HBM',[x,y-.02,z+1.98],1.45,'light');
  }
  makeSet(){
    const m=this.materials;
    this.box([28,.2,37],[0,-.2,-7],m.tile);
    for(let x=-12;x<=12;x+=2)for(let z=-22;z<=10;z+=2)this.box([1.98,.025,1.98],[x,-.085,z],m.tile);
    for(let i=-12;i<=12;i+=2)this.box([.018,.03,34],[i,-.066,-7],m.steel);
    for(let i=-22;i<=10;i+=2)this.box([26,.03,.018],[0,-.067,i],m.steel);
    // Aisle architecture, ceiling beams and practical luminaires.
    this.box([.35,7.8,36],[-13,3.8,-7],m.ceiling);this.box([.35,7.8,36],[13,3.8,-7],m.ceiling);for(let z=-22;z<=10;z+=4)for(const x of [-12.75,12.75]){this.box([.15,7.4,.22],[x,3.7,z],m.frame);this.box([.05,.17,3.9],[x,1.1,z],m.rail);}
    this.box([26,7.8,.3],[0,3.8,-25],m.ceiling);this.box([26,.18,36],[0,7.7,-7],m.ceiling);
    for(let z=-21;z<=9;z+=5){this.box([26,.14,.24],[0,7.38,z],m.rail);for(const x of [-7,0,7]){this.box([1.8,.14,3],[x,7.48,z],m.panel);this.box([1.60,.035,2.8],[x,7.37,z],m.light);}}
    for(let z=-20;z<=-4;z+=4){this.rack(-7.5,z,false,z+20);this.rack(7.5,z,false,z+21);this.rack(-10.7,z,false,z+18);this.rack(10.7,z,false,z+17);}
    this.box([4.3,.06,29],[0,-.045,-7],m.panel);for(let z=-21;z<=9;z+=2)this.box([4.25,.018,.014],[0,-.003,z],m.frame);
    for(let z=-19;z<8;z+=2.4)for(const x of [-2.15,2.15])this.box([.065,.026,1.15],[x,-.006,z],m.gold);
    this.rack(-4.25,0,true,0);this.rack(4.25,0,true,1);for(const side of [-1,1]){this.rack(side*7.75,0,false,11);this.rack(side*11.1,0,false,12);}
    this.tray(-4.25,false);this.tray(4.25,true);
    // Rack-mounted fabric preserved in the same set. Physical cable is stylized, while
    // luminous packets track the teaching clock on the logical overlay.
    this.box([3.5,.42,1.16],[0,3.52,.15],m.rack);this.box([3.45,.35,.10],[0,3.52,.77],m.silver);
    for(let i=0;i<12;i++){const x=-1.35+i*.24;this.box([.17,.15,.08],[x,3.55,.85],m.vent);this.box([.06,.037,.04],[x,3.66,.87],m.blueLed);}
    this.box([.13,3.4,.15],[-1.66,1.81,0],m.frame);this.box([.13,3.4,.15],[1.66,1.81,0],m.frame);
    this.sign('RDMA FABRIC',[0,3.90,.83],2.55);
    const D:V[]=[[-4.25,1.94,2.8],[-3.65,1.87,3.7],[-3.17,1.81,4.48],[-2.67,2.3,4.6],[-2.25,3.0,3.2],[-1.38,3.55,.92],[0,3.67,1.0],[1.35,3.55,.92],[2.26,3.0,3.2],[2.67,2.3,4.6],[3.17,1.81,4.48],[3.65,1.87,3.7],[4.25,1.94,2.8]];
    const C:V[]=[[-4.25,2.18,2.8],[-3.10,2.68,1.7],[-2.2,4.32,1.10],[0,4.48,1.15],[2.2,4.32,1.10],[3.10,2.68,1.7],[4.25,2.18,2.8]];
    this.data=this.tube(D,.047,m.dataCable);this.control=this.tube(C,.033,m.ctrlCable);
    this.tube(D.map(([x,y,z])=>[x,y-.09,z+.08] as V),.065,m.darkCable);
    this.packet=this.makePacket(0x68bdfb,.16);this.controlPacket=this.makePacket(0x67eac6,.13);
  }
  makePacket(c:number,radius:number){
    const g=new THREE.Group();const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,20,16),new THREE.MeshBasicMaterial({color:c,toneMapped:false}));g.add(mesh);
    const halo=new THREE.Mesh(new THREE.SphereGeometry(radius*2,16,12),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.18,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));g.add(halo);
    for(let i=0;i<8;i++){const trail=new THREE.Mesh(new THREE.SphereGeometry(radius*(1-i*.083),10,8),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.7-i*.07,depthWrite:false,toneMapped:false}));trail.name='trail';this.scene.add(trail);g.userData.trail??=[];g.userData.trail.push(trail);}
    this.scene.add(g);return g;
  }
  movePacket(g:THREE.Group,curve:THREE.Curve<THREE.Vector3>,p:number,visible:boolean){
    g.visible=visible;g.position.copy(curve.getPointAt(clamp(p)));(g.userData.trail as THREE.Mesh[]).forEach((trail,i)=>{trail.visible=visible&&p>(i+1)*.022;trail.position.copy(curve.getPointAt(clamp(p-(i+1)*.022)));});
  }
  setFree(free:boolean){this.userView=free;this.controls.enabled=free;if(free){this.camera.position.set(12,8.4,14);this.controls.target.set(0,2.65,1);this.controls.update();}this.draw(this.last.k,this.last.c,this.last.t);}
  setCamera(k:number,c:number,t:number){
    const ready=Math.max(k*4,c),pct=clamp(t/Math.max(ready,1));
    // Establishing shot → P package → mid-fabric tracking shot → D package →
    // wider confirmation shot. Camera locations transition in real 3-D, not CSS.
    let eye:THREE.Vector3,target:THREE.Vector3,shot='';
    if(pct<.22){const n=pct/.22;eye=mix([10.6,5.6,14.5],[-7.1,4.2,7.7],n);target=mix([0,2.8,-1],[-4.25,1.9,2.8],n);shot='01 · 镜头推进 / 源 Prefill';}
    else if(pct<.65){const n=(pct-.22)/.43;eye=mix([-7.1,4.2,7.7],[.9,5.7,11],n);target=mix([-4.25,1.9,2.8],[0,3.0,2.0],n);shot='02 · 跟随链路 / RDMA Fabric';}
    else if(pct<1){const n=(pct-.65)/.35;eye=mix([.9,5.7,11],[7.15,4.3,7.8],n);target=mix([0,3.0,2.0],[4.25,1.9,2.8],n);shot='03 · Decode 接收 / HBM';}
    else {const n=clamp((t-ready)/45);eye=mix([7.15,4.3,7.8],[9.2,7.25,15.2],n);target=mix([4.25,1.9,2.8],[0,2.7,.4],n);shot='04 · 接管条件满足 / 全景';}
    this.camera.position.copy(eye);this.camera.lookAt(target);this.host.dataset.shot=shot;
  }
  draw(k:number,c:number,t:number){
    if(this.disposed||!this.hasContext)return;this.last={k,c,t};
    if(this.resizeRequested){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.resizeRequested=false;}
    const m=pdMission(k,c,t);
    this.slots.forEach((slot,i)=>{slot.material=i<m.groups?this.materials.slotReady:this.materials.slotEmpty;});
    if(this.lamps[1])this.lamps[1].material=m.ok?this.materials.statusReady:this.materials.statusWait;
    const p=m.groups===4?1:(t-m.groups*k)/k;this.movePacket(this.packet,this.data,p,m.groups<4);this.movePacket(this.controlPacket,this.control,c?t/c:1,!m.control);
    if(!this.userView)this.setCamera(k,c,t);else this.host.dataset.shot='自由观察 / 当前帧';
    this.renderer.render(this.scene,this.camera);
  }
  dispose(){if(this.disposed)return;this.disposed=true;this.observer.disconnect();this.controls.dispose();this.env.dispose();this.scene.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.geometry&&mesh.geometry!==this.boxes)mesh.geometry.dispose();const mats=mesh.material?[mesh.material].flat():[];for(const mat of mats){(mat as THREE.MeshStandardMaterial).map?.dispose();mat.dispose();}});this.boxes.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
