import {useState} from 'react';
import {BuildingScene} from './BuildingScene';
import {buildings,type BuildingConfig} from './buildingRegistry';
import './building.css';
import './premium.css';

export function BuildingApp({building,onBuildingChange,onExplore}:{building:BuildingConfig;onBuildingChange:(building:BuildingConfig)=>void;onExplore:()=>void}){
  const [mode,setMode]=useState<'neutral_day'|'warm_dusk'>('neutral_day');
  const [command,setCommand]=useState({type:'',nonce:0});
  const send=(type:string)=>setCommand(current=>({type,nonce:current.nonce+1}));
  return <main data-building={building.id} className="building-app building-visual-v2">
    <header className="building-header">
      <a href="/" className="building-brand" aria-label="Promoven, início"><b>P</b><span>PROMOVEN<small>Experiências imobiliárias</small></span></a>
      <label className="building-picker">Edifício<select aria-label="Selecionar edifício" value={building.id} onChange={event=>onBuildingChange(buildings.find(item=>item.id===event.target.value)!)}>{buildings.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <div className="building-header-actions">
        {building.interiorEnabled&&<button className="b-gold" onClick={onExplore}>Explorar interior</button>}
      </div>
    </header>
    <section className="building-layout" style={{display:'block',position:'relative'}} aria-label={`Maquete 3D de ${building.name}`}>
      <BuildingScene building={building} mode={mode} command={command}/>
      <div className="b-light-controls" aria-label="Iluminação da maquete">
        <button className={mode==='neutral_day'?'active':''} aria-pressed={mode==='neutral_day'} onClick={()=>setMode('neutral_day')}>Dia</button>
        <button className={mode==='warm_dusk'?'active':''} aria-pressed={mode==='warm_dusk'} onClick={()=>setMode('warm_dusk')}>Entardecer</button>
      </div>
      <div className="b-camera-tools" aria-label="Controles da câmera">
        <button aria-label="Afastar" onClick={()=>send('out')}>−</button>
        <button aria-label="Aproximar" onClick={()=>send('in')}>+</button>
        <button onClick={()=>send('rotate')}>Girar</button>
        <button onClick={()=>send('reset')}>Vista inicial</button>
      </div>
      <p className="b-model-note">Modelo 3D ilustrativo · {building.name}</p>
    </section>
  </main>;
}
