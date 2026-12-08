export interface PeakSliderLabels {
  /** Previous button (default: "Previous slide") */
  prev?: string;
  /** Next button (default: "Next slide") */
  next?: string;
  /** Play button while paused (default: "Start slide show") */
  play?: string;
  /** Play button while playing (default: "Stop slide show") */
  pause?: string;
  /** A dot (default: n => `Go to slide ${n}`) */
  goTo?: (n: number) => string;
}

/** Each option can also be a data attribute on the slider: data-autoplay, data-interval="4000", data-loop="false"… */
export interface PeakSliderOptions {
  /** Cycle through the slides, with a play/pause button (default: false). Starts paused under prefers-reduced-motion */
  autoplay?: boolean;
  /** Autoplay interval in ms (default: 5000) */
  interval?: number;
  /** Initial slide index (default: 0) */
  startIndex?: number;
  /** Next on the last slide goes to the first, and back (default: true); without it the buttons are disabled at the ends */
  loop?: boolean;
  /** Hold autoplay while the mouse is over the slider (default: true) */
  pauseOnHover?: boolean;
  /** Hold autoplay while focus is in the slider (default: true) */
  pauseOnFocus?: boolean;
  /** Arrow keys, Home and End (default: true); in a lightbox anywhere in the dialog */
  keyboard?: boolean;
  /** Dots (default: true) */
  indicators?: boolean;
  /** The current slide's data-caption (default: true) */
  captions?: boolean;
  /** Drag with a mouse or pen; touch always scrolls natively (default: true) */
  drag?: boolean;
  /** Drag distance in px that moves to the next slide (default: 40) */
  dragThreshold?: number;
  /** loading="lazy" on images after the first view, the neighbors of the current slide load early (default: true) */
  lazy?: boolean;
  /** Button and slide labels, for other languages */
  labels?: PeakSliderLabels;
}

export interface PeakSliderChangeDetail {
  index: number;
  previous: number;
  slide: HTMLElement;
  slider: PeakSlider;
}

declare global {
  interface HTMLElementEventMap {
    "peak-slider:change": CustomEvent<PeakSliderChangeDetail>;
    "peak-slider:play": CustomEvent<{ slider: PeakSlider }>;
    "peak-slider:pause": CustomEvent<{ slider: PeakSlider }>;
  }
}

export default class PeakSlider {
  /** Returns the existing instance if the element already has one */
  constructor(container: HTMLElement, options?: PeakSliderOptions);

  /** The instance on an element, if there is one */
  static get(el: Element): PeakSlider | undefined;
  /** Starts every [data-peak-slider] in root (default: document); runs once on its own when the page is parsed */
  static init(root?: ParentNode): PeakSlider[];

  readonly el: HTMLElement;
  readonly track: HTMLElement;
  readonly slides: HTMLElement[];
  readonly total: number;
  /** Index of the current slide */
  readonly index: number;
  /** Autoplay is on (it may be held by hover, focus or a hidden tab) */
  readonly playing: boolean;
  /** Autoplay is on and nothing holds it */
  readonly running: boolean;

  next(): void;
  prev(): void;
  goTo(index: number, options?: { behavior?: ScrollBehavior }): void;
  /** Runs a command: --next, --prev, --first, --last, --go-to (source.value), --play, --pause, --toggle */
  command(name: string, source?: { value?: string } | null): void;
  play(): void;
  pause(): void;
  /** Same as play() */
  startAutoplay(): void;
  /** Same as pause() */
  stopAutoplay(): void;
  destroy(): void;
}
