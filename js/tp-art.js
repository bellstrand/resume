/* tp-art.js — trash polka drawing kit for lab F2 / F3.
   Everything is deterministic (seeded) and drawn from a progress value t ∈ [0,1],
   so scenes can be driven by scroll (F3) or by time (F2). */

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (p, a, b) => { const x = clamp((p - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeInOut = x => (x = clamp(x), x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const TAU = Math.PI * 2, INK = "#141210", RED = "#c8102e", PAPER = "#efe8dc";
const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s ^= s >>> 16) >>> 0) / 4294967296);

function fit(c) {
	const dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
	if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
	const ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return { ctx, w, h };
}
const progress = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

/* ---------- paper + grain ---------- */
const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), d = g.createImageData(256, 256), r = rng(9); for (let i = 0; i < d.data.length; i += 4) { const v = 200 + r() * 55; d.data[i] = v; d.data[i + 1] = v - 6; d.data[i + 2] = v - 16; d.data[i + 3] = r() * 40; } g.putImageData(d, 0, 0); return c; })();
function paper(ctx, w, h) { ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h); ctx.fillStyle = ctx.createPattern(grain, "repeat"); ctx.fillRect(0, 0, w, h); }
const _tooth = {};
function tooth(ctx, color, k = 0) { // grainy "paper tooth" pattern for charcoal
	if (!_tooth[color]) { const c = document.createElement("canvas"); c.width = c.height = 160; const g = c.getContext("2d"), r = rng(color.length * 77 + 3); g.fillStyle = color; for (let i = 0; i < 15000; i++) { g.globalAlpha = Math.pow(r(), 0.6); g.fillRect(r() * 160 | 0, r() * 160 | 0, 1 + (r() < 0.25), 1 + (r() < 0.25)); } _tooth[color] = c; }
	const p = ctx.createPattern(_tooth[color], "repeat"); p.setTransform(new DOMMatrix().translate((k * 37) % 160, (k * 53) % 160)); return p;
}

/* ---------- path helpers ---------- */
function bez(p0, p1, p2, p3, t) { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; }
const bezPath = (pts, N = 80) => Array.from({ length: N + 1 }, (_, k) => bez(...pts, k / N));
const quadPath = (a, c, b, N = 40) => Array.from({ length: N + 1 }, (_, k) => { const u = k / N, v = 1 - u; return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]; });
const ngon = (cx, cy, r, n, rot = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [cx + Math.cos(rot + i * TAU / n) * r, cy + Math.sin(rot + i * TAU / n) * r]);
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function roughCircle(cx, cy, rx, ry, seed, turns = 1.18) { const r = rng(seed), a0 = r() * TAU, P = []; for (let k = 0; k <= 90; k++) { const a = a0 + (k / 90) * TAU * turns, j = 1 + (r() - 0.5) * 0.03 + (k / 90) * 0.08; P.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]); } return P; }
// stroke a polyline up to fraction t of its length
function drawPoly(ctx, pts, t, closed = false) {
	if (t <= 0 || pts.length < 2) return;
	const P = closed ? [...pts, pts[0]] : pts; let L = 0;
	for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
	const target = L * clamp(t); let acc = 0;
	ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
	for (let i = 1; i < P.length; i++) {
		const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
		if (acc + d >= target) { const f = (target - acc) / (d || 1); ctx.lineTo(lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)); break; }
		ctx.lineTo(P[i][0], P[i][1]); acc += d;
	}
	ctx.stroke();
}
function along(P, f) { // point + heading at fraction f along polyline
	let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); L += d; }
	let tgt = L * clamp(f); for (let i = 1; i < P.length; i++) { if (tgt <= seg[i - 1] || i === P.length - 1) { const k = clamp(tgt / (seg[i - 1] || 1)); return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k), Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0])]; } tgt -= seg[i - 1]; }
	return [...P[0], 0];
}

/* ---------- marks ---------- */
// dry-brush stroke (many bristles) along a bezier — or any point path via brushPath
function brush(ctx, pts, width, color, prog, seed, alpha = 0.92, thick = 1) { brushPath(ctx, bezPath(pts, 70), width, color, prog, seed, alpha, thick); }
function brushPath(ctx, path, width, color, prog, seed, alpha = 0.92, thick = 1) {
	if (prog <= 0) return;
	const N = path.length - 1, bristles = Math.round(width / (2.2 * thick)) + 8;
	ctx.save(); ctx.globalCompositeOperation = ctx.__mode || "multiply"; ctx.strokeStyle = color; ctx.lineCap = "round";
	for (let b = 0; b < bristles; b++) {
		// every bristle has its own seeded stream → stable while the stroke grows (no jitter)
		const r = rng(seed * 7919 + b * 104729 + 1), off = (r() - 0.5) * width, lw = (1 + r() * 3.2) * thick, dry = r();
		const k0 = Math.floor(N * r() * 0.04), end = Math.min(N, Math.floor(N * prog * (0.95 + r() * 0.05)));
		ctx.globalAlpha = alpha * (0.6 + r() * 0.4); ctx.lineWidth = lw; ctx.beginPath(); let on = false;
		for (let k = k0; k < end; k++) {
			const [x, y] = path[k], [x2, y2] = path[k + 1], ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
			const taper = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * (k / N))), 0.45); // narrow at both ends, no drippy tail
			if (dry > 0.75 && r() < (k / N) * 0.5 * Math.abs(off / width) * 3) { on = false; continue; }
			const px = x + Math.cos(ang) * off * taper, py = y + Math.sin(ang) * off * taper;
			on ? ctx.lineTo(px, py) : ctx.moveTo(px, py); on = true;
		}
		ctx.stroke();
	}
	ctx.restore();
}
// paint a (static) layer once, then reveal it with one quick eased swipe from → to
const _layers2 = {};
function paintReveal(ctx, w, h, key, draw, t, from, to) {
	if (t <= 0) return;
	const dpr = ctx.getTransform().a, k = key + "|" + w + "x" + h + "@" + dpr;
	if (!_layers2[k]) { const c = document.createElement("canvas"); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(g); _layers2[k] = c; }
	ctx.save();
	if (t < 1) {
		const e = 1 - Math.pow(1 - t, 3), dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy, py = ux, B = 5000;
		const cx = from[0] + ux * e * len, cy = from[1] + uy * e * len;
		ctx.beginPath(); ctx.moveTo(cx + px * B, cy + py * B); ctx.lineTo(cx - px * B, cy - py * B); ctx.lineTo(cx - px * B - ux * B, cy - py * B - uy * B); ctx.lineTo(cx + px * B - ux * B, cy + py * B - uy * B); ctx.closePath(); ctx.clip();
	}
	ctx.globalCompositeOperation = ctx.__mode || "multiply"; ctx.drawImage(_layers2[k], 0, 0, w, h); ctx.restore();
}
// vertical red slash — the trash polka signature stripe
function slash(ctx, x, y0, y1, width, t, seed, color = RED, lean = 0.08) {
	brush(ctx, [[x, y0], [x + width * lean * 3, lerp(y0, y1, 0.33)], [x - width * lean * 2, lerp(y0, y1, 0.66)], [x + width * lean, y1]], width, color, t, seed, 0.95, 3);
}
// ensō-like circular brush ring
function enso(ctx, cx, cy, R, width, t, seed, color = RED, start = -2.2, sweep = 5.4) {
	const P = Array.from({ length: 81 }, (_, k) => { const a = start + (k / 80) * sweep, rr = R * (1 + 0.03 * Math.sin(k * 0.3 + seed)); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; });
	brushPath(ctx, P, width, color, t, seed, 0.93, 1.8);
}
// halftone dot gradient patch: dots shrink along the patch
function dotGradient(ctx, x, y, w, h, rot, gap, maxR, t, color = INK, seed = 3) {
	if (t <= 0) return; const r = rng(seed);
	ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = color; ctx.beginPath();
	for (let j = 0, row = 0; j <= h; j += gap, row++) for (let i = row % 2 ? gap / 2 : 0; i <= w; i += gap) {
		if (i / w > t * 1.2) continue;
		const k = i / w, edge = 1 - Math.abs(j / h - 0.5) * 2 * (0.4 + r() * 0.5), rr = maxR * Math.pow(1 - k, 1.1) * clamp(edge * 1.6);
		if (rr < 0.5) continue; ctx.moveTo(i + rr, j); ctx.arc(i, j, rr, 0, TAU);
	}
	ctx.fill(); ctx.restore();
}
// directional ink splash: blot + streaks + droplets
function inkSplash(ctx, x, y, R, t, seed, color = INK, dir = 0, spread = 1.4) {
	if (t <= 0) return; const r = rng(seed), s = smooth(t, 0, 1);
	splatter(ctx, x, y, R * 0.7, color, t, seed);
	ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = color; ctx.globalAlpha = 0.9;
	for (let k = 0; k < 16; k++) {
		const a = dir + (r() - 0.5) * spread, L = R * (0.8 + r() * 2.2) * s, wdt = 1 + r() * R * 0.12, ca = Math.cos(a), sa = Math.sin(a);
		ctx.beginPath(); ctx.moveTo(x - sa * wdt, y + ca * wdt); ctx.lineTo(x + ca * L, y + sa * L); ctx.lineTo(x + sa * wdt, y - ca * wdt); ctx.fill();
		ctx.beginPath(); ctx.arc(x + ca * (L + 4 + r() * 8), y + sa * (L + 4 + r() * 8), 1 + r() * 3, 0, TAU); ctx.fill();
	}
	ctx.restore();
}
// constellation: thin edges between nodes, dots at nodes
function nodes(ctx, pts, edges, t, color = INK, lw = 0.8) {
	if (t <= 0) return;
	edges.forEach(([a, b], i) => line(ctx, pts[a][0], pts[a][1], pts[b][0], pts[b][1], smooth(t, (i / edges.length) * 0.5, (i / edges.length) * 0.5 + 0.5), color, lw));
	ctx.save(); ctx.fillStyle = color; pts.forEach(([x, y], i) => { const k = smooth(t, (i / pts.length) * 0.6, (i / pts.length) * 0.6 + 0.3); if (k <= 0) return; ctx.beginPath(); ctx.arc(x, y, 2.6 * k, 0, TAU); ctx.fill(); }); ctx.restore();
}
function plane(ctx, x, y, ang, s, color = INK) {
	ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = color; ctx.beginPath();
	ctx.ellipse(0, 0, s, s * 0.13, 0, 0, TAU); ctx.fill();
	ctx.beginPath(); ctx.moveTo(s * 0.25, 0); ctx.lineTo(-s * 0.15, -s * 0.95); ctx.lineTo(-s * 0.32, -s * 0.95); ctx.lineTo(-s * 0.12, 0); ctx.lineTo(-s * 0.32, s * 0.95); ctx.lineTo(-s * 0.15, s * 0.95); ctx.fill();
	ctx.beginPath(); ctx.moveTo(-s * 0.72, 0); ctx.lineTo(-s * 0.9, -s * 0.36); ctx.lineTo(-s * 1.0, -s * 0.36); ctx.lineTo(-s * 0.95, 0); ctx.lineTo(-s * 1.0, s * 0.36); ctx.lineTo(-s * 0.9, s * 0.36); ctx.fill();
	ctx.restore();
}
// paper chip with red tape title and typewriter lines
function chip(ctx, x, y, title, lines, t, { w = 300, size = 12, tapeColor = RED, rot = -0.015 } = {}) {
	if (t <= 0) return;
	const lh = size * 1.5, h = 30 + lines.length * lh;
	ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= smooth(t, 0, 0.35);
	ctx.fillStyle = INK; ctx.fillRect(4, 5, w, h); ctx.fillStyle = "#f7f2e8"; ctx.fillRect(0, 0, w, h); ctx.restore();
	tape(ctx, x + 14, y + 4, title, rot - 0.02, t, tapeColor, PAPER, 12);
	typeBlock(ctx, x + 14, y + 34 + size * 0.2, lines, smooth(t, 0.15, 1), size, INK, 1.5);
}

// big grainy charcoal / graphite stroke
function charcoal(ctx, pts, width, t, seed, color = INK, passes = 7) {
	if (t <= 0) return;
	const r = rng(seed), path = bezPath(pts, 90);
	ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.lineCap = "round"; ctx.lineJoin = "round";
	for (let k = 0; k < passes; k++) {
		const off = (r() - 0.5) * width * 0.55, ph = r() * 10;
		ctx.strokeStyle = tooth(ctx, color, k); ctx.lineWidth = width * (0.3 + r() * 0.55);
		drawPoly(ctx, path.map(([x, y], i) => [x + Math.cos(i * 0.05 + ph) * off * 0.4, y + off + Math.sin(i * 0.09 + ph) * 2]), t * (0.88 + r() * 0.12));
	}
	ctx.restore();
}
// sketchy pencil: several jittered passes with overshooting ends
function pencil(ctx, pts, t, seed, color = INK, lw = 1.1, passes = 3, closed = false) {
	if (t <= 0) return;
	const r = rng(seed); ctx.save(); ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
	for (let k = 0; k < passes; k++) {
		ctx.lineWidth = lw * (0.6 + r() * 0.7); ctx.globalAlpha = 0.5 + r() * 0.4;
		const P = (closed ? [...pts, pts[0]] : pts).map(([x, y]) => [x + (r() - 0.5) * 2.4, y + (r() - 0.5) * 2.4]);
		const n = P.length, o = 4 + r() * 7, [a, b] = P, [c, d] = [P[n - 2], P[n - 1]];
		const la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ld = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1;
		P.unshift([a[0] - ((b[0] - a[0]) / la) * o, a[1] - ((b[1] - a[1]) / la) * o]); P.push([d[0] + ((d[0] - c[0]) / ld) * o, d[1] + ((d[1] - c[1]) / ld) * o]);
		drawPoly(ctx, P, t);
	}
	ctx.restore();
}
// coiled scribble shading
function scribble(ctx, cx, cy, rw, rh, t, seed, color = INK, lw = 1.3, loops = 30) {
	if (t <= 0) return;
	const r = rng(seed), N = loops * 14, P = []; let a = r() * TAU;
	for (let i = 0; i < N; i++) { const k = i / N; a += 0.46 + r() * 0.08; const rr = rh * (0.55 + 0.45 * Math.sin(i * 0.05 + seed)); P.push([cx - rw + 2 * rw * k + Math.cos(a) * rr * 0.9, cy + Math.sin(k * 9 + seed) * rh * 0.25 + Math.sin(a) * rr]); }
	ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.globalAlpha = 0.85; drawPoly(ctx, P, t); ctx.restore();
}
// parallel stripes clipped to an arbitrary path
function hatch(ctx, clip, angle, gap, t, color = INK, lw = 1.5, bounds) {
	if (t <= 0) return;
	const [x, y, w, h] = bounds, R = Math.hypot(w, h) / 2, n = Math.ceil((2 * R) / gap), show = Math.ceil(n * clamp(t));
	ctx.save(); ctx.beginPath(); clip(ctx); ctx.clip(); ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = color; ctx.lineWidth = lw;
	ctx.translate(x + w / 2, y + h / 2); ctx.rotate(angle); ctx.beginPath();
	for (let i = 0; i < show; i++) { const yy = -R + i * gap + gap / 2; ctx.moveTo(-R, yy); ctx.lineTo(R, yy); }
	ctx.stroke(); ctx.restore();
}
function dotField(ctx, x, y, w, h, gap, rad, t, color = INK, fall) {
	if (t <= 0) return;
	ctx.save(); ctx.fillStyle = color; ctx.beginPath();
	for (let yy = 0; yy <= h; yy += gap) for (let xx = 0; xx <= w; xx += gap) {
		if ((xx / w + yy / h) / 2 > t) continue;
		const rr = rad * (fall ? fall(xx / w, yy / h) : 1); if (rr < 0.3) continue;
		ctx.moveTo(x + xx + rr, y + yy); ctx.arc(x + xx, y + yy, rr, 0, TAU);
	}
	ctx.fill(); ctx.restore();
}
function splatter(ctx, x, y, R, color, t, seed) {
	if (t <= 0) return;
	const r = rng(seed), s = Math.min(1, t * 1.4);
	ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = color; ctx.globalAlpha = 0.9;
	ctx.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.25) { const rr = R * 0.5 * s * (0.75 + r() * 0.5); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill();
	for (let k = 0; k < 40; k++) { const a = r() * TAU, d = R * (0.5 + r() * 1.6) * s, rr = (1 + r() * R * 0.09) * (1 - d / (R * 2.4)); if (rr <= 0) continue; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr, 0, TAU); ctx.fill(); }
	ctx.restore();
}

/* ---------- geometry ---------- */
function line(ctx, x1, y1, x2, y2, t, color = INK, lw = 1.2, dash) { if (t <= 0) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(lerp(x1, x2, t), lerp(y1, y2, t)); ctx.stroke(); ctx.restore(); }
function dashed(ctx, pts, t, color = INK, lw = 2, dash = [8, 6]) { if (t <= 0) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.setLineDash(dash); drawPoly(ctx, pts, t); ctx.restore(); }
function ring(ctx, x, y, r, t, color = INK, lw = 1.2, start = -Math.PI / 2) { if (t <= 0) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, start, start + TAU * clamp(t)); ctx.stroke(); ctx.restore(); }
function disc(ctx, x, y, r, t, color = RED) { if (t <= 0) return; ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = color; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.arc(x, y, r * (0.6 + 0.4 * smooth(t, 0, 1)), 0, TAU); ctx.fill(); ctx.restore(); }
function shape(ctx, pts, t, { fill, stroke = INK, lw = 1.5, closed = true } = {}) {
	if (t <= 0) return; ctx.save();
	if (fill) { const ga = ctx.globalAlpha; ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = ga * 0.93 * smooth(t, 0, 1); ctx.fillStyle = fill; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.fill(); ctx.globalAlpha = ga; ctx.globalCompositeOperation = "source-over"; }
	if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "miter"; drawPoly(ctx, pts, t, closed); }
	ctx.restore();
}
function cross(ctx, x, y, s, t, color = RED, lw = 5) { if (t <= 0) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round"; const a = smooth(t, 0, 0.5), b = smooth(t, 0.5, 1); ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x - s + 2 * s * a, y - s + 2 * s * a); if (b) { ctx.moveTo(x + s, y - s); ctx.lineTo(x + s - 2 * s * b, y - s + 2 * s * b); } ctx.stroke(); ctx.restore(); }
// flower of life
function flower(ctx, cx, cy, r, t, color = INK, lw = 1) {
	if (t <= 0) return;
	const cs = [[0, 0]]; for (let i = 0; i < 6; i++) cs.push([Math.cos((i * TAU) / 6) * r, Math.sin((i * TAU) / 6) * r]);
	for (let i = 0; i < 6; i++) { cs.push([Math.cos((i * TAU) / 6) * r * 2, Math.sin((i * TAU) / 6) * r * 2]); cs.push([Math.cos((i * TAU) / 6 + TAU / 12) * r * Math.sqrt(3), Math.sin((i * TAU) / 6 + TAU / 12) * r * Math.sqrt(3)]); }
	ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * 3, 0, TAU); ctx.clip();
	cs.forEach(([x, y], i) => ring(ctx, cx + x, cy + y, r, clamp(t * 1.7 - (i / cs.length) * 0.7), color, lw, (i * 0.7) % TAU));
	ctx.restore(); ring(ctx, cx, cy, r * 3, smooth(t, 0.4, 1), color, lw * 1.6); ring(ctx, cx, cy, r * 3 + 5, smooth(t, 0.5, 1), color, lw * 0.7);
}
// concentric target with tick ring
function target(ctx, cx, cy, r, n, t, color = INK, lw = 1) {
	if (t <= 0) return;
	for (let i = 1; i <= n; i++) ring(ctx, cx, cy, (r * i) / n, smooth(t, ((i - 1) / n) * 0.5, 0.5 + (i / n) * 0.5), color, lw);
	const tk = smooth(t, 0.4, 1); ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
	for (let k = 0; k < 72 * tk; k++) { const a = (k / 72) * TAU, l = k % 6 ? r * 0.08 : r * 0.2; ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * (r + l), cy + Math.sin(a) * (r + l)); }
	ctx.stroke(); ctx.restore();
}
function chevrons(ctx, x, y, s, n, t, color = INK, rot = 0, lw = 5) {
	if (t <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "miter";
	for (let i = 0; i < n; i++) { const a = smooth(t, (i / n) * 0.7, (i / n) * 0.7 + 0.3); if (a <= 0) continue; ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(-s, i * s * 0.75); ctx.lineTo(0, i * s * 0.75 + s * 0.6); ctx.lineTo(s, i * s * 0.75); ctx.stroke(); }
	ctx.restore();
}
function arrow(ctx, x1, y1, x2, y2, t, color = INK, lw = 2.5, bend = 0.25) {
	if (t <= 0) return;
	const c = [(x1 + x2) / 2 + (y2 - y1) * bend, (y1 + y2) / 2 - (x2 - x1) * bend], P = quadPath([x1, y1], c, [x2, y2]);
	ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; drawPoly(ctx, P, t);
	if (t > 0.97) { const a = Math.atan2(y2 - c[1], x2 - c[0]); ctx.beginPath(); ctx.moveTo(x2 - Math.cos(a - 0.5) * 15, y2 - Math.sin(a - 0.5) * 15); ctx.lineTo(x2, y2); ctx.lineTo(x2 - Math.cos(a + 0.5) * 15, y2 - Math.sin(a + 0.5) * 15); ctx.stroke(); }
	ctx.restore();
}
// clock face, clockmaker "IIII"
function clock(ctx, cx, cy, r, hours, t, color = INK, hand = RED) {
	if (t <= 0) return;
	ring(ctx, cx, cy, r, smooth(t, 0, 0.4), color, 3.5); ring(ctx, cx, cy, r * 0.93, smooth(t, 0.1, 0.5), color, 1);
	const num = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"], a1 = smooth(t, 0.25, 0.75);
	ctx.save(); ctx.fillStyle = ctx.strokeStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${r * 0.15}px "Special Elite"`;
	for (let i = 0; i < 60 && i / 60 <= a1; i++) {
		const a = (i / 60) * TAU - Math.PI / 2, l = i % 5 ? r * 0.035 : r * 0.08; ctx.lineWidth = i % 5 ? 1 : 2.5;
		ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); ctx.lineTo(cx + Math.cos(a) * (r * 0.9 - l), cy + Math.sin(a) * (r * 0.9 - l)); ctx.stroke();
		if (i % 5 === 0) ctx.fillText(num[i / 5], cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7);
	}
	const hA = smooth(t, 0.5, 1);
	if (hA > 0) {
		ctx.globalAlpha = hA; ctx.lineCap = "round";
		const ha = ((((hours % 12) + 12) % 12) / 12) * TAU - Math.PI / 2, ma = (((hours % 1) + 1) % 1) * TAU - Math.PI / 2;
		ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * r * 0.48, cy + Math.sin(ha) * r * 0.48); ctx.stroke();
		ctx.strokeStyle = hand; ctx.lineWidth = r * 0.025; ctx.beginPath(); ctx.moveTo(cx - Math.cos(ma) * r * 0.14, cy - Math.sin(ma) * r * 0.14); ctx.lineTo(cx + Math.cos(ma) * r * 0.8, cy + Math.sin(ma) * r * 0.8); ctx.stroke();
		ctx.beginPath(); ctx.arc(cx, cy, r * 0.045, 0, TAU); ctx.fill();
	}
	ctx.restore();
}
function compass(ctx, cx, cy, r, t, rot = 0, color = INK, accent = RED) {
	if (t <= 0) return;
	ring(ctx, cx, cy, r, smooth(t, 0, 0.4), color, 1.6); ring(ctx, cx, cy, r * 0.86, smooth(t, 0.1, 0.5), color, 1);
	const a = smooth(t, 0.3, 1); ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath();
	for (let i = 0; i < 72 * a; i++) { const an = (i / 72) * TAU, l = i % 9 ? r * 0.05 : r * 0.12; ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r); ctx.lineTo(Math.cos(an) * (r - l), Math.sin(an) * (r - l)); }
	ctx.stroke();
	for (let i = 0; i < 8; i++) {
		const an = (i / 8) * TAU - Math.PI / 2, L = (i % 2 ? r * 0.5 : r * 0.84) * a, wd = i % 2 ? r * 0.08 : r * 0.13, lx = Math.cos(an), ly = Math.sin(an);
		ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lx * L, ly * L); ctx.lineTo(-ly * wd, lx * wd); ctx.closePath(); ctx.fillStyle = i === 0 ? accent : color; ctx.fill();
		ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lx * L, ly * L); ctx.lineTo(ly * wd, -lx * wd); ctx.closePath(); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
	}
	if (a > 0.9) { ctx.fillStyle = color; ctx.font = `${r * 0.24}px Anton`; ctx.textAlign = "center"; ctx.fillText("N", 0, -r * 1.08); }
	ctx.restore();
}
// topographic contour lines (golf green, terrain)
function contours(ctx, cx, cy, r, n, t, seed, color = INK, lw = 1) {
	if (t <= 0) return;
	const q = rng(seed), ph = [q() * TAU, q() * TAU, q() * TAU];
	for (let i = 0; i < n; i++) {
		const rr = r * (1 - i / n) + r * 0.04, pts = [];
		for (let s = 0; s < 96; s++) { const a = (s / 96) * TAU, d = rr * (1 + 0.18 * Math.sin(a * 2 + ph[0] + i * 0.3) + 0.1 * Math.sin(a * 3 + ph[1] - i * 0.25) + 0.05 * Math.sin(a * 5 + ph[2])); pts.push([cx + i * r * 0.025 + Math.cos(a) * d * 1.35, cy - i * r * 0.015 + Math.sin(a) * d * 0.8]); }
		ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = i % 4 === 0 ? lw * 2 : lw; drawPoly(ctx, pts, smooth(t, (i / n) * 0.6, (i / n) * 0.6 + 0.4), true); ctx.restore();
	}
}
function lotus(ctx, cx, by, s, t, seed, color = INK) {
	if (t <= 0) return;
	const petals = [[-1.3, 0.34, 0.12], [1.3, 0.34, 0.12], [-0.9, 0.46, 0.14], [0.9, 0.46, 0.14], [-0.42, 0.56, 0.15], [0.42, 0.56, 0.15], [0, 0.64, 0.16]];
	petals.forEach(([a, l, wd], i) => {
		const P = [];
		for (let k = 0; k <= 20; k++) { const v = k / 20; P.push([-wd * s * Math.sin(Math.PI * Math.pow(v, 0.8)), -l * s * v]); }
		for (let k = 20; k >= 0; k--) { const v = k / 20; P.push([wd * s * Math.sin(Math.PI * Math.pow(v, 0.8)), -l * s * v]); }
		const R = P.map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), by + x * Math.sin(a) + y * Math.cos(a)]);
		pencil(ctx, R, smooth(t, i * 0.07, i * 0.07 + 0.5), seed + i, color, 1.3, 2);
	});
	for (let k = 0; k < 3; k++) { const y = by + 10 + k * 9, P = []; for (let x = -s * 0.7 + k * 12; x <= s * 0.7 - k * 12; x += 6) P.push([cx + x, y + Math.sin(x * 0.08 + k) * 2]); pencil(ctx, P, smooth(t, 0.5 + k * 0.1, 0.8 + k * 0.1), seed + 20 + k, color, 1.1, 2); }
}
function gull(ctx, x, y, s, flap, color = INK) {
	const f = Math.sin(flap) * 0.55; ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.beginPath();
	ctx.moveTo(-s, f * s); ctx.quadraticCurveTo(-s * 0.5, -s * 0.55 + f * s * 0.5, 0, 0); ctx.quadraticCurveTo(s * 0.5, -s * 0.55 + f * s * 0.5, s, f * s);
	ctx.quadraticCurveTo(s * 0.5, -s * 0.28 + f * s * 0.5, 0, s * 0.14); ctx.quadraticCurveTo(-s * 0.5, -s * 0.28 + f * s * 0.5, -s, f * s); ctx.fill(); ctx.restore();
}
function barcode(ctx, x, y, w, h, t, seed, color = INK, label) {
	if (t <= 0) return; const r = rng(seed); ctx.save(); ctx.fillStyle = color; let xx = 0; const end = w * clamp(t);
	while (xx < end) { const bw = 1 + Math.floor(r() * 4); if (r() > 0.35) ctx.fillRect(x + xx, y, bw, h); xx += bw + 1 + Math.floor(r() * 2); }
	if (label && t > 0.9) { ctx.font = `${Math.max(11, h * 0.24)}px "Special Elite"`; ctx.fillText(label, x, y + h + Math.max(13, h * 0.3)); }
	ctx.restore();
}
// torn newspaper clipping
function clipping(ctx, x, y, w, h, t, seed, rot, head) {
	if (t <= 0) return; const r = rng(seed);
	ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = smooth(t, 0, 0.3);
	ctx.fillStyle = "#e2d9c8"; ctx.beginPath(); ctx.moveTo(0, 0);
	for (let k = 0; k <= 12; k++) ctx.lineTo((w * k) / 12, (r() - 0.5) * 5); for (let k = 0; k <= 10; k++) ctx.lineTo(w + (r() - 0.5) * 6, (h * k) / 10);
	for (let k = 12; k >= 0; k--) ctx.lineTo((w * k) / 12, h + (r() - 0.5) * 7); ctx.closePath(); ctx.fill();
	ctx.globalAlpha = 1; ctx.fillStyle = INK; const hs = w * 0.13; ctx.font = `${hs}px Anton`;
	head.forEach((s, i) => ctx.fillText(s, w * 0.07, hs * 1.25 + i * hs * 1.02));
	const top = hs * 1.25 + head.length * hs * 1.02 - hs * 0.4, cw = (w * 0.86 - 8) / 2, show = smooth(t, 0.2, 1); ctx.fillStyle = "rgba(20,18,16,.5)";
	for (let c = 0; c < 2; c++) for (let ly = top; ly < h - 8; ly += 6.5) { if ((ly - top) / (h - top) > show) break; ctx.fillRect(w * 0.07 + c * (cw + 8), ly, cw * (r() < 0.12 ? 0.45 : 0.8 + r() * 0.2), 2.3); }
	ctx.restore();
}

/* ---------- type ---------- */
function tape(ctx, x, y, text, rot, t, bg = RED, fg = PAPER, size = 15) {
	if (t <= 0) return;
	ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= smooth(t, 0, 0.4);
	ctx.font = `${size}px "Special Elite"`; const tw = ctx.measureText(text).width * smooth(t, 0, 1), pad = 12;
	ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-pad, -size); for (let k = 0; k <= 6; k++) ctx.lineTo(-pad + ((tw + pad * 2) * k) / 6, -size - 2 + (k % 2) * 3); ctx.lineTo(tw + pad, size * 0.6); for (let k = 6; k >= 0; k--) ctx.lineTo(-pad + ((tw + pad * 2) * k) / 6, size * 0.6 + (k % 2) * 3); ctx.fill();
	ctx.beginPath(); ctx.rect(-pad, -size * 2, tw + pad * 2, size * 4); ctx.clip(); ctx.fillStyle = fg; ctx.fillText(text, 0, 0);
	ctx.restore();
}
function marker(ctx, x, y, text, rot, t, color = INK, size = 26) {
	if (t <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px "Permanent Marker"`; ctx.fillStyle = color; ctx.fillText(text.slice(0, Math.ceil(text.length * smooth(t, 0, 1))), 0, 0); ctx.restore();
}
function bigType(ctx, x, y, text, size, color, t, rot = 0, outline = false) {
	if (t <= 0) return;
	ctx.save(); ctx.translate(x, y + (1 - smooth(t, 0, 1)) * 40); ctx.rotate(rot); ctx.globalAlpha = smooth(t, 0, 0.6); ctx.font = `${size}px Anton`;
	if (outline) { ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, size * 0.014); ctx.lineJoin = "round"; ctx.strokeText(text, 0, 0); } else { ctx.fillStyle = color; ctx.fillText(text, 0, 0); }
	ctx.restore();
}
function typeBlock(ctx, x, y, lines, t, size = 14, color = INK, lh = 1.55) {
	if (t <= 0) return; let n = Math.floor(lines.join("").length * clamp(t));
	ctx.save(); ctx.font = `${size}px "Special Elite"`;
	lines.forEach((s, i) => { if (n <= 0) return; ctx.fillStyle = s.startsWith(">") ? RED : color; ctx.fillText(s.slice(0, n) + (n < s.length ? "▌" : ""), x, y + i * size * lh); n -= s.length; });
	ctx.restore();
}

/* ---------- halftone screens ---------- */
// sample(x,y) → darkness 0..1 on a W×H grid; mode "dots" or "lines"
function screen(ctx, mode, sample, W, H, X, Y, scale, cell, reveal, color = INK, dir = [0.55, 0.45]) {
	if (reveal <= 0) return;
	ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = color; ctx.beginPath();
	if (mode === "dots") {
		for (let gy = cell / 2; gy < H; gy += cell) for (let gx = Math.round(gy / cell) % 2 ? cell : cell / 2; gx < W; gx += cell) {
			if ((gx / W) * dir[0] + (gy / H) * dir[1] > reveal * 1.15) continue;
			const rr = cell * 0.62 * sample(gx, gy) * scale; if (rr < 0.35) continue;
			const x = X + gx * scale, y = Y + gy * scale; ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, TAU);
		}
	} else {
		const step = Math.max(1, cell / 2.5);
		for (let gy = cell / 2; gy < H; gy += cell) for (let gx = 0; gx < W; gx += step) {
			if ((gx / W) * dir[0] + (gy / H) * dir[1] > reveal * 1.15) continue;
			const th = cell * 0.9 * sample(gx, gy) * scale; if (th < 0.3) continue;
			ctx.rect(X + gx * scale, Y + gy * scale - th / 2, step * scale + 0.4, th);
		}
	}
	ctx.fill(); ctx.restore();
}
const masks = {};
function mask(name, W, H, draw) {
	const key = name + W + "x" + H; if (masks[key]) return masks[key];
	const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = g.strokeStyle = "#000"; g.lineCap = "round"; draw(g, W, H);
	return (masks[key] = { W, H, d: g.getImageData(0, 0, W, H).data });
}
function halftone(ctx, m, X, Y, scale, cell, reveal, color = INK, shadeFn, mode = "dots") {
	screen(ctx, mode, (x, y) => (m.d[(Math.floor(y) * m.W + Math.floor(x)) * 4 + 3] > 40 ? clamp(shadeFn ? shadeFn(x / m.W, y / m.H) : 0.35 + 0.6 * (y / m.H)) : 0), m.W, m.H, X, Y, scale, cell, reveal, color);
}
const SH = {
	hotel: (g, W, H) => { g.fillRect(W * 0.3, H * 0.05, W * 0.4, H * 0.95); g.fillRect(W * 0.1, H * 0.45, W * 0.22, H * 0.55); g.fillRect(W * 0.68, H * 0.3, W * 0.24, H * 0.7); g.globalCompositeOperation = "destination-out"; for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) if ((r * 7 + c * 3) % 5) g.fillRect(W * 0.34 + c * W * 0.09, H * 0.09 + r * H * 0.052, W * 0.05, H * 0.028); for (let r = 0; r < 9; r++) { g.fillRect(W * 0.14, H * 0.5 + r * H * 0.052, W * 0.14, H * 0.02); g.fillRect(W * 0.72, H * 0.35 + r * H * 0.06, W * 0.16, H * 0.022); } g.globalCompositeOperation = "source-over"; },
	palm: (g, W, H) => { g.lineWidth = W * 0.05; g.beginPath(); g.moveTo(W * 0.5, H); g.quadraticCurveTo(W * 0.62, H * 0.5, W * 0.52, H * 0.25); g.stroke(); g.lineWidth = W * 0.045; for (let f = 0; f < 9; f++) { const a = (f / 9) * TAU; g.beginPath(); g.moveTo(W * 0.52, H * 0.25); g.quadraticCurveTo(W * 0.52 + Math.cos(a) * W * 0.25, H * 0.1, W * 0.52 + Math.cos(a) * W * 0.46, H * 0.3 + Math.abs(Math.sin(a)) * H * 0.2); g.stroke(); } },
	flag: (g, W, H) => { g.beginPath(); g.ellipse(W * 0.5, H * 0.88, W * 0.48, H * 0.1, 0, 0, TAU); g.fill(); g.fillRect(W * 0.48, H * 0.1, W * 0.035, H * 0.78); },
	ship: (g, W, H) => { g.beginPath(); g.moveTo(0, H * 0.55); g.lineTo(W * 0.86, H * 0.55); g.lineTo(W, H * 0.42); g.lineTo(W * 0.94, H * 0.8); g.quadraticCurveTo(W * 0.5, H * 0.92, W * 0.05, H * 0.85); g.closePath(); g.fill(); g.fillRect(W * 0.3, H * 0.33, W * 0.36, H * 0.23); g.fillRect(W * 0.37, H * 0.18, W * 0.22, H * 0.16); g.fillRect(W * 0.47, 0, W * 0.015, H * 0.2); g.fillRect(W * 0.42, H * 0.05, W * 0.11, H * 0.015); g.globalCompositeOperation = "destination-out"; for (let k = 0; k < 6; k++) g.fillRect(W * 0.39 + k * W * 0.032, H * 0.22, W * 0.02, H * 0.05); g.fillRect(W * 0.08, H * 0.62, W * 0.8, H * 0.025); g.globalCompositeOperation = "source-over"; },
	lighthouse: (g, W, H) => { g.beginPath(); g.moveTo(W * 0.3, H); g.lineTo(W * 0.7, H); g.lineTo(W * 0.6, H * 0.2); g.lineTo(W * 0.4, H * 0.2); g.fill(); g.fillRect(W * 0.34, H * 0.1, W * 0.32, H * 0.1); g.beginPath(); g.moveTo(W * 0.32, H * 0.1); g.lineTo(W * 0.5, 0); g.lineTo(W * 0.68, H * 0.1); g.fill(); g.beginPath(); g.ellipse(W * 0.5, H, W * 0.5, H * 0.06, 0, 0, TAU); g.fill(); },
	key: (g, W, H) => { g.lineWidth = W * 0.09; g.beginPath(); g.arc(W * 0.5, H * 0.17, W * 0.2, 0, TAU); g.stroke(); g.fillRect(W * 0.44, H * 0.28, W * 0.12, H * 0.66); g.fillRect(W * 0.56, H * 0.74, W * 0.18, H * 0.06); g.fillRect(W * 0.56, H * 0.86, W * 0.13, H * 0.06); },
	anchor: (g, W, H) => { g.lineWidth = W * 0.06; g.beginPath(); g.arc(W * 0.5, H * 0.08, W * 0.07, 0, TAU); g.stroke(); g.fillRect(W * 0.47, H * 0.14, W * 0.06, H * 0.74); g.fillRect(W * 0.26, H * 0.24, W * 0.48, H * 0.045); g.lineWidth = W * 0.07; g.beginPath(); g.arc(W * 0.5, H * 0.55, W * 0.36, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); for (const s of [1, -1]) { const ex = W * 0.5 + s * Math.cos(0.12 * Math.PI) * W * 0.36, ey = H * 0.55 + Math.sin(0.12 * Math.PI) * W * 0.36; g.beginPath(); g.moveTo(ex + s * W * 0.02, ey - W * 0.16); g.lineTo(ex - s * W * 0.08, ey + W * 0.03); g.lineTo(ex + s * W * 0.09, ey + W * 0.02); g.fill(); } },
};

/* ---------- portrait (avatar3.jpeg) ---------- */
const portrait = { img: new Image(), data: null, ok: false, N: 320 };
portrait.img.onload = () => {
	try { const c = document.createElement("canvas"); c.width = c.height = portrait.N; const g = c.getContext("2d"); g.drawImage(portrait.img, 0, 0, portrait.N, portrait.N); portrait.data = g.getImageData(0, 0, portrait.N, portrait.N).data; portrait.ok = true; }
	catch (e) { portrait.ok = "fallback"; } // file:// taints the canvas — use the filter fallback
};
portrait.img.src = "avatar3.jpeg";
function portraitScreen(ctx, X, Y, S, reveal, mode = "lines", cell = 4, color = INK) {
	if (!portrait.ok || reveal <= 0) return;
	const N = portrait.N;
	if (portrait.ok === "fallback") {
		ctx.save(); ctx.globalAlpha = smooth(reveal, 0, 1); ctx.beginPath(); ctx.ellipse(X + S * 0.55, Y + S * 0.47, S * 0.42, S * 0.49, 0, 0, TAU); ctx.clip();
		ctx.globalCompositeOperation = "multiply"; ctx.filter = "grayscale(1) contrast(1.7) brightness(1.25)"; ctx.drawImage(portrait.img, X, Y, S, S); ctx.filter = "none";
		ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = PAPER; const g = (S / N) * cell; for (let y = Y; y < Y + S; y += g) ctx.fillRect(X, y, S, g * 0.4);
		ctx.restore(); return;
	}
	const d = portrait.data;
	screen(ctx, mode, (x, y) => {
		const i = (Math.floor(y) * N + Math.floor(x)) * 4, lum = clamp(((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255 - 0.08) / 0.5);
		return Math.pow(1 - lum, 1.7) * clamp(1.5 - Math.hypot((x / N - 0.55) * 1.1, (y / N - 0.45) * 0.9) * 2.9);
	}, N, N, X, Y, S / N, cell, reveal, color, [0.4, 0.6]);
}

/* ---------- dotted maps ---------- */
const GEO = {
	scandi: [[13.36, 55.34], [14.35, 55.55], [14.3, 55.93], [14.86, 56.17], [15.59, 56.16], [16.36, 56.66], [16.64, 57.76], [17.1, 58.67], [17.95, 58.9], [18.9, 59.4], [18.7, 59.76], [18.45, 60.34], [17.15, 60.67], [17.1, 61.73], [17.3, 62.39], [17.93, 62.63], [18.7, 63.29], [20.26, 63.83], [21.2, 64.75], [22.15, 65.58], [24.13, 65.83], [25.4, 65.0], [24.6, 64.6], [23.1, 63.85], [21.6, 63.1], [21.4, 62.3], [21.5, 61.5], [21.3, 60.8], [22.2, 60.4], [22.9, 59.8], [25.0, 60.15], [26.9, 60.45], [28.7, 60.7], [29.5, 61.2], [31.5, 62.9], [30.0, 63.8], [30.5, 64.6], [29.5, 65.5], [30.0, 67.6], [28.7, 68.9], [31.0, 70.3], [28.0, 70.8], [25.8, 71.1], [23.5, 70.7], [20.5, 70.0], [18.0, 69.6], [16.0, 68.9], [15.5, 68.2], [14.4, 67.3], [13.0, 66.6], [12.3, 65.8], [11.0, 64.8], [10.0, 64.0], [8.5, 63.6], [7.7, 63.0], [6.3, 62.6], [5.2, 62.0], [4.9, 61.2], [5.0, 60.4], [5.2, 59.4], [5.6, 58.8], [6.6, 58.1], [7.05, 57.98], [8.0, 58.1], [9.6, 58.9], [10.5, 59.0], [10.7, 59.8], [11.0, 59.2], [11.27, 59.1], [11.2, 59.0], [11.3, 58.4], [11.8, 57.7], [12.0, 57.4], [12.86, 56.67], [12.6, 56.2], [12.9, 55.9], [12.9, 55.4]],
	jutland: [[8.6, 54.9], [9.4, 54.85], [9.6, 55.0], [9.8, 55.5], [10.2, 55.85], [10.9, 56.4], [10.3, 56.9], [10.5, 57.5], [10.6, 57.74], [9.9, 57.6], [8.6, 57.1], [8.2, 56.7], [8.1, 56.0], [8.1, 55.5]],
	zealand: [[11.0, 55.4], [11.2, 55.2], [12.1, 55.0], [12.5, 55.25], [12.6, 55.7], [12.3, 56.1], [11.8, 55.95], [11.4, 55.8], [11.0, 55.7]],
	funen: [[9.7, 55.5], [10.4, 55.6], [10.8, 55.3], [10.6, 55.05], [10.0, 55.1]],
	gotland: [[18.1, 57.3], [18.15, 57.6], [18.3, 57.95], [19.0, 57.9], [18.9, 57.6], [18.7, 57.2], [18.4, 56.9]],
	oland: [[16.4, 56.2], [16.6, 56.4], [17.0, 57.3], [16.9, 57.35], [16.4, 56.6]],
	bornholm: [[14.7, 55.0], [15.1, 55.0], [15.15, 55.15], [14.75, 55.3]],
	saaremaa: [[22.0, 58.0], [23.3, 58.3], [22.6, 58.6], [21.9, 58.5]],
	continent: [[-5, 43], [-1.5, 43.4], [-1.2, 46.2], [-2.5, 47.3], [-4.7, 48.0], [-4.5, 48.7], [-1.6, 48.7], [-1.3, 49.7], [0.2, 49.5], [1.6, 50.2], [2.5, 51.1], [3.6, 51.4], [4.2, 52.0], [4.7, 52.9], [5.6, 53.4], [7.0, 53.6], [8.6, 53.9], [8.9, 54.3], [8.6, 54.9], [9.4, 54.85], [10.0, 54.5], [11.0, 54.0], [12.3, 54.3], [13.5, 54.6], [14.2, 53.9], [15.5, 54.2], [16.8, 54.6], [18.3, 54.8], [18.6, 54.4], [19.6, 54.45], [20.0, 54.95], [21.1, 55.25], [21.0, 56.4], [21.0, 57.0], [21.6, 57.5], [22.6, 57.75], [23.2, 57.1], [24.1, 57.0], [24.4, 57.9], [23.5, 58.6], [23.5, 59.2], [24.8, 59.45], [26.5, 59.6], [28.0, 59.5], [30.3, 59.9], [34, 60], [34, 43]],
	britain: [[-5.7, 50.0], [-4.2, 50.4], [-3.0, 50.7], [-1.0, 50.8], [1.4, 51.1], [1.4, 51.4], [0.8, 51.6], [1.7, 52.6], [1.3, 52.95], [0.3, 53.4], [-0.1, 54.5], [-1.6, 55.6], [-2.0, 56.0], [-3.0, 56.0], [-2.5, 56.4], [-1.8, 57.5], [-3.0, 57.7], [-4.0, 57.6], [-3.0, 58.6], [-5.0, 58.6], [-6.2, 57.5], [-5.6, 56.3], [-6.0, 55.7], [-4.9, 55.0], [-3.0, 54.9], [-3.4, 54.4], [-3.0, 53.4], [-4.6, 53.3], [-4.2, 52.3], [-5.3, 51.7], [-3.1, 51.4], [-4.2, 51.2]],
	ireland: [[-6.0, 52.2], [-6.2, 53.4], [-5.6, 54.6], [-7.3, 55.3], [-8.5, 54.7], [-10.0, 54.2], [-10.2, 53.4], [-9.5, 52.6], [-10.3, 52.0], [-8.5, 51.6]],
};
const _maps = {};
function dotMap(view, x, y, w, h, gap) {
	const key = [view.lon0, view.lon1, view.lat0, view.lat1, x, y, w, h, gap].map(v => Math.round(v)).join(",");
	if (_maps[key]) return _maps[key];
	const k = Math.cos((((view.lat0 + view.lat1) / 2) * Math.PI) / 180), sw = (view.lon1 - view.lon0) * k, sh = view.lat1 - view.lat0, s = Math.min(w / sw, h / sh);
	const ox = x + (w - sw * s) / 2, oy = y + (h - sh * s) / 2, proj = (lon, lat) => [ox + (lon - view.lon0) * k * s, oy + (view.lat1 - lat) * s];
	const c = document.createElement("canvas"); c.width = Math.ceil(x + w); c.height = Math.ceil(y + h); const g = c.getContext("2d"); g.fillStyle = "#000";
	for (const poly of Object.values(GEO)) { g.beginPath(); poly.forEach(([lo, la], i) => { const [px, py] = proj(lo, la); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.fill(); }
	const d = g.getImageData(0, 0, c.width, c.height).data, dots = [];
	for (let row = 0, yy = y + gap / 2; yy < y + h; yy += gap, row++) for (let xx = x + gap / 2 + (row % 2 ? gap / 2 : 0); xx < x + w; xx += gap) dots.push([xx, yy, d[(Math.floor(yy) * c.width + Math.floor(xx)) * 4 + 3] > 100]);
	return (_maps[key] = { proj, dots, gap });
}
function drawDotMap(ctx, m, t, origin, { land = INK, sea = null, r = 0.36 } = {}) {
	if (t <= 0) return;
	const R = t * 1800, [ox, oy] = origin;
	ctx.save(); ctx.fillStyle = land; ctx.beginPath();
	for (const [x, y, l] of m.dots) { if (!l) continue; const dd = Math.hypot(x - ox, y - oy); if (dd > R) continue; const rr = m.gap * r * (0.35 + 0.65 * clamp((R - dd) / 80)); ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, TAU); }
	ctx.fill();
	if (sea) { ctx.fillStyle = sea; ctx.beginPath(); for (const [x, y, l] of m.dots) if (!l && Math.hypot(x - ox, y - oy) < R) ctx.rect(x - 0.7, y - 0.7, 1.4, 1.4); ctx.fill(); }
	ctx.restore();
}
