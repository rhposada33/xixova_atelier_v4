import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildingModelUrl,type BuildingConfig} from './buildingRegistry';
import './refinement.css';
import './visual-v2.css';
import {visualV2} from './visualV2';
import {createProceduralEnvironment} from './proceduralEnvironment';
import {activeVisualExperience} from '../visual-experience/resolveVisualExperience';
import {selectVisualQuality} from '../visual-experience/quality';
import type {VisualExperienceController,VisualQualityTier} from '../visual-experience/types';

function disposeSceneResources(root:THREE.Object3D){
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
  root.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments){geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material]){materials.add(material);for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);}}});
  textures.forEach(texture=>texture.dispose());materials.forEach(material=>material.dispose());geometries.forEach(geometry=>geometry.dispose());
}

type Props={building:BuildingConfig;mode:'neutral_day'|'warm_dusk';command:{type:string;nonce:number};};
export function BuildingScene(props:Props){
  const host=useRef<HTMLDivElement>(null),live=useRef(props),engine=useRef<{command:(type:string)=>void;refresh:()=>void}|null>(null);
  const [loading,setLoading]=useState(true),[error,setError]=useState('');
  live.current=props;
  useEffect(()=>{
    const el=host.current!;
    const building=props.building;
    const coastal=building.visualExperience==='coastal';
    const useVisualExperienceV2=visualV2&&building.visualExperience==='v2';
    const requestedQuality=new URLSearchParams(location.search).get('visualQuality');
    const quality=selectVisualQuality(el.clientWidth||window.innerWidth,devicePixelRatio,requestedQuality==='premium'?'premium':undefined as VisualQualityTier|undefined);
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch{setError('Seu navegador não conseguiu iniciar o visualizador 3D.');setLoading(false);return;}
    renderer.info.autoReset=false;renderer.setPixelRatio(useVisualExperienceV2?quality.maxPixelRatio:Math.min(devicePixelRatio,coastal?(el.clientWidth<700?1.25:1.5):2));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    renderer.domElement.setAttribute('aria-label','Visualizador 3D do edifício. Arraste para girar e use a roda para aproximar.');renderer.domElement.tabIndex=0;
    el.appendChild(renderer.domElement);
    el.dataset.visualExperience=activeVisualExperience;
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,500);
    const composer=coastal?new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4})):null;
    const occlusion=coastal?new SSAOPass(scene,camera,1,1,12):null;
    if(composer&&occlusion){
      occlusion.kernelRadius=1.2;occlusion.minDistance=.0005;occlusion.maxDistance=.02;
      const renderOcclusion=occlusion.render.bind(occlusion);
      occlusion.render=(...args)=>{const hidden:THREE.Object3D[]=[];scene.traverse(o=>{if(o.visible&&o instanceof THREE.Mesh&&(o.name.startsWith('UNIT_')||(o.name.includes('palm_frond')||o.name.includes('plant_cluster'))||(Array.isArray(o.material)?o.material:[o.material]).some(m=>m.transparent))){hidden.push(o);o.visible=false;}});try{renderOcclusion(...args);}finally{hidden.forEach(o=>{o.visible=true;});}};
      composer.addPass(new RenderPass(scene,camera));composer.addPass(occlusion);composer.addPass(new UnrealBloomPass(new THREE.Vector2(1,1),.08,.35,1.8));composer.addPass(new OutputPass());
    }
    const proceduralEnvironment=!coastal&&!useVisualExperienceV2&&visualV2?createProceduralEnvironment(scene,{water:false}):null;
    if(useVisualExperienceV2){scene.background=new THREE.Color('#d5dfdd');scene.fog=new THREE.Fog('#d5dfdd',118,390);el.dataset.visualProfile=quality.tier;el.dataset.visualEnvironment='loading';}
    const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=30;controls.maxDistance=180;controls.maxPolarAngle=coastal?Math.PI*.54:visualV2?Math.PI*.49:Math.PI*.53;controls.minPolarAngle=.45;controls.enablePan=true;
    const pmrem=new THREE.PMREMGenerator(renderer),environment=new RoomEnvironment();const env=pmrem.fromScene(environment,.06);scene.environment=env.texture;scene.environmentIntensity=.5;environment.dispose();
    const ambient=new THREE.HemisphereLight('#d9e7fa','#746e55',.85);scene.add(ambient);
    const sun=new THREE.DirectionalLight('#fff1d9',3.4);sun.position.set(-35,70,55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:70,bottom:-40,near:.5,far:180});sun.shadow.bias=-.0005;scene.add(sun);
    if(coastal){for(const x of [-13,0,13]){const light=new THREE.PointLight('#ffc078',55,20,2);light.position.set(x,7.5,12);scene.add(light);}}
    let visualEnvironment:VisualExperienceController|undefined;
    if(useVisualExperienceV2)void import('../visual-experience/v2Environment').then(({createVisualExperienceV2})=>{
      if(disposed)return;
      visualEnvironment=createVisualExperienceV2(scene,{sun,quality,invalidate:requestRender});el.dataset.visualEnvironment='ready';renderer.shadowMap.needsUpdate=true;requestRender();
    }).catch(()=>{if(!disposed)el.dataset.visualEnvironment='fallback';});
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.ShadowMaterial({color:'#6d746b',opacity:.18}));ground.rotation.x=-Math.PI/2;ground.position.y=-.62;ground.receiveShadow=true;if(!visualV2)scene.add(ground);else{ground.geometry.dispose();ground.material.dispose();}
    let disposed=false,frame=0,modeBefore='';
    let targetCamera:THREE.Vector3|null=null,targetLook:THREE.Vector3|null=null;
    let paletteUntil=0,interacting=false;
    const requestRender=()=>{if(!disposed&&document.visibilityState==='visible'&&!frame)frame=requestAnimationFrame(draw);};
    const home=()=>{const aspect=el.clientWidth/el.clientHeight,framing=visualV2?building.camera.premium:building.camera.original;const distance=Math.max(framing.distance,76/Math.max(.5,aspect));targetLook=new THREE.Vector3(0,framing.targetY,0);targetCamera=new THREE.Vector3(coastal?68:visualV2?72:110,0,visualV2?125:92).normalize().multiplyScalar(distance).add(targetLook);targetCamera.y=framing.height;};
    home();camera.position.copy(targetCamera!);controls.target.copy(targetLook!);targetCamera=null;targetLook=null;
    const cameraKey=`xixova-building-${building.id}-camera${visualV2?'-v2':''}`;
    try{const saved=visualV2?null:JSON.parse(sessionStorage.getItem(cameraKey)||'null');if(saved?.position?.length===3&&saved?.target?.length===3){camera.position.fromArray(saved.position);controls.target.fromArray(saved.target);}}catch{/* A missing camera snapshot uses the full-building framing. */}controls.update();
    const resize=()=>{renderer.setSize(el.clientWidth,el.clientHeight);composer?.setSize(el.clientWidth,el.clientHeight);if(occlusion){occlusion.enabled=el.clientWidth>=900;occlusion.setSize(Math.round(el.clientWidth*.6),Math.round(el.clientHeight*.6));}camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();requestRender();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
    let coastalSky:THREE.Texture|undefined,coastalBackdrop:THREE.Texture|undefined;
    if(coastal&&building.environment)new THREE.TextureLoader().load(new URL(building.environment.url,document.baseURI).href,texture=>{if(disposed){texture.dispose();return;}texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;coastalSky=texture;coastalBackdrop=texture.clone();coastalBackdrop.mapping=THREE.UVMapping;coastalBackdrop.repeat.set(1,.88);coastalBackdrop.offset.y=.088;scene.background=coastalBackdrop;scene.environment=texture;scene.environmentRotation.y=2.1;requestRender();});
    const modelUrl=buildingModelUrl(building,visualV2);
    const draco=new DRACOLoader().setWorkerLimit(2);const loader=new GLTFLoader().setDRACOLoader(draco);loader.load(new URL(modelUrl,document.baseURI).href,gltf=>{
      if(disposed){disposeSceneResources(gltf.scene);return;}
      const model=gltf.scene;model.updateMatrixWorld(true);
      model.traverse(o=>{
        if(!(o instanceof THREE.Mesh))return;
        if(o.name.startsWith('UNIT_')){
          o.visible=false;
        }else{
          o.castShadow=!o.name.includes('glass')&&!o.name.includes('balustrade')&&!o.name.includes('window');o.receiveShadow=true;
          for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){m.envMapIntensity=coastal?1.15:.8;if(coastal&&(m.name.includes('palm_frond')||m.name.includes('plant_cluster'))){m.transparent=false;m.alphaTest=.4;m.color.setRGB(.8,1,.75);m.emissive.setRGB(.025,.05,.012);m.emissiveIntensity=.4;m.alphaToCoverage=true;m.side=THREE.DoubleSide;m.depthWrite=true;}if(coastal&&m.transparent)m.depthWrite=false;if(coastal&&m.name.includes('window_image')){m.color.setRGB(.24,.24,.24);m.emissive.multiply(new THREE.Color(1,.72,.45));m.emissiveIntensity*=1.8;}if(o.name.includes('foliage'))m.side=THREE.DoubleSide;if(o.name.includes('leaf'))m.side=THREE.DoubleSide;if(o.name.endsWith('_glass')){m.transparent=true;m.opacity=.48;m.depthWrite=false;m.color.set('#a0b6bc');}if(o.name.endsWith('_light'))m.emissiveIntensity=3.8;}
        }
      });
      if(visualV2&&!coastal)model.traverse(o=>{if(!(o instanceof THREE.Mesh)||o.name.startsWith('UNIT_'))return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!(m instanceof THREE.MeshStandardMaterial))continue;m.envMapIntensity=1.15;if(m.name.includes('ivory')||m.name.includes('slab')){m.roughness=.72;}if(m.name.includes('bronze')){m.metalness=.65;m.roughness=.3;}if(m.name.includes('window')){m.metalness=.48;m.roughness=.19;}if(m.name.includes('glass')){m.opacity=.33;m.color.set('#90acaf');}if(m.name.includes('leaf'))m.color.set(m.name.includes('light')?'#536b29':'#263f20');if(m.name.endsWith('_light'))m.emissiveIntensity=1.8;}});
      scene.add(model);renderer.shadowMap.needsUpdate=true;requestRender();setLoading(false);
    },undefined,()=>{setError('Não foi possível carregar a maquete. Recarregue a página e tente novamente.');setLoading(false);});
    engine.current={command:type=>{if(type==='reset')home();if(type==='rotate')controls.autoRotate=!controls.autoRotate&&!reducedMotion.matches;if(type==='in'||type==='out'){const direction=camera.position.clone().sub(controls.target);direction.setLength(THREE.MathUtils.clamp(direction.length()*(type==='in'?.82:1.22),controls.minDistance,controls.maxDistance));targetCamera=controls.target.clone().add(direction);}requestRender();},refresh:requestRender};
    function draw(){frame=0;if(disposed||document.visibilityState!=='visible')return;const p=live.current,now=performance.now();
      if(modeBefore!==p.mode){modeBefore=p.mode;paletteUntil=now+1500;renderer.shadowMap.needsUpdate=true;const dusk=p.mode==='warm_dusk';ambient.intensity=dusk?.48:.85;ambient.color.set(dusk?'#aebbd0':'#d9e7fa');sun.color.set(dusk?'#ffc08b':'#fff0d7');sun.intensity=dusk?2.1:2.65;sun.position.set(dusk?-45:-35,dusk?28:60,55);renderer.toneMappingExposure=dusk?.88:.94;scene.environmentIntensity=dusk?.2:.3;}
      if(visualV2){const dusk=p.mode==='warm_dusk';ambient.intensity=dusk?.52:.8;ambient.color.set(dusk?'#9bacc9':'#dceafa');sun.color.set(dusk?'#ffb078':'#fff0d7');sun.intensity=dusk?2.9:3.5;sun.position.set(-48,dusk?25:62,48);renderer.toneMappingExposure=dusk?.87:1.02;scene.environmentIntensity=dusk?.32:.48;}
      if(coastal){const dusk=p.mode==='warm_dusk';ambient.intensity=dusk?.30:.32;sun.color.set(dusk?'#ffbc80':'#ffe2b9');sun.intensity=dusk?1.8:2.0;sun.position.set(-65,43,48);renderer.toneMappingExposure=dusk?.90:.96;scene.backgroundIntensity=dusk?.72:1;scene.environmentIntensity=dusk?.30:.42;}
      if(targetCamera){camera.position.lerp(targetCamera,.055);if(camera.position.distanceTo(targetCamera)<.05)targetCamera=null;}if(targetLook){controls.target.lerp(targetLook,.055);if(controls.target.distanceTo(targetLook)<.05)targetLook=null;}
      const controlsChanged=controls.update();proceduralEnvironment?.update(now*.001,p.mode==='warm_dusk',camera);visualEnvironment?.update(now*.001,p.mode,camera);if(occlusion)occlusion.enabled=el.clientWidth>=900&&!interacting&&!targetCamera&&!targetLook&&!controlsChanged&&!controls.autoRotate;renderer.info.reset();if(composer)composer.render();else renderer.render(scene,camera);if(import.meta.env.DEV){el.dataset.renderCount=String(Number(el.dataset.renderCount||0)+1);el.dataset.drawCalls=String(renderer.info.render.calls);}
      if(targetCamera||targetLook||controls.autoRotate||controlsChanged||now<paletteUntil)requestRender();
    }requestRender();
    const cancel=()=>{targetCamera=null;targetLook=null;interacting=true;requestRender();};const endInteraction=()=>{interacting=false;requestRender();};controls.addEventListener('start',cancel);controls.addEventListener('end',endInteraction);
    const onControlsChange=()=>requestRender();const onVisibility=()=>{if(document.visibilityState==='visible')requestRender();else{cancelAnimationFrame(frame);frame=0;}};controls.addEventListener('change',onControlsChange);document.addEventListener('visibilitychange',onVisibility);const onReducedMotion=()=>{if(reducedMotion.matches)controls.autoRotate=false;};reducedMotion.addEventListener('change',onReducedMotion);
    return()=>{try{sessionStorage.setItem(cameraKey,JSON.stringify({position:camera.position.toArray(),target:controls.target.toArray()}));}catch{}disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.removeEventListener('change',onControlsChange);controls.removeEventListener('start',cancel);controls.removeEventListener('end',endInteraction);document.removeEventListener('visibilitychange',onVisibility);reducedMotion.removeEventListener('change',onReducedMotion);controls.dispose();visualEnvironment?.dispose();coastalSky?.dispose();coastalBackdrop?.dispose();disposeSceneResources(scene);draco.dispose();env.dispose();pmrem.dispose();if(composer){composer.passes.forEach(pass=>pass.dispose());composer.dispose();}renderer.dispose();renderer.domElement.remove();engine.current=null;};
  },[]);
  useEffect(()=>{engine.current?.refresh();},[props.mode,loading]);
  useEffect(()=>{engine.current?.command(props.command.type);},[props.command]);
  return <div className={`building-stage ${props.mode}`} ref={host}>
    {loading&&<div className="building-loading"><span className="building-spinner"/>Preparando a maquete…</div>}
    {error&&<div className="building-error" role="alert">{error}</div>}
  </div>;
}
