// Gaze-v2 on the header's portrait (#442). The eyes are placed in favicon.svg's 230 units, on the irises of the portrait.
// The artwork below was drawn for eyes 54 units apart; here they are 41, so it is drawn at 0.77 of its size.
const eyes = [
    [93, 93],
    [134, 91],
];
const scale = 0.77;
/** Cover the portrait's own eyes and draw a pair that looks towards x and y (-1 to 1), open from 0 to 1. */
export function drawEyes(ctx, x, y, open) {
    for (const [cx, cy] of eyes) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        ctx.fillStyle = "#ffcbac";
        ctx.fillRect(-21, -7, 42, 18);
        ctx.translate(x * 4, y * 3);
        ctx.beginPath();
        if (!open) {
            ctx.moveTo(-15, 0);
            ctx.quadraticCurveTo(0, 9, 15, 0);
            ctx.lineWidth = 5;
            ctx.strokeStyle = "#321e21";
            ctx.stroke();
        }
        else {
            ctx.ellipse(0, 1, 15, 8.5 * open, 0, 0, 2 * Math.PI);
            ctx.fillStyle = "#fff3e5";
            ctx.fill();
            ctx.clip();
            ctx.beginPath();
            ctx.arc(x * 5, y * 3, 7.4, 0, Math.PI * 2);
            ctx.fillStyle = "#14223b";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x * 5 - 2, y * 3 - 2, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = "white";
            ctx.fill();
        }
        ctx.restore();
    }
}
/** Enhance a same-origin <link rel="icon" href="/favicon.svg">. Call the returned function on unmount. */
export function animateFavicon(link) {
    const original = link.getAttribute("href");
    const icon = document.createElement("canvas");
    icon.width = icon.height = 32;
    const ctx = icon.getContext("2d");
    if (!original || !ctx)
        return () => { };
    ctx.imageSmoothingQuality = "high";
    const portrait = new Image();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const options = { signal: events.signal };
    // Five positions per axis and three eyelid states bound the cache to 75 small PNGs.
    const cache = new Map();
    let x = 0, y = 0, blink = 0, pending = 0;
    let timer;
    const reset = () => {
        cancelAnimationFrame(pending);
        pending = x = y = blink = 0;
        if (link.getAttribute("href") !== original)
            link.setAttribute("href", original);
    };
    function stop() {
        events.abort();
        clearInterval(timer);
        reset();
    }
    const render = (time) => {
        pending = 0;
        const elapsed = time - blink;
        const lid = blink ? Math.abs(elapsed / 125 - 1) ** 1.55 : 1;
        const open = lid < 0.38 ? 0 : lid < 0.78 ? 0.55 : 1;
        if (elapsed >= 250)
            blink = 0;
        if (!x && !y && !blink)
            return reset();
        const key = [x, y, open].join();
        let url = cache.get(key);
        if (!url) {
            // Drawn at the icon's own size: scaling a larger drawing down loses a pupil or a closed lid.
            ctx.setTransform(32 / 230, 0, 0, 32 / 230, 0, 0);
            ctx.clearRect(0, 0, 230, 230);
            ctx.drawImage(portrait, 0, 0, 230, 230);
            if (x || y || open !== 1)
                drawEyes(ctx, x, y, open);
            try {
                url = icon.toDataURL();
            }
            catch {
                // A cross-origin image can be displayed but cannot be read back from canvas.
                return stop();
            }
            cache.set(key, url);
        }
        if (link.href !== url)
            link.href = url;
        if (blink)
            pending = requestAnimationFrame(render);
    };
    function schedule() {
        if (!pending)
            pending = requestAnimationFrame(render);
    }
    function look(event) {
        if (timer === undefined)
            return;
        const position = (v) => Math.round(2 * Math.tanh((v - 0.5) / 0.32)) / 2;
        x = position(event.clientX / innerWidth);
        y = position(event.clientY / innerHeight);
        schedule();
    }
    function sync() {
        clearInterval(timer);
        timer = undefined;
        reset();
        if (document.hidden || reduced.matches || !portrait.naturalWidth)
            return;
        timer = window.setInterval(() => {
            blink = performance.now();
            schedule();
        }, 4400);
    }
    portrait.addEventListener("load", sync, options);
    portrait.addEventListener("error", stop, options);
    reduced.addEventListener("change", sync, options);
    document.addEventListener("visibilitychange", sync, options);
    document.addEventListener("pointermove", look, options);
    document.addEventListener("pointerdown", look, options);
    document.documentElement.addEventListener("pointerleave", reset, options);
    window.addEventListener("blur", reset, options);
    portrait.src = original;
    return stop;
}
