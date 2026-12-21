/* tp-f4.js — F4 chapters. Each draw*(ctx, w, h, st) where
   st = { step, tChap (s since chapter revealed), tStep (s since step entered), time, mouse:[x,y], variant } */

const lerpP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const polyPath = (g, pts) => { pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
const bbox = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };
function fillPoly(ctx, pts, color, a = 1, mode = "source-over") { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath(); polyPath(ctx, pts); ctx.fill(); ctx.restore(); }
function stencilType(ctx, x, y, text, size, color, t, rot = 0) {
	if (t <= 0) return; ctx.save(); ctx.translate(x, y + (1 - smooth(t, 0, 1)) * 30); ctx.rotate(rot); ctx.globalAlpha = smooth(t, 0, 0.6);
	ctx.font = `700 ${size}px "Stardos Stencil"`; ctx.fillStyle = color; ctx.fillText(text, 0, 0); ctx.restore();
}
function label(ctx, x, y, text, a = 1, color = INK, size = 10) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.font = `${size}px "Special Elite"`; ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore(); }
function crows(ctx, x, y, s, time, a, n = 6, spread = 1) {
	if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
	for (let i = 0; i < n; i++) { const k = i / n; gull(ctx, x + s * k * 9 * spread + Math.sin(time * 0.6 + i) * 5, y - s * k * 5 * spread + Math.cos(time * 0.8 + i * 2) * 4 + (i % 2) * s * 1.6, s * (0.7 + (i % 3) * 0.3), time * 6 + i * 1.7); }
	ctx.restore();
}

/* ======================= HERO + portrait options ======================= */
const PV = ["Realism", "Dots", "Stencil", "Split"];
const _lay = {};
function photoLayer(S, filter) {
	const key = S + "|" + filter; if (_lay[key]) return _lay[key];
	if (!portrait.img.naturalWidth) return null;
	const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); g.filter = filter; g.drawImage(portrait.img, 0, 0, S, S);
	return (_lay[key] = c);
}
// o: stroke weights for the ring / shoulder sweep / top + side strokes, bristle coarseness (thick) and ink density (alpha)
const INK_FULL = { ring: 1, shoulder: 1, top: 1, side: 1, thick: 3, alpha: 1 };
function inkMask(S, seed, o = INK_FULL) { // the portrait "fades into ink": head core + brush shoulders + splatter + scratched edges
	const key = "mask" + S + "|" + seed + (o === INK_FULL ? "" : JSON.stringify(o)); if (_lay[key]) return _lay[key];
	const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d");
	g.fillStyle = "#000"; g.beginPath(); g.ellipse(S * 0.52, S * 0.42, S * 0.21, S * 0.31, -0.05, 0, TAU); g.fill();
	if (o.ring) for (let i = 0; i < 9; i++) { const a0 = -2.6 + i * 0.62, r0 = S * (0.27 + (i % 3) * 0.025), c = [S * 0.53, S * 0.43]; brushPath(g, Array.from({ length: 30 }, (_, k) => { const an = a0 + (k / 29) * 1.1; return [c[0] + Math.cos(an) * r0, c[1] + Math.sin(an) * r0 * 1.3]; }), S * 0.16 * o.ring, "#000", 1, seed + 20 + i, o.alpha, o.thick); }
	if (o.shoulder) brush(g, [[S * 0.05, S * 1.0], [S * 0.3, S * 0.72], [S * 0.68, S * 0.7], [S * 1.0, S * 0.95]], S * 0.34 * o.shoulder, "#000", 1, seed, o.alpha, o.thick);
	if (o.top) brush(g, [[S * 0.24, S * 0.22], [S * 0.38, S * 0.05], [S * 0.68, S * 0.04], [S * 0.84, S * 0.28]], S * 0.13 * o.top, "#000", 1, seed + 1, o.alpha, o.thick);
	if (o.side) brush(g, [[S * 0.74, S * 0.2], [S * 0.88, S * 0.4], [S * 0.85, S * 0.62], [S * 0.94, S * 0.82]], S * 0.12 * o.side, "#000", 1, seed + 6, o.alpha, o.thick);
	splatter(g, S * 0.18, S * 0.5, S * 0.1, "#000", 1, seed + 2); splatter(g, S * 0.88, S * 0.28, S * 0.07, "#000", 1, seed + 3);
	inkSplash(g, S * 0.2, S * 0.86, S * 0.07, 1, seed + 4, "#000", 2.6, 1.4);
	const e = document.createElement("canvas"); e.width = e.height = S; const eg = e.getContext("2d");
	brush(eg, [[0, S * 0.66], [S * 0.12, S * 0.63], [S * 0.2, S * 0.68], [S * 0.3, S * 0.66]], S * 0.05, "#000", 1, seed + 5, 1, 1.5);
	brush(eg, [[S * 0.7, S * 0.99], [S * 0.8, S * 0.9], [S * 0.92, S * 0.88], [S, S * 0.8]], S * 0.05, "#000", 1, seed + 7, 1, 1.5);
	g.globalCompositeOperation = "destination-out"; g.drawImage(e, 0, 0);
	return (_lay[key] = c);
}
function phoneInkPhoto(R, o) { // R = pixel size (CSS size × devicePixelRatio) so the bristles stay crisp on retina phones
	const key = "pip" + R + JSON.stringify(o); if (_lay[key]) return _lay[key];
	const ph = photoLayer(R, REAL); if (!ph) return null;
	const c = document.createElement("canvas"); c.width = c.height = R; const g = c.getContext("2d");
	g.drawImage(ph, 0, 0); g.globalCompositeOperation = "destination-in"; g.drawImage(inkMask(R, 11, o), 0, 0);
	// the shoulder sweep runs off the layer's bottom edge; on desktop that edge is off-screen, on a phone fade it out instead of a hard cut
	const fade = g.createLinearGradient(0, R * 0.8, 0, R); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "#000");
	g.globalCompositeOperation = "destination-out"; g.fillStyle = fade; g.fillRect(0, R * 0.8, R, R * 0.2);
	return (_lay[key] = c);
}
function maskedPhoto(S, filter, seed) {
	const key = "mp" + S + filter + seed; if (_lay[key]) return _lay[key];
	const ph = photoLayer(S, filter); if (!ph) return null;
	const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d");
	g.drawImage(ph, 0, 0); g.globalCompositeOperation = "destination-in"; g.drawImage(inkMask(S, seed), 0, 0);
	return (_lay[key] = c);
}
const REAL = "grayscale(1) contrast(1.4) brightness(1.12)";
function drawPhoto(ctx, L, X, Y, a, clip) { if (!L || a <= 0) return; ctx.save(); if (clip) { ctx.beginPath(); clip(ctx); ctx.clip(); } ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = a; ctx.drawImage(L, X, Y); ctx.restore(); }
/* ---------- portrait / phone frame (keep MOB.peek in sync with --peek in f4-journey.html) ---------- */
const isMob = (w, h) => w / h < 0.85;
const MOB = { top: 44, peek: 92 };
function drawPortraitVariant(ctx, v, X, Y, S, t) {
	const a = smooth(t, 0, 1), real = maskedPhoto(S, REAL, 11), pix = portrait.ok === true;
	if (v === 0) drawPhoto(ctx, real, X, Y, a);
	if (v === 1) { if (pix) portraitScreen(ctx, X, Y, S, t * 1.2, "dots", 3.1); else { drawPhoto(ctx, real, X, Y, a); dotGradient(ctx, X + S * 0.1, Y + S * 0.1, S * 0.8, S * 0.8, 0, 9, 1.6, t, PAPER); } }
	if (v === 2) drawPhoto(ctx, maskedPhoto(S, "grayscale(1) contrast(7) brightness(1.45)", 11), X, Y, a);
	if (v === 3) {
		const cut = g => g.rect(X - 10, Y - 10, S * 0.52 + 10, S + 20), rest = g => g.rect(X + S * 0.52, Y - 10, S * 0.6, S + 20);
		drawPhoto(ctx, real, X, Y, a, cut);
		if (pix) { ctx.save(); ctx.beginPath(); rest(ctx); ctx.clip(); portraitScreen(ctx, X, Y, S, t * 1.2, "lines", 2.4); ctx.restore(); }
		else { drawPhoto(ctx, real, X, Y, a, rest); ctx.save(); ctx.beginPath(); rest(ctx); ctx.clip(); ctx.fillStyle = PAPER; for (let y = Y; y < Y + S; y += 6) ctx.fillRect(X, y, S * 1.1, 2.2); ctx.restore(); }
	}
}
function drawHero4(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, v = st.variant, u = Math.min(w, h), a = (k, d = 0.9) => smooth(t, k, k + d), mob = isMob(w, h);
	// phone: portrait on top (bleeding off the right edge), name + whoami stacked under it
	const S = Math.round(mob ? Math.min(w * 0.9, h * 0.44) : Math.min(h * 0.98, w * 0.52)), X = mob ? w - S * 0.94 : w * 0.47, Y = mob ? MOB.top + 4 : h * 0.02;
	if (mob && v === 0) { // phone: identical to desktop (same ink, slash, dots), just smaller; the ink renders at device resolution so the bristles stay crisp
		paintReveal(ctx, w, h, "hero-slash-m2", g => slash(g, X + S * 0.8, -30, Y + S * 1.04, S * 0.2, 1, 5), a(0.3, 0.55), [0, -30], [0, Y + S * 1.04]);
		dotGradient(ctx, X + S * 0.02, Y + S * 0.72, S * 0.45, S * 0.24, -0.35, 9, 4.2, a(0.9));
		const R = Math.round(S * ctx.getTransform().a), L = phoneInkPhoto(R, INK_FULL);
		if (L) { ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = a(0, 1.2); ctx.drawImage(L, X, Y, S, S); ctx.restore(); }
		inkSplash(ctx, X + S * 0.1, Y + S * 0.62, S * 0.043, a(1.1, 0.4), 31, INK, 3.4, 1.2);
		crows(ctx, X + S * 0.74, Y + S * 0.2, 6, time, a(1.4, 1));
	}
	if (v === 0 && !mob) { const sy1 = h + 30; paintReveal(ctx, w, h, "hero-slash", g => slash(g, X + S * 0.8, -30, sy1, S * 0.2, 1, 5), a(0.3, 0.55), [0, -30], [0, sy1]); dotGradient(ctx, X + S * 0.02, Y + S * 0.72, S * 0.45, S * 0.24, -0.35, 12, 5.5, a(0.9)); }
	if (v === 1) enso(ctx, X + S * 0.53, Y + S * 0.46, S * 0.41, S * 0.09, a(0.2, 1.4), 7);
	if (v === 2) { shape(ctx, ngon(X + S * 0.7, Y + S * 0.52, S * 0.42, 3, Math.PI / 2), a(0.1, 0.6), { fill: RED, stroke: null }); dotGradient(ctx, X + S * 0.58, Y + S * 0.1, S * 0.4, S * 0.22, 0.5, 11, 5, a(0.9)); }
	if (!(mob && v === 0)) drawPortraitVariant(ctx, v, X, Y, S, a(0, 1.2));
	if (v === 1) dotGradient(ctx, X + S * 0.62, Y + S * 0.78, S * 0.4, S * 0.18, -0.2, 10, 4.5, a(1), RED);
	if (v === 2) { line(ctx, X - S * 0.12, Y + S * 0.98, X + S * 1.05, Y + S * 0.04, a(1, 1), INK, 1); line(ctx, X + S * 0.08, Y, X + S * 1.02, Y + S * 0.92, a(1.2, 1), INK, 0.8); nodes(ctx, [[X + S * 0.9, Y + S * 0.12], [X + S * 0.98, Y + S * 0.3], [X + S * 0.84, Y + S * 0.36]], [[0, 1], [1, 2], [2, 0]], a(1.4), INK); }
	if (v === 3) { paintReveal(ctx, w, h, "hero-split", g => slash(g, X + S * 0.52, -30, h + 30, S * 0.07, 1, 9, RED, 0.04), a(0.6, 0.5), [0, -30], [0, h + 30]); typeBlock(ctx, X + S * 0.56, Y + S * 0.95, ["real | render"], a(1.5), 12); }
	if (!mob) { inkSplash(ctx, X + S * 0.1, Y + S * 0.62, u * 0.04, a(1.1, 0.4), 31, INK, 3.4, 1.2); crows(ctx, X + S * 0.74, Y + S * 0.2, 9, time, a(1.4, 1)); }
	const size = mob ? Math.min(w * 0.185, h * 0.1) : Math.min(w * 0.115, h * 0.2), ty = mob ? Math.max(Y + S * 0.98 + size * 0.75, h * 0.83 - size * 1.95 - 78) : h * 0.36; // phone: sit the name block low, just above the charcoal stroke
	bigType(ctx, w * 0.05, ty, "MAGNUS", size, INK, a(0, 0.5));
	bigType(ctx, w * 0.05, ty + size * 0.95, "BELLSTRAND", size, INK, a(0.15, 0.5), 0, true);
	tape(ctx, w * 0.06, ty + size * 1.5, "FOUNDER & CTO — GUEST XP", -0.04, a(0.5, 0.6), RED, PAPER, mob ? 13 : 15);
	typeBlock(ctx, w * 0.06, ty + size * (mob ? 1.95 : 2.1), mob ? ["> whoami", "founder · cto · engineer", "> stack --fav", "typescript · bun · react · postgres · gcp"] : ["> whoami", "magnus bellstrand — founder, cto, engineer", "> stack --fav", "typescript · bun · react · postgres · gcp"], a(0.8, 1.6), mob ? 12 : 13);
	charcoal(ctx, [[-20, h * 0.94], [w * 0.25, h * 0.86], [w * 0.5, h * 1.0], [w * 0.8, h * 0.91]], mob ? 22 : 34, a(1, 1), 12);
	if (!mob) { barcode(ctx, w * 0.85, h * 0.86, w * 0.1, h * 0.04, a(1.5, 1), 7, INK, "NO. 001 · FOUNDER"); cross(ctx, w * 0.42, h * 0.62, 9, a(1.8, 0.4), RED); }
}

/* ======================= GUEST XP — the isometric resort, in ink ======================= */
SH.head = (g, W, H) => { g.beginPath(); g.ellipse(W * 0.5, H * 0.36, W * 0.24, H * 0.27, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(W * 0.5, H * 1.02, W * 0.48, H * 0.38, 0, Math.PI, TAU); g.fill(); g.fillRect(W * 0.42, H * 0.55, W * 0.16, H * 0.15); };
const TOUCH = [
	{ k: "ROOM 412", at: [2.25, 2.1], tag: "REVIEW · 4/5 “room a bit warm”", sig: "last review: “room a bit warm”", act: ["welcome back, James — room", "pre-cooled to 19 °C, a note", "on the pillow"] },
	{ k: "BAR", at: [4.9, 2.3], tag: "♥ CHAMPAGNE · KRUG", sig: "ordered Krug on 3 of 3 stays", act: ["a glass of Krug waiting", "at the bar — on the house"] },
	{ k: "RESTAURANT", at: [6.1, 2.3], tag: "WINE · 2 400 SEK / BOTTLE", sig: "bought a 2016 Barolo last visit", act: ["the sommelier opens", "the reserve list first"] },
	{ k: "SPA", at: [6.6, 4.3], tag: "SPA · DEEP TISSUE ×2", sig: "booked deep tissue twice", act: ["17:30 slot held —", "right after golf"] },
	{ k: "GOLF", at: [8.4, 3.3], tag: "GOLF · HCP 12 · EARLY BIRD", sig: "always tees off before 08:00", act: ["07:40 tee time,", "cart ready at the clubhouse"] },
];
const LEGS = [
	[[-0.6, 6.8], [3.95, 5.8], [3.95, 2.6], [2.25, 2.6], [2.25, 2.1]],
	[[2.25, 2.1], [2.25, 2.6], [4.9, 2.6], [4.9, 2.3]],
	[[4.9, 2.3], [4.9, 2.6], [6.1, 2.6], [6.1, 2.3]],
	[[6.1, 2.3], [6.1, 2.6], [7.0, 2.6], [7.0, 4.3], [6.6, 4.3]],
	[[6.6, 4.3], [7.0, 4.3], [7.6, 3.7], [8.4, 3.3]],
];
function guestLayout(w, h) {
	const A = Math.min((w * 0.62) / 16.5, (h * 0.9) / 14.4), cx = w * 0.665, cy = h * 0.52;
	const minX = -6.5 * A, maxX = 10 * A, minY = 0.5 * A - 7 * A * 0.82, maxY = 8.25 * A;
	const ox = cx - (minX + maxX) / 2, oy = cy - (minY + maxY) / 2;
	return { A, ox, oy, iso: (x, y, z = 0) => [ox + (x - y) * A, oy + (x + y) * A * 0.5 - z * A * 0.82] };
}
function face(ctx, pts, t, seed, hatchA, gap) {
	if (t <= 0) return;
	fillPoly(ctx, pts, PAPER, smooth(t, 0, 0.3));
	if (hatchA !== undefined) hatch(ctx, g => polyPath(g, pts), hatchA, gap, smooth(t, 0.2, 1), INK, 1, bbox(pts));
	pencil(ctx, pts, smooth(t, 0, 0.8), seed, INK, 1.2, 2, true);
}
function isoBox(ctx, L, x, y, wd, dp, hg, t, seed, o = {}) {
	if (t <= 0) return;
	const P = L.iso, H = hg * smooth(t, 0, 0.7);
	const top = [P(x, y, H), P(x + wd, y, H), P(x + wd, y + dp, H), P(x, y + dp, H)];
	const lf = [P(x, y + dp, 0), P(x + wd, y + dp, 0), P(x + wd, y + dp, H), P(x, y + dp, H)];
	const rf = [P(x + wd, y, 0), P(x + wd, y + dp, 0), P(x + wd, y + dp, H), P(x + wd, y, H)];
	face(ctx, lf, t, seed, Math.PI / 2, 6); face(ctx, rf, t, seed + 1, -0.4636, 3.2); face(ctx, top, t, seed + 2);
	const wa = smooth(t, 0.6, 1); if (!o.floors || wa <= 0) return;
	const win = (fn, cols, f, c, red) => { const u0 = (c + 0.25) / cols, u1 = (c + 0.75) / cols, v0 = (f + 0.28) / o.floors, v1 = (f + 0.72) / o.floors, q = [fn(u0, v0), fn(u1, v0), fn(u1, v1), fn(u0, v1)]; ctx.save(); ctx.globalAlpha = wa; ctx.fillStyle = red ? RED : PAPER; ctx.beginPath(); polyPath(ctx, q); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore(); };
	for (let f = 0; f < o.floors; f++) {
		for (let c = 0; c < o.cols; c++) win((u, v) => P(x + u * wd, y + dp, v * H), o.cols, f, c, o.roomWin && o.roomWin[0] === f && o.roomWin[1] === c && o.lit);
		for (let c = 0; c < o.rcols; c++) win((u, v) => P(x + wd, y + u * dp, v * H), o.rcols, f, c);
	}
}
function palm(ctx, b, s, t, seed) {
	if (t <= 0) return; const r = rng(seed), top = [b[0] + s * 0.25, b[1] - s * 1.6];
	pencil(ctx, quadPath(b, [b[0] + s * 0.4, b[1] - s * 0.8], top, 16), smooth(t, 0, 0.5), seed, INK, 2.4, 3);
	for (let i = 0; i < 7; i++) { const an = -Math.PI / 2 + (i - 3) * 0.5 + (r() - 0.5) * 0.2, L = s * (0.7 + r() * 0.3); brush(ctx, [top, [top[0] + Math.cos(an) * L * 0.5, top[1] + Math.sin(an) * L * 0.5 - s * 0.15], [top[0] + Math.cos(an) * L * 0.85, top[1] + Math.sin(an) * L * 0.85], [top[0] + Math.cos(an) * L, top[1] + Math.sin(an) * L + s * 0.35]], 6, INK, smooth(t, 0.3 + i * 0.05, 0.8 + i * 0.05), seed + i, 0.9); }
}
function dossier(ctx, x, y, w, t, active) {
	if (t <= 0) return [];
	const h = 118 + TOUCH.length * 21;
	ctx.save(); ctx.globalAlpha = smooth(t, 0, 0.3); ctx.fillStyle = INK; ctx.fillRect(x + 5, y + 6, w, h); ctx.fillStyle = "#f7f2e8"; ctx.fillRect(x, y, w, h); ctx.restore();
	tape(ctx, x + 16, y + 6, "GUEST PROFILE · #0412", -0.04, t, RED, PAPER, 12);
	halftone(ctx, mask("head", 120, 140, SH.head), x + 14, y + 26, 72 / 120, 5, smooth(t, 0.1, 0.6), INK, (px, py) => 0.45 + py * 0.5);
	ctx.save(); ctx.globalAlpha = smooth(t, 0.2, 0.5); ctx.fillStyle = INK; ctx.font = "22px Anton"; ctx.fillText("JAMES PARKER", x + 100, y + 56); ctx.font = "12px 'Special Elite'"; ctx.fillText("7 STAYS · MEMBER SINCE 2019", x + 100, y + 76); ctx.fillText("PREFERS SMS · SWEDISH / ENGLISH", x + 100, y + 93); ctx.restore();
	return TOUCH.map((T, i) => { const yy = y + 130 + i * 21; label(ctx, x + 16, yy, T.tag, smooth(t, 0.3 + i * 0.1, 0.6 + i * 0.1), i === active ? RED : INK, 12); return [x + w - 12, yy - 4]; });
}
function drawGuest(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, ts = st.tStep, step = st.step, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d);
	const L = guestLayout(w, h), P = L.iso, A = L.A;
	// ground marks
	const dg = P(-0.6, 5.2); dotGradient(ctx, dg[0] - A * 1.5, dg[1] + A * 0.6, A * 6, A * 1.5, 0.4636, 10, 4.6, a(1.2, 1));
	paintReveal(ctx, w, h, "gx-swash", g => brush(g, [P(-0.6, 6.6), P(3, 5.4), P(6.5, 4.4), P(10.4, 2.6)], A * 1.25, RED, 1, 21, 0.85, 1), a(0.15, 0.6), [P(-0.6, 6.6)[0], 0], [P(10.4, 2.6)[0], 0]);
	// golf — contour lines drawn in grid space
	ctx.save(); ctx.transform(A, A / 2, -A, A / 2, L.ox, L.oy); contours(ctx, 8.6, 3.2, 1.25, 9, a(0.8, 1.4), 4, INK, 1.1 / A); ctx.restore();
	const fb = P(8.6, 3.2), ftop = P(8.6, 3.2, 1.8), fa = a(1.4, 0.6);
	line(ctx, fb[0], fb[1], ftop[0], ftop[1], fa, INK, 2); shape(ctx, [ftop, [ftop[0] + A * 0.7, ftop[1] + A * 0.18], [ftop[0], ftop[1] + A * 0.36]], fa, { fill: RED, stroke: null });
	// pool
	const pool = [P(0.4, 3), P(3.6, 3), P(3.6, 5.2), P(0.4, 5.2)];
	fillPoly(ctx, pool, PAPER, a(0.6, 0.4)); hatch(ctx, g => polyPath(g, pool), 0.4636, 5, a(0.7, 1), INK, 1.3, bbox(pool));
	pencil(ctx, pool, a(0.6, 0.8), 51, INK, 1.4, 2, true); pencil(ctx, [P(0.6, 3.2), P(3.4, 3.2), P(3.4, 5.0), P(0.6, 5.0)], a(0.8, 0.8), 52, INK, 0.9, 2, true);
	// buildings, back to front
	isoBox(ctx, L, 1.0, 0.0, 2.5, 2.0, 7, a(0.1, 1.3), 61, { floors: 9, cols: 4, rcols: 2, roomWin: [5, 1], lit: t > 2 });
	isoBox(ctx, L, 4.2, 0.3, 2.5, 1.9, 1.7, a(0.4, 1.1), 71, { floors: 1, cols: 3, rcols: 1 });
	const aw = a(1.2, 0.6);
	if (aw > 0) { for (let i = 0; i < 8; i++) { const u0 = i / 8, u1 = (i + 1) / 8; fillPoly(ctx, [P(4.2 + u0 * 2.5, 2.2, 1.25), P(4.2 + u1 * 2.5, 2.2, 1.25), P(4.2 + u1 * 2.5, 2.75, 0.95), P(4.2 + u0 * 2.5, 2.75, 0.95)], i % 2 ? PAPER : RED, aw); } pencil(ctx, [P(4.2, 2.2, 1.25), P(6.7, 2.2, 1.25), P(6.7, 2.75, 0.95), P(4.2, 2.75, 0.95)], aw, 72, INK, 1.1, 2, true); }
	isoBox(ctx, L, 4.6, 3.4, 1.9, 1.8, 1.0, a(0.6, 1.0), 81);
	const ra = a(1.3, 0.6), apex = P(5.55, 4.3, 2.0);
	if (ra > 0) { const lt = [P(4.6, 5.2, 1), P(6.5, 5.2, 1), apex], rt = [P(6.5, 3.4, 1), P(6.5, 5.2, 1), apex]; fillPoly(ctx, lt, PAPER, ra); fillPoly(ctx, rt, PAPER, ra); fillPoly(ctx, lt, RED, ra * 0.92, "multiply"); fillPoly(ctx, rt, RED, ra * 0.92, "multiply"); hatch(ctx, g => polyPath(g, rt), -0.4636, 3, ra, INK, 0.9, bbox(rt)); pencil(ctx, lt, ra, 82, INK, 1.2, 2, true); pencil(ctx, rt, ra, 83, INK, 1.2, 2, true); }
	[[0.1, 2.7, 1.1], [-0.3, 5.7, 1.2], [3.9, 6.2, 1.0], [7.5, 5.7, 1.1], [10.3, 1.6, 1.2]].forEach(([x, y, s], i) => palm(ctx, P(x, y), A * s, a(1.0 + i * 0.12, 1), 90 + i * 10));
	// trash polka marks over the build
	const sp = P(10.4, 5.0); inkSplash(ctx, sp[0], sp[1], A * 0.55, a(1.6, 0.5), 41, INK, -0.4, 1.4);
	crows(ctx, P(1.6, 0)[0] - A * 2, P(1.6, 0, 7.6)[1] - A * 0.4, 8, time, a(1.8, 1), 5);
	// guest path
	dashed(ctx, LEGS.flat().map(([x, y]) => P(x, y)), a(1.6, 1.4), RED, 2.2, [7, 6]);
	// title
	if (!st.virtual) { // (on a phone the page title is drawn by mobileCrop instead)
		const size = Math.min(w * 0.085, h * 0.15);
		stencilType(ctx, w * 0.05, h * 0.16, "GUEST", size, INK, a(0, 0.5));
		ctx.font = `700 ${size}px "Stardos Stencil"`; const gw = ctx.measureText("GUEST").width;
		bigType(ctx, w * 0.05 + gw + size * 0.12, h * 0.16, "XP", size, RED, a(0.1, 0.5));
		tape(ctx, w * 0.06, h * 0.16 + size * 0.5, "2025 — NOW · FOUNDER & CTO · GÖTEBORG", -0.03, a(0.4, 0.6), INK, PAPER, 13);
	}
	// know the guest (profile builds in at ~1.5 s)
	const s1 = smooth(t, 1.2, 2.2);
	let active = -1, tok = null, dwell = 0;
	if (t > 2) { const cyc = (t - 2) % 25, leg = Math.floor(cyc / 5); dwell = cyc % 5; tok = along(LEGS[leg].map(([x, y]) => P(x, y)), easeInOut(dwell / 1.3)); if (dwell > 1.3) active = leg; }
	const nodesPts = st.virtual ? TOUCH.map(() => null) : dossier(ctx, w * 0.04, h * 0.27, Math.min(w * 0.27, 390), s1, active); // phone: no profile card, the callouts tell the story
	TOUCH.forEach((T, i) => {
		const an = P(...T.at); if (s1 <= 0) return;
		const on = i === active; if (nodesPts[i]) line(ctx, nodesPts[i][0], nodesPts[i][1], an[0], an[1], smooth(s1, 0.4 + i * 0.08, 0.8 + i * 0.08), on ? RED : "rgba(20,18,16,.5)", on ? 1.6 : 0.7);
		ring(ctx, an[0], an[1], on ? 9 : 5, smooth(s1, 0.6, 1), on ? RED : INK, on ? 2 : 1.2);
		tape(ctx, an[0] + 12, an[1] - 10, T.k, -0.03, smooth(s1, 0.5 + i * 0.08, 0.9 + i * 0.08), INK, PAPER, 11);
	});
	ctx.save(); ctx.fillStyle = INK; nodesPts.filter(Boolean).forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3 * s1, 0, TAU); ctx.fill(); }); ctx.restore();
	// the small things: guest walks the stay from ~2 s, each touchpoint does its thing
	if (tok) {
		const pulse = 10 + Math.sin(time * 5) * 3;
		ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(tok[0], tok[1], 7, 0, TAU); ctx.fill(); ctx.restore(); ring(ctx, tok[0], tok[1], pulse, 1, RED, 1.5);
		label(ctx, tok[0] - 16, tok[1] + 24, "JAMES", 1, INK, 12);
		if (active >= 0) {
			const T = TOUCH[active], an = P(...T.at), ca = smooth(dwell, 1.3, 1.8) * (1 - smooth(dwell, 4.6, 5));
			const cx = clamp(an[0] + 60, 10, w - 400), cy = clamp(an[1] - 210, 10, h - 170);
			line(ctx, an[0], an[1], cx + 20, cy + 110, ca, RED, 1.3);
			chip(ctx, cx, cy, T.k, ["> " + T.sig, ...T.act], ca, { w: 320, size: 13 });
		}
	}
}

/* ======================= COAST GUARD — one map, many stories ======================= */
const VIEW = { lon0: -2, lon1: 27, lat0: 53.2, lat1: 66.8 };
const LANES = [
	[[4, 57.5], [8, 57.8], [10.8, 57.9], [11.5, 57.0], [12.6, 56.0], [12.8, 55.4], [14.5, 55.2], [17, 55.6], [19.5, 57.2], [21.5, 58.8], [24.5, 59.7]],
	[[-4, 49.9], [1.3, 50.9], [3, 52.5], [5.5, 55], [7.5, 57.6], [10.5, 58.6]],
	[[18.5, 54.9], [19.2, 56.5], [19.6, 58.5], [19.8, 60.2], [20.3, 62.5]],
	[[5.0, 59.5], [4.6, 61], [5.5, 62.5], [8, 63.8], [12, 65.8], [14.5, 68]],
	[[1.5, 52.8], [4, 54.5], [8.2, 55.6], [8.0, 57.3]],
	[[24.6, 59.6], [22.5, 59.4], [20.5, 59.8], [19.0, 59.7]],
];
const LANE_TYPE = ["CARGO", "CONTAINER", "TANKER", "FERRY", "RO-RO", "PASSENGER"];
const NAMES = ["BALTIC TRADER", "NORRSKEN", "ARCTIC FOX", "HAV MERIDIAN", "LADY ALVA", "NORDIC TIDE", "SKAGEN BAY", "POLARIS", "VIKING DAWN", "ÖRESUND STAR", "CAPE NORD", "MARE BALTICUM", "FREJA", "TERN", "SOLVIK", "AURORA", "KATTEGAT", "NJORD"];
const hdg = an => Math.round((((an * 180) / Math.PI + 90) % 360 + 360) % 360);
function shipMark(ctx, x, y, an, color = INK, s = 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(8 * s, 0); ctx.lineTo(-5 * s, 4.5 * s); ctx.lineTo(-5 * s, -4.5 * s); ctx.fill(); ctx.restore(); }
function trail(ctx, pos, tt, n, dt, color = INK) { ctx.save(); const ga = ctx.globalAlpha; ctx.fillStyle = color; for (let k = 1; k <= n; k++) { const p = pos(tt - k * dt); if (!p) continue; ctx.globalAlpha = ga * (1 - k / (n + 1)) * 0.6; ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2); } ctx.restore(); }
const headingOf = (pos, tt) => { const p0 = pos(tt), p1 = pos(tt + 0.05); return Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); };
function roughBlob(ctx, x, y, r, seed) {
	const q = rng(seed); ctx.beginPath(); for (let k = 0; k <= 10; k++) { const an = (k / 10) * TAU, rr = r * (0.7 + q() * 0.55); k ? ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : ctx.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } ctx.fill();
	for (let k = 0; k < 5; k++) { const an = q() * TAU, d = r * (1.2 + q() * 0.6); ctx.beginPath(); ctx.arc(x + Math.cos(an) * d, y + Math.sin(an) * d, 0.8 + q() * 1.6, 0, TAU); ctx.fill(); }
}

function incSmuggle(ctx, pr, τ, time, chips, hov) {
	const A = smooth(τ, 0, 0.6) * (1 - smooth(τ, 12, 13)); if (A <= 0) return;
	const M = pr(20.2, 57.35), A0 = pr(21.6, 56.6), A2 = pr(19.2, 55.0), B0 = pr(19.2, 58.3), NY = pr(17.95, 58.86), MB = [M[0] + 6, M[1] + 5];
	const posA = tt => (tt < 3 ? lerpP(A0, M, easeInOut(Math.max(0, tt) / 3)) : tt < 6 ? [M[0] + (tt - 3) * 1.5, M[1] - (tt - 3) * 0.8] : lerpP([M[0] + 4.5, M[1] - 2.4], A2, easeInOut(Math.min(1, (tt - 6) / 6))));
	const posB = tt => (tt < 3 ? lerpP(B0, MB, easeInOut(Math.max(0, tt) / 3)) : tt < 6 ? [MB[0] + (tt - 3) * 1.5, MB[1] - (tt - 3) * 0.8] : lerpP([MB[0] + 4.5, MB[1] - 2.4], NY, easeInOut(Math.min(1, (tt - 6) / 5.5))));
	const flagged = τ > 3.2, pa = posA(τ), pb = posB(τ), together = 1 - smooth(τ, 6, 7), focus = lerpP(lerpP(pa, pb, 0.5), pb, 1 - together);
	ctx.save(); ctx.globalAlpha *= A;
	trail(ctx, posA, τ, 14, 0.25); trail(ctx, posB, τ, 14, 0.25, flagged ? RED : INK);
	shipMark(ctx, pa[0], pa[1], headingOf(posA, τ), INK); shipMark(ctx, pb[0], pb[1], headingOf(posB, τ), flagged ? RED : INK, 0.9);
	tape(ctx, pa[0] + 12, pa[1] + 18, "KAROLINA", 0, 1, PAPER, INK, 10); tape(ctx, pb[0] + 12, pb[1] - 10, "SEA FALCON", 0, 1, flagged ? RED : PAPER, flagged ? PAPER : INK, 10);
	if (flagged) { const pr2 = smooth(τ, 3.2, 3.8); ring(ctx, focus[0], focus[1], (16 + together * 8 + Math.sin(time * 5) * 2.5) * pr2, 1, RED, 2); ring(ctx, focus[0], focus[1], (26 + together * 10 + Math.sin(time * 5 + 1) * 3) * pr2, 1, RED, 0.8); }
	if (τ > 6) { dashed(ctx, [pb, NY], smooth(τ, 6, 7), RED, 1.6, [5, 4]); target(ctx, NY[0], NY[1], 12, 2, smooth(τ, 6.5, 7.5), RED, 1.2); tape(ctx, NY[0] - 175, NY[1] - 16, "INSPECT · NYNÄSHAMN", 0.02, smooth(τ, 7, 8), RED, PAPER, 11); }
	ctx.restore();
	hov.push({ x: pa[0], y: pa[1], title: "KAROLINA", lines: ["CARGO · 7.8 KN · FLAG PANAMA", "LAST PORT KLAIPĖDA"] }, { x: pb[0], y: pb[1], title: "SEA FALCON", lines: ["PLEASURE CRAFT · 24 KN", "AIS DARK 14 MIN"] });
	chips.push({ anchor: focus, x: focus[0] + 60, y: focus[1] - 220, title: "⚑ FLAGGED · SMUGGLING?", lines: ["SEA FALCON ⇄ KAROLINA", "0.1 NM apart · 6 min alongside", "AIS dark 14 min before meeting", "> check at next port: NYNÄSHAMN"], t: smooth(τ, 3.4, 4.1) * (1 - smooth(τ, 11.5, 12.5)) });
}
function incTrawl(ctx, pr, τ, time, chips, hov) {
	const A = smooth(τ, 0, 0.6) * (1 - smooth(τ, 12, 13)); if (A <= 0) return;
	const Z = [[4.4, 56.45], [7.6, 56.3], [7.85, 57.6], [4.6, 57.85]].map(p => pr(...p));
	const lonAt = tt => lerp(2.8, 7.2, clamp(tt / 13)), v1p = tt => pr(lonAt(tt), 57.3), v2p = tt => pr(lonAt(tt), 56.88);
	const v1 = v1p(τ), v2 = v2p(τ), back = pr(lonAt(τ) - 0.7, 57.09), inside = lonAt(τ) > 4.55;
	ctx.save(); ctx.globalAlpha *= A;
	hatch(ctx, g => polyPath(g, Z), 0.8, inside ? 5 : 8, 1, RED, inside ? 1.6 : 1.1, bbox(Z));
	dashed(ctx, [...Z, Z[0]], 1, RED, 1.4, [6, 4]);
	tape(ctx, Z[3][0] - 6, Z[3][1] - 12, "CLOSED AREA · NO FISHING", -0.02, 1, RED, PAPER, 11);
	const net = [v1, back, v2];
	hatch(ctx, g => polyPath(g, net), 0.7, 3.2, 1, INK, 0.7, bbox(net)); hatch(ctx, g => polyPath(g, net), -0.7, 3.2, 1, INK, 0.7, bbox(net));
	pencil(ctx, quadPath(v1, back, v2, 20), 1, 5, INK, 1.2, 2);
	trail(ctx, v1p, τ, 12, 0.4); trail(ctx, v2p, τ, 12, 0.4);
	shipMark(ctx, v1[0], v1[1], 0, inside ? RED : INK); shipMark(ctx, v2[0], v2[1], 0, inside ? RED : INK);
	tape(ctx, v1[0] + 12, v1[1] - 8, "NORDKAP 7", 0, 1, PAPER, INK, 10); tape(ctx, v2[0] + 12, v2[1] + 16, "NORDKAP 9", 0, 1, PAPER, INK, 10);
	ctx.restore();
	hov.push({ x: v1[0], y: v1[1], title: "F/V NORDKAP 7", lines: ["FISHING · 3.1 KN", "PAIR TRAWL SIGNATURE"] }, { x: v2[0], y: v2[1], title: "F/V NORDKAP 9", lines: ["FISHING · 3.1 KN", "PAIR TRAWL SIGNATURE"] });
	chips.push({ anchor: lerpP(v1, v2, 0.5), x: Z[3][0] - 150, y: Z[3][1] - 230, title: "⚑ FLAGGED · ILLEGAL FISHING", lines: ["F/V NORDKAP 7 + NORDKAP 9", "side by side · 3.1 kn · 0.4 NM", "a net dragged between the hulls", "> inside closed area: KBV 033 sent"], t: smooth(τ, 4, 4.7) * (1 - smooth(τ, 11.5, 12.5)) });
}
function incOil(ctx, pr, τ, time, chips, hov, u) {
	const A = smooth(τ, 0, 0.6) * (1 - smooth(τ, 13, 14)); if (A <= 0) return null;
	const T0 = pr(16.9, 55.35), T1 = pr(20.4, 57.0), Tp = tt => lerpP(T0, T1, clamp(tt / 14)), sc = u / 900, drift = [-5.2 * sc, -3.6 * sc];
	ctx.save(); ctx.globalAlpha *= A; ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "rgba(20,18,16,.8)";
	let cx = 0, cy = 0, n = 0;
	for (let tt = 1.2, i = 0; tt < Math.min(τ, 9); tt += 0.2, i++) { const age = τ - tt, b = Tp(tt), r = (3 + Math.sqrt(age) * 4.2) * sc, x = b[0] + drift[0] * age, y = b[1] + drift[1] * age; roughBlob(ctx, x, y, r, 300 + i); cx += x; cy += y; n++; }
	ctx.restore();
	const c = n ? [cx / n, cy / n] : Tp(τ), tp = Tp(τ);
	ctx.save(); ctx.globalAlpha *= A;
	trail(ctx, Tp, τ, 10, 0.4); shipMark(ctx, tp[0], tp[1], headingOf(Tp, τ), τ > 1.2 ? RED : INK, 1.3); tape(ctx, tp[0] + 14, tp[1] + 16, "BALTIC SPIRIT", 0, 1, PAPER, INK, 10);
	if (τ > 2.5) { arrow(ctx, c[0] + 90, c[1] + 60, c[0] + 34, c[1] + 22, smooth(τ, 2.5, 3.5), INK, 2.2, 0.1); label(ctx, c[0] + 60, c[1] + 82, "WIND SE 14 m/s", smooth(τ, 3, 4), INK, 11); }
	const coast = pr(16.85, 56.75);
	if (τ > 4.5) { dashed(ctx, [c, coast], smooth(τ, 4.5, 6), RED, 1.8, [5, 5]); [[0.45, "+12 h"], [0.85, "+22 h"]].forEach(([k, s]) => { const q = lerpP(c, coast, k); ring(ctx, q[0], q[1], 6, smooth(τ, 5, 6), RED, 1.2); label(ctx, q[0] + 9, q[1] + 4, s, smooth(τ, 5.5, 6.5), RED, 11); }); }
	if (τ > 6.5) { brushPath(ctx, [[16.58, 56.25], [16.76, 56.5], [16.9, 56.8], [17.03, 57.1], [17.08, 57.3]].map(p => pr(...p)).flatMap((p, i, arr) => (i ? Array.from({ length: 8 }, (_, k) => lerpP(arr[i - 1], p, (k + 1) / 8)) : [p])), 9, RED, smooth(τ, 6.5, 7.5), 77, 0.95, 1.4); const q = pr(17.1, 57.15); tape(ctx, q[0] + 12, q[1] - 8, "PROTECT · ÖLAND E COAST · BOOMS OUT", 0.02, smooth(τ, 7.2, 8.2), RED, PAPER, 11); }
	ctx.restore();
	hov.push({ x: tp[0], y: tp[1], title: "M/T BALTIC SPIRIT", lines: ["TANKER · 11.4 KN · LADEN", "DISCHARGE DETECTED (SLAR)"] });
	chips.push({ anchor: c, x: c[0] + 70, y: c[1] + 70, title: "⚠ OIL SPILL", lines: ["M/T BALTIC SPIRIT · tanker", "discharge ≈ 40 m³ · slick 6 km", "wind SE 14 m/s · drift NW 0.5 kn", "> landfall +22 h: protect Öland"], t: smooth(τ, 3, 3.7) * (1 - smooth(τ, 12.5, 13.5)) });
	return { k: smooth(τ, 2.5, 4.5) * (1 - smooth(τ, 12, 14)), c };
}

function drawCoast(ctx, w, h, st) {
	paper(ctx, w, h);
	// the old "replaying ten years" intro is skipped: the clock starts where the main screen begins (4.4 s)
	const t0 = st.tChap, tc = t0 + 4.4, time = st.time, u = Math.min(w, h), a = (k, d = 0.9) => smooth(tc, k, k + d), mob = isMob(w, h);
	// phone: the map fills the width above the bottom sheet; callouts live in the band between title and map
	const sizeM = Math.min(w * 0.12, 54), zoneTopM = MOB.top + sizeM * 2.4 + 22;
	const mapH = mob ? Math.max(180, Math.min(w * 0.94, h - MOB.peek - 14 - zoneTopM - 92)) : h * 0.96, MX = mob ? 0 : w * 0.27, MW = mob ? w : w * 0.725, MY = mob ? h - MOB.peek - 14 - mapH : h * 0.02;
	const m = dotMap(VIEW, MX, MY, MW, mapH, mob ? 4 : Math.max(5, u * 0.0068)), pr = (lo, la) => m.proj(lo, la), CLIP = mob ? [0, MY, w, mapH] : [MX, 0, w - MX, h];
	const krn = pr(15.59, 56.16);
	const live = a(4.6, 1);
	if (!mob) paintReveal(ctx, w, h, "cg-enso", g => enso(g, w * 0.17, h * 0.44, u * 0.095, u * 0.032, 1, 17, RED, -2.0, 5.6), a(4.4, 0.6), [w * 0.06, 0], [w * 0.28, 0]);
	// the map
	ctx.save(); ctx.beginPath(); ctx.rect(...CLIP); ctx.clip();
	if (t0 > 1.2) { // fully revealed + no zoom → blit a cached raster instead of ~20k arcs per frame
		const dpr = ctx.getTransform().a;
		if (!m.raster || m.rasterDpr !== dpr) { const c = document.createElement("canvas"); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); drawDotMap(g, m, 1, krn, { sea: "rgba(20,18,16,.2)" }); m.raster = c; m.rasterDpr = dpr; }
		ctx.drawImage(m.raster, 0, 0, w, h);
	} else drawDotMap(ctx, m, smooth(t0, 0, 1.2), krn, { sea: "rgba(20,18,16,.2)" });
	ctx.restore();
	const k2s = krn;
	target(ctx, k2s[0], k2s[1], 22, 3, a(4.6, 0.8), RED, 1.2); disc(ctx, k2s[0], k2s[1], 6, a(4.8, 0.4));
	if (mob) tape(ctx, 10, MY + 6, "AIS · HELCOM · VMS · RADAR · SAT · ~30 000 SHIPS", -0.01, a(5.6, 0.6), RED, PAPER, 9);
	else tape(ctx, MX + 24, h * 0.05, "AIS · HELCOM · VMS · RADAR · SATELLITE · ~30 000 SHIPS LIVE", -0.01, a(5.6, 0.6), RED, PAPER, 11);
	tape(ctx, Math.max(6, k2s[0] - (mob ? 130 : 200)), k2s[1] + (mob ? 22 : 34), "KUSTBEVAKNINGEN HQ", -0.02, a(5.2, 0.6), INK, PAPER, mob ? 9 : 11);
	// title + compass
	const ta = a(4.4, 0.8), size = mob ? sizeM : Math.min(w * 0.072, h * 0.125), ty = mob ? MOB.top + size * 0.9 : h * 0.16;
	stencilType(ctx, w * 0.05, ty, "SWEDISH", size, INK, ta);
	bigType(ctx, w * 0.05, ty + size * 0.98, "COAST GUARD", size, RED, ta);
	tape(ctx, w * 0.05, ty + size * 1.5, "2015 — 2016 · KARLSKRONA", -0.03, a(4.8, 0.6), INK, PAPER, mob ? 10 : 13);
	if (mob) compass(ctx, w - 44, ty - size * 0.2, 26, a(4.6, 1.2), Math.sin(time * 0.3) * 0.05);
	else { compass(ctx, w * 0.17, h * 0.44, u * 0.075, a(4.6, 1.2), Math.sin(time * 0.3) * 0.05); crows(ctx, w * 0.3, h * 0.38, 7, time, a(5.2, 1), 4); }
	if (live <= 0) return;

	const hov = [], chips = [];
	ctx.save(); ctx.beginPath(); ctx.rect(...CLIP); ctx.clip(); ctx.globalAlpha = live;
	// traffic
	LANES.forEach((lane, ri) => {
		const pts = lane.map(p => pr(...p));
		ctx.save(); ctx.strokeStyle = "rgba(20,18,16,.28)"; ctx.setLineDash([2, 6]); drawPoly(ctx, pts, 1); ctx.restore();
		for (let s = 0; s < 3; s++) {
			const pos = tt => along(pts, (((tt * 0.009 * (1 + ri * 0.13) + s / 3 + ri * 0.17) % 1) + 1) % 1);
			const [x, y, an] = pos(time), nm = NAMES[(ri * 3 + s) % NAMES.length];
			trail(ctx, pos, time, 6, 0.8); shipMark(ctx, x, y, an, INK);
			if (s === 0 && !mob) tape(ctx, x + 12, y - 6, nm, 0, a(5.4, 0.8), PAPER, INK, 10);
			hov.push({ x, y, title: nm, lines: [`${LANE_TYPE[ri]} · ${(9 + ri * 1.7 + s).toFixed(1)} KN · HDG ${hdg(an)}°`, `MMSI 2${ri}${s} 4${s}1 ${100 + ri * 37}`] });
		}
	});
	// incidents loop right after the intro
	const incT = tc - 4.4;
	let oil = null;
	if (incT > 0) { const cyc = incT % 40; if (cyc < 13) incSmuggle(ctx, pr, cyc, time, chips, hov); else if (cyc < 26) incTrawl(ctx, pr, cyc - 13, time, chips, hov); else oil = incOil(ctx, pr, cyc - 26, time, chips, hov, u); }
	// KBV 001 Poseidon — our tracked target
	const TRK = [[15.59, 56.06], [16.2, 55.75], [17.3, 55.62], [17.9, 56.0], [17.45, 56.35], [16.5, 56.05], [15.59, 56.06]].map(p => pr(...p));
	const kpos = tt => along(TRK, (((tt * 0.0065) % 1) + 1) % 1), [kx, ky, kan] = kpos(time), spd = (11.2 + Math.sin(time * 0.3) * 0.8).toFixed(1);
	trail(ctx, kpos, time, 10, 1.2, RED); shipMark(ctx, kx, ky, kan, RED, 1.25);
	hov.push({ x: kx, y: ky, title: "KBV 001 POSEIDON", lines: [`COAST GUARD · ${spd} KN · HDG ${hdg(kan)}°`, "PATROL / SAR · KARLSKRONA"] });
	{
		const la = a(5.2, 0.8);
		ctx.save(); ctx.globalAlpha = la * live; ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -time * 20; ctx.beginPath(); ctx.arc(kx, ky, 17, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
		const b = 25, c = 8; ctx.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { ctx.moveTo(kx + sx * b, ky + sy * (b - c)); ctx.lineTo(kx + sx * b, ky + sy * b); ctx.lineTo(kx + sx * (b - c), ky + sy * b); }); ctx.stroke(); ctx.restore();
		chips.push({ anchor: [kx, ky], x: w * 0.64, y: h * 0.04, title: "LOCK · KBV 001 POSEIDON", lines: ["MMSI 265 ··· 001 · PATROL / SAR", `${spd} KN · HDG ${hdg(kan)}° · TRACK 6 h`, "> sjöbasis track --lock kbv001"], t: la, ink: true });
	}
	// aircraft
	[{ id: "KBV 501", c: pr(18.3, 57.2), rx: u * 0.085, ry: u * 0.12, per: 40, ph: 0 }, { id: "KBV 502", c: pr(9.2, 58.3), rx: u * 0.1, ry: u * 0.045, per: 32, ph: 2 }].forEach(pl => {
		const k = pl.id === "KBV 501" && oil ? oil.k : 0;
		const pos = tt => { const an = (tt / pl.per) * TAU + pl.ph, base = [pl.c[0] + Math.cos(an) * pl.rx, pl.c[1] + Math.sin(an) * pl.ry]; if (!k) return base; const o = [oil.c[0] + Math.cos(tt * 1.1) * 34, oil.c[1] + Math.sin(tt * 1.1) * 24]; return lerpP(base, o, k); };
		const [x, y] = pos(time), an = headingOf(pos, time);
		ctx.save(); ctx.strokeStyle = "rgba(20,18,16,.5)"; ctx.setLineDash([3, 4]); ctx.beginPath(); for (let i = 0; i < 16; i++) { const p = pos(time - i * 0.3); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); ctx.restore();
		if (k > 0.5) { ctx.save(); ctx.globalAlpha = (k - 0.5) * 1.6; ctx.strokeStyle = RED; ctx.lineWidth = 1; for (const sd of [-1, 1]) { const px = Math.cos(an + (sd * Math.PI) / 2), py = Math.sin(an + (sd * Math.PI) / 2); ctx.beginPath(); ctx.moveTo(x + px * 8, y + py * 8); ctx.lineTo(x + px * 60, y + py * 60); ctx.stroke(); } ctx.restore(); }
		plane(ctx, x, y, an, 10);
		if (a(5.4, 0.8) > 0) tape(ctx, x + 14, y - 10, pl.id + " · DASH 8", 0, 1, PAPER, INK, 10);
		hov.push({ x, y, title: pl.id, lines: ["DASH 8 Q300 MSA · 1 500 FT", k > 0.5 ? "SLAR SCAN · OIL DETECTION" : "SURVEILLANCE PATROL"] });
	});
	ctx.restore();
	if (mob) return coastMobileCallouts(ctx, w, h, st, chips, hov, ty + size * 1.5 + 22, MY);
	// callouts
	chips.forEach(cp => {
		if (cp.t <= 0) return;
		const x = clamp(cp.x, w * 0.31, w - 400), y = clamp(cp.y, 10, h - 190);
		line(ctx, cp.anchor[0], cp.anchor[1], x + 24, y + (cp.anchor[1] > y ? 110 : 0), cp.t, RED, 1.2);
		chip(ctx, x, y, cp.title, cp.lines, cp.t, { w: 320, size: 12, tapeColor: cp.ink ? INK : RED });
	});
	// hover
	const [mx, my] = st.mouse; let best = null, bd = 18;
	hov.forEach(e => { const d = Math.hypot(e.x - mx, e.y - my); if (d < bd) { bd = d; best = e; } });
	if (best) { ring(ctx, best.x, best.y, 12, 1, RED, 1.5); chip(ctx, clamp(mx + 18, 0, w - 330), clamp(my + 18, 0, h - 110), best.title, best.lines, 1, { w: 310, size: 12, tapeColor: INK, rot: 0 }); }
}

// phone: one callout at a time in the band above the map; a tap locks onto the nearest ship for a few seconds
let cgPick = null, cgTap = -99;
function coastMobileCallouts(ctx, w, h, st, chips, hov, zoneTop, zoneBot) {
	if (st.tapAt !== cgTap) { cgTap = st.tapAt; const [mx, my] = st.mouse; let best = null, bd = 40; hov.forEach(e => { const d = Math.hypot(e.x - mx, e.y - my); if (d < bd) { bd = d; best = e; } }); cgPick = best ? { title: best.title, until: st.time + 6 } : null; }
	const cw = w - 28, x = 12;
	const picked = cgPick && st.time < cgPick.until && hov.find(e => e.title === cgPick.title);
	const cp = picked ? { anchor: [picked.x, picked.y], title: picked.title, lines: picked.lines, t: 1, ink: true } : chips.filter(c => c.t > 0).sort((p, q) => (p.ink ? 1 : 0) - (q.ink ? 1 : 0))[0];
	if (picked) ring(ctx, picked.x, picked.y, 13 + Math.sin(st.time * 6) * 2, 1, RED, 2);
	if (!cp) return;
	const fit = clamp(Math.floor((zoneBot + 30 - zoneTop - 30) / 16.5), 1, 3), lines = cp.lines.slice(0, fit), ch = 30 + lines.length * 16.5, y = Math.max(zoneTop, zoneBot - ch - 10); // small phones: fewer lines, never over the map
	line(ctx, cp.anchor[0], cp.anchor[1], clamp(cp.anchor[0], x + 20, x + cw - 20), y + ch, cp.t, RED, 1.2);
	chip(ctx, x, y, cp.title, lines, cp.t, { w: cw, size: 11, tapeColor: cp.ink ? INK : RED, rot: 0 });
}

/* ======================= END ======================= */
function drawEnd4(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, u = Math.min(w, h), a = (k, d = 0.9) => smooth(t, k, k + d);
	const mob = isMob(w, h); // phone: the ensō frames the headline only, the slash runs down the right edge, clear of phone + email
	if (!mob) enso(ctx, w / 2, h / 2, u * 0.46, u * 0.07, a(0, 1.4), 13, INK, -2.0, 5.5);
	paintReveal(ctx, w, h, "end-slash" + (mob ? "-m" : ""), g => slash(g, mob ? w - 16 : w * 0.84, -30, h + 30, mob ? 22 : u * 0.1, 1, 19), a(0.4, 0.55), [0, -30], [0, h + 30]);
	dotGradient(ctx, w * 0.05, h * 0.08, u * 0.35, u * 0.14, 0.3, 11, 5, a(0.8));
	inkSplash(ctx, w * 0.18, h * 0.8, u * 0.04, a(1, 0.4), 23, INK, -0.6);
	crows(ctx, w * 0.66, h * 0.16, 9, time, a(1.2, 1));
	barcode(ctx, w * 0.06, h * 0.86, w * 0.12, h * 0.04, a(1, 1), 3, INK, "END OF FILE · PRINT ME");
}
