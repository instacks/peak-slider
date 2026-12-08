export interface PeakSliderOptions {
  /** Automatically cycle slides (default: false) */
  autoplay?: boolean;
  /** Autoplay interval in ms (default: 3000) */
  interval?: number;
  /** Initial slide index (default: 0) */
  startIndex?: number;
  /** Pause autoplay while the pointer is over the slider (default: true) */
  pauseOnHover?: boolean;
  /** Arrow keys, Home and End switch slides while the slider has focus (default: true) */
  keyboard?: boolean;
  /** Show indicator dots (default: true) */
  indicators?: boolean;
  /** Show the current slide's data-caption (default: true) */
  captions?: boolean;
  /** Minimum swipe distance in px (default: 50) */
  swipeThreshold?: number;
}

export default class PeakSlider {
  constructor(container: HTMLElement, options?: PeakSliderOptions);

  readonly el: HTMLElement;
  readonly slides: HTMLElement[];
  readonly total: number;
  /** Index of the current slide */
  readonly index: number;

  next(): void;
  prev(): void;
  goTo(index: number): void;
  startAutoplay(): void;
  stopAutoplay(): void;
  destroy(): void;
}
