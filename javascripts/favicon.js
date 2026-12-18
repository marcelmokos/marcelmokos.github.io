// E Originál, gaze-v2. Coordinates are in the approved portrait's 230 px crop.
function drawEyes(ctx, x, y, open) {
    for (const [cx, cy] of [
        [85, 114],
        [139, 111],
    ]) {
        ctx.save();
        ctx.translate(cx + x * 4, cy + y * 3);
        ctx.fillStyle = "#ffcbac";
        ctx.fillRect(-21, -7, 42, 18);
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
    const face = document.createElement("canvas");
    const icon = document.createElement("canvas");
    face.width = face.height = 230;
    icon.width = icon.height = 32;
    const ctx = face.getContext("2d");
    const output = icon.getContext("2d");
    if (!original || !ctx || !output)
        return () => { };
    output.imageSmoothingQuality = "high";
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
            ctx.clearRect(0, 0, 230, 230);
            ctx.drawImage(portrait, 0, 0, 230, 230);
            if (x || y || open !== 1)
                drawEyes(ctx, x, y, open);
            output.clearRect(0, 0, 32, 32);
            output.drawImage(face, 0, 0, 32, 32);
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
