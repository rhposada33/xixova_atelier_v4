import {lazy,Suspense,useEffect,useState} from 'react';
import {BuildingApp} from '../building/BuildingApp';
import {buildingFromSearch,type BuildingConfig} from '../building/buildingRegistry';
import '../building/building.css';
import '../building/premium.css';
const InteriorApp=lazy(()=>import('../InteriorApp'));
function DemoViewer(){
  const [interior,setInterior]=useState(new URLSearchParams(location.search).get('vista')==='interior');
  const [buildingId,setBuildingId]=useState(()=>buildingFromSearch(location.search).id);
  const building=buildingFromSearch(`?edificio=${buildingId}`);
  useEffect(()=>{const pop=()=>{setInterior(new URLSearchParams(location.search).get('vista')==='interior');setBuildingId(buildingFromSearch(location.search).id);};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);},[]);
  const navigate=(enter:boolean)=>{const url=new URL(location.href);url.pathname='/demo';url.searchParams.set('edificio',building.id);url.searchParams.set('vista',enter?'interior':'edificio');for(const key of ['maqueta','piso','unidad','area'])url.searchParams.delete(key);history.pushState(null,'',url);setInterior(enter&&building.interiorEnabled);};
  const changeBuilding=(next:BuildingConfig)=>{if(next.id===building.id)return;const url=new URL(location.href);url.pathname='/demo';url.searchParams.set('vista','edificio');url.searchParams.set('edificio',next.id);for(const key of ['cliente','maqueta','piso','area','unidad'])url.searchParams.delete(key);history.pushState(null,'',url);setInterior(false);setBuildingId(next.id);};
  return interior?<><button className="building-return" onClick={()=>navigate(false)}>← Voltar ao edifício</button><Suspense fallback={<div className="building-loading">Abrindo o interior ilustrativo…</div>}><InteriorApp/></Suspense></>:<BuildingApp key={building.id} building={building} onBuildingChange={changeBuilding} onExplore={()=>navigate(true)}/>;
}
export default function DemoApp(){return <DemoViewer/>}
