import * as THREE from 'three';
import type { TimeOfDay } from './atmosphere';

// Weather for the walk: five kinds, each a set of numbers the sky, light, sea,
// ground and rain read. Changing the weather blends from one set to the next
// over several seconds; the ground takes longer to wet and longer still to dry.
//
//   fair      a July afternoon with scattered cumulus (the default)
//   overcast  a grey deck of cloud, flat light, a fresher breeze
//   rain      steady rain: wet boards and paving, puddles, rings on the lake
//   storm     a summer thunderstorm: dark cloud, driving rain, lightning, a rough sea
//   fog       sea fog rolling in off the Atlantic, the bulbs haloed in it

export type WeatherKind = 'fair' | 'overcast' | 'rain' | 'storm' | 'fog';
export const WEATHERS: WeatherKind[] = ['fair', 'overcast', 'rain', 'storm', 'fog'];
export const WEATHER_NAME: Record<WeatherKind, string> = {
  fair: 'Fair', overcast: 'Overcast', rain: 'Rain', storm: 'Thunderstorm', fog: 'Sea fog',
};

export interface WeatherState {
  /** Cloud cover (0.4 scattered, 1 unbroken) and optical density. */
  cover: number;
  density: number;
  /** 0 = the clear-weather colours, 1 = grey. */
  grey: number;
  /** How dark the grey is. */
  dark: number;
  /** Share of direct sun or moonlight that gets through. */
  sun: number;
  /** Multiplies the light from the sky. */
  hemi: number;
  /** Added to the fog density, per foot, and to the haze on the horizon. */
  fog: number;
  haze: number;
  /** Breeze, 1 = the usual sea breeze. */
  wind: number;
  /** Wave height, 1 = the usual summer sea. */
  sea: number;
  rain: number;
  lightning: number;
  saturation: number;
}

const STATES: Record<WeatherKind, WeatherState> = {
  fair: { cover: 0.42, density: 1, grey: 0, dark: 0, sun: 1, hemi: 1, fog: 0, haze: 0.012, wind: 1, sea: 1, rain: 0, lightning: 0, saturation: 1 },
  overcast: { cover: 0.94, density: 1.1, grey: 0.9, dark: 0.15, sun: 0.1, hemi: 2.1, fog: 0.00008, haze: 0.03, wind: 1.35, sea: 1.35, rain: 0, lightning: 0, saturation: 0.94 },
  rain: { cover: 1.02, density: 1.5, grey: 1, dark: 0.45, sun: 0.03, hemi: 1.75, fog: 0.0006, haze: 0.09, wind: 1.6, sea: 1.6, rain: 0.75, lightning: 0, saturation: 0.88 },
  storm: { cover: 1.08, density: 2.6, grey: 1, dark: 0.85, sun: 0.02, hemi: 0.72, fog: 0.0009, haze: 0.1, wind: 2.8, sea: 3.3, rain: 1, lightning: 1, saturation: 0.82 },
  fog: { cover: 0.9, density: 0.7, grey: 0.92, dark: 0.05, sun: 0.14, hemi: 2.0, fog: 0.0046, haze: 0.9, wind: 0.45, sea: 0.7, rain: 0, lightning: 0, saturation: 0.86 },
};

export interface Weather {
  kind: WeatherKind;
  /** The current blend. */
  now: WeatherState;
  /** How wet the ground is, 0 to 1. */
  wet: number;
  /** Lightning brightness this instant, and where it struck (feet from the viewer). */
  flash: number;
  strike: THREE.Vector3;
  /** Increments with each strike. */
  strikes: number;
  /** Still blending toward the chosen weather. */
  changing: boolean;
  set(kind: WeatherKind, instantly?: boolean): void;
  update(dt: number): void;
}

export function createWeather(): Weather {
  const from = { ...STATES.fair };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let k = 1, next = 4, since = 1e3;
  const w: Weather = {
    kind: 'fair', now: { ...STATES.fair }, wet: 0, flash: 0, strike: new THREE.Vector3(0, 0, 4000), strikes: 0, changing: false,
    set(kind, instantly = false) {
      Object.assign(from, w.now);
      w.kind = kind;
      k = instantly ? 1 : 0;
      w.changing = !instantly;
      if (instantly) {
        Object.assign(w.now, STATES[kind]);
        w.wet = STATES[kind].rain > 0 ? 1 : 0;
        w.flash = 0;
      }
    },
    update(dt) {
      if (k < 1) {
        k = Math.min(1, k + dt / 9);
        const e = k * k * (3 - 2 * k), to = STATES[w.kind];
        for (const f of Object.keys(to) as (keyof WeatherState)[]) w.now[f] = from[f] + (to[f] - from[f]) * e;
        w.changing = k < 1;
      }
      const target = Math.min(1, w.now.rain * 2);
      w.wet = target > w.wet ? Math.min(target, w.wet + dt / 14) : Math.max(target, w.wet - dt / 75);

      // Lightning: a strike every few seconds, two or three quick pulses each.
      // Never for people who ask their system for less motion.
      since += dt;
      w.flash = 0;
      if (w.now.lightning > 0.5 && !calm) {
        next -= dt;
        if (next <= 0) {
          next = 7 + Math.random() * 13;
          since = 0;
          w.strikes++;
          // Out over the sea more often than not.
          const a = (Math.random() - 0.5) * 3.6, r = 3200 + Math.random() * 2600;
          w.strike.set(Math.sin(a) * r, 0, Math.cos(a) * r);
        }
        const pulse = (at: number, len: number) => (since >= at ? Math.exp(-(since - at) / len) : 0);
        w.flash = since < 1.2 ? pulse(0, 0.07) * 0.8 + pulse(0.16, 0.16) : 0;
      }
    },
  };
  return w;
}

/** The greys that bad weather mixes into the fog, horizon and clouds at each time of day. */
export const GREYS: Record<TimeOfDay, { light: string; dark: string; fog: string }> = {
  day: { light: '#c3c8cb', dark: '#6d777e', fog: '#ccd1d2' },
  dusk: { light: '#7c7480', dark: '#3f4049', fog: '#8d8288' },
  // At night the bulbs light the cloud and the fog from below.
  night: { light: '#17171d', dark: '#17181f', fog: '#4a3e30' },
};
