# Peak Slider

A lightweight, accessible image slider for [Peak](https://instacks.github.io/peak/)
(`@instacks/peak`). It reads Peak's `--peak-*` tokens, so it follows your theme's colors, corner
radius, spacing, shadow, motion settings and light/dark scheme without extra CSS.

Supports multiple sliders per page, autoplay, captions, indicator dots, keyboard and swipe
navigation, and right-to-left pages.

---

## Installation

```bash
npm install @instacks/peak @instacks/peak-slider
```

Peak is a peer dependency: load its stylesheet before the slider's.

Or via CDN:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@instacks/peak@1/dist/peak.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@instacks/peak-slider@1/dist/peak-slider.css">
<script src="https://cdn.jsdelivr.net/npm/@instacks/peak-slider@1/dist/peak-slider.min.js"></script>
```

---

## Usage

### HTML

Only the track is required. Every child of `.peak-slider-track` is a slide: an `<img>`, a
`<picture>`, a `<figure>` or any other element.

```html
<div class="peak-slider" aria-label="Landscapes">
  <div class="peak-slider-track">
    <img src="image1.jpg" alt="Mountains at dawn" data-caption="Beautiful mountains">
    <img src="image2.jpg" alt="A dog on a sofa" data-caption="Cute dog">
    <img src="image3.jpg" alt="A lake at dusk" data-caption="Calm lake">
  </div>
</div>
```

The script adds the previous/next buttons, the caption and the dots. To place or label them
yourself, put them in the markup and the script uses them:

```html
<button class="peak-slider-prev" aria-label="Previous slide"></button>
<button class="peak-slider-next" aria-label="Next slide"></button>
<div class="peak-slider-caption"></div>
<div class="peak-slider-dots"></div>
```

An empty previous/next button gets a chevron; a button with content of its own (text, a
`.peak-icon`) keeps it.

### JavaScript (ESM)

```js
import PeakSlider from "@instacks/peak-slider";
import "@instacks/peak";      // Peak's stylesheet, first
import "@instacks/peak-slider/css";

new PeakSlider(document.querySelector(".peak-slider"), {
  autoplay: true,
  interval: 4000
});
```

### Script tag

`dist/peak-slider.js` (or `.min.js`) defines a global `PeakSlider`:

```html
<script>
  document.querySelectorAll(".peak-slider").forEach((el) => new PeakSlider(el));
</script>
```

---

## Options

| Option           | Type      | Default | Description                                              |
| ---------------- | --------- | ------- | -------------------------------------------------------- |
| `autoplay`       | `boolean` | `false` | Automatically cycle through slides.                      |
| `interval`       | `number`  | `3000`  | Autoplay interval in ms.                                 |
| `startIndex`     | `number`  | `0`     | Starting slide index.                                    |
| `pauseOnHover`   | `boolean` | `true`  | Pause autoplay while the pointer is over the slider.     |
| `keyboard`       | `boolean` | `true`  | Arrow keys, Home and End switch slides when focused.     |
| `indicators`     | `boolean` | `true`  | Show navigation dots.                                    |
| `captions`       | `boolean` | `true`  | Show the current slide's `data-caption`.                 |
| `swipeThreshold` | `number`  | `50`    | Minimum swipe distance in px.                            |

---

## API

```js
const slider = new PeakSlider(container, options);

slider.next();          // Go to the next slide (wraps around)
slider.prev();          // Go to the previous slide (wraps around)
slider.goTo(2);         // Go to a slide by index
slider.stopAutoplay();
slider.startAutoplay();
slider.destroy();       // Remove listeners and the elements the script created
slider.index;           // Index of the current slide
```

---

## Theming

The slider uses Peak's tokens: `--peak-radius`, `--peak-shadow`, `--peak-surface-sunken`,
`--peak-contrast` and `--peak-on-contrast` (the buttons, caption and dots sit on a translucent
contrast scrim, which turns light in the dark scheme), `--peak-space-*`, `--peak-primary-focus`,
`--peak-duration` and `--peak-easing`. Change them on `:root` or on any `[data-peak-scope]`
section and the slider follows.

Two knobs of its own, set on the slider or any ancestor:

| Knob                     | Default                      | Description                     |
| ------------------------ | ---------------------------- | ------------------------------- |
| `--peak-slider-ratio`    | `2 / 1`                      | Aspect ratio of the slider.     |
| `--peak-slider-duration` | `calc(var(--peak-duration) * 3)` | Slide transition duration.  |

```html
<div class="peak-slider" style="--peak-slider-ratio: 16 / 9">…</div>
```

The slider takes the width of its container (e.g. Peak's `.container`).

The styles live in Peak's `peak.components` cascade layer, like Peak's own components, so
Peak's utilities and any unlayered CSS of yours override them. With `prefers-reduced-motion`,
Peak sets `--peak-duration` to `0s` and slides switch without animating.

### Accessibility

- The slider is a `region` with `aria-roledescription="carousel"`; give it an `aria-label`.
- Each slide is a `group` labelled "n of total". Slides that are off-screen are `inert` and
  `aria-hidden`, so keyboard and screen reader users only reach the current one.
- Buttons and dots have labels, and the current dot has `aria-current="true"`.

---

## Project structure

```
peak-slider/
├── src/
│   ├── peak-slider.js      # Source
│   └── peak-slider.css     # Styles (need Peak)
├── dist/                   # Build output (published to npm)
├── demo/index.html         # Demo page
├── index.d.ts              # TypeScript typings
├── rollup.config.js        # Build config
└── package.json
```

---

## Development

```bash
git clone https://github.com/instacks/peak-slider.git
cd peak-slider
npm install
npm run dev   # watch mode, serves http://localhost:3000/demo/index.html
npm run build # production build
```

---

## Demo

[Live demo on GitHub Pages](https://instacks.github.io/peak-slider/demo/)

---

## License

MIT, see [LICENSE](LICENSE)
