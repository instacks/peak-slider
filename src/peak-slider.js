/*!
 * peak-slider: the optional script for Peak's slider and lightbox (@instacks/peak 1.8+).
 *
 *   <div class="peak-slider" data-peak-slider data-autoplay aria-label="Landscapes">
 *     <div class="peak-slider-track">
 *       <img src="…" alt="…" data-caption="…">
 *     </div>
 *   </div>
 *
 * Peak's CSS makes the track a scroll-snap row that works without this script. The script scrolls
 * that same track, so swiping, the keyboard, CSS dots and the buttons always agree. It adds
 * previous/next buttons, dots, captions from data-caption, autoplay with a pause button, mouse
 * and pen dragging, Invoker Commands (command="--next" commandfor="…"), a change event, lazy
 * loading, and opening a lightbox at the clicked thumbnail (data-peak-slide).
 */

const DEFAULTS = {
    autoplay: false,
    interval: 5000,
    startIndex: 0,
    loop: true,
    pauseOnHover: true,
    pauseOnFocus: true,
    keyboard: true,
    indicators: true,
    captions: true,
    drag: true,
    dragThreshold: 40,
    lazy: true
};

const LABELS = {
    prev: "Previous slide",
    next: "Next slide",
    play: "Start slide show",
    pause: "Stop slide show",
    goTo: (n) => `Go to slide ${n}`
};

const instances = new WeakMap();

const canInvoke = typeof HTMLButtonElement !== "undefined" && "command" in HTMLButtonElement.prototype;
const reducedMotion = () =>
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Options from data-* attributes: data-autoplay, data-interval="4000", data-loop="false"… */
function dataOptions(el) {
    const options = {};
    for (const [key, fallback] of Object.entries(DEFAULTS)) {
        const value = el.dataset[key];
        if (value === undefined) continue;
        if (typeof fallback === "boolean") options[key] = value !== "false";
        else if (typeof fallback === "number" && value.trim() !== "" && !Number.isNaN(Number(value))) options[key] = Number(value);
    }
    return options;
}

class PeakSlider {
    /**
     * @param {HTMLElement} el - the .peak-slider element
     * @param {Object} [options] - see DEFAULTS; data-* attributes on el are read too, options win
     */
    constructor(el, options = {}) {
        if (!(el instanceof HTMLElement)) throw new TypeError("PeakSlider: expected an element");
        const existing = instances.get(el);
        if (existing) return existing;

        this.el = el;
        this.track = el.querySelector(":scope > .peak-slider-track");
        if (!this.track) throw new Error("PeakSlider: missing .peak-slider-track");

        this.settings = Object.assign({}, DEFAULTS, dataOptions(el), options);
        this.labels = Object.assign({}, LABELS, options.labels);
        this.slides = Array.from(this.track.children);
        this.total = this.slides.length;
        this.index = -1;
        this.playing = false;
        this.holds = new Set();   // reasons autoplay is held: hover, focus, hidden, drag
        this.timer = null;
        this.added = [];          // elements this instance created
        this.addedAttrs = [];     // [element, attribute] pairs this instance set
        this.listeners = [];      // [target, type, handler, options]

        instances.set(el, this);
        this.setup();
    }

    /** The instance on an element, if there is one */
    static get(el) {
        return instances.get(el);
    }

    /** Starts every [data-peak-slider] inside root (default: the document) that isn't started yet */
    static init(root = document) {
        const found = [];
        if (root instanceof Element && root.matches("[data-peak-slider]")) found.push(root);
        found.push(...root.querySelectorAll("[data-peak-slider]"));
        return found.map((el) => new PeakSlider(el));
    }

    setup() {
        const { el, track, settings, labels } = this;

        /*
         * Carousel pattern (WAI-ARIA APG), without role="group" on the slides: Pico (and so Blades
         * and Peak) styles every [role="group"] as an input group, which lays a card's content out
         * in a row and restyles buttons and fields inside it. Off-screen slides are inert and
         * hidden instead, and the track is a polite live region while autoplay doesn't run.
         * Attributes the author set are kept.
         */
        this.attr(el, "role", "region");
        this.attr(el, "aria-roledescription", "carousel");
        this.attr(track, "tabindex", "0");

        if (this.total > 1) {
            this.prevBtn = this.part("peak-slider-prev", () => this.button("peak-slider-prev", labels.prev));
            this.nextBtn = this.part("peak-slider-next", () => this.button("peak-slider-next", labels.next));
            this.on(this.prevBtn, "click", () => this.prev());
            this.on(this.nextBtn, "click", () => this.next());
        }

        if (settings.autoplay && this.total > 1) {
            this.playBtn = this.part("peak-slider-play", () => this.button("peak-slider-play", labels.play));
            this.on(this.playBtn, "click", () => (this.playing ? this.pause() : this.play()));
        }

        if (settings.captions && this.slides.some((s) => s.dataset.caption !== undefined)) {
            this.captionEl = this.part("peak-slider-caption", () => {
                const caption = document.createElement("div");
                caption.className = "peak-slider-caption";
                caption.setAttribute("aria-hidden", "true"); // the slide's own text says it already
                return caption;
            });
        }

        this.dots = [];
        if (settings.indicators && this.total > 1) {
            this.dotsEl = this.part("peak-slider-dots", () => {
                const dots = document.createElement("div");
                dots.className = "peak-slider-dots";
                return dots;
            });
            this.dots = this.slides.map((_, i) => {
                const dot = this.button(null, labels.goTo(i + 1));
                this.on(dot, "click", () => this.goTo(i));
                this.dotsEl.appendChild(dot);
                this.added.push(dot);
                return dot;
            });
        }

        // Track position → index
        this.on(track, "scroll", () => this.onScroll(), { passive: true });
        this.on(track, "scrollend", () => this.settle());

        // Off-screen slides: out of the tab order and hidden from assistive technology
        if (typeof IntersectionObserver === "function") {
            this.observer = new IntersectionObserver((entries) => {
                for (const entry of entries) this.setHidden(entry.target, entry.intersectionRatio < 0.5);
            }, { root: track, threshold: [0.5] });
            this.slides.forEach((slide) => this.observer.observe(slide));
        }

        if (settings.keyboard) this.on(this.keyTarget(), "keydown", (e) => this.onKey(e));
        if (settings.drag) this.setupDrag();
        if (settings.lazy) this.setupLazy();

        // Invoker Commands: <button commandfor="slider-id" command="--next">
        this.on(el, "command", (e) => this.command(e.command, e.source));

        // Autoplay
        if (settings.autoplay && this.total > 1) {
            if (settings.pauseOnHover) {
                this.on(el, "pointerenter", (e) => e.pointerType === "mouse" && this.hold("hover"));
                this.on(el, "pointerleave", (e) => e.pointerType === "mouse" && this.release("hover"));
            }
            if (settings.pauseOnFocus) {
                // Focus on the play button itself doesn't hold: pressing it must start the show
                this.on(el, "focusin", (e) => (e.target === this.playBtn ? this.release("focus") : this.hold("focus")));
                this.on(el, "focusout", (e) => !el.contains(e.relatedTarget) && this.release("focus"));
            }
            this.on(document, "visibilitychange", () =>
                document.hidden ? this.hold("hidden") : this.release("hidden"));
        }

        this.goTo(settings.startIndex, { behavior: "instant" });
        if (settings.autoplay && !reducedMotion()) this.play();
        else this.updatePlayButton();
    }

    // ---------------------------------------------------------------------------------------------
    // Helpers

    /** Sets an attribute unless the author did, and remembers it for destroy() */
    attr(node, name, value) {
        if (node.hasAttribute(name)) return;
        node.setAttribute(name, value);
        this.addedAttrs.push([node, name]);
    }

    /** The existing part with this class, or a new one from make() */
    part(className, make) {
        const existing = this.el.querySelector(`:scope > .${className}`);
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

    rtl() {
        return getComputedStyle(this.track).direction === "rtl";
    }

    /** A slide's distance from the track's start edge, in px along the inline axis */
    offset(slide) {
        const s = slide.getBoundingClientRect();
        const t = this.track.getBoundingClientRect();
        return this.rtl() ? t.right - s.right : s.left - t.left;
    }

    /** The slide nearest the start edge (at the end of the row: the first one fully in view) */
    nearest() {
        let best = 0;
        let distance = Infinity;
        this.slides.forEach((slide, i) => {
            const d = Math.abs(this.offset(slide));
            if (d < distance - 1) {
                best = i;
                distance = d;
            }
        });
        const max = this.track.scrollWidth - this.track.clientWidth;
        if (max > 0 && Math.abs(this.track.scrollLeft) >= max - 1) {
            // Scrolled to the end: the last slides can't reach the start edge
            best = this.slides.findIndex((slide) => this.offset(slide) >= -1);
        }
        return Math.max(0, best);
    }

    setHidden(slide, hidden) {
        slide.inert = hidden;
        slide.toggleAttribute("aria-hidden", hidden);
    }

    // ---------------------------------------------------------------------------------------------
    // Moving

    /**
     * Scrolls to slide i (wrapping around with loop, clamped without).
     * @param {number} i
     * @param {{behavior?: ScrollBehavior}} [options] - "smooth" (default; instant under reduced motion) or "instant"
     */
    goTo(i, { behavior } = {}) {
        if (!this.total) return;
        i = Math.trunc(Number(i)) || 0;
        i = this.settings.loop
            ? ((i % this.total) + this.total) % this.total
            : Math.min(Math.max(i, 0), this.total - 1);
        const slide = this.slides[i];
        const left = this.track.scrollLeft + (this.rtl() ? -this.offset(slide) : this.offset(slide));
        this.target = i;
        clearTimeout(this.targetTimer);
        // A smooth scroll passes other slides on the way: don't report those
        this.targetTimer = setTimeout(() => this.settle(), 1000);
        this.track.scrollTo({ left, behavior: behavior ?? (reducedMotion() ? "instant" : "smooth") });
        this.update(i);
        if (behavior === "instant") this.settle();
        this.restartTimer();
    }

    next() {
        this.goTo(this.index + 1);
    }

    prev() {
        this.goTo(this.index - 1);
    }

    onScroll() {
        if (this.scrollFrame) return;
        this.scrollFrame = requestAnimationFrame(() => {
            this.scrollFrame = null;
            const i = this.nearest();
            if (this.target !== undefined) {
                if (i !== this.target) return;
                this.target = undefined;
            }
            this.update(i);
        });
    }

    /** The scroll stopped: the position is the truth again */
    settle() {
        clearTimeout(this.targetTimer);
        this.target = undefined;
        this.update(this.nearest());
        this.updateButtons();
    }

    /** Index changed: dots, caption, buttons, lazy images, and the change event */
    update(i) {
        if (i === this.index) return;
        const previous = this.index;
        this.index = i;
        this.dots.forEach((dot, n) => dot.setAttribute("aria-current", n === i ? "true" : "false"));
        if (this.captionEl) this.captionEl.textContent = this.slides[i]?.dataset.caption ?? "";
        this.updateButtons();
        this.loadNear(i);
        if (previous !== -1) {
            this.el.dispatchEvent(new CustomEvent("peak-slider:change", {
                bubbles: true,
                detail: { index: i, previous, slide: this.slides[i], slider: this }
            }));
        }
    }

    updateButtons() {
        if (!this.prevBtn || this.settings.loop) return;
        const max = this.track.scrollWidth - this.track.clientWidth;
        const at = Math.abs(this.track.scrollLeft);
        this.prevBtn.disabled = this.target === undefined ? at <= 1 : this.target === 0;
        this.nextBtn.disabled = this.target === undefined ? at >= max - 1 : this.target === this.total - 1;
    }

    // ---------------------------------------------------------------------------------------------
    // Input

    /** In a lightbox the keys work anywhere in the dialog (focus starts on the close button) */
    keyTarget() {
        const dialog = this.el.closest("dialog.peak-lightbox");
        return dialog ?? this.el;
    }

    onKey(e) {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.target.closest("input, textarea, select, [contenteditable]")) return;
        const rtl = this.rtl();
        if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) this.next();
        else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) this.prev();
        else if (e.key === "Home") this.goTo(0);
        else if (e.key === "End") this.goTo(this.total - 1);
        else return;
        e.preventDefault();
    }

    /** Mouse and pen drag the track; touch scrolls it natively */
    setupDrag() {
        const { track } = this;
        let start = null;
        let moved = false;

        this.on(track, "dragstart", (e) => e.preventDefault()); // images would be dragged out
        this.on(track, "pointerdown", (e) => {
            if (e.pointerType === "touch" || e.button !== 0) return;
            start = { x: e.clientX, left: track.scrollLeft, id: e.pointerId };
            moved = false;
        });
        this.on(track, "pointermove", (e) => {
            if (!start || e.pointerId !== start.id) return;
            const dx = e.clientX - start.x;
            if (!moved && Math.abs(dx) < 5) return;
            if (!moved) {
                moved = true;
                track.setPointerCapture(e.pointerId);
                // Snapping and smooth scrolling would fight the pointer
                track.style.scrollSnapType = "none";
                track.style.scrollBehavior = "auto";
                this.hold("drag");
            }
            track.scrollLeft = start.left - dx;
        });
        const end = (e) => {
            if (!start || e.pointerId !== start.id) return;
            const dx = e.clientX - start.x;
            start = null;
            if (!moved) return;
            track.style.scrollSnapType = "";
            track.style.scrollBehavior = "";
            this.release("drag");
            const forward = this.rtl() ? dx > 0 : dx < 0;
            const from = this.index;
            if (Math.abs(dx) < this.settings.dragThreshold) this.goTo(from);
            else this.goTo(this.nearest() === from ? from + (forward ? 1 : -1) : this.nearest());
        };
        this.on(track, "pointerup", end);
        this.on(track, "pointercancel", end);
        // A drag isn't a click on a link or button in the slide
        this.on(track, "click", (e) => {
            if (!moved) return;
            moved = false;
            e.preventDefault();
            e.stopPropagation();
        }, true);
    }

    /** Images after the first view load lazily; the ones next to the current slide load early */
    setupLazy() {
        const perView = Math.max(1, Math.round(this.track.clientWidth / (this.slides[0]?.getBoundingClientRect().width || 1)));
        this.slides.forEach((slide, i) => {
            if (i < perView) return;
            for (const img of slide.matches("img") ? [slide] : slide.querySelectorAll("img")) {
                if (!img.hasAttribute("loading")) this.attr(img, "loading", "lazy");
            }
        });
        this.perView = perView;
    }

    loadNear(i) {
        if (!this.settings.lazy || !this.perView) return;
        for (const n of [i - 1, i + this.perView]) {
            // Past an end is the other end only with loop
            const slide = this.slides[this.settings.loop ? (n + this.total) % this.total : n];
            if (!slide) continue;
            for (const img of slide.matches("img") ? [slide] : slide.querySelectorAll("img")) {
                if (img.loading === "lazy") img.loading = "eager";
            }
        }
    }

    /**
     * Runs an Invoker Command: --next, --prev, --first, --last, --go-to (the button's value is the
     * index), --play, --pause, --toggle (autoplay)
     */
    command(name, source) {
        switch (name) {
            case "--next": return this.next();
            case "--prev": return this.prev();
            case "--first": return this.goTo(0);
            case "--last": return this.goTo(this.total - 1);
            case "--go-to": return this.goTo(Number(source?.value ?? 0));
            case "--play": return this.play();
            case "--pause": return this.pause();
            case "--toggle": return this.playing ? this.pause() : this.play();
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Autoplay

    /** Starts autoplay (also with the autoplay option off); overrides hover and focus until they happen again */
    play() {
        if (this.total < 2) return;
        const was = this.playing;
        this.playing = true;
        this.holds.delete("hover");
        this.holds.delete("focus");
        this.restartTimer();
        this.updatePlayButton();
        if (!was) this.el.dispatchEvent(new CustomEvent("peak-slider:play", { bubbles: true, detail: { slider: this } }));
    }

    /** Stops autoplay until play() or the play button */
    pause() {
        const was = this.playing;
        this.playing = false;
        this.restartTimer();
        this.updatePlayButton();
        if (was) this.el.dispatchEvent(new CustomEvent("peak-slider:pause", { bubbles: true, detail: { slider: this } }));
    }

    /** Kept for 1.x scripts: same as play() and pause() */
    startAutoplay() {
        this.play();
    }

    stopAutoplay() {
        this.pause();
    }

    hold(reason) {
        this.holds.add(reason);
        this.restartTimer();
    }

    release(reason) {
        this.holds.delete(reason);
        this.restartTimer();
    }

    /** True while autoplay is on and nothing holds it */
    get running() {
        return this.playing && this.holds.size === 0;
    }

    restartTimer() {
        clearInterval(this.timer);
        this.timer = null;
        if (this.running) this.timer = setInterval(() => this.next(), this.settings.interval);
        // While it rotates, announcing every slide would be noise (APG)
        this.track.setAttribute("aria-live", this.running ? "off" : "polite");
    }

    updatePlayButton() {
        if (!this.playBtn) return;
        this.playBtn.toggleAttribute("data-playing", this.playing);
        this.playBtn.setAttribute("aria-label", this.playing ? this.labels.pause : this.labels.play);
    }

    // ---------------------------------------------------------------------------------------------

    /** Stops autoplay, removes listeners and created elements, and restores the markup */
    destroy() {
        clearInterval(this.timer);
        clearTimeout(this.targetTimer);
        cancelAnimationFrame(this.scrollFrame);
        this.observer?.disconnect();
        for (const [target, type, handler, options] of this.listeners) {
            target.removeEventListener(type, handler, options);
        }
        for (const node of this.added) node.remove();
        for (const [node, name] of this.addedAttrs) node.removeAttribute(name);
        for (const slide of this.slides) this.setHidden(slide, false);
        this.track.removeAttribute("aria-live");
        if (this.playBtn?.isConnected) this.playBtn.removeAttribute("data-playing");
        if (this.captionEl?.isConnected) this.captionEl.textContent = "";
        this.listeners = [];
        this.added = [];
        this.addedAttrs = [];
        this.dots = [];
        instances.delete(this.el);
    }
}

// -------------------------------------------------------------------------------------------------
// Page-wide behavior, set up once

if (typeof document !== "undefined") {
    /*
     * Lightbox thumbnails: <button command="show-modal" commandfor="photos" data-peak-slide="2">.
     * The dialog opens after the click (the command runs then); on the next frame its slider can
     * be scrolled. Works without an instance too, by scrolling the track directly.
     */
    document.addEventListener("click", (e) => {
        const thumb = e.target.closest?.("[commandfor][data-peak-slide]");
        if (!thumb) return;
        const dialog = document.getElementById(thumb.getAttribute("commandfor"));
        if (!dialog) return;
        requestAnimationFrame(() => {
            // No Invoker Commands and no peak-commands.js: open it here
            if (dialog instanceof HTMLDialogElement && !dialog.open && thumb.getAttribute("command") === "show-modal") {
                dialog.showModal();
            }
            const slider = dialog.querySelector(".peak-slider");
            if (!slider) return;
            const index = Number(thumb.dataset.peakSlide) || 0;
            const instance = instances.get(slider) ?? new PeakSlider(slider);
            instance.goTo(index, { behavior: "instant" });
        });
    });

    // Custom commands in browsers without Invoker Commands
    if (!canInvoke) {
        document.addEventListener("click", (e) => {
            const button = e.target.closest?.("button[commandfor][command^='--']");
            if (!button) return;
            const target = document.getElementById(button.getAttribute("commandfor"));
            const instance = target && instances.get(target);
            instance?.command(button.getAttribute("command"), button);
        });
    }

    // Start every [data-peak-slider] once the document is parsed
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => PeakSlider.init(), { once: true });
    } else {
        PeakSlider.init();
    }
}

export default PeakSlider;
