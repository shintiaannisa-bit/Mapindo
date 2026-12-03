import { describe, expect, it } from 'vitest';
import {
  calculateIndicativeRange,
  getCompatibleDamageTypes,
  isPanelDamageCompatible,
} from '../priceGuide';

describe('priceGuide', () => {
  it('calculates different indicative ranges for different vehicle classes, paint types, and sizes', () => {
    const base = calculateIndicativeRange({
      panelId: 'front_bumper',
      damageTypeId: 'bumper_scuff',
      severity: 'Minor',
      size: '5-15 cm',
      bodyClass: 'Hatchback',
      paintType: 'Solid',
    });

    const luxuryPearlLarge = calculateIndicativeRange({
      panelId: 'front_bumper',
      damageTypeId: 'bumper_scuff',
      severity: 'Severe',
      size: 'Over 30 cm',
      bodyClass: 'Luxury/Premium',
      paintType: 'Pearl/Tri-coat',
    });

    expect(base.min).toBeLessThan(base.max);
    expect(luxuryPearlLarge.min).toBeGreaterThan(base.max);
    expect(luxuryPearlLarge.midpoint).toBeGreaterThan(base.midpoint);
  });

  it('rejects incompatible panel and damage type combinations', () => {
    expect(isPanelDamageCompatible('front_bumper', 'cracked_bumper')).toBe(true);
    expect(isPanelDamageCompatible('front_bumper', 'wheel_curb_rash')).toBe(false);
    expect(isPanelDamageCompatible('wheel', 'cracked_bumper')).toBe(false);
    expect(isPanelDamageCompatible('headlight_taillight', 'foggy_headlight')).toBe(true);

    expect(() =>
      calculateIndicativeRange({
        panelId: 'wheel',
        damageTypeId: 'cracked_bumper',
        severity: 'Minor',
        size: '5-15 cm',
        bodyClass: 'Hatchback',
        paintType: 'Solid',
      })
    ).toThrow(/not compatible/);
  });

  it('returns only compatible damage types for a given panel', () => {
    const wheelTypes = getCompatibleDamageTypes('wheel');
    expect(wheelTypes.map((d) => d.id)).toEqual(['wheel_curb_rash']);
  });
});
