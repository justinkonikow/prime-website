import type { ComponentType } from 'react';
import BayfieldHomes from './bayfield-homes';
import Byron from './byron';
import Goderich from './goderich-waterfront';
import GrandBendHomes from './grand-bend-homes';
import HuronFarms from './huron-county-farms';
import LondonCommercial from './london-commercial';
import SouthHuronFarms from './south-huron-farms';

const PAGES: Record<string, ComponentType> = {
  '/grand-bend/residential/': GrandBendHomes,
  '/bayfield/residential/': BayfieldHomes,
  '/london/commercial/': LondonCommercial,
  '/london/byron/': Byron,
  '/goderich/waterfront/': Goderich,
  '/huron-county/farms/': HuronFarms,
  '/south-huron/farms/': SouthHuronFarms,
};

export function pilotFor(path: string) {
  return PAGES[path] || null;
}
