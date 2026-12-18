import test from 'node:test';
import assert from 'node:assert/strict';
import { formatExactLikes, formatSocialLikes } from './socialHighlights';

test('formatExactLikes displays exact readable numbers without duplicate Likes word', () => {
  assert.equal(formatExactLikes(0), '0 Likes');
  assert.equal(formatExactLikes(1), '1 Like');
  assert.equal(formatExactLikes(142), '142 Likes');
  assert.equal(formatExactLikes(35700), '35,700 Likes');
  assert.equal(formatExactLikes(35701), '35,701 Likes');
  assert.equal(formatExactLikes(undefined), '0 Likes');
});

test('formatSocialLikes formats compact social metrics accurately', () => {
  assert.equal(formatSocialLikes(35700), '35.7K likes');
  assert.equal(formatSocialLikes(1), '1 like');
});
