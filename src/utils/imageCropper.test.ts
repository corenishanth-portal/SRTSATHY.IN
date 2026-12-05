import test from 'node:test';
import assert from 'node:assert/strict';
import { CROP_PRESETS, computeCropBounds, validateFileForPreset } from './imageCropper';

test('CROP_PRESETS matches exact live website fixed aspect ratios and output sizes', () => {
  assert.equal(CROP_PRESETS.hero.aspectRatio, 16 / 9);
  assert.equal(CROP_PRESETS.hero.outputWidth, 1920);
  assert.equal(CROP_PRESETS.hero.outputHeight, 1080);

  assert.equal(CROP_PRESETS.logo.aspectRatio, 1);
  assert.equal(CROP_PRESETS.logo.previewShape, 'circle');
  assert.equal(CROP_PRESETS.correspondent.aspectRatio, 4 / 5);
  assert.equal(CROP_PRESETS.facility.aspectRatio, 3 / 2);
  assert.equal(CROP_PRESETS.ad.aspectRatio, 3 / 2);
  assert.equal(CROP_PRESETS['gallery-standard'].aspectRatio, 4 / 3);
  assert.equal(CROP_PRESETS['gallery-wide'].aspectRatio, 16 / 9);
  assert.equal(CROP_PRESETS['gallery-tall'].aspectRatio, 3 / 4);
});

test('computeCropBounds keeps rotated & zoomed images filling the fixed crop box', () => {
  const unrotated = computeCropBounds(1000, 1000, 480, 270, 1, 0);
  assert.equal(unrotated.baseScale, 0.48); // 480 / 1000 covers height 270 -> 480px tall
  assert.equal(unrotated.maxOffsetX, 0);
  assert.equal(unrotated.maxOffsetY, 105); // (480 - 270) / 2

  const rotated90 = computeCropBounds(1600, 900, 480, 270, 2, 90);
  assert.equal(rotated90.rotW, 900);
  assert.equal(rotated90.rotH, 1600);
  assert.ok(rotated90.maxOffsetX > 0);
  assert.ok(rotated90.maxOffsetY > 0);
});

test('validateFileForPreset enforces hero 5MB JPG/PNG/WebP and allows standard image types elsewhere', () => {
  const gifErr = validateFileForPreset(
    { name: 'banner.gif', type: 'image/gif', size: 1000 } as File,
    CROP_PRESETS.hero
  );
  assert.ok(gifErr);

  const okAd = validateFileForPreset(
    { name: 'ad.webp', type: 'image/webp', size: 2_000_000 } as File,
    CROP_PRESETS.ad
  );
  assert.equal(okAd, null);
});
