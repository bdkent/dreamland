// Rendering quality tier. Phones and small tablets get the "low" tier, which
// keeps the same look with smaller shadow maps, a cheaper lagoon reflection,
// fewer people and half-resolution bloom. Override with ?quality=low|high.

export type Tier = 'low' | 'high';

export interface Quality {
  tier: Tier;
  pixelRatio: number;
  shadowMapSize: number;
  /** Half-width of the sun's shadow box around the player, in feet. */
  shadowRadius: number;
  /** Lagoon reflection resolution as a fraction of the screen. */
  reflectionScale: number;
  /** Render the lagoon reflection every Nth frame. */
  reflectionEvery: number;
  textureSize: number;
  anisotropy: number;
  crowd: number;
  msaa: number;
  bloomScale: number;
  peopleCastShadows: boolean;
  /** Screen-space ambient occlusion. */
  ao: boolean;
}

export function detectQuality(): Quality {
  const params = new URLSearchParams(location.search);
  const forced = params.get('quality');
  const touch = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 820;
  const cores = navigator.hardwareConcurrency || 4;
  const tier: Tier = forced === 'low' || forced === 'high' ? forced : (touch && small) || cores <= 2 ? 'low' : 'high';
  if (tier === 'low') {
    return {
      tier, pixelRatio: Math.min(devicePixelRatio, 1.5), shadowMapSize: 1024, shadowRadius: 220,
      reflectionScale: 0.35, reflectionEvery: 2, textureSize: 512, anisotropy: 4, crowd: 450, msaa: 2,
      bloomScale: 0.5, peopleCastShadows: false, ao: false,
    };
  }
  return {
    tier, pixelRatio: Math.min(devicePixelRatio, 2), shadowMapSize: 2048, shadowRadius: 340,
    reflectionScale: 0.6, reflectionEvery: 1, textureSize: 1024, anisotropy: 8, crowd: 1400, msaa: 4,
    bloomScale: 1, peopleCastShadows: true, ao: params.get('ao') !== 'off',
  };
}
