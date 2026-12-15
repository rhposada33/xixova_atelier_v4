import {describe,expect,it} from 'vitest';
import {buildingFromSearch,buildingModelUrl,buildings,getBuilding} from './buildingRegistry';

describe('registro de edificios del demo',()=>{
  it('resuelve URLs actuales y el alias de Jequitibá',()=>{
    expect(buildingFromSearch('').id).toBe('escobar');
    expect(buildingFromSearch('?cliente=jequitiba&unidad=1203').id).toBe('jequitiba');
    expect(buildingFromSearch('?edificio=jequitiba').id).toBe('jequitiba');
    expect(getBuilding('desconocido').id).toBe('escobar');
    expect(buildingModelUrl(getBuilding('escobar'),true)).toBe('building/promoven-premium.glb');
    expect(buildingModelUrl(getBuilding('jequitiba'),true)).toBe('building/jequitiba-building.glb');
  });
  it('mantiene modelos y metadatos visuales sin datos de inventario',()=>{
    expect(buildings.map(item=>item.id)).toEqual(['escobar','jequitiba','canto-do-forte']);
    expect(buildings.every(item=>item.floors>0&&item.models.standard.url)).toBe(true);
    expect(buildings[2].interiorEnabled).toBe(false);
    expect(buildingFromSearch('?edificio=canto-do-forte&unidad=1604').id).toBe('canto-do-forte');
  });
});
