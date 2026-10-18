import type { ImageMetadata } from 'astro';
import manifest from '../../design/thumbnail-manifest.json';

export interface ThumbSource {
  source: string;
  page?: string;
  license?: string;
}

interface ManifestRecord {
  slug: string;
  source: string;
  page?: string;
  license?: string;
}

const manifestSources: Record<string, ThumbSource> = {};
for (const record of (manifest as { records: ManifestRecord[] }).records) {
  manifestSources[record.slug] = {
    source: record.source,
    page: record.page,
    license: record.license,
  };
}

export function thumbSourceFor(slug: string): ThumbSource | undefined {
  return manifestSources[slug];
}

import alienSwarm from '../assets/games/alien-swarm.jpg';
import assassinsCreed from '../assets/games/assassins-creed.jpg';
import asteroids from '../assets/games/asteroids.jpg';
import caesarIii from '../assets/games/caesar-iii.jpg';
import colossalCaveAdventure from '../assets/games/colossal-cave-adventure.png';
import crusaderKingsIii from '../assets/games/crusader-kings-iii.jpg';
import flightgear from '../assets/games/flightgear.jpg';
import galaga from '../assets/games/galaga.jpg';
import geoguessr from '../assets/games/geoguessr.png';
import minesweeper from '../assets/games/minesweeper.png';
import mobileLegends from '../assets/games/mobile-legends.png';
import narakaBladepoint from '../assets/games/naraka-bladepoint.jpg';
import nethack from '../assets/games/nethack.png';
import oxo from '../assets/games/oxo.png';
import playstationHome from '../assets/games/playstation-home.png';
import snake from '../assets/games/snake.png';
import spacewar from '../assets/games/spacewar.jpg';
import supertux from '../assets/games/supertux.jpg';
import tamagotchi from '../assets/games/tamagotchi.jpeg';
import tennisForTwo from '../assets/games/tennis-for-two.jpg';
import wordle from '../assets/games/wordle.png';

/** Thumbnail resmi per slug fixture (dipakai atas keputusan user; lisensi belum diverifikasi). */
export const thumbnails: Record<string, ImageMetadata> = {
  'alien-swarm': alienSwarm,
  'assassin-s-creed': assassinsCreed,
  asteroids,
  'caesar-iii': caesarIii,
  'colossal-cave-adventure': colossalCaveAdventure,
  'crusader-kings-iii': crusaderKingsIii,
  flightgear,
  galaga,
  geoguessr,
  minesweeper,
  'mobile-legends-bang-bang': mobileLegends,
  'naraka-bladepoint': narakaBladepoint,
  nethack,
  oxo,
  'playstation-home': playstationHome,
  snake,
  spacewar,
  supertux,
  tamagotchi,
  'tennis-for-two': tennisForTwo,
  wordle,
};

export function thumbnailFor(slug: string): ImageMetadata | undefined {
  return thumbnails[slug];
}
