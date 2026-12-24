export function playIntro(root, installed) {
  // Continue from the OS launch icon instead of entering from off screen again.
  const duration = installed ? 1200 : 2250;
  const key = "cricpulse-intro-v1";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.Path2D)
    return;
  try {
    if (sessionStorage.getItem(key)) return;
  } catch {
    return;
  }
  const overlay = document.createElement("button");
  overlay.type = "button";
  overlay.className = "ballIntro";
  overlay.setAttribute("aria-label", "Skip intro");
  const c = document.createElement("canvas"),
    g = c.getContext("2d"),
    pi = Math.PI;
  if (!g) return;
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  function stops(grad, colors) {
    for (let [p, col] of colors) grad.addColorStop(p, col);
    return grad;
  }
  function glow(x, y, r, col) {
    let f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, col);
    f.addColorStop(1, "rgba(9,12,18,0)");
    g.fillStyle = f;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function frame(t, w, h) {
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    let k = Math.min(w, h) / (w > h ? 615 : 500);
    g.setTransform(k, 0, 0, k, w / 2, h / 2);
    g.fillStyle = installed ? "#0c0e13" : "#090c12";
    g.fillRect(-w / k, -h / k, (2 * w) / k, (2 * h) / k);
    glow(-60, -120, 520, "#1c2431");
    const q = clamp(t / 0.97),
      f = 1 - (1 - q) ** 2.65,
      slow = installed ? 0 : 1 - smooth((q - 0.27) / 0.66);
    const x = installed
        ? 58
        : 58 - (w / k / 2 + 144) * (1 - f) + 9 * Math.sin(pi * q) ** 2,
      y = installed ? 0 : -12 * Math.sin(pi * f);
    const zoom = installed
      ? 0.72 + 0.28 * f
      : 0.89 +
        0.11 * smooth(q) +
        0.027 * Math.sin(pi * clamp((t - 0.56) / 0.62));
    const shine = smooth((t - 1.04) / 0.77),
      light = -325 + shine * 535;
    g.save();
    g.translate(x, y);
    g.scale(zoom, zoom);
    glow(-26, -4, 228, "rgba(255,87,14," + (0.11 + 0.17 * slow) + ")");
    for (let i = -1; i < 2; i++) {
      g.save();
      g.translate(0, i * 38);
      let len = (i === 0 ? 188 : 158) + slow * (i === 0 ? 375 : 285),
        right = i === 0 ? -78 : -68;
      let p = new Path2D();
      p.moveTo(-len, 2);
      p.lineTo(-len * 0.62, -9);
      p.lineTo(right + 4, -9);
      p.lineTo(right - 4, 9);
      p.lineTo(-len * 0.62, 9);
      p.closePath();
      g.fillStyle = stops(g.createLinearGradient(-len, 0, right, 0), [
        [0, "#f74711"],
        [0.6, "#ff7032"],
        [1, "#ffa05b"],
      ]);
      g.fill(p);
      g.clip(p);
      g.fillStyle = "#ffe1a533";
      g.fillRect(-len, -9, len, 2);
      g.fillStyle = "#b72c1040";
      g.fillRect(-len, 5, len, 4);
      g.transform(1, 0, -0.36, 1, 0, 0);
      g.fillStyle = "#131820";
      g.fillRect(-121 + Math.abs(i) * 10, -30, 5, 60);
      g.restore();
    }
    for (let i = 0; i < 6 && slow > 0; i++) {
      let yy = [-53, -22, -15, 16, 26, 53][i],
        end = -80 - ((i * 37) % 60),
        len = 100 + 145 * slow + (i % 3) * 30;
      g.fillStyle = stops(g.createLinearGradient(end - len, 0, end, 0), [
        [0, "#ff451000"],
        [1, "rgba(255,142,70," + slow * 0.68 + ")"],
      ]);
      g.fillRect(end - len, yy, len, i % 2 ? 1 : 2);
    }
    g.save();
    g.beginPath();
    g.arc(0, 0, 71, 0, 2 * pi);
    g.clip();
    g.fillStyle = stops(g.createRadialGradient(-27, -38, 0, -8, -11, 87), [
      [0, "#ffb269"],
      [0.38, "#ff833d"],
      [0.76, "#fa5d21"],
      [0.945, "#d93c0d"],
      [1, "#ff7730"],
    ]);
    g.fillRect(-75, -75, 150, 150);
    g.save();
    g.rotate(
      installed
        ? -Math.PI * 0.78 + 2 * pi * f
        : -Math.PI * 0.78 +
            (f - 1) * Math.PI * 2.3 -
            0.58 * (1 - smooth((t - 0.32) / 0.8)),
    );
    let seam = new Path2D();
    seam.moveTo(-10, -84);
    seam.quadraticCurveTo(37, 0, -10, 84);
    for (let offset of [-8, 8]) {
      g.save();
      g.translate(offset, 0);
      g.lineWidth = 9;
      g.strokeStyle = "#ffbf7755";
      g.stroke(seam);
      g.lineWidth = 6.8;
      g.strokeStyle = "#11141c";
      g.stroke(seam);
      g.translate(offset * 0.86, 0);
      g.lineWidth = 1.5;
      g.strokeStyle = "#8e280880";
      g.setLineDash([3, 3.5]);
      g.stroke(seam);
      g.restore();
    }
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = stops(g.createLinearGradient(-40, -65, 32, 63), [
      [0, "#ffe3ad"],
      [0.4, "#ff964200"],
      [0.86, "#ff731800"],
      [1, "#ffb454"],
    ]);
    g.beginPath();
    g.arc(0, 0, 70, 0, 2 * pi);
    g.stroke();
    g.restore();
    if (shine > 0 && shine < 1) {
      g.save();
      g.beginPath();
      g.arc(0, 0, 71, 0, 2 * pi);
      g.clip();
      g.rotate(0.38);
      g.fillStyle = stops(
        g.createLinearGradient(light - 48, 0, light + 48, 0),
        [
          [0, "#ffedba00"],
          [0.52, "#fff8d366"],
          [0.62, "#ffffea80"],
          [1, "#fff1c600"],
        ],
      );
      g.fillRect(-120, -120, 240, 240);
      g.restore();
    }
    g.restore();
  }

  let raf;
  function finish() {
    cancelAnimationFrame(raf);
    clearTimeout(timeout);
    window.removeEventListener("keydown", skip);
    window.removeEventListener("pagehide", finish);
    root.inert = false;
    overlay.remove();
  }
  function skip(event) {
    if (event.key === "Escape") finish();
  }
  const start = performance.now();
  function draw(now) {
    const elapsed = Math.max(0, now - start);
    if (elapsed >= duration) return finish();
    const d = Math.min(
      devicePixelRatio,
      2,
      1920 / Math.max(innerWidth, innerHeight),
    );
    frame(
      (elapsed / duration) * 2.25,
      Math.round(innerWidth * d),
      Math.round(innerHeight * d),
    );
    if (elapsed > duration - 200)
      overlay.style.opacity = (duration - elapsed) / 200;
    raf = requestAnimationFrame(draw);
  }
  const timeout = setTimeout(finish, duration + 150);
  overlay.append(c);
  overlay.onclick = finish;
  window.addEventListener("keydown", skip);
  window.addEventListener("pagehide", finish);
  document.body.append(overlay);
  root.inert = true;
  try {
    sessionStorage.setItem(key, "1");
  } catch {}
  draw(start);
}
