import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export type AtlasView='compute'|'serving'|'state';
type V=[number,number,number];
const vec=(a:V)=>new T.Vector3(...a);
const palette={silver:0xd1dfeb,navy:0x142637,graphite:0x25384c,jade:0x1b6a69,blue:0x42c6ff,teal:0x5fe4c2,gold:0xeabb75,orange:0xffb766};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>T.MathUtils.smoothstep(clamp(x),0,1);
export class AtlasScene{
 renderer:T.WebGLRenderer;scene=new T.Scene();camera=new T.PerspectiveCamera(34,1,.1,80);controls:OrbitControls;
 views:Record<AtlasView,T.Group>;view:AtlasView='compute';disposed=false;env:T.WebGLRenderTarget;geo=new Map<string,T.BufferGeometry>();mats:Record<string,T.Material>={};textures:T.Texture[]=[];observer:ResizeObserver;
 computeTop!:T.Group;computeHBM:T.Mesh[]=[];computeTraces:T.Mesh[]=[];
 servingPackets:{mesh:T.Group;curve:T.CatmullRomCurve3;offset:number;kind:'data'|'control'}[]=[];servingLights:T.Mesh[]=[];
 cacheTiles:T.Mesh[]=[];cacheCandidates:T.Mesh[]=[];tileLabels:T.Sprite[]=[];
 private last=0;private orbit=false;private targetPoint=new T.Vector3(0,.5,0);private easeCamera=new T.Vector3(8.8,7.4,10.5);
 constructor(public host:HTMLElement,public onLost:()=>void){
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.17;
  this.renderer.setClearColor(0x071a2c,0);this.renderer.domElement.setAttribute('role','img');this.renderer.domElement.setAttribute('aria-label','交互式 3D 推理系统概念图，展示计算、服务与状态。');host.append(this.renderer.domElement);
  const pmrem=new T.PMREMGenerator(this.renderer);const room=new RoomEnvironment();this.env=pmrem.fromScene(room,.035);this.scene.environment=this.env.texture;this.scene.environmentIntensity=.78;room.dispose();pmrem.dispose();
  const ambient=new T.HemisphereLight(0xe3f6ff,0x1c3850,1.2);this.scene.add(ambient);
  const key=new T.DirectionalLight(0xeaf4ff,3.4);key.position.set(-4,9,7);this.scene.add(key);
  const rim=new T.DirectionalLight(0x46cfda,2.1);rim.position.set(7,5,-5);this.scene.add(rim);
  const warm=new T.DirectionalLight(0xffcc92,1.45);warm.position.set(-8,3,-3);this.scene.add(warm);
  this.makeMaterials();this.views={compute:this.compute(),serving:this.serving(),state:this.state()};
  for(const [k,g] of Object.entries(this.views)){this.scene.add(g);g.visible=k===this.view;}
  this.camera.position.copy(this.easeCamera);this.camera.lookAt(this.targetPoint);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.copy(this.targetPoint);this.controls.enablePan=false;this.controls.enableDamping=false;this.controls.minDistance=5;this.controls.maxDistance=20;this.controls.maxPolarAngle=Math.PI*.48;this.controls.enabled=false;
  this.controls.addEventListener('change',()=>{if(this.orbit&&!this.disposed)this.renderer.render(this.scene,this.camera);});
  this.observer=new ResizeObserver(()=>{this.resize();this.draw(this.last,this.orbit);});this.observer.observe(host);
  this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!this.disposed)this.onLost();});
 }
 standard(c:number,metalness=.2,roughness=.45,emissive=0,intensity=0){return new T.MeshStandardMaterial({color:c,metalness,roughness,emissive,emissiveIntensity:intensity});}
 makeMaterials(){const m=this.mats;
   m.base=this.standard(0x14263c,.65,.38);m.edge=this.standard(0x45647d,.8,.32);m.pcb=this.standard(0x235b5e,.45,.42);m.pcbDark=this.standard(0x102f3c,.5,.42);m.silver=this.standard(palette.silver,.86,.23);m.silverDark=this.standard(0x6d8499,.8,.32);m.gold=this.standard(palette.gold,.84,.27);m.die=new T.MeshPhysicalMaterial({color:0x5b829d,metalness:.73,roughness:.18,clearcoat:.8,clearcoatRoughness:.14,iridescence:.62,iridescenceIOR:1.35,iridescenceThicknessRange:[120,400]});
   m.dark=this.standard(0x172d46,.55,.36);m.blue=this.standard(0x327fc0,.5,.3,0x1d8fdb,.42);m.teal=this.standard(0x347d7b,.46,.34,0x22a994,.35);m.orange=this.standard(0xc58938,.6,.32,0xdd7f22,.38);m.empty=this.standard(0x263e55,.43,.45);
   m.blueLight=new T.MeshBasicMaterial({color:palette.blue,toneMapped:false});m.tealLight=new T.MeshBasicMaterial({color:palette.teal,toneMapped:false});m.orangeLight=new T.MeshBasicMaterial({color:palette.orange,toneMapped:false});
   m.glass=new T.MeshPhysicalMaterial({color:0x82c5dd,metalness:.1,roughness:.19,transparent:true,opacity:.21,depthWrite:false,clearcoat:1,side:T.DoubleSide});
 }
 box(g:T.Group,s:V,p:V,mat:T.Material,r=.05,rounded=true){const key=s.join('/')+'/'+r+'/'+rounded;let geo=this.geo.get(key);if(!geo){geo=rounded?new RoundedBoxGeometry(...s,2,Math.min(r,...s.map(v=>v/3))):new T.BoxGeometry(...s);this.geo.set(key,geo);}const o=new T.Mesh(geo,mat);o.position.set(...p);g.add(o);return o;}
 line(g:T.Group,points:V[],material:T.Material,r=.021){const curve=new T.CatmullRomCurve3(points.map(vec),false,'centripetal');const geo=new T.TubeGeometry(curve,Math.max(8,points.length*7),r,5,false);const o=new T.Mesh(geo,material);g.add(o);return {curve,mesh:o};}
 straight(g:T.Group,a:V,b:V,mat:T.Material,width=.018){const av=vec(a),bv=vec(b),delta=bv.clone().sub(av),len=delta.length();const key='cylinder/'+width;let geo=this.geo.get(key);if(!geo){geo=new T.CylinderGeometry(width,width,1,6);this.geo.set(key,geo);}const p=new T.Mesh(geo,mat);p.position.copy(av.add(bv).multiplyScalar(.5));p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());p.scale.y=len;g.add(p);return p;}
 // Technical labels are generated locally. All visual content is original.
 label(g:T.Group,word:string,pos:V,width=1.5,accent='#83e3d6'){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=122;const c=canvas.getContext('2d')!;c.fillStyle='#102437e8';c.beginPath();c.roundRect(4,4,504,114,18);c.fill();c.strokeStyle=accent;c.lineWidth=2;c.stroke();c.font='600 45px monospace';c.fillStyle='#e5f5fa';c.textAlign='center';c.textBaseline='middle';c.fillText(word,256,60,480);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;this.textures.push(tex);const m=new T.SpriteMaterial({map:tex,transparent:true,depthTest:false,toneMapped:false});const sprite=new T.Sprite(m);sprite.scale.set(width,width*122/512,1);sprite.position.set(...pos);sprite.renderOrder=50;g.add(sprite);return sprite;}
 floor(g:T.Group,size:V=[7.6,.2,5.6]){const m=this.mats;
 this.box(g,[size[0]+.14,.17,size[2]+.14],[0,-.19,0],m.edge,.08);this.box(g,size,[0,-.035,0],m.base,.09);this.box(g,[size[0]-.24,.05,size[2]-.24],[0,.088,0],m.pcbDark,.045);
 const corners=[[-1,-1],[-1,1],[1,-1],[1,1]];for(const [x,z] of corners){this.box(g,[.24,.035,.24],[x*(size[0]/2-.27),.13,z*(size[2]/2-.27)],m.gold,.02);}
 for(let i=-5;i<=5;i++){const x=i*.55;if(Math.abs(x)<size[0]/2-.4){this.straight(g,[x,.126,-size[2]/2+.23],[x,.126,size[2]/2-.23],m.edge,.008);}}
 for(let i=-4;i<=4;i++){const z=i*.55;if(Math.abs(z)<size[2]/2-.4)this.straight(g,[-size[0]/2+.23,.126,z],[size[0]/2-.23,.126,z],m.edge,.008);}
 // Low-cost original grounding shadow, not a reflection/texture borrowed from a reference site.
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d')!,grad=ctx.createRadialGradient(128,128,10,128,128,126);grad.addColorStop(0,'rgba(0,0,0,0.72)');grad.addColorStop(.5,'rgba(0,0,0,0.25)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);const tex=new T.CanvasTexture(canvas);this.textures.push(tex);const plane=new T.Mesh(new T.PlaneGeometry(size[0]*1.6,size[2]*1.7),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));plane.rotation.x=-Math.PI/2;plane.position.y=-.32;g.add(plane);
 }
 compute(){const g=new T.Group(),m=this.mats;this.floor(g);
  this.box(g,[5.7,.12,4.45],[0,.23,0],m.pcb,.065);
  // Fine board traces branch into the package, aligned to the object footprint.
  for(const side of [-1,1])for(let i=0;i<14;i++){const z=-1.78+i*.275,x=side*2.7;const end=side*(2.1+(i%4)*.11);this.straight(g,[x,.296,z],[end,.296,z],m.gold,.013);this.straight(g,[end,.296,z],[side*1.95,.296,z+side*.11],m.gold,.013);}
  for(let x=-2.6;x<=2.7;x+=.16){for(const z of [-2.02,2.02])this.box(g,[.075,.024,.11],[x,.31,z],m.gold,.008,false);}
  this.box(g,[4.32,.17,3.52],[0,.42,0],m.silverDark,.055);this.box(g,[4.18,.1,3.38],[0,.56,0],m.pcbDark,.04);this.box(g,[2.28,.13,2.42],[0,.7,0],m.gold,.04);
  // Four HBM modules, layer lines, die with micro-bump contact grid.
  for(const x of [-1.54,1.54])for(const z of [-.86,.86]){const stack=new T.Group();stack.position.set(x,.58,z);g.add(stack);this.box(stack,[.94,.09,1.15],[0,.05,0],m.gold,.025);for(let k=0;k<7;k++){this.box(stack,[.85,.075,1.06],[0,.14+k*.087,0],k%2?m.silverDark:m.silver,.015);}
   const deck=this.box(stack,[.94,.12,1.16],[0,.83,0],m.teal,.035);this.computeHBM.push(deck);for(let i=0;i<8;i++)this.box(stack,[.075,.008,1],[(-3.5+i)*.108,.897,0],m.tealLight,.004,false);
   for(let i=0;i<5;i++)this.straight(g,[x*.62,.62,z+(i-2)*.08],[x*.88,.62,z+(i-2)*.08],m.gold,.015);
  }
  this.computeTop=new T.Group();g.add(this.computeTop);this.computeTop.position.y=.8;
  this.box(this.computeTop,[2.22,.13,2.34],[0,.20,0],m.die,.04);
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
   const material=(i+j)%7===0?m.blue:m.die;const tile=this.box(this.computeTop,[.195,.025,.203],[(i-4.5)*.207,.282,(j-4.5)*.218],material,.01,false);if((i+j)%7===0)this.computeTraces.push(tile);}
  for(let side of [-1,1])for(let i=0;i<20;i++)this.box(this.computeTop,[.035,.028,.11],[(i-9.5)*.109,.27,side*1.19],m.gold,.007,false);
  // Detached protective cap outline exposes the compute die rather than hiding it.
  const cap=new T.Group();this.computeTop.add(cap);cap.position.y=.62;
  for(const x of [-1.22,1.22])this.box(cap,[.06,.065,2.53],[x,0,0],m.silver,.014);for(const z of [-1.24,1.24])this.box(cap,[2.46,.065,.06],[0,0,z],m.silver,.014);
  const glass=this.box(cap,[2.38,.028,2.42],[0,-.01,0],m.glass,.04);glass.renderOrder=3;
  // Secondary board controllers and I/O pads.
  for(const x of [-2.7,2.7])for(let j=0;j<3;j++){this.box(g,[.54,.15,.6],[x,.39,(j-1)*1.12],m.dark,.05);for(let i=0;i<5;i++)this.box(g,[.06,.035,.42],[x-.21+i*.1,.49,(j-1)*1.12],m.silverDark,.006,false);}
  this.label(g,'HBM',[1.95,1.85,.84],1.1,'#64dcbd');this.label(this.computeTop,'COMPUTE',[0,1.04,-.08],1.65,'#65bdff');this.label(g,'I/O',[-2.65,.84,1.45],.85,'#eabb75');return g;
 }
 server(g:T.Group,x:number,z:number,label:string,accent:T.Material){
  const m=this.mats;this.box(g,[2.15,.16,1.65],[x,.25,z],m.edge,.065);this.box(g,[1.96,1.72,1.48],[x,1.19,z],m.dark,.08);
  this.box(g,[2.06,.12,1.57],[x,2.1,z],m.silverDark,.04);this.box(g,[1.83,.05,1.34],[x,2.18,z],m.pcb,.035);
  // Front blades and perforations form the recognizable rack face.
  for(let i=0;i<6;i++){const y=.5+i*.251;this.box(g,[1.79,.18,.11],[x,y,z+.78],m.silverDark,.028);this.box(g,[1.3,.11,.04],[x-.13,y,z+.845],m.base,.01);for(let j=0;j<9;j++)this.box(g,[.055,.065,.015],[x-.68+j*.12,y,z+.88],m.edge,.004,false);this.box(g,[.065,.05,.04],[x+.73,y,z+.88],accent,.01,false);}
  this.label(g,label,[x,2.64,z+.12],1.45,accent===m.blueLight?'#5dbbff':'#6be5c3');
 }
 serving(){const g=new T.Group(),m=this.mats;this.floor(g);
  this.server(g,-2.04,-.8,'PREFILL',m.blueLight);this.server(g,2.04,-.8,'DECODE',m.tealLight);
  this.box(g,[1.4,.26,1.12],[0,.36,1.73],m.silverDark,.06);
  this.box(g,[1.3,.18,1],[0,.57,1.73],m.pcb,.06);for(let i=0;i<7;i++)this.box(g,[.125,.075,.3],[(i-3)*.17,.69,1.86],m.blueLight,.014,false);
  this.label(g,'ROUTER',[0,1.05,1.73],1.15,'#a9d3f2');
  // Two separate logical channels; packet positions are visual only.
  const data=this.line(g,[[-1.05,1,-.58],[-.72,.75,-.25],[0,.54,-.12],[.72,.75,-.25],[1.05,1,-.58]],m.blue,.055).curve;
  const ctrl=this.line(g,[[-1.05,.48,-1.09],[-.65,.47,-1.75],[0,.47,-1.95],[.65,.47,-1.75],[1.05,.48,-1.09]],m.teal,.042).curve;
  for(const x of [-2.04,2.04])this.line(g,[[0,.54,1.25],[x/2,.32,1.2],[x,.32,.15],[x,.48,.04]],m.gold,.03);
  for(let i=0;i<5;i++){const p=new T.Group();g.add(p);this.box(p,[.22,.12,.15],[0,0,0],m.blueLight,.026);this.servingPackets.push({mesh:p,curve:data,offset:i*.19,kind:'data'});}
  const p=new T.Group();g.add(p);const gem=this.box(p,[.17,.17,.17],[0,0,0],m.tealLight,.035);gem.rotation.y=Math.PI/4;this.servingPackets.push({mesh:p,curve:ctrl,offset:.12,kind:'control'});
  for(let i=0;i<4;i++)this.servingLights.push(this.box(g,[.22,.055,.22],[1.62+i*.28,2.24,-.72],m.empty,.02));
  this.label(g,'KV DATA',[0,.92,-.12],1.2,'#5dbbff');this.label(g,'CONTROL',[0,.84,-1.95],1.22,'#6be5c3');return g;
 }
 state(){const g=new T.Group(),m=this.mats;this.floor(g);
  // Separate logical tokens, state pages and verification; not a physical memory layout.
  for(let i=0;i<8;i++){const x=-2.6+i*.65;this.box(g,[.53,.17,.69],[x,.33,1.45],m.silverDark,.045);this.box(g,[.44,.09,.59],[x,.47,1.45],i<4?m.blue:m.dark,.035);if(i<4)this.box(g,[.31,.02,.43],[x,.53,1.45],m.blueLight,.025);this.line(g,[[x,.2,1.08],[x,.2,.68],[x,.2,.32]],m.edge,.018);}
  this.label(g,'TOKEN INPUT',[0,.92,1.45],1.65,'#6acedf');
  for(let i=0;i<12;i++){const x=-2.62+(i%6)*.84,z=-.13-Math.floor(i/6)*1.1;this.box(g,[.72,.13,.87],[x,.28,z],m.silverDark,.043);for(let k=0;k<3;k++)this.box(g,[.65,.065,.79],[x,.42+k*.083,z],m.empty,.014);const top=this.box(g,[.65,.085,.79],[x,.7,z],m.empty,.022);this.cacheTiles.push(top);}
  for(let i=0;i<5;i++){const x=-1.6+i*.8;const candidate=this.box(g,[.57,.17,.62],[x,1.16,-1.73],m.orange,.055);this.cacheCandidates.push(candidate);}
  this.label(g,'KV PAGES',[0,1.25,-.5],1.4,'#5dbbff');this.label(g,'VERIFY / COMMIT',[0,1.95,-1.73],1.9,'#eabb75');return g;
 }
 resize(){if(this.disposed)return;const w=Math.max(1,this.host.clientWidth||720),h=Math.max(1,this.host.clientHeight||480);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 setOrbit(active:boolean){this.orbit=active;this.controls.enabled=active;if(active){this.controls.target.copy(this.targetPoint);this.controls.update();}}
 setView(view:AtlasView){this.view=view;this.setOrbit(false);for(const [id,g] of Object.entries(this.views))g.visible=id===view;this.host.dataset.view=view;this.last=0;}
 draw(time:number,orbit:boolean){if(this.disposed)return;this.last=time;const m=this.mats;
  if(this.view==='compute'){
   const phase=(Math.sin(time*.65)+1)/2;this.computeTop.position.y=.77+phase*.34;const a=Math.sin(time*1.15);
   (m.blue as T.MeshStandardMaterial).emissiveIntensity=.4+(a+1)*.22;(m.teal as T.MeshStandardMaterial).emissiveIntensity=.25+(.5+.5*Math.sin(time*1.0+1.1))*.46;
  }else if(this.view==='serving'){
   this.servingPackets.forEach(p=>{const t=((time*(p.kind==='data'?.235:.16)+p.offset)%1+1)%1;p.mesh.position.copy(p.curve.getPointAt(t));const scale=.8+.2*Math.sin(Math.PI*t);p.mesh.scale.setScalar(scale);});
   const progress=((time/5)%1);this.servingLights.forEach((l,i)=>l.material=progress>=(i+1)/5?m.blueLight:m.empty);
  }else{
   const cycle=((time/6)%1);this.cacheTiles.forEach((o,i)=>{o.material= i<4?m.teal:i<4+Math.floor(clamp(cycle*1.55)*8)?m.blue:m.empty;});this.cacheCandidates.forEach((o,i)=>{o.material=cycle>.71&&i<3?m.teal:cycle>.71?m.empty:m.orange;o.position.y=1.14+(cycle<.71?.06*Math.sin(time*2+i*.5):0);});
  }
  if(!orbit){const center=this.view==='compute'?new T.Vector3(0,.65,0):new T.Vector3(0,.68,-.05);const polar=this.view==='compute'?0.77:this.view==='serving'?.6:.81;
   const theta=this.view==='serving'?.35+Math.sin(time*.24)*.10:.68+Math.sin(time*.24)*.13;
   const aspect=this.camera.aspect;const dist=(this.view==='compute'?12.4:13.2)*Math.max(1,1.3/aspect);
   const camera=new T.Vector3(Math.sin(theta)*Math.cos(polar)*dist,Math.sin(polar)*dist+center.y,Math.cos(theta)*Math.cos(polar)*dist);
   this.camera.position.copy(camera);this.camera.lookAt(center);this.targetPoint.copy(center);
  }else this.controls.update();
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.observer.disconnect();this.controls.dispose();this.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}else if(o instanceof T.Sprite)o.material.dispose();});this.textures.forEach(t=>t.dispose());this.env.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
