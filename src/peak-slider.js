/**
 * PeakSlider: a lightweight slider styled by Peak (@instacks/peak).
 *
 *   <div class="peak-slider" aria-label="Landscapes">
 *     <div class="peak-slider-track">
 *       <img src="…" alt="…" data-caption="…">
 *     </div>
 *   </div>
 *
 * Every child of .peak-slider-track is a slide. Previous/next buttons, the caption and the dots
 * are created when the markup doesn't have them.
 */

const DEFAULTS = {
    autoplay: false,
    interval: 3000,
    startIndex: 0,
    pauseOnHover: true,
    keyboard: true,
    indicators: true,
    captions: true,
    swipeThreshold: 50
};

class PeakSlider {
    /**
     * @param {HTMLElement} el - the .peak-slider element
     * @param {Object} [options] - see DEFAULTS
     */
    constructor(el, options = {}) {
        if (!(el instanceof HTMLElement)) throw new TypeError("PeakSlider: expected an element");
        this.el = el;
        this.track = el.querySelector(".peak-slider-track");
        if (!this.track) throw new Error("PeakSlider: missing .peak-slider-track");

        this.settings = Object.assign({}, DEFAULTS, options);
        this.slides = Array.from(this.track.children);
        this.total = this.slides.length;
        this.index = 0;
        this.timer = null;
        this.added = [];       // elements this instance created, removed by destroy()
        this.listeners = [];   // [target, type, handler, options], removed by destroy()

        this.setup();
    }

    setup() {
        const { el, settings } = this;

        // Carousel pattern (WAI-ARIA APG); keep whatever the author set
        el.classList.add("peak-slider");
        this.addedAttrs = [];
        for (const [attr, value] of [["role", "region"], ["aria-roledescription", "carousel"]]) {
            if (el.hasAttribute(attr)) continue;
            el.setAttribute(attr, value);
            this.addedAttrs.push(attr);
        }
        this.slides.forEach((slide, i) => {
            slide.setAttribute("role", "group");
            slide.setAttribute("aria-roledescription", "slide");
            slide.setAttribute("aria-label", `${i + 1} of ${this.total}`);
        });

        if (this.total > 1) {
            this.prevBtn = this.part(".peak-slider-prev", () => this.button("peak-slider-prev", "Previous slide"));
            this.nextBtn = this.part(".peak-slider-next", () => this.button("peak-slider-next", "Next slide"));
            this.on(this.prevBtn, "click", () => this.prev());
            this.on(this.nextBtn, "click", () => this.next());
        }

        if (settings.captions) {
            this.captionEl = this.part(".peak-slider-caption", () => {
                const caption = document.createElement("div");
                caption.className = "peak-slider-caption";
                return caption;
            });
        }

        if (settings.indicators && this.total > 1) {
            this.indicators = this.part(".peak-slider-dots", () => {
                const dots = document.createElement("div");
                dots.className = "peak-slider-dots";
                return dots;
            });
            this.dots = this.slides.map((_, i) => {
                const dot = this.button(null, `Go to slide ${i + 1}`);
                this.on(dot, "click", () => this.goTo(i));
                this.indicators.appendChild(dot);
                this.added.push(dot);
                return dot;
            });
        } else {
            this.dots = [];
        }

        if (settings.keyboard) {
            if (!el.hasAttribute("tabindex")) {
                el.setAttribute("tabindex", "0");
                this.addedAttrs.push("tabindex");
            }
            this.on(el, "keydown", (e) => {
                if (e.target.closest("input, textarea, select, [contenteditable]")) return;
                const rtl = getComputedStyle(el).direction === "rtl";
                const forward = rtl ? "ArrowLeft" : "ArrowRight";
                const back = rtl ? "ArrowRight" : "ArrowLeft";
                if (e.key === forward) this.next();
                else if (e.key === back) this.prev();
                else if (e.key === "Home") this.goTo(0);
                else if (e.key === "End") this.goTo(this.total - 1);
                else return;
                e.preventDefault();
            });
        }

        if (settings.autoplay && settings.pauseOnHover) {
            this.on(el, "mouseenter", () => this.stopAutoplay());
            this.on(el, "mouseleave", () => this.startAutoplay());
        }

        // Swipe
        let startX = 0;
        let currX = 0;
        this.on(el, "touchstart", (e) => { startX = currX = e.touches[0].clientX; }, { passive: true });
        this.on(el, "touchmove", (e) => { currX = e.touches[0].clientX; }, { passive: true });
        this.on(el, "touchend", () => {
            const delta = startX - currX;
            if (Math.abs(delta) <= settings.swipeThreshold) return;
            const rtl = getComputedStyle(el).direction === "rtl";
            if ((delta > 0) !== rtl) this.next();
            else this.prev();
        });

        this.goTo(settings.startIndex);
        this.startAutoplay();
    }

    /** Returns the existing part matching selector, or creates one with make() */
    part(selector, make) {
        const existing = this.el.querySelector(selector);
        if (existing) return existing;
        const created = make();
        this.el.appendChild(created);
        this.added.push(created);
        return created;
    }

    button(className, label) {
        const button = document.createElement("button");
        button.type = "button";
        if (className) button.className = className;
        button.setAttribute("aria-label", label);
        return button;
    }

    on(target, type, handler, options) {
        target.addEventListener(type, handler, options);
        this.listeners.push([target, type, handler, options]);
    }

    sync() {
        const rtl = getComputedStyle(this.el).direction === "rtl";
        this.track.style.transform = `translateX(${rtl ? "" : "-"}${this.index * 100}%)`;
        this.slides.forEach((slide, i) => {
            const current = i === this.index;
            // Off-screen slides are out of the tab order and hidden from assistive technology
            slide.inert = !current;
            slide.toggleAttribute("aria-hidden", !current);
        });
        this.dots.forEach((dot, i) => dot.setAttribute("aria-current", i === this.index ? "true" : "false"));
        if (this.captionEl) {
            this.captionEl.textContent = this.slides[this.index]?.dataset.caption ?? "";
        }
    }

    goTo(i) {
        if (!this.total) return;
        this.index = ((Math.trunc(i) % this.total) + this.total) % this.total;
        this.sync();
    }

    next() {
        this.goTo(this.index + 1);
    }

    prev() {
        this.goTo(this.index - 1);
    }

    startAutoplay() {
        if (!this.settings.autoplay || this.total < 2) return;
        this.stopAutoplay();
        this.timer = setInterval(() => this.next(), this.settings.interval);
    }

    stopAutoplay() {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
    }

    /** Stops autoplay, removes listeners and created elements, and restores the markup */
    destroy() {
        this.stopAutoplay();
        for (const [target, type, handler, options] of this.listeners) {
            target.removeEventListener(type, handler, options);
        }
        this.listeners = [];
        for (const node of this.added) node.remove();
        this.added = [];
        this.dots = [];
        this.track.style.transform = "";
        for (const slide of this.slides) {
            slide.inert = false;
            for (const attr of ["role", "aria-roledescription", "aria-label", "aria-hidden"]) {
                slide.removeAttribute(attr);
            }
        }
        if (this.captionEl) this.captionEl.textContent = "";
        for (const attr of this.addedAttrs) this.el.removeAttribute(attr);
        this.addedAttrs = [];
    }
}

export default PeakSlider;
