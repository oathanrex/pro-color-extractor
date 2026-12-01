# Pro Color Extractor

[![Live App](https://img.shields.io/badge/Live-oathanrex.github.io%2Fpro--color--extractor-141518?style=flat-square)](https://oathanrex.github.io/pro-color-extractor/)
[![Offline Ready](https://img.shields.io/badge/Client--Side-100%25%20Offline-0F766E?style=flat-square)](#features)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

Free, zero-dependency, **100% client-side image color palette extractor & pixel eyedropper** built with HTML5 Canvas and Modified Median Cut quantization.

**[Launch Studio → oathanrex.github.io/pro-color-extractor](https://oathanrex.github.io/pro-color-extractor/)**

## Features

- **Modified Median Cut + Dominance %**: Extracts 4–32 deduplicated colors sorted by dominance percentage, perceptual luminance, or hue.
- **Interactive Pixel Eyedropper**: Hover or click any pixel on the uploaded canvas to inspect coordinates, copy exact color codes, and pin swatches into your palette.
- **Instant Sample Specimens**: 4 built-in Canvas artworks to test extraction offline in one click.
- **OKLCH & WCAG 2.1 Audit**: Native OKLCH conversion alongside HEX, RGB, and HSL, plus automatic `AA`/`AAA` contrast scoring against white and black.
- **Production Exports**: Tailwind CSS v4 `@theme`, CSS Variables, W3C Design Tokens JSON, SCSS, Tailwind v3, SVG Swatch Sheet, JSON, and downloadable PNG Palette Cards.
- **Suite Integration**: One-click handoff to [Chromatic Laboratory](https://oathanrex.github.io/chromatic-laboratory/) and [CSS Studio Pro](https://oathanrex.github.io/css-studio-pro/).

## Local Tests

```bash
npm test
```

## License

[MIT](LICENSE) © [Oathan Rex](https://oathanrex.github.io/)
