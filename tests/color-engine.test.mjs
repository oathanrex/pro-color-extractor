import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ColorEngine = require('../js/color-engine.js');

test('RGB to HEX, HSL, and OKLCH conversions stay consistent and zero neutral hue noise', () => {
  assert.equal(ColorEngine.rgbToHex(15, 118, 110), '#0F766E');
  assert.equal(ColorEngine.rgbToHsl(255, 0, 0), 'hsl(0, 100%, 50%)');
  assert.equal(ColorEngine.rgbToOklch(255, 255, 255), 'oklch(1.000 0.000 0)');
  assert.equal(ColorEngine.rgbToOklch(0, 0, 0), 'oklch(0.000 0.000 0)');
  assert.match(ColorEngine.rgbToOklch(29, 78, 216), /^oklch\(0\.\d{3} 0\.\d{3} \d+\)$/);
});

test('WCAG contrast returns 21:1 bounds cleanly', () => {
  const white = ColorEngine.wcagContrast(255, 255, 255);
  assert.equal(white.white, 1);
  assert.equal(white.black, 21);

  const black = ColorEngine.wcagContrast(0, 0, 0);
  assert.equal(black.white, 21);
  assert.equal(black.black, 1);
});

test('quantize produces deduplicated colors with dominance percentages summing to 100', () => {
  const pixels = [
    ...Array.from({ length: 60 }, () => [220, 40, 60]),
    ...Array.from({ length: 25 }, () => [20, 140, 120]),
    ...Array.from({ length: 15 }, () => [35, 80, 210]),
  ];
  const res = ColorEngine.quantize(pixels, 6);
  assert.equal(res.length, 3);
  const sum = res.reduce((acc, c) => acc + c.percent, 0);
  assert.equal(sum, 100);
  assert.ok(res[0].percent >= res[1].percent && res[1].percent >= res[2].percent);
});

test('sortColors orders correctly by dominance, luminance, and hue', () => {
  const sample = [
    ColorEngine.buildColorEntry(250, 240, 230, 10, 100),
    ColorEngine.buildColorEntry(15, 25, 45, 60, 100),
    ColorEngine.buildColorEntry(220, 50, 50, 30, 100),
  ];
  const byDom = ColorEngine.sortColors(sample, 'dominance');
  assert.equal(byDom[0].weight, 60);
  const byLum = ColorEngine.sortColors(sample, 'luminance');
  assert.ok(byLum[0].luminance <= byLum[1].luminance && byLum[1].luminance <= byLum[2].luminance);
  const byHue = ColorEngine.sortColors(sample, 'hue');
  assert.equal(byHue.length, 3);
});

test('generateExport outputs valid code for all 7 supported export formats', () => {
  const colors = [
    ColorEngine.buildColorEntry(15, 118, 110, 70, 100),
    ColorEngine.buildColorEntry(217, 119, 6, 30, 100),
  ];
  assert.match(ColorEngine.generateExport('tailwind4', colors), /@theme \{/);
  assert.match(ColorEngine.generateExport('css', colors), /:root \{/);
  const w3c = JSON.parse(ColorEngine.generateExport('w3c', colors));
  assert.equal(w3c.$schema, 'https://tr.designtokens.org/format/');
  assert.match(ColorEngine.generateExport('scss', colors), /\$palette-1:/);
  assert.match(ColorEngine.generateExport('tailwind3', colors), /module\.exports = \{/);
  assert.match(ColorEngine.generateExport('svg', colors), /^<svg /);
  const json = JSON.parse(ColorEngine.generateExport('json', colors));
  assert.equal(json.length, 2);
});

test('quantize supports up to 32 distinct colors cleanly', () => {
  const pixels = [];
  for (let i = 0; i < 32; i++) {
    const r = (i * 53) % 240 + 10;
    const g = (i * 97) % 240 + 10;
    const b = (i * 151) % 240 + 10;
    for (let k = 0; k < 20; k++) pixels.push([r, g, b]);
  }
  const res = ColorEngine.quantize(pixels, 32);
  assert.ok(res.length >= 24 && res.length <= 32, `Expected 24..32 colors, got ${res.length}`);
});
