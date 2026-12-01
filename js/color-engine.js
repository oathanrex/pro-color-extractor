/**
 * Pro Color Extractor — Perceptual Quantization, OKLCH, WCAG & Token Export Engine
 * UMD-compatible: works directly in browsers (<script defer>) and Node.js tests.
 * @author Oathan Rex (https://oathanrex.github.io)
 * @license MIT
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.ColorEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const FORMATS = ['hex', 'rgb', 'hsl', 'oklch'];

  function clamp(v, min, max) {
    return Math.min(Math.max(Number(v) || 0, min), max);
  }

  function rgbToHex(r, g, b) {
    const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
    return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
  }

  function rgbToHslObj(r, g, b) {
    const rn = clamp(r, 0, 255) / 255;
    const gn = clamp(g, 0, 255) / 255;
    const bn = clamp(b, 0, 255) / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100),
    };
  }

  function rgbToHsl(r, g, b) {
    const { h, s, l } = rgbToHslObj(r, g, b);
    return `hsl(${h}, ${s}%, ${l}%)`;
  }

  function srgbToLinear(c) {
    const v = clamp(c, 0, 255) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function rgbToOklchObj(r, g, b) {
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);

    const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

    const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
    const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const bk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

    const C = Math.sqrt(a * a + bk * bk);
    const isAchromatic = C < 0.0005;
    let H = isAchromatic ? 0 : (Math.atan2(bk, a) * 180) / Math.PI;
    if (H < 0) H += 360;

    return {
      l: Math.round(clamp(L, 0, 1) * 1000) / 1000,
      c: isAchromatic ? 0 : Math.round(C * 1000) / 1000,
      h: isAchromatic ? 0 : Math.round(H) % 360,
    };
  }

  function rgbToOklch(r, g, b) {
    const { l, c, h } = rgbToOklchObj(r, g, b);
    return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h})`;
  }

  function relativeLuminance(r, g, b) {
    return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
  }

  function wcagContrast(r, g, b) {
    const L = relativeLuminance(r, g, b);
    const white = 1.05 / (L + 0.05);
    const black = (L + 0.05) / 0.05;
    return {
      white: Math.round(white * 10) / 10,
      black: Math.round(black * 10) / 10,
    };
  }

  function perceivedBrightness(r, g, b) {
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  function buildColorEntry(r, g, b, weight, totalWeight, custom) {
    const cr = clamp(Math.round(r), 0, 255);
    const cg = clamp(Math.round(g), 0, 255);
    const cb = clamp(Math.round(b), 0, 255);
    const contrast = wcagContrast(cr, cg, cb);
    const hslObj = rgbToHslObj(cr, cg, cb);
    const oklchObj = rgbToOklchObj(cr, cg, cb);
    const percent = totalWeight > 0 ? Math.max(1, Math.round((weight / totalWeight) * 100)) : 0;

    return {
      r: cr,
      g: cg,
      b: cb,
      hex: rgbToHex(cr, cg, cb),
      rgb: `rgb(${cr}, ${cg}, ${cb})`,
      hsl: `hsl(${hslObj.h}, ${hslObj.s}%, ${hslObj.l}%)`,
      oklch: `oklch(${oklchObj.l.toFixed(3)} ${oklchObj.c.toFixed(3)} ${oklchObj.h})`,
      hslObj,
      oklchObj,
      luminance: Math.round(perceivedBrightness(cr, cg, cb)),
      contrast,
      bestBadge:
        contrast.white >= 7 || contrast.black >= 7
          ? 'AAA'
          : contrast.white >= 4.5 || contrast.black >= 4.5
            ? 'AA'
            : contrast.white >= 3 || contrast.black >= 3
              ? 'AA+'
              : 'LOW',
      contrastLabel: contrast.white >= contrast.black ? '#ffffff' : '#111318',
      weight: weight || 1,
      percent,
      custom: Boolean(custom),
    };
  }

  function formatColor(c, format) {
    if (!c) return '';
    if (Array.isArray(c)) {
      const [r, g, b] = c;
      switch (format) {
        case 'rgb':
          return `rgb(${r}, ${g}, ${b})`;
        case 'hsl':
          return rgbToHsl(r, g, b);
        case 'oklch':
          return rgbToOklch(r, g, b);
        case 'hex':
        default:
          return rgbToHex(r, g, b);
      }
    }
    switch (format) {
      case 'rgb':
        return c.rgb;
      case 'hsl':
        return c.hsl;
      case 'oklch':
        return c.oklch;
      case 'hex':
      default:
        return c.hex;
    }
  }

  function medianCut(pixels, depth) {
    if (depth <= 0 || pixels.length <= 1) {
      return pixels.length ? [pixels] : [];
    }
    let minR = 255, maxR = 0;
    let minG = 255, maxG = 0;
    let minB = 255, maxB = 0;
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      if (p[0] < minR) minR = p[0];
      if (p[0] > maxR) maxR = p[0];
      if (p[1] < minG) minG = p[1];
      if (p[1] > maxG) maxG = p[1];
      if (p[2] < minB) minB = p[2];
      if (p[2] > maxB) maxB = p[2];
    }
    const rRange = maxR - minR;
    const gRange = maxG - minG;
    const bRange = maxB - minB;
    if (rRange === 0 && gRange === 0 && bRange === 0) {
      return [pixels];
    }
    const channel = rRange >= gRange && rRange >= bRange ? 0 : gRange >= bRange ? 1 : 2;
    const sorted = pixels.slice().sort((a, b) => a[channel] - b[channel]);
    let split = Math.floor(sorted.length / 2);
    // Shift split to nearest distinct value boundary so uniform runs stay intact
    if (sorted[split - 1][channel] === sorted[split][channel]) {
      let left = split - 1;
      let right = split + 1;
      while (left > 0 || right < sorted.length) {
        if (right < sorted.length && sorted[right - 1][channel] !== sorted[right][channel]) {
          split = right;
          break;
        }
        if (left > 0 && sorted[left - 1][channel] !== sorted[left][channel]) {
          split = left;
          break;
        }
        left--;
        right++;
      }
    }
    if (split <= 0 || split >= sorted.length) return [sorted];
    return [
      ...medianCut(sorted.slice(0, split), depth - 1),
      ...medianCut(sorted.slice(split), depth - 1),
    ];
  }

  /**
   * Quantize RGBA pixel array into deduplicated palette entries with dominance %.
   */
  function quantize(pixels, numColors) {
    const safeNum = Math.max(2, Math.min(Number(numColors) || 8, 32));
    if (!pixels || pixels.length === 0) return [];

    // Over-partition by 1 level before deduplication so merged clusters still yield rich palettes
    const depth = Math.ceil(Math.log2(safeNum)) + 1;
    const buckets = medianCut(pixels, depth);

    const rawClusters = buckets.map((bucket) => {
      let sr = 0, sg = 0, sb = 0;
      for (let i = 0; i < bucket.length; i++) {
        sr += bucket[i][0];
        sg += bucket[i][1];
        sb += bucket[i][2];
      }
      const n = bucket.length;
      return {
        r: Math.round(sr / n),
        g: Math.round(sg / n),
        b: Math.round(sb / n),
        weight: n,
      };
    });

    // Sort largest clusters first before greedy Euclidean merge so dominant hues absorb minor neighbors
    rawClusters.sort((a, b) => b.weight - a.weight);

    const DEDUP_THRESHOLD = safeNum >= 24 ? 12 : safeNum > 16 ? 16 : 22;
    const merged = [];
    for (const cl of rawClusters) {
      let absorbed = false;
      for (const target of merged) {
        const dr = target.r - cl.r;
        const dg = target.g - cl.g;
        const db = target.b - cl.b;
        if (Math.sqrt(dr * dr + dg * dg + db * db) < DEDUP_THRESHOLD) {
          const totalW = target.weight + cl.weight;
          target.r = Math.round((target.r * target.weight + cl.r * cl.weight) / totalW);
          target.g = Math.round((target.g * target.weight + cl.g * cl.weight) / totalW);
          target.b = Math.round((target.b * target.weight + cl.b * cl.weight) / totalW);
          target.weight = totalW;
          absorbed = true;
          break;
        }
      }
      if (!absorbed) merged.push({ ...cl });
    }

    const top = merged.slice(0, safeNum);
    const totalWeight = top.reduce((acc, item) => acc + item.weight, 0);

    const palette = top.map((c) => buildColorEntry(c.r, c.g, c.b, c.weight, totalWeight, false));

    // Normalize percentages so displayed dominance sums to 100% cleanly
    if (palette.length > 0 && totalWeight > 0) {
      const rawPcts = palette.map((c) => (c.weight / totalWeight) * 100);
      const floored = rawPcts.map((v) => Math.floor(v));
      let remainder = 100 - floored.reduce((a, b) => a + b, 0);
      const byFrac = rawPcts
        .map((v, i) => ({ i, frac: v - Math.floor(v) }))
        .sort((a, b) => b.frac - a.frac);
      for (let k = 0; k < remainder && k < byFrac.length; k++) {
        floored[byFrac[k].i] += 1;
      }
      palette.forEach((c, i) => {
        c.percent = Math.max(0, floored[i]);
      });
    }

    return palette;
  }

  function extractFromRgbaData(data, numColors) {
    const pixelCount = Math.floor(data.length / 4);
    const sampleStep = Math.max(1, Math.floor(pixelCount / 16000));
    const pixels = [];
    const fallbackPixels = [];

    for (let i = 0; i < data.length; i += 4 * sampleStep) {
      const a = data[i + 3];
      if (a < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      fallbackPixels.push([r, g, b]);
      // Skip extreme crushed black/white noise unless image is mostly extreme monochrome
      if ((r < 8 && g < 8 && b < 8) || (r > 248 && g > 248 && b > 248)) continue;
      pixels.push([r, g, b]);
    }

    const active = pixels.length >= 20 ? pixels : fallbackPixels;
    return quantize(active, numColors);
  }

  function sortColors(colors, sortBy = 'dominance') {
    const copy = (colors || []).slice();
    if (sortBy === 'luminance') {
      return copy.sort((a, b) => a.luminance - b.luminance);
    }
    if (sortBy === 'hue') {
      return copy.sort((a, b) => {
        if (a.hslObj.s < 8 && b.hslObj.s >= 8) return 1;
        if (b.hslObj.s < 8 && a.hslObj.s >= 8) return -1;
        return a.hslObj.h - b.hslObj.h || a.luminance - b.luminance;
      });
    }
    return copy.sort((a, b) => (b.weight || 0) - (a.weight || 0));
  }

  const EXPORT_SPECS = {
    tailwind4: { label: 'Tailwind v4', filename: 'palette.theme.css', mime: 'text/css' },
    css: { label: 'CSS Vars', filename: 'palette.css', mime: 'text/css' },
    w3c: { label: 'W3C Tokens', filename: 'palette.tokens.json', mime: 'application/json' },
    scss: { label: 'SCSS', filename: '_palette.scss', mime: 'text/x-scss' },
    tailwind3: { label: 'Tailwind v3', filename: 'tailwind.colors.js', mime: 'text/javascript' },
    svg: { label: 'SVG Swatches', filename: 'palette.svg', mime: 'image/svg+xml' },
    json: { label: 'JSON', filename: 'palette.json', mime: 'application/json' },
  };

  function generateExport(format, colors) {
    if (!colors || colors.length === 0) return '/* Upload an image to generate tokens */';
    switch (format) {
      case 'tailwind4':
        return [
          '/* Tailwind CSS v4 @theme — Pro Color Extractor */',
          '@theme {',
          ...colors.map((c, i) => `  --color-palette-${i + 1}: ${c.oklch}; /* ${c.hex} (${c.percent}%) */`),
          '}',
        ].join('\n');
      case 'css':
        return [
          '/* CSS Custom Properties — Pro Color Extractor */',
          ':root {',
          ...colors.map((c, i) => `  --color-${i + 1}: ${c.hex}; /* ${c.oklch} */`),
          '}',
        ].join('\n');
      case 'w3c': {
        const group = {};
        colors.forEach((c, i) => {
          group[String(i + 1)] = {
            $type: 'color',
            $value: {
              colorSpace: 'oklch',
              components: [c.oklchObj.l, c.oklchObj.c, c.oklchObj.h],
              hex: c.hex,
            },
            $description: `Share: ${c.percent}% | WCAG vs White ${c.contrast.white}:1, vs Black ${c.contrast.black}:1`,
          };
        });
        return JSON.stringify(
          {
            $schema: 'https://tr.designtokens.org/format/',
            color: { palette: group },
          },
          null,
          2
        );
      }
      case 'scss':
        return [
          '// SCSS Variables — Pro Color Extractor',
          ...colors.map((c, i) => `$palette-${i + 1}: ${c.hex}; // ${c.oklch}`),
        ].join('\n');
      case 'tailwind3':
        return [
          '// Tailwind CSS v3 extend.colors',
          'module.exports = {',
          '  theme: {',
          '    extend: {',
          '      colors: {',
          '        palette: {',
          ...colors.map((c, i) => `          ${i + 1}: '${c.hex}',`),
          '        },',
          '      },',
          '    },',
          '  },',
          '};',
        ].join('\n');
      case 'svg': {
        const w = 160;
        const h = 180;
        const totalW = colors.length * w;
        const rects = colors
          .map(
            (c, i) =>
              `  <g transform="translate(${i * w}, 0)">\n` +
              `    <rect width="${w}" height="128" fill="${c.hex}" />\n` +
              `    <text x="12" y="150" font-family="ui-monospace,monospace" font-size="13" font-weight="700" fill="#141518">${c.hex}</text>\n` +
              `    <text x="12" y="168" font-family="ui-monospace,monospace" font-size="10" fill="#52555E">${c.percent}% · ${c.bestBadge}</text>\n` +
              `  </g>`
          )
          .join('\n');
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${h}" width="${totalW}" height="${h}">\n  <rect width="${totalW}" height="${h}" fill="#FFFFFF" />\n${rects}\n</svg>`;
      }
      case 'json':
        return JSON.stringify(
          colors.map((c, i) => ({
            index: i + 1,
            hex: c.hex,
            rgb: c.rgb,
            hsl: c.hsl,
            oklch: c.oklch,
            dominancePercent: c.percent,
            wcag: c.contrast,
          })),
          null,
          2
        );
      default:
        return '';
    }
  }

  return {
    FORMATS,
    EXPORT_SPECS,
    rgbToHex,
    rgbToHsl,
    rgbToHslObj,
    rgbToOklch,
    rgbToOklchObj,
    wcagContrast,
    perceivedBrightness,
    buildColorEntry,
    formatColor,
    quantize,
    extractFromRgbaData,
    sortColors,
    generateExport,
  };
});
