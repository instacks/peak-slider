# Peak Slider

The optional script for the slider and lightbox of [Peak](https://instacks.github.io/peak/slider.html)
(`@instacks/peak` 1.8 or later).

Peak's CSS already makes `.peak-slider` a scroll-snap row that works without script: swiping, a
trackpad and the arrow keys move it, and Chromium 135+ draws buttons and dots with CSS alone. This
script scrolls the same track and adds:

- previous/next buttons and dots in every browser, and captions from `data-caption`
- autoplay with a pause button; it also pauses on hover, on focus and in a hidden tab, and starts
  paused under `prefers-reduced-motion`
- dragging with a mouse or pen (touch scrolls natively)
- [Invoker Commands](#commands): `<button commandfor="slider" command="--next">`
- a [change event](#events), and setup from [data attributes](#data-attributes)
- lazy loading: images after the first view load lazily, the next one ahead of time
- the [lightbox](#lightbox): a thumbnail opens it at its own image
- a [gallery](#gallery): one list of images becomes the thumbnails and the lightbox; it can show
  just one thumbnail, or none and open from a link or a button anywhere on the page
- [labels](#labels) for other languages, also as data attributes

**Demo:** <https://instacks.github.io/peak-slider/>

---

## Installation

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@instacks/peak@1.8/dist/peak.min.css">
<script src="https://cdn.jsdelivr.net/npm/@instacks/peak-slider@1/dist/peak-slider.min.js" defer></script>
```

or

```bash
npm install @instacks/peak @instacks/peak-slider
```

```js
import "@instacks/peak";          // Peak's stylesheet, through your bundler
import PeakSlider from "@instacks/peak-slider";
```

The slider's styles are Peak's: this package is the script only. Peak is an optional peer
dependency, since many sites load it from a CDN.

---

## Usage

Every child of `.peak-slider-track` is a slide: an `<img>`, a `<picture>`, a `<figure>` (its
`<figcaption>` shows on the slide), a card or any other element.

```html
<div class="peak-slider" data-peak-slider aria-label="Landscapes">
  <div class="peak-slider-track">
    <img src="mountains.jpg" alt="Mountains at dawn" data-caption="Beautiful mountains">
    <img src="desert.jpg" alt="Dunes at sunset" data-caption="Sunset in the desert">
    <img src="lake.jpg" alt="A lake at dusk" data-caption="Calm lake">
  </div>
</div>
```

`data-peak-slider` starts it when the page is parsed. Or start it yourself:

```js
const slider = new PeakSlider(document.querySelector(".peak-slider"), { autoplay: true });
PeakSlider.init(container); // every [data-peak-slider] in content added later
```

The script adds the buttons, the dots, the caption and the play button where the markup doesn't
have them (`.peak-slider-prev`, `.peak-slider-next`, `.peak-slider-dots`, `.peak-slider-caption`,
`.peak-slider-play`). Write them yourself to place or label them; see
[Peak's docs](https://instacks.github.io/peak/slider.html#the-script-s-parts).

Layout is Peak's, set with knobs: `--peak-slider-ratio`, `--peak-slider-per-view`,
`--peak-slider-gap`, `--peak-slider-min`, `--peak-slider-fit`, and `.below` for controls under the
track (card rows).

### Data attributes

Every option below can be a data attribute on the slider: `data-autoplay`, `data-interval="4000"`,
`data-loop="false"`, `data-indicators="false"`, `data-pause-on-hover="false"`,
`data-start-index="2"`… A boolean attribute without a value is `true`. Options passed to the
constructor win over attributes.

### Labels

The buttons' labels are English. Change them with the `labels` option (below) or with data
attributes on the slider: `data-label-prev`, `data-label-next`, `data-label-play`,
`data-label-pause` and `data-label-go-to` for the dots, where `{n}` is the slide's number:

```html
<div class="peak-slider" data-peak-slider data-label-prev="Zurück" data-label-next="Weiter"
     data-label-go-to="Bild {n}" aria-label="Fotos">
```

---

## Options

| Option          | Type      | Default | Description                                                                              |
| --------------- | --------- | ------- | ---------------------------------------------------------------------------------------- |
| `autoplay`      | `boolean` | `false` | Cycle through the slides, with a play/pause button. Starts paused with reduced motion.    |
| `interval`      | `number`  | `5000`  | Autoplay interval in ms.                                                                 |
| `startIndex`    | `number`  | `0`     | Starting slide.                                                                          |
| `loop`          | `boolean` | `true`  | Next on the last slide goes to the first. Without it, the buttons are disabled at the ends. |
| `pauseOnHover`  | `boolean` | `true`  | Hold autoplay while the mouse is over the slider.                                        |
| `pauseOnFocus`  | `boolean` | `true`  | Hold autoplay while focus is in the slider (except on the play button).                  |
| `keyboard`      | `boolean` | `true`  | Arrow keys, Home and End. In a lightbox they work anywhere in the dialog.                |
| `indicators`    | `boolean` | `true`  | Dots.                                                                                    |
| `captions`      | `boolean` | `true`  | Show the current slide's `data-caption`.                                                 |
| `drag`          | `boolean` | `true`  | Drag with a mouse or pen.                                                                |
| `dragThreshold` | `number`  | `40`    | Drag distance in px that moves to the next slide.                                        |
| `lazy`          | `boolean` | `true`  | `loading="lazy"` on images after the first view; the neighbors load early.               |
| `labels`        | `object`  |         | `{ prev, next, play, pause, goTo: (n) => … }`, for other languages ([labels](#labels)).  |

```js
new PeakSlider(el, {
  labels: { prev: "Zurück", next: "Weiter", play: "Diashow starten", pause: "Diashow anhalten", goTo: (n) => `Bild ${n}` }
});
```

---

## API

```js
slider.next();
slider.prev();
slider.goTo(2);                          // smooth (instant with reduced motion)
slider.goTo(2, { behavior: "instant" });
slider.play();                           // start autoplay (also without the autoplay option)
slider.pause();
slider.index;                            // current slide
slider.playing;                          // autoplay is on
slider.running;                          // … and nothing holds it (hover, focus, hidden tab)
slider.destroy();                        // removes listeners, created elements and attributes

PeakSlider.get(el);                      // the instance on an element
PeakSlider.init(root);                   // start every [data-peak-slider] in root
```

`new PeakSlider(el)` on an element that already has an instance returns that instance.

### Commands

Any button can drive a slider with `commandfor` (the slider's `id`) and a custom `command`:

```html
<button commandfor="tour" command="--prev">Back</button>
<button commandfor="tour" command="--go-to" value="2">Step 3</button>
<button commandfor="tour" command="--toggle">Play / pause</button>
```

`--next`, `--prev`, `--first`, `--last`, `--go-to` (the button's `value`, from 0), `--play`,
`--pause`, `--toggle`. In browsers without Invoker Commands the script handles the clicks itself.

### Events

```js
el.addEventListener("peak-slider:change", (e) => {
  e.detail.index;     // new slide
  e.detail.previous;  // old slide
  e.detail.slide;     // the slide element
});
el.addEventListener("peak-slider:play", …);
el.addEventListener("peak-slider:pause", …);
```

`change` fires once per settled change, also for a swipe or a CSS dot; it doesn't fire on start.

---

## Lightbox

Peak's `dialog.peak-lightbox` is a full-screen slider in a modal dialog. Thumbnails open it with
`command="show-modal"`; with this script each one opens it at its `data-peak-slide` (from 0):

```html
<div class="peak-grid-auto" style="--peak-grid-min: 8rem">
  <button class="peak-lightbox-thumb" command="show-modal" commandfor="photos" data-peak-slide="0" aria-label="Open: mountains">
    <img src="mountains-thumb.jpg" alt="">
  </button>
  …
</div>

<dialog id="photos" class="peak-lightbox" closedby="any" aria-label="Photos">
  <button rel="prev" aria-label="Close" command="close" commandfor="photos"></button>
  <div class="peak-slider" data-peak-slider aria-label="Photos">
    <div class="peak-slider-track">
      <img src="mountains.jpg" alt="Mountains at dawn" data-caption="Beautiful mountains">
      …
    </div>
  </div>
</dialog>
```

Esc and a click on the backdrop close it; the arrow keys work anywhere in it. Without Invoker
Commands (and without Peak's `peak-commands.js`) the script opens the dialog itself.

## Gallery

A gallery is one list of images. Without the script it is just that list (here a grid, with
Peak's `.peak-grid-auto`); the script turns each image into a lightbox thumbnail and builds the
lightbox from the same images, so a page builder or a CMS writes each image once:

```html
<div class="peak-grid-auto" style="--peak-grid-min: 8rem" data-peak-gallery aria-label="Trips">
  <img src="mountains.jpg" alt="Mountains at dawn">
  <figure>
    <img src="lake.jpg" alt="A lake at dusk">
    <figcaption>Calm lake</figcaption>
  </figure>
  …
</div>
```

- **Items** are the gallery's children that are an `<img>`, a `<picture>`, or hold one (a
  `<figure>`). Other children stay as they are. An image inside a link isn't an item: the
  thumbnail is a button, and a button can't be inside a link.
- **Thumbnails:** each image is wrapped in `<button class="peak-lightbox-thumb">` (Peak's square
  thumbnail, `--peak-lightbox-thumb-ratio`), named "Open: *alt*" and opening the lightbox at its
  image. The button carries the name, so the image in it gets `alt=""`. A figure's caption stays
  under its thumbnail.
- **The lightbox** is a `dialog.peak-lightbox` right after the gallery (so it's inside the same
  `.peak` root in Peak's scoped build), with the id `<gallery id>-lightbox`, a close button, and a
  slider of copies of the images with their alt text. A figure's caption becomes the slide's
  `data-caption`. The gallery's `aria-label` names the dialog and its slider.
- **Options:** the gallery's data attributes are the lightbox slider's (`data-loop="false"`,
  `data-indicators="false"`…), and so are its labels, plus `data-label-open` (`{n}` is the image's
  number, `{alt}` its alt text, or its number if it has none) and `data-label-close`:

```html
<div class="peak-grid-auto" data-peak-gallery aria-label="Reisen"
     data-label-open="Öffnen: {alt}" data-label-close="Schließen" data-label-next="Weiter">
```

### One thumbnail, a link or a button

`data-thumbnails="1"` (the `thumbnails` option) keeps only the first image as a thumbnail; the
others get `hidden` but are still slides in the lightbox, so one cover image opens all of them.
`data-thumbnails="0"` hides the whole list. Without the script every image shows.

A link or a button anywhere on the page opens the lightbox with `data-peak-lightbox`, the
gallery's id (or a lightbox dialog's id), and optionally `data-peak-slide`, the image to start at
(counted from 0, thumbnails or not):

```html
<div id="trips" class="peak-grid-auto" data-peak-gallery data-thumbnails="0" aria-label="Trips">…</div>

<a href="#trips" data-peak-lightbox="trips">See the photos</a>
<button type="button" data-peak-lightbox="trips" data-peak-slide="2">The lake</button>
```

The click doesn't follow the link: its `href` is what happens without the script (here the list,
hidden only by the script; it could also be the first image). A click with Ctrl, ⌘, Shift or Alt
still opens the link in a new tab or window. The gallery gives its links and buttons
`aria-haspopup="dialog"` and `aria-controls` (unless they have them); one added later works too,
only without those.

`data-peak-gallery` starts it when the page is parsed, or start it yourself:

```js
const gallery = new PeakSlider.Gallery(el, { loop: false, labels: { open: (n, alt) => `Öffnen: ${alt || n}` } });
gallery.slider;              // the lightbox's PeakSlider
gallery.dialog;              // the lightbox
gallery.open(2);             // opens the lightbox at the third image
gallery.destroy();           // removes the lightbox and gives the items their images back
PeakSlider.Gallery.get(el);  // the gallery on an element
PeakSlider.Gallery.init(root);
```

---

## Accessibility

- The slider gets `role="region"` and `aria-roledescription="carousel"`; give it an `aria-label`.
- The buttons and dots are labelled (see `labels`); the current dot has `aria-current="true"`.
- Slides that are less than half in view are `inert` and `aria-hidden`.
- While autoplay runs, the track is `aria-live="off"`; otherwise `polite`, so a new slide is read.
- Autoplay has a pause button (WCAG 2.2.2), holds on hover, focus and in a hidden tab, and starts
  paused under `prefers-reduced-motion`. Pressing play starts it even while the pointer or focus
  is on the slider.
- Slides get no `role="group"`: Pico, and so Peak, styles `[role="group"]` as an input group.

---

## Development

```bash
npm install
npm run dev     # watch mode, http://localhost:3000/demo/index.html
npm run build
npm test        # build, then the tests in headless Chromium
```

The tests need Peak 1.8+: install it (`npm install --no-save @instacks/peak@^1.8.0`) or point
`PEAK_DIST` at a built Peak checkout (`PEAK_DIST=../peak/dist npm test`). Like Peak's own tests,
they use a global Playwright (`npm i -g playwright && npx playwright install chromium`, with
`NODE_PATH` set to your global modules).

## Releasing

Bump the version (`npm version x.y.z --no-git-tag-version`), commit, then tag `vx.y.z` on main and
push the tag. `release.yml` runs the tests and publishes to npm with trusted publishing (see the
comment at its top: the first version is published by hand, then npm is told to trust the
workflow). `pages.yml` publishes the demo from main.

---

## License

MIT, see [LICENSE](LICENSE).
