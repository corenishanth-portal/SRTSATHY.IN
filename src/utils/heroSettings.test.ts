import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_MAX_BYTES,
  validateHeroImageFile,
  checkHeroAspectRatioWarning
} from './imagePipeline';
import {
  DEFAULT_HERO_BG_COLOR,
  DEFAULT_HERO_OVERLAY_OPACITY,
  resolveHeroVisualSettings
} from '../components/HeroSlideBackground';

test('validateHeroImageFile accepts JPG, PNG, and WebP up to 5 MB', () => {
  assert.equal(validateHeroImageFile({ name: 'campus.jpg', type: 'image/jpeg', size: 1024 * 500 }), null);
  assert.equal(validateHeroImageFile({ name: 'crest.png', type: 'image/png', size: HERO_MAX_BYTES }), null);
  assert.equal(validateHeroImageFile({ name: 'hero.webp', type: 'image/webp', size: 200000 }), null);
});

test('validateHeroImageFile rejects unsupported formats and files over 5 MB', () => {
  const gifErr = validateHeroImageFile({ name: 'anim.gif', type: 'image/gif', size: 100000 });
  assert.ok(gifErr && gifErr.includes('JPG, PNG, and WebP'));

  const svgErr = validateHeroImageFile({ name: 'vector.svg', type: 'image/svg+xml', size: 5000 });
  assert.ok(svgErr && svgErr.includes('JPG, PNG, and WebP'));

  const bigErr = validateHeroImageFile({ name: 'huge.jpg', type: 'image/jpeg', size: HERO_MAX_BYTES + 1 });
  assert.ok(bigErr && bigErr.includes('5 MB'));
});

test('checkHeroAspectRatioWarning allows 16:9 and warns on portrait, square, or ultrawide', () => {
  assert.equal(checkHeroAspectRatioWarning(1920, 1080), null);
  assert.equal(checkHeroAspectRatioWarning(1366, 768), null);

  const portraitWarn = checkHeroAspectRatioWarning(900, 1600);
  assert.ok(portraitWarn && portraitWarn.includes('Fit Full Image'));

  const squareWarn = checkHeroAspectRatioWarning(900, 900);
  assert.ok(squareWarn && squareWarn.includes('900×900'));

  const ultraWarn = checkHeroAspectRatioWarning(1920, 640);
  assert.ok(ultraWarn && ultraWarn.includes('1920×640'));
});

test('resolveHeroVisualSettings returns safe cover defaults and respects persisted settings', () => {
  const defaults = resolveHeroVisualSettings({});
  assert.equal(defaults.fitMode, 'cover');
  assert.equal(defaults.objectPosition, 'center center');
  assert.equal(defaults.bgColor, DEFAULT_HERO_BG_COLOR);
  assert.equal(defaults.blurredFill, false);
  assert.equal(defaults.overlayOpacity, DEFAULT_HERO_OVERLAY_OPACITY);

  const custom = resolveHeroVisualSettings({
    image: 'https://example.supabase.co/hero.webp',
    image_url: 'https://example.supabase.co/hero.webp',
    fit_mode: 'contain',
    object_position: 'right top',
    bg_color: '#1e293b',
    blurred_fill: true,
    overlay_opacity: 120
  });
  assert.equal(custom.imageUrl, 'https://example.supabase.co/hero.webp');
  assert.equal(custom.fitMode, 'contain');
  assert.equal(custom.objectPosition, 'right top');
  assert.equal(custom.bgColor, '#1e293b');
  assert.equal(custom.blurredFill, true);
  assert.equal(custom.overlayOpacity, 80); // Clamped max 80%

  const removed = resolveHeroVisualSettings({ image: '', image_url: '' });
  assert.equal(removed.imageUrl, '');
});
