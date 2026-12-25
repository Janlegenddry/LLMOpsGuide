import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Frame } from '../lib/inference-demo';
type Stage='ingress'|'scheduler'|'gpu'|'sample'|'stream';
const stageX:Record<Stage,number>={ingress:-6,scheduler:-3,gpu:0,sample:3,stream:6};
const stageNames:Record<Stage,string>={ingress:'网关 / 分词',scheduler:'Scheduler / 批次',gpu:'Transformer / KV',sample:'LM Head / logits',stream:'流式输出'};
const order=Object.keys(stageX) as Stage[];
/** Abstract model of logical operations on a board, not literal physical placement. */
export class InferenceCinema{
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(41,1,.05,100);renderer:THREE.WebGLRenderer;
  environment:THREE.WebGLRenderTarget;observer:ResizeObserver;raf=0;visible=false;playing=false;disposed=false;last=0;
  active:Stage='ingress';previous:Stage='ingress';progress=1;round=-1;
  currentX=-6;fromX=-6;desiredX=-6;materials:Record<string,THREE.MeshStandardMaterial>={};
  cores=new Map<Stage,THREE.Mesh[]>();cache:THREE.Mesh[][]=[];packet:THREE.Mesh;halo:THREE.Mesh;trail:THREE.Mesh[]=[];floor:THREE.Mesh;
  constructor(public host:HTMLElement,public onLost:()=>void){
    this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.16;
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
    this.scene.background=new THREE.Color('#172a39');this.scene.fog=new THREE.Fog(0x172a39,15,45);this.scene.environmentIntensity=.8;
    const pm=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.environment=pm.fromScene(room,.025);room.dispose();pm.dispose();this.scene.environment=this.environment.texture;
    this.scene.add(new THREE.HemisphereLight(0xc4e4fa,0x263b4b,1.1));const key=new THREE.DirectionalLight(0xf3e9d4,3.2);key.position.set(-5,10,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-11,right:11,top:9,bottom:-9,far:32});key.shadow.bias=-.0004;this.scene.add(key);
    const f=new THREE.DirectionalLight(0x82c9f9,1.35);f.position.set(6,7,-8);this.scene.add(f);
    const mat=(k:string,c:number,metal=.3,rough=.45,em=0,ei=0)=>this.materials[k]=new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough,emissive:em,emissiveIntensity:ei});
    mat('board',0x204c47,.28,.48);mat('base',0x344a58,.8,.34);mat('copper',0xbb8a44,.75,.35);mat('off',0x334e5e,.67,.32);mat('on',0x56a7db,.55,.30,0x156ca9,.65);mat('layer',0x466c7d,.65,.36);mat('kv',0x4bc991,.45,.28,0x147e55,.8);mat('future',0x233640,.55,.42);mat('trace',0x977c51,.7,.42);mat('pin',0xb0c7c9,.75,.37);
    this.floor=this.box([32,.28,16],[0,-.43,0],this.materials.base);this.box([17.3,.34,6.6],[0,-.12,0],this.materials.board);
    // gold pads and traces around stations; the actual path is a separate logical overlay
    for(let i=0;i<62;i++){const x=-8.2+i*.267;this.box([.075,.025,.33],[x,.067,-3.13],this.materials.copper);this.box([.075,.025,.33],[x,.067,3.13],this.materials.copper);}
    for(let i=0;i<14;i++){const z=-2.75+i*.41;this.box([16.3,.013,.022],[0,.066,z],this.materials.trace);}
    for(const stage of order)this.buildStage(stage);
    for(let i=0;i<4;i++){
      const a=stageX[order[i]],b=stageX[order[i+1]];this.box([b-a-2.1,.055,.13],[(a+b)/2,.18,0],this.materials.copper);
    }
    this.packet=new THREE.Mesh(new THREE.IcosahedronGeometry(.20,1),new THREE.MeshBasicMaterial({color:0xc3edff,toneMapped:false}));this.halo=new THREE.Mesh(new THREE.SphereGeometry(.35,14,10),new THREE.MeshBasicMaterial({color:0x64baf6,opacity:.23,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));this.scene.add(this.packet,this.halo);
    for(let i=0;i<7;i++){const bead=new THREE.Mesh(new THREE.SphereGeometry(.14-i*.012,10,8),new THREE.MeshBasicMaterial({color:0x6fc9ff,transparent:true,depthWrite:false,opacity:.66-i*.075,toneMapped:false}));this.trail.push(bead);this.scene.add(bead);}
    host.append(this.renderer.domElement);this.renderer.domElement.setAttribute('role','img');this.renderer.domElement.setAttribute('aria-label','推理逻辑模块的三维教学沙盘，蓝色高亮当前执行阶段，绿色单元表示当前帧各层已写入的 KV。');
    this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onLost();});
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
  }
  box(size:[number,number,number],p:[number,number,number],mat:THREE.Material,bevel=false){const g=bevel?new RoundedBoxGeometry(...size,2,Math.min(...size)*.16):new THREE.BoxGeometry(...size),o=new THREE.Mesh(g,mat);o.position.set(...p);o.castShadow=true;o.receiveShadow=true;this.scene.add(o);return o;}
  label(text:string,x:number){const c=document.createElement('canvas');c.width=512;c.height=100;const ctx=c.getContext('2d')!;ctx.fillStyle='#172b37';ctx.fillRect(0,0,512,100);ctx.fillStyle='#d9edf6';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,50,470);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(2.18,.44),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));label.rotation.x=-Math.PI/5;label.position.set(x,.32,2.12);this.scene.add(label);}
  buildStage(stage:Stage){
    const x=stageX[stage],m=this.materials,list:THREE.Mesh[]=[];
    this.box([2.5,.25,2.6],[x,.22,0],m.base,true);this.box([2.27,.13,2.36],[x,.41,0],m.board,true);
    for(let i=0;i<10;i++)for(const s of [-1,1]){this.box([.13,.065,.24],[x-.95+i*.21,.49,s*1.09],m.copper);this.box([.24,.065,.13],[x+s*1.08,.49,-.95+i*.21],m.copper);}
    if(stage==='gpu'){
      for(let layer=0;layer<4;layer++){
        const y=.67+layer*.34;this.box([1.52,.14,1.43],[x-.27,y,-.17],m.layer,true);const cores=this.box([1.40,.045,1.31],[x-.27,y+.09,-.17],m.off,true);list.push(cores);
        this.cache[layer]=[];
        for(let n=0;n<12;n++){const tile=this.box([.14,.12,.14],[x+.74+(n%2)*.17,y+.015,-.72+Math.floor(n/2)*.20],m.future,true);this.cache[layer].push(tile);}
      }
    }else if(stage==='sample'){
      for(let i=0;i<4;i++){const h=[1.1,.65,.42,.23][i];list.push(this.box([.3,h,.68],[x-.66+i*.45,.51+h/2,0],m.off,true));}
    }else if(stage==='stream'){
      for(let i=0;i<5;i++)list.push(this.box([1.30-i*.12,.13,.18],[x,.61+i*.19,-.5+i*.25],m.off,true));
    }else{
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){list.push(this.box([.32,.25,.42],[x-.64+i*.42,.65,-.56+j*.55],m.off,true));}
    }
    this.cores.set(stage,list);this.label(stageNames[stage],x);
  }
  resize(){if(this.disposed)return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.draw();}
  update(frame:Frame,stage:Stage,playing:boolean){
    this.playing=playing;const changed=stage!==this.active;
    if(changed){this.previous=this.active;this.active=stage;this.fromX=this.currentX;this.desiredX=stageX[stage];this.progress=playing?0:1;}
    if(!playing){this.progress=1;this.currentX=stageX[stage];this.fromX=this.currentX;this.desiredX=this.currentX;}
    for(const [name,cores] of this.cores)cores.forEach((o,i)=>o.material=name===stage&&(stage!=='stream'||i<frame.delivered)?this.materials.on:this.materials.off);
    this.cache.forEach((row,i)=>row.forEach((o,j)=>o.material=j<Math.min(frame.cache[i],12)?this.materials.kv:this.materials.future));
    this.host.dataset.focus=stage;this.host.dataset.frame=frame.key;this.host.dataset.kv=String(frame.cache.reduce((a,b)=>a+b,0));if(this.visible&&!document.hidden)this.draw();this.schedule();
  }
  setVisible(visible:boolean){this.visible=visible;if(visible&&!document.hidden)this.draw();this.schedule();}
  draw(){
    if(this.disposed||!this.host.clientWidth)return;
    const eased=THREE.MathUtils.smoothstep(this.progress,0,1);
    this.currentX=THREE.MathUtils.lerp(this.fromX,this.desiredX,eased);
    const y=.95+Math.sin(eased*Math.PI)*(this.previous==='stream'&&this.active==='scheduler'?1.25:.60)+(this.active==='gpu'&&this.progress===1?.9:0);
    this.packet.position.set(this.currentX,y,0);this.halo.position.copy(this.packet.position);
    this.trail.forEach((o,i)=>{o.visible=this.progress<1&&eased>i*.04;o.position.set(THREE.MathUtils.lerp(this.fromX,this.desiredX,Math.max(0,eased-(i+1)*.045)),y,0);});
    // A dolly along the board follows the active module; the final text remains in the HTML trace.
    const x=this.currentX;this.camera.position.set(x+3.9,5.5,8.0);this.camera.lookAt(x*.78,.66,0);this.renderer.render(this.scene,this.camera);
  }
  schedule(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.last=0;if(this.visible&&this.playing&&!document.hidden&&this.progress<1){const tick=(t:number)=>{if(this.disposed||!this.visible||!this.playing||document.hidden)return;if(this.last)this.progress=Math.min(1,this.progress+Math.min(80,t-this.last)/560);this.last=t;this.draw();if(this.progress<1)this.raf=requestAnimationFrame(tick);};this.raf=requestAnimationFrame(tick);}}
  dispose(){this.disposed=true;cancelAnimationFrame(this.raf);this.observer.disconnect();this.environment.dispose();this.scene.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose();if(m.material){for(const mat of [m.material].flat()){(mat as THREE.MeshBasicMaterial).map?.dispose();mat.dispose();}}});this.renderer.dispose();this.renderer.domElement.remove();}
}
