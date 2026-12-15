import type {InventoryReader} from '../../domain/inventory';
import {StaticInventoryRepository} from './static/StaticInventoryRepository';
import {DevelopmentInventoryReader} from './DevelopmentInventoryReader';

export function createInventoryReader():InventoryReader{
  const reader:InventoryReader=new StaticInventoryRepository();
  if(import.meta.env.DEV&&(import.meta.env.VITE_INVENTORY_DEV_DELAY_MS||import.meta.env.VITE_INVENTORY_DEV_FAIL==='true'))return new DevelopmentInventoryReader(reader,Number(import.meta.env.VITE_INVENTORY_DEV_DELAY_MS)||0,import.meta.env.VITE_INVENTORY_DEV_FAIL==='true');
  return reader;
}
