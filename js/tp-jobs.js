/* tp-jobs.js — the rest of the career, one screen each (F4 engine). Same contract as tp-f4.js:
   draw*(ctx, w, h, st) with st = { tChap, time, mouse }. Everything builds in on its own, then loops. */

/* ---------- shared bits ---------- */
let CROPPING = false; // true while mobileCrop renders a desktop scene: its left-column title is replaced by the phone title
function header(ctx, w, h, a, top, bottom, tapeTxt) {
	if (CROPPING) { const size = Math.min(w * 0.072, h * 0.125); return h * 0.16 + size * (bottom ? 1.55 : 0.55) + 26; }
	if (isMob(w, h)) { // phone: title stacked at the top, under the progress bar
		const size = Math.min(w * 0.12, 54), y = MOB.top + size * 0.9;
		stencilType(ctx, w * 0.05, y, top, size, INK, a(0, 0.5));
		if (bottom) bigType(ctx, w * 0.05, y + size * 0.98, bottom, size, RED, a(0.1, 0.5));
		const ty = y + size * (bottom ? 1.5 : 0.5); tape(ctx, w * 0.05, ty, tapeTxt, -0.02, a(0.4, 0.6), INK, PAPER, 10);
		return ty + 22;
	}
	const size = Math.min(w * 0.072, h * 0.125), y = h * 0.16;
	stencilType(ctx, w * 0.05, y, top, size, INK, a(0, 0.5));
	if (bottom) bigType(ctx, w * 0.05, y + size * 0.98, bottom, size, RED, a(0.1, 0.5));
	const ty = y + size * (bottom ? 1.55 : 0.55);
	tape(ctx, w * 0.06, ty, tapeTxt, -0.03, a(0.4, 0.6), INK, PAPER, 13);
	return ty + 26; // first free y under the title
}
/* ---------- phone: show the art area of a desktop scene, scaled to stay readable ----------
   The desktop draw function renders into a "virtual desktop" (VW × VH) whose art region
   [x0, y0, x1, y1] (fractions) is mapped into the stage between the phone title and the text card.
   o.beats: several regions that alternate (crossfade) for busy scenes. */
function mobileCrop(ctx, w, h, st, fn, o) {
	paper(ctx, w, h);
	const a = (k, d = 0.9) => smooth(st.tChap, k, k + d), yb = header(ctx, w, h, a, ...o.title);
	const SY = yb + 4, SH = Math.max(120, h - MOB.peek - 8 - SY), beats = o.beats || [o.region], per = o.per || 9;
	const tc = Math.max(0, st.tChap), bi = Math.floor(tc / per) % beats.length, bf = tc % per, xf = beats.length > 1 ? smooth(bf, per - 0.7, per) : 0;
	const drawBeat = (R, alpha, beat) => {
		if (alpha <= 0) return;
		const [x0, y0, x1, y1] = R, s0 = o.s || 0.78, VW = w / ((x1 - x0) * s0), VH = clamp(SH / ((y1 - y0) * s0), VW / 2.2, VW / 1.4);
		const s = Math.min(w / ((x1 - x0) * VW), SH / ((y1 - y0) * VH)), tx = (w - (x1 - x0) * VW * s) / 2 - x0 * VW * s, ty = SY + (SH - (y1 - y0) * VH * s) / 2 - y0 * VH * s;
		const cx0 = Math.max(0, tx + x0 * VW * s), cy0 = Math.max(SY, ty + y0 * VH * s); // clip to the crop itself, so neighbouring desktop art never peeks in at the sides
		ctx.save(); ctx.beginPath(); ctx.rect(cx0, cy0, Math.min(w, tx + x1 * VW * s) - cx0, Math.min(SY + SH, ty + y1 * VH * s) - cy0); ctx.clip(); ctx.globalAlpha = alpha; ctx.translate(tx, ty); ctx.scale(s, s);
		CROPPING = true; try { fn(ctx, VW, VH, { ...st, mouse: [(st.mouse[0] - tx) / s, (st.mouse[1] - ty) / s], virtual: true, beat }); } finally { CROPPING = false; }
		ctx.restore();
	};
	if (xf < 1) drawBeat(beats[bi], 1, bi); // the paper fill inside each beat keeps the crossfade clean
	if (xf > 0) drawBeat(beats[(bi + 1) % beats.length], xf, (bi + 1) % beats.length);
	if (beats.length > 1) beats.forEach((_, i) => { ctx.save(); ctx.globalAlpha = a(1, 0.6); ctx.fillStyle = i === (xf > 0.5 ? (bi + 1) % beats.length : bi) ? RED : INK; ctx.beginPath(); ctx.arc(w / 2 + (i - (beats.length - 1) / 2) * 14, SY + SH - 6, 3, 0, TAU); ctx.fill(); ctx.restore(); });
}
const MOBILE_CROP = {
	drawGuest: { title: ["GUEST", "XP", "2025 — NOW · FOUNDER & CTO · GÖTEBORG"], region: [0.33, 0.06, 0.995, 0.95] },
	drawBRP: { title: ["BRP", "SYSTEMS", "2024 — 2025 · CTO INSERT COIN · GÖTEBORG"], region: [0.3, 0.03, 0.995, 0.95] },
	drawCoin: { title: ["INSERT", "COIN", "2018 — 2024 · CHIEF TECHNICAL OFFICER"], region: [0.385, 0.03, 0.975, 0.6] }, // phone: the rules engine, leaderboard and badges only
	drawRuter: { title: ["RUTER", "OSLO", "2019 · CLOUD ARCHITECT · CONSULTANT, CBO2"], region: [0.4, 0.03, 0.92, 0.88] },
	drawStena: { title: ["STENA", "IT", "2017 — 2018 · CLOUD ARCHITECT · CBO2"], region: [0.42, 0.04, 0.97, 0.93] },
	drawImprofy: { title: ["IMPROFY", "ANALYTICS", "2016 — 2017 · LEAD SOFTWARE DEVELOPER"], region: [0.42, 0.04, 0.89, 0.93] },
	drawEricsson: { title: ["ERICSSON", "MOBILITY", "2013 — 2014 · SOFTWARE DEVELOPER · HIQ"], region: [0.41, 0.06, 0.7, 0.93] }, // phone: the smart-home half only (house, EV, spot price)
};
const viaCrop = (name, fn) => (ctx, w, h, st) => (isMob(w, h) && !st.virtual ? mobileCrop(ctx, w, h, st, fn, MOBILE_CROP[name]) : fn(ctx, w, h, st));
function panel(ctx, x, y, pw, ph, t, rot = 0) {
	if (t <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= smooth(t, 0, 0.3);
	ctx.fillStyle = INK; ctx.fillRect(4, 5, pw, ph); ctx.fillStyle = "#f7f2e8"; ctx.fillRect(0, 0, pw, ph); ctx.restore();
}
function stamp(ctx, x, y, text, t, rot = -0.18, color = RED, size = 28) {
	if (t <= 0) return; const s = lerp(1.7, 1, easeInOut(smooth(t, 0, 0.45)));
	ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= smooth(t, 0, 0.3);
	ctx.font = `${size}px Anton`; const tw = ctx.measureText(text).width;
	ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.strokeRect(-tw / 2 - 12, -size * 0.62, tw + 24, size * 1.24); ctx.lineWidth = 1; ctx.strokeRect(-tw / 2 - 7, -size * 0.52, tw + 14, size * 1.04);
	ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 0, size * 0.04); ctx.restore();
}
function gear(ctx, x, y, r, n, rot, t, color = INK) {
	if (t <= 0) return; const P = [];
	for (let i = 0; i < n * 4; i++) { const an = rot + (i / (n * 4)) * TAU, rr = i % 4 < 2 ? r : r * 0.8; P.push([x + Math.cos(an) * rr, y + Math.sin(an) * rr]); }
	ctx.save(); ctx.globalAlpha *= smooth(t, 0, 0.5); fillPoly(ctx, P, PAPER, 1);
	hatch(ctx, g => polyPath(g, P), 0.7, 4, 1, color, 0.8, [x - r, y - r, 2 * r, 2 * r]);
	ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath(); polyPath(ctx, P); ctx.stroke();
	ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
}
function txt(ctx, x, y, s, size, color = INK, font = "Special Elite", align = "left", a = 1) {
	if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.font = `${size}px ${font.includes(" ") ? `"${font}"` : font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y); ctx.restore();
}
// dotted map from any set of lon/lat polygons (dotMap() in tp-art always uses GEO)
const _pd = {};
function polyDots(key, polys, view, x, y, w, h, gap) {
	const k0 = key + [x, y, w, h, gap].map(Math.round).join(","); if (_pd[k0]) return _pd[k0];
	const k = Math.cos((((view.lat0 + view.lat1) / 2) * Math.PI) / 180), sw = (view.lon1 - view.lon0) * k, sh = view.lat1 - view.lat0, s = Math.min(w / sw, h / sh);
	const ox = x + (w - sw * s) / 2, oy = y + (h - sh * s) / 2, proj = (lon, lat) => [ox + (lon - view.lon0) * k * s, oy + (view.lat1 - lat) * s];
	const c = document.createElement("canvas"); c.width = Math.ceil(x + w); c.height = Math.ceil(y + h); const g = c.getContext("2d"); g.fillStyle = "#000";
	for (const poly of polys) { g.beginPath(); poly.forEach(([lo, la], i) => { const [px, py] = proj(lo, la); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.fill(); }
	const d = g.getImageData(0, 0, c.width, c.height).data, dots = [];
	for (let row = 0, yy = y + gap / 2; yy < y + h; yy += gap, row++) for (let xx = x + gap / 2 + (row % 2 ? gap / 2 : 0); xx < x + w; xx += gap) dots.push([xx, yy, d[(Math.floor(yy) * c.width + Math.floor(xx)) * 4 + 3] > 100]);
	return (_pd[k0] = { proj, dots, gap });
}

/* ======================= BRP SYSTEMS — one engine, rolled out ======================= */
const BRP_T = ["GYM", "SWIM", "PADEL", "CLIMB", "GOLF", "SPA", "TENNIS", "YOGA", "BOWLING"];
function drawBRP(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, u = Math.min(w, h), a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "BRP", "SYSTEMS", "2024 — 2025 · CTO INSERT COIN · GÖTEBORG");
	if (!st.virtual) typeBlock(ctx, w * 0.06, yb + 14, ["> acquired by BRP Systems · Nordic Capital", "> +3 weeks: Wonder live, every client", "> BRP Loyalty: client by client"], a(0.8, 1.6), 13);
	const cx = w * 0.68, cy = h * 0.5, R = Math.min(w * 0.25, h * 0.4), core = u * 0.085;
	const p = Math.max(0, t - 1.4) % 24, out = 1 - smooth(p, 21.5, 23.5);
	const brp = BRP_T.map((n, i) => { const an = lerp(-2.8, -0.6, i / 8); return { x: cx + Math.cos(an) * R, y: cy + Math.sin(an) * R * 0.82, s: 0.8 + i * 1.5, n }; });
	const r5 = rng(5), won = Array.from({ length: 16 }, (_, j) => { const an = lerp(0.35, 2.8, j / 15), rr = R * (0.78 + r5() * 0.25); return { x: cx + Math.cos(an) * rr, y: cy + Math.sin(an) * rr * 0.8, s: 7 }; });
	dotGradient(ctx, cx - R * 1.05, cy + R * 0.15, R * 0.7, R * 0.3, -0.4, 10, 4.2, a(1.2));
	[...brp.map(n => [n, INK]), ...won.map(n => [n, RED])].forEach(([n, col], i) => {
		line(ctx, cx, cy, n.x, n.y, a(0.5, 1), "rgba(20,18,16,.16)", 1);
		const lit = smooth(p, n.s, n.s + 0.7) * out; n.lit = lit;
		line(ctx, cx, cy, n.x, n.y, lit, col, 1.4);
		if (lit > 0.95) { ctx.save(); ctx.fillStyle = col; for (let k = 0; k < 2; k++) { const f = (time * 0.4 + i * 0.31 + k * 0.5) % 1, q = lerpP([n.x, n.y], [cx, cy], f); ctx.beginPath(); ctx.arc(q[0], q[1], 2.2, 0, TAU); ctx.fill(); } ctx.restore(); }
	});
	// Wonder: everything in one go
	if (p > 6.6 && p < 8.6) { const k = smooth(p, 6.6, 8.4); ctx.save(); ctx.globalAlpha = 1 - k; ring(ctx, cx, cy, lerp(core, R * 1.15, k), 1, RED, 1 + 4 * (1 - k)); ctx.restore(); }
	const na = a(0.6, 0.8);
	ctx.save(); ctx.globalAlpha = na;
	brp.forEach((n, i) => { ctx.fillStyle = n.lit > 0.5 ? INK : PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.fillRect(n.x - 8, n.y - 8, 16, 16); ctx.strokeRect(n.x - 8, n.y - 8, 16, 16); });
	won.forEach(n => { ctx.fillStyle = n.lit > 0.5 ? RED : PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(n.x, n.y, 5.5, 0, TAU); ctx.fill(); ctx.stroke(); });
	ctx.restore();
	brp.forEach((n, i) => tape(ctx, n.x - 16, n.y - 18, n.n, 0, a(0.9 + i * 0.05, 0.5), n.lit > 0.5 ? INK : PAPER, n.lit > 0.5 ? PAPER : INK, 10));
	// the core
	const hx = ngon(cx, cy, core, 6, 0), ca = a(0.2, 0.8);
	fillPoly(ctx, hx, INK, ca); pencil(ctx, ngon(cx, cy, core * 1.12, 6, 0), ca, 8, INK, 1.2, 2, true);
	ctx.save(); ctx.globalAlpha = ca; ctx.strokeStyle = RED; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -time * 12; ctx.beginPath(); ctx.arc(cx, cy, core * 1.45, 0, TAU); ctx.stroke(); ctx.restore();
	txt(ctx, cx, cy - core * 0.02, "LOYALTY", core * 0.36, PAPER, "Anton", "center", ca); txt(ctx, cx, cy + core * 0.34, "ENGINE", core * 0.36, PAPER, "Anton", "center", ca);
	tape(ctx, cx - R * 0.5, cy - R * 0.82 - 46, "BRP LOYALTY · CLIENT BY CLIENT", -0.02, a(1, 0.6), INK, PAPER, 12);
	const wa = smooth(p, 7, 7.6) * out;
	tape(ctx, cx - R * 0.42, cy + R * 0.82 + 52, "WONDER · EVERY CLIENT · ONE GO", 0.02, wa, RED, PAPER, 12);
	marker(ctx, cx + R * 0.45, cy + R * 0.82 + 56, "+3 weeks", -0.05, wa, RED, 22);
	stamp(ctx, cx + R * 0.62, cy - R * 1.1, "ACQUIRED 2024", a(1.6, 0.6), -0.18, RED, 24);
	crows(ctx, cx - R * 0.95, cy - R * 0.95, 7, time, a(1.8, 1), 4);
}

/* ======================= INSERT COIN — GWEN, the rules engine ======================= */
const EVT = [["workout.completed", "FREELETICS"], ["chapter.read", "STORYTEL"], ["recipe.cooked", "DIET DOCTOR"], ["class.booked", "ACTIC"], ["steps.logged", "SKF"], ["round.played", "MR GREEN"], ["session.done", "TWIIK"]];
const REWARD = ["+50 XP", "STREAK ×7", "BADGE · IRON WEEK", "LEVEL UP", "CHALLENGE ✓"];
const RULE = ["WHEN event = workout.completed", "AND  streak(user) >= 7 days", "AND  any.field ~ anything", "THEN badge('iron week')", "     + 50 xp · level up", "     push('7 days straight!')"];
function coin(ctx, x, y, r, time, t) {
	if (t <= 0) return; const sx = Math.cos(time * 1.6);
	ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.05, Math.abs(sx)), 1); ctx.globalAlpha *= smooth(t, 0, 0.5);
	ctx.fillStyle = sx > 0 ? PAPER : RED; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
	ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, TAU); ctx.stroke(); ctx.fillStyle = sx > 0 ? INK : PAPER;
	for (let k = 0; k < 28; k++) { const an = (k / 28) * TAU; ctx.beginPath(); ctx.arc(Math.cos(an) * r * 0.9, Math.sin(an) * r * 0.9, 1.6, 0, TAU); ctx.fill(); }
	ctx.font = `${r * 0.75}px Anton`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("IC", 0, r * 0.04); ctx.restore();
}
function drawCoin(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, u = Math.min(w, h), a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "INSERT", "COIN", "2018 — 2024 · CHIEF TECHNICAL OFFICER · GÖTEBORG");
	const cr = Math.min(52, u * 0.06);
	if (!st.virtual) coin(ctx, w * 0.06 + cr, yb + cr + 14, cr, time, a(0.6, 0.6));
	if (!st.virtual) typeBlock(ctx, w * 0.06 + cr * 2 + 26, yb + 34, ["> team: 10 → 40", "> clients: health · fitness · reading", "> exit 2024 · tech DD ✓"], a(0.8, 1.6), 13);
	// rules engine panel + gears
	const EX = w * 0.545, EY = h * 0.1, EW = w * 0.22, EH = h * 0.34, x0 = w * 0.43, P = 1.6;
	gear(ctx, EX + EW - 6, EY - 4, u * 0.06, 10, time * 0.5, a(0.4));
	gear(ctx, EX + EW + u * 0.075, EY + u * 0.06, u * 0.038, 7, -time * 0.5 * (10 / 7) + 0.2, a(0.5));
	panel(ctx, EX, EY, EW, EH, a(0.3, 0.6), -0.01);
	tape(ctx, EX + 14, EY + 6, "GWEN · GAMIFY THE WORLD ENGINE", -0.02, a(0.5, 0.6), INK, PAPER, 12);
	const fire = t > 2 ? 1 - smooth((time % P) / P, 0, 0.5) : 0;
	RULE.forEach((s, i) => txt(ctx, EX + 14, EY + 44 + i * 22, s, Math.min(13, EW / 24), i === 2 ? RED : INK, "Special Elite", "left", a(0.8 + i * 0.15, 0.4)));
	if (fire > 0) { ring(ctx, EX + EW - 30, EY + EH - 26, 12 + (1 - fire) * 10, 1, RED, 2 * fire); txt(ctx, EX + EW - 64, EY + EH - 46, "FIRED", 11, RED, "Special Elite", "left", fire); }
	// event log on the left: oldest at the top slides into the engine
	if (t > 1.6) {
		const n = Math.floor(time / P), fr = (time % P) / P;
		for (let k = 0; k < 7; k++) {
			const s = k - fr, id = n + k, [ev, cl] = EVT[id % EVT.length], ya = EY + 30 + Math.max(0, s) * 40;
			const xa = s < 0 ? lerp(x0, EX + 10, -s) : x0, al = (s < 0 ? 1 + s : 1) * a(1.6, 0.6) * (s > 5.5 ? 6.5 - s : 1);
			if (al <= 0 || ya > EY + EH + 20) continue;
			ctx.save(); ctx.globalAlpha *= al; tape(ctx, xa + 10, ya, ev, 0, 1, INK, PAPER, 10); txt(ctx, xa + 10, ya + 15, cl, 9, RED); ctx.restore();
		}
		// a reward flies out to the leaderboard
		const rw = REWARD[n % REWARD.length], f = easeInOut(clamp(fr * 1.4)), from = [EX + EW, EY + EH * 0.55], to = [w * 0.79 + 44 + w * 0.09 * 0.6, EY + 96 + 14 + 24 * 2];
		const q = lerpP(from, to, f); ctx.save(); ctx.globalAlpha *= 1 - smooth(fr, 0.7, 0.95); tape(ctx, q[0], q[1] - Math.sin(f * Math.PI) * 30, rw, 0.02, 1, RED, PAPER, 11); ctx.restore();
	}
	// leaderboard: YOU climbs every week
	const OX = w * 0.79, OY = EY + 96, wk = Math.max(0, t - 1.5), wkN = Math.floor(wk / 16), wp = wk % 16;
	const you = lerp(0.42, 0.98, smooth(wp, 0.5, 13)) - 0.55 * smooth(wp, 15, 16), others = [0.92, 0.8, 0.66, 0.54], names = ["SARA", "JON", "LI", "ANNA"];
	tape(ctx, OX, OY - 14, `LEADERBOARD · WEEK ${23 + wkN}`, -0.02, a(1, 0.6), INK, PAPER, 11);
	const rows = [{ n: "YOU", v: you, pos: others.reduce((s, o) => s + (1 - smooth(you, o - 0.03, o + 0.03)), 0) }, ...others.map((o, j) => ({ n: names[j], v: o, pos: j + smooth(you, o - 0.03, o + 0.03) }))];
	const la = a(1.1, 0.8), BW = w * 0.09;
	rows.forEach(r => { const y = OY + 14 + r.pos * 24, me = r.n === "YOU"; txt(ctx, OX, y + 9, r.n, 11, me ? RED : INK, "Special Elite", "left", la); ctx.save(); ctx.globalAlpha *= la; ctx.fillStyle = me ? RED : INK; ctx.fillRect(OX + 44, y, BW * r.v * smooth(t, 1.2, 2.2), 10); ctx.restore(); });
	// badges
	["IW", "EB", "BW"].forEach((s, i) => { const bx = OX + 20 + i * 50, by = OY + 160, ba = smooth(wp, 3 + i * 3, 3.5 + i * 3) * (1 - smooth(wp, 15, 16)) * la, hx = ngon(bx, by, 19 * (0.6 + 0.4 * ba), 6); if (ba <= 0) return; fillPoly(ctx, hx, i === 1 ? RED : INK, ba); pencil(ctx, ngon(bx, by, 23, 6), ba, 30 + i, INK, 1, 2, true); txt(ctx, bx, by + 5, s, 13, PAPER, "Anton", "center", ba); });
	txt(ctx, OX, OY + 200, "badges · streaks · levels", 10, INK, "Special Elite", "left", la);
	marker(ctx, EX, EY + EH + 38, "it could reward anything.", -0.03, a(2.2, 1), RED, 20);
	if (st.virtual) return; // phone shows the engine half only
	// retention: without vs with GWEN (shape only — no numbers)
	const X0 = w * 0.46, X1 = w * 0.87, Y0 = h * 0.62, Y1 = h * 0.9, cA = a(1.3, 0.6);
	pencil(ctx, [[X0, Y0 - 6], [X0, Y1], [X1, Y1]], cA, 41, INK, 1.4, 2);
	const curve = top => Array.from({ length: 61 }, (_, i) => { const x = i / 60, v = 1 - top * (1 - Math.exp(-4 * x)) + Math.sin(i * 1.7) * 0.008; return [lerp(X0, X1, x), Y1 - v * (Y1 - Y0) * 0.92]; });
	ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 2; drawPoly(ctx, curve(0.74), a(1.5, 1.6)); ctx.strokeStyle = RED; ctx.lineWidth = 3.4; drawPoly(ctx, curve(0.36), a(2, 1.8)); ctx.restore();
	tape(ctx, X0 + 10, Y0 - 16, "RETENTION", -0.02, cA, RED, PAPER, 12);
	txt(ctx, X1 - 90, Y1 - (Y1 - Y0) * 0.92 * 0.26 + 18, "without", 11, INK, "Special Elite", "left", a(3, 0.6));
	txt(ctx, X1 - 90, Y1 - (Y1 - Y0) * 0.92 * 0.64 - 10, "with GWEN", 12, RED, "Special Elite", "left", a(3.6, 0.6));
	txt(ctx, X0, Y1 + 16, "day 0", 10, INK, "Special Elite", "left", cA); txt(ctx, X1, Y1 + 16, "day 90", 10, INK, "Special Elite", "right", cA);
	[["ACTIVITY", 0], ["CONVERSION", 1]].forEach(([s, i]) => { const bx = X0 + (X1 - X0) * (0.42 + i * 0.25), ba = a(2.6 + i * 0.3, 0.8); tape(ctx, bx, Y0 + 10, s + " ↑", 0.01, ba, INK, PAPER, 11); });
}

/* ======================= RUTER — tickets as an event stream ======================= */
const RUT_EVT = ["ticket.sold", "ticket.validated", "vehicle.position", "fare.calculated"];
const CONSUMERS = [{ n: "pricing", p: 0, lag: 2 }, { n: "validation", p: 1, lag: 1 }, { n: "travel-planner", p: 2, lag: 4 }, { n: "analytics", p: 0, lag: 7 }];
function drawRuter(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "RUTER", "OSLO", "2019 · CLOUD ARCHITECT · CONSULTANT, CBO2");
	// where: a small dotted Norway
	const mx = w * 0.05, my = yb + 4, mw = w * 0.26, mh = Math.max(90, h * 0.55 - my), nm = dotMap({ lon0: 4.5, lon1: 19.5, lat0: 57.6, lat1: 63.8 }, mx, my, mw, mh, 5);
	paintReveal(ctx, w, h, "ruter-map", g => drawDotMap(g, nm, 1, [mx, my]), a(0.6, 0.8), [mx, 0], [mx + mw, 0]);
	const os = nm.proj(10.75, 59.91); target(ctx, os[0], os[1], 14, 2, a(1.2, 0.8), RED, 1.2); disc(ctx, os[0], os[1], 4, a(1.3, 0.4)); tape(ctx, os[0] + 22, os[1] + 4, "OSLO", 0, a(1.4, 0.5), RED, PAPER, 11);
	// the network: four lines sharing one central tunnel
	const ty = h * 0.33, x0 = w * 0.58, x1 = w * 0.73;
	const WP = [[w * 0.45, h * 0.08], [w * 0.43, h * 0.2], [w * 0.44, h * 0.44], [w * 0.49, h * 0.53]], EP = [[w * 0.87, h * 0.07], [w * 0.88, h * 0.2], [w * 0.87, h * 0.42], [w * 0.83, h * 0.52]];
	const L = WP.map((wp, i) => { const o = (i - 1.5) * 7; return [...quadPath(wp, [w * 0.53, ty + o], [x0, ty + o], 24), ...quadPath([x1, ty + o], [w * 0.78, ty + o], EP[i], 24)]; });
	L.forEach((P, i) => { ctx.save(); ctx.strokeStyle = i % 2 ? RED : INK; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.lineJoin = "round"; drawPoly(ctx, P, a(0.3 + i * 0.15, 1.2)); ctx.restore(); });
	const S = []; L.forEach(P => [0, 10, 18, 31, 39, 49].forEach(k => S.push(P[k])));
	const sa = a(1.2, 0.6);
	ctx.save(); ctx.globalAlpha = sa; ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; S.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); ctx.stroke(); });
	["NATIONALTHEATRET", "STORTINGET", "JERNBANETORGET"].forEach((n, i) => { const x = lerp(x0, x1, 0.12 + i * 0.38); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.roundRect(x - 6, ty - 17, 12, 34, 6); ctx.fill(); ctx.stroke(); ctx.save(); ctx.translate(x - 2, ty - 24); ctx.rotate(-0.6); ctx.fillStyle = INK; ctx.font = "10px 'Special Elite'"; ctx.fillText(n, 0, 0); ctx.restore(); });
	ctx.restore();
	// trains
	if (sa > 0) L.forEach((P, i) => { for (let k = 0; k < 2; k++) { const f = (time * 0.03 * (1 + i * 0.12) + i * 0.21 + k * 0.5) % 1, [x, y, an] = along(P, easeInOut(f < 0.5 ? f * 2 : 2 - f * 2)); ctx.save(); ctx.globalAlpha = sa; ctx.translate(x, y); ctx.rotate(an); ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.fillRect(-9, -4, 18, 8); ctx.strokeRect(-9, -4, 18, 8); ctx.restore(); } });
	// kafka topic: three partitions, append-only
	const KX0 = w * 0.45, KX1 = w * 0.8, RY = h * 0.66, RG = h * 0.068, RH = h * 0.042, cw = 26, ka = a(1.4, 0.6), PER = 0.8, LAT = 1.5;
	tape(ctx, KX0, RY - 18, "topic: ticket-events · 3 partitions · kafka on kubernetes (aws)", -0.01, ka, INK, PAPER, 11);
	const idArr = Math.floor((time - LAT) / PER);
	for (let p = 0; p < 3; p++) {
		const y = RY + p * RG, idp = idArr - (((idArr - p) % 3) + 3) % 3, off = Math.floor(idp / 3) + 4180, sl = smooth(time - (idp * PER + LAT), 0, 0.35);
		txt(ctx, KX0 - 28, y + RH * 0.65, "P" + p, 12, INK, "Special Elite", "left", ka);
		ctx.save(); ctx.globalAlpha = ka; ctx.beginPath(); ctx.rect(KX0, y - 2, KX1 - KX0, RH + 4); ctx.clip();
		for (let j = 0; j < (KX1 - KX0) / cw + 2; j++) {
			const x = KX1 - cw * (j + 1) + cw * (1 - sl), o = off - j; if (o < 0) continue;
			const hot = j === 0 ? 1 - smooth(time - (idp * PER + LAT), 0.4, 1.4) : 0;
			ctx.fillStyle = hot > 0 ? RED : PAPER; ctx.globalAlpha = ka * (hot > 0 ? 0.35 + hot * 0.65 : 1); ctx.fillRect(x + 1, y, cw - 2, RH); ctx.globalAlpha = ka; ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(x + 1, y, cw - 2, RH);
			ctx.fillStyle = INK; ctx.font = "9px 'Special Elite'"; ctx.textAlign = "center"; ctx.fillText(o % 1000, x + cw / 2, y + RH * 0.62);
		}
		ctx.restore();
		pencil(ctx, [[KX0, y - 2], [KX1, y - 2], [KX1, y + RH + 2], [KX0, y + RH + 2]], ka, 60 + p, INK, 1.2, 2, true);
	}
	// consumers read at their own pace
	CONSUMERS.forEach((c, i) => { const x = KX1 - cw * (c.lag + 0.5), y = RY + c.p * RG - 4; ctx.save(); ctx.globalAlpha = ka; ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(x - 5, y - 7); ctx.lineTo(x + 5, y - 7); ctx.lineTo(x, y); ctx.fill(); ctx.restore(); tape(ctx, KX1 + 16, RY + i * RG * 0.75 + 8, "→ " + c.n, 0, a(1.8 + i * 0.15, 0.5), i % 2 ? PAPER : INK, i % 2 ? INK : PAPER, 10); });
	// events: a station emits, the event lands at the end of its partition
	if (t > 1.6) for (let id = Math.floor(time / PER) - 3; id <= Math.floor(time / PER); id++) {
		const age = time - id * PER, st0 = S[(id * 7919) % S.length], p = ((id % 3) + 3) % 3, dst = [KX1 - cw / 2, RY + p * RG + RH / 2];
		if (age < 0 || age > LAT + 0.1) continue;
		if (age < 0.9) tape(ctx, st0[0] + 8, st0[1] - 10, RUT_EVT[(id * 31) % 4], 0, 1 - smooth(age, 0.6, 0.9), RED, PAPER, 9);
		const f = easeInOut(clamp((age - 0.2) / (LAT - 0.2))), q = quadPath(st0, [lerp(st0[0], dst[0], 0.5), Math.max(st0[1], dst[1]) + 40], dst, 30)[Math.round(f * 30)];
		ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, TAU); ctx.fill(); ctx.restore();
	}
	crows(ctx, w * 0.62, h * 0.12, 7, time, a(2, 1), 4);
}

/* ======================= STENA IT — ferries, A/B/C tests, terraform ======================= */
const ROUNDS = [{ n: "CALL TO ACTION", v: ["BOOK", "BOOK NOW →", "FROM 499 :-"], win: 2 }, { n: "PACKAGING", v: ["CABIN", "CABIN + DINNER", "CABIN + SPA"], win: 1 }, { n: "PRICE DISPLAY", v: ["499 :-", "FROM 499 :-", "2 × 299 :-"], win: 0 }];
function drawStena(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "STENA", "IT", "2017 — 2018 · CLOUD ARCHITECT · CONSULTANT, CBO2");
	typeBlock(ctx, w * 0.06, yb + 14, ["> terraform plan", "+ aws_ecs_service.booking", "+ aws_rds_cluster.sales", "+ aws_cloudfront.abc_test", "Plan: 23 to add, 0 to destroy.", "> terraform apply ✓"], a(0.8, 2.2), 13);
	// A/B/C test rounds
	const rp = Math.max(0, t - 1.2), ri = Math.floor(rp / 10) % 3, p = rp % 10, R = ROUNDS[ri], fade = t < 1.2 ? 1 : smooth(p, 0, 0.5) * (1 - smooth(p, 9.3, 10));
	tape(ctx, w * 0.44, h * 0.07, `A/B/C TEST ${ri + 1}/3 · ${R.n}`, -0.02, a(0.6, 0.6), RED, PAPER, 13);
	const CW = w * 0.13, CH = h * 0.3, CY = h * 0.12;
	for (let i = 0; i < 3; i++) {
		const x = w * (0.44 + i * 0.15), ca = a(0.4 + i * 0.15, 0.6), win = i === R.win;
		panel(ctx, x, CY, CW, CH, ca, (i - 1) * 0.012);
		if (ca <= 0) continue;
		const band = rectPts(x + 8, CY + 8, CW - 16, CH * 0.24);
		hatch(ctx, g => polyPath(g, band), 0.8, 5, ca, INK, 1, bbox(band));
		txt(ctx, x + CW - 12, CY + CH * 0.24, "ABC"[i], 30, win && p > 6.6 ? RED : INK, "Anton", "right", ca);
		txt(ctx, x + 10, CY + CH * 0.4, "BOOK YOUR CROSSING", 10, INK, "Special Elite", "left", ca); txt(ctx, x + 10, CY + CH * 0.4 + 15, "GÖTEBORG → KIEL", 9, RED, "Special Elite", "left", ca);
		ctx.save(); ctx.globalAlpha = ca * 0.35; ctx.fillStyle = INK; [0.62, 0.68].forEach((v, k) => ctx.fillRect(x + 10, CY + CH * v, (CW - 20) * (k ? 0.6 : 0.85), 4)); ctx.restore();
		const bx = x + 10, by = CY + CH - 38, bw = CW - 20, bh = 26;
		ctx.save(); ctx.globalAlpha = ca; ctx.fillStyle = i === 0 ? INK : i === 2 ? RED : PAPER; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, bh); ctx.restore();
		txt(ctx, bx + bw / 2, by + 17, R.v[i], 11, i === 1 ? INK : PAPER, "Special Elite", "center", ca * fade);
		// live conversion
		const g = smooth(p, 0.6, 6.5), v = g * (win ? 0.92 : 0.5 + 0.14 * ((i + ri) % 2)) + Math.sin(time * 2 + i) * 0.02 * g;
		ctx.save(); ctx.globalAlpha = ca * fade; ctx.fillStyle = win && p > 6.5 ? RED : INK; ctx.fillRect(x, CY + CH + 16, CW * v, 9); ctx.restore();
		txt(ctx, x, CY + CH + 40, "conversion", 10, INK, "Special Elite", "left", ca * fade * 0.8);
		if (win) stamp(ctx, x + CW / 2, CY + CH * 0.55, "WINNER", smooth(p, 6.6, 7.3) * fade, -0.2, RED, 24);
	}
	// the sea, the route and the ferry
	const sx0 = w * 0.42, sx1 = w * 0.95, sea = a(0.5, 1);
	for (let k = 0; k < 6; k++) { const y0 = h * 0.72 + k * h * 0.035; ctx.save(); ctx.globalAlpha = sea * (0.55 - k * 0.06); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); for (let x = sx0; x <= sx1; x += 6) { const y = y0 + Math.sin(x * 0.03 + time * 1.2 + k * 1.3) * 3; x === sx0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore(); }
	const pL = [w * 0.45, h * 0.765], pR = [w * 0.89, h * 0.765];
	dashed(ctx, [pL, pR], a(1, 1), RED, 1.5, [6, 5]);
	target(ctx, pL[0], pL[1], 10, 2, a(1.1, 0.6), RED, 1.2); target(ctx, pR[0], pR[1], 10, 2, a(1.2, 0.6), RED, 1.2);
	tape(ctx, pL[0] - 10, pL[1] + 30, "GÖTEBORG", -0.02, a(1.2, 0.5), INK, PAPER, 11); tape(ctx, pR[0] - 50, pR[1] + 30, "KIEL", 0.02, a(1.3, 0.5), INK, PAPER, 11);
	const m = mask("ship", 300, 120, SH.ship), SW = w * 0.2, sc = SW / 300, f = (time / 26) % 2, dir = f < 1 ? 1 : -1, k = easeInOut(f < 1 ? f : 2 - f);
	const fx = lerp(pL[0], pR[0] - SW, k), fy = h * 0.765 - 120 * sc * 0.86 + Math.sin(time * 1.3) * 2;
	ctx.save(); ctx.globalAlpha = a(0.8, 1); if (dir < 0) { ctx.translate(fx + SW / 2, 0); ctx.scale(-1, 1); ctx.translate(-(fx + SW / 2), 0); }
	halftone(ctx, m, fx, fy, sc, 3.4, 1, INK, (px, py) => 0.5 + py * 0.45);
	line(ctx, fx + 4, fy + 120 * sc * 0.84, fx - 70, fy + 120 * sc * 0.86, 1, RED, 2); line(ctx, fx + 4, fy + 120 * sc * 0.9, fx - 40, fy + 120 * sc * 0.93, 1, RED, 1.2);
	ctx.restore();
	crows(ctx, w * 0.72, h * 0.6, 7, time, a(1.8, 1), 4);
}

/* ======================= IMPROFY — dashboards that find the bottleneck ======================= */
function drawImprofy(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "IMPROFY", "ANALYTICS", "2016 — 2017 · LEAD SOFTWARE DEVELOPER · GÖTEBORG");
	typeBlock(ctx, w * 0.06, yb + 14, ["> survey --to all-staff", "> analyse --by team --trend", "> find the bottleneck", "> fix the flow, measure again"], a(0.8, 1.8), 13);
	// bars
	let x = w * 0.44, y = h * 0.08, pw = w * 0.25, ph = h * 0.3;
	panel(ctx, x, y, pw, ph, a(0.3, 0.6), -0.01); tape(ctx, x + 14, y + 6, "ENGAGEMENT · BY TEAM", -0.02, a(0.5, 0.6), INK, PAPER, 11);
	const vals = [0.55, 0.72, 0.36, 0.81, 0.64, 0.47], teams = ["OPS", "HR", "SALES", "IT", "FIN", "R&D"], gw = (pw - 40) / 6;
	vals.forEach((v0, i) => { const v = v0 * smooth(t, 0.8 + i * 0.1, 1.8 + i * 0.1) + Math.sin(time * 0.8 + i) * 0.02, bx = x + 20 + i * gw, by = y + ph - 26, bh = (ph - 70) * v; ctx.save(); ctx.globalAlpha = a(0.6); ctx.fillStyle = i === 2 ? RED : INK; ctx.fillRect(bx + gw * 0.18, by - bh, gw * 0.64, bh); ctx.restore(); txt(ctx, bx + gw / 2, by + 15, teams[i], 9, INK, "Special Elite", "center", a(0.8)); });
	cross(ctx, x + 20 + 2.5 * gw, y + ph - 26 - (ph - 70) * 0.36 - 18, 6, a(2.2, 0.4), RED, 3);
	// donut
	const x2 = w * 0.71, pw2 = w * 0.16; panel(ctx, x2, y, pw2, ph, a(0.5, 0.6), 0.012); tape(ctx, x2 + 12, y + 6, "SURVEY", -0.02, a(0.7, 0.6), INK, PAPER, 11);
	const dc = [x2 + pw2 / 2, y + ph * 0.56], dr = Math.min(pw2, ph) * 0.27, segs = [[0.46, INK], [0.3, RED], [0.24, "rgba(20,18,16,.3)"]];
	let s0 = -Math.PI / 2; const dk = a(1, 1.2);
	segs.forEach(([v, c]) => { const s1 = s0 + v * TAU * dk; ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = dr * 0.5; ctx.beginPath(); ctx.arc(dc[0], dc[1], dr, s0, s1); ctx.stroke(); ctx.restore(); s0 = s0 + v * TAU; });
	txt(ctx, dc[0], dc[1] + 4, "1–5", 12, INK, "Anton", "center", dk);
	// trend: lead time drops after the fix
	const x3 = w * 0.44, y3 = h * 0.42, pw3 = w * 0.43, ph3 = h * 0.19;
	panel(ctx, x3, y3, pw3, ph3, a(0.7, 0.6), -0.006); tape(ctx, x3 + 14, y3 + 6, "PROCESS LEAD TIME · WEEKLY", -0.02, a(0.9, 0.6), INK, PAPER, 11);
	const pts = Array.from({ length: 25 }, (_, k) => [x3 + 24 + (k / 24) * (pw3 - 48), y3 + ph3 * 0.35 + ph3 * 0.5 * (1 - (0.75 + 0.08 * Math.sin(k * 1.1) - (k > 14 ? (k - 14) * 0.055 : 0)))]);
	ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = "round"; drawPoly(ctx, pts, a(1.2, 1.8)); ctx.restore();
	const fx = pts[14][0]; line(ctx, fx, y3 + 26, fx, y3 + ph3 - 8, a(2.6, 0.6), RED, 1.4, [4, 4]); txt(ctx, fx + 6, y3 + 36, "fix shipped", 11, RED, "Special Elite", "left", a(2.8, 0.6));
	const le = pts[24]; if (a(3, 0.3) > 0) { ring(ctx, le[0], le[1], 6 + Math.sin(time * 4) * 2, 1, RED, 1.5); disc(ctx, le[0], le[1], 3, 1); }
	// the flow + its bottleneck (loops)
	const y4 = h * 0.66, ph4 = h * 0.25, fa = a(0.9, 0.6), c = Math.max(0, t - 1.5) % 14;
	panel(ctx, x3, y4, pw3, ph4, fa, 0.006); tape(ctx, x3 + 14, y4 + 6, "APPROVAL FLOW", -0.02, a(1.1, 0.6), INK, PAPER, 11);
	const BN = ["REQUEST", "REVIEW", "APPROVE", "DELIVER"], gap = (pw3 - 40) / 4, bw = gap - 34, bh = 34, by = y4 + ph4 * 0.48;
	const box = i => x3 + 20 + i * gap;
	BN.forEach((n, i) => { const bx = box(i), hot = i === 1 && c > 5.5 && c < 11; ctx.save(); ctx.globalAlpha = fa; ctx.fillStyle = hot ? RED : PAPER; ctx.fillRect(bx, by, bw, bh); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(bx, by, bw, bh); ctx.restore(); txt(ctx, bx + bw / 2, by + 21, n, 10, hot ? PAPER : INK, "Special Elite", "center", fa); if (i < 3) arrow(ctx, bx + bw + 4, by + bh / 2, box(i + 1) - 4, by + bh / 2, fa, INK, 1.5, 0); });
	const q = c < 7 ? Math.floor(smooth(c, 0, 6) * 12) : Math.floor((1 - smooth(c, 8, 11)) * 12);
	ctx.save(); ctx.globalAlpha = fa; ctx.fillStyle = c < 8 ? RED : INK; for (let k = 0; k < q; k++) { ctx.beginPath(); ctx.arc(box(1) + 7 + (k % 6) * (bw / 6.5), by - 9 - Math.floor(k / 6) * 9, 3.2, 0, TAU); ctx.fill(); } ctx.restore();
	const bn = smooth(c, 5.5, 6.2) * (1 - smooth(c, 10.5, 11.5)); tape(ctx, box(1) - 6, by - 34, "BOTTLENECK", -0.03, bn * fa, RED, PAPER, 11);
	const fix = smooth(c, 7.4, 8.2) * (1 - smooth(c, 12.4, 13.6));
	if (fix > 0) { ctx.save(); ctx.globalAlpha = fix * fa; dashed(ctx, quadPath([box(0) + bw / 2, by + bh + 4], [box(1) + bw / 2, by + bh + 50], [box(2) + bw / 2, by + bh + 4], 30), 1, RED, 1.8, [5, 4]); ctx.restore(); txt(ctx, box(1) + bw / 2, by + bh + 44, "auto-approve < 10k", 10, RED, "Special Elite", "center", fix * fa); }
	for (let k = 0; k < 4; k++) { const f = (time * 0.12 + k * 0.25) % 1, px = lerp(box(0) + bw / 2, box(3) + bw / 2, f); disc(ctx, px, by - (k % 2 ? 0 : 0) + bh / 2 + 24, 2.5 * fa, 1, INK); }
	crows(ctx, w * 0.66, h * 0.05, 6, time, a(1.8, 1), 3);
}

/* ======================= HIQ — consulting: four builds, Laravel + JS ======================= */
const WINS = [
	{ x: 0.42, y: 0.075, n: "FASHION WEBSHOP", url: "localhost:8000/shop", k: "fashion" },
	{ x: 0.69, y: 0.105, n: "VVS WHOLESALE SHOP", url: "localhost:8000/products", k: "vvs" },
	{ x: 0.425, y: 0.525, n: "5POINTS · BUSINESS METRICS", url: "localhost:8000/dashboard", k: "metrics" },
	{ x: 0.695, y: 0.555, n: "HEALTH ARENA · TRAINING", url: "localhost:8000/classes", k: "fitness" },
];
function box(ctx, x, y, bw, bh, fill, stroke = INK, lw = 1) { if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, bw, bh); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, bw, bh); } }
const GARM = {
	dress: [[0.38, 0], [0.62, 0], [0.66, 0.12], [0.6, 0.32], [0.86, 1], [0.14, 1], [0.4, 0.32], [0.34, 0.12]],
	tee: [[0.3, 0], [0.42, 0.05], [0.58, 0.05], [0.7, 0], [1, 0.22], [0.86, 0.4], [0.76, 0.32], [0.76, 1], [0.24, 1], [0.24, 0.32], [0.14, 0.4], [0, 0.22]],
	coat: [[0.32, 0], [0.5, 0.12], [0.68, 0], [0.9, 0.12], [1, 1], [0.8, 1], [0.78, 0.45], [0.76, 1], [0.24, 1], [0.22, 0.45], [0.2, 1], [0, 1], [0.1, 0.12]],
	pants: [[0.2, 0], [0.8, 0], [0.88, 1], [0.6, 1], [0.5, 0.32], [0.4, 1], [0.12, 1]],
};
function garment(ctx, kind, x, y, gh, color) {
	const gw = gh * 0.72, P = GARM[kind].map(([u, v]) => [x - gw / 2 + u * gw, y + v * gh]);
	ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); polyPath(ctx, P); ctx.fill(); ctx.stroke();
	if (kind === "coat") { ctx.beginPath(); ctx.moveTo(x, y + gh * 0.12); ctx.lineTo(x, y + gh); ctx.stroke(); ctx.fillStyle = color === INK ? PAPER : INK; [0.4, 0.6, 0.8].forEach(v => { ctx.beginPath(); ctx.arc(x + gw * 0.06, y + gh * v, 1.6, 0, TAU); ctx.fill(); }); }
}
function siteFashion(ctx, x, y, cw, ch, k, time) {
	const kk = i => smooth(k, i * 0.12, i * 0.12 + 0.5), per = 2.4, n = Math.floor(time / per), f = (time % per) / per, act = n % 4, cart = 2 + (n % 7) + (f > 0.78 ? 1 : 0);
	// nav
	ctx.save(); ctx.globalAlpha *= kk(0);
	txt(ctx, x, y + 12, "ATELIER", 14, INK, "Anton"); ["WOMEN", "MEN", "SALE"].forEach((s, i) => txt(ctx, x + 70 + i * 46, y + 11, s, 8, i === 2 ? RED : INK));
	const bx = x + cw - 22, by = y + 1; box(ctx, bx, by + 4, 14, 11, PAPER, INK, 1.2); ctx.beginPath(); ctx.arc(bx + 7, by + 4, 4, Math.PI, TAU); ctx.stroke();
	const bump = 1 + 0.35 * (1 - smooth(f, 0.78, 0.95)) * (f > 0.78 ? 1 : 0); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(bx + 15, by + 3, 6 * bump, 0, TAU); ctx.fill(); txt(ctx, bx + 15, by + 6, String(cart), 8, PAPER, "Special Elite", "center");
	ctx.restore();
	// hero carousel
	const hy = y + 22, hh = ch * 0.34, SL = [["NEW SEASON", "coat"], ["WINTER SALE −30%", "dress"], ["LINEN · SS14", "tee"]], si = Math.floor(time / 4) % 3, sf = smooth(time % 4, 3.4, 4);
	ctx.save(); ctx.globalAlpha *= kk(1); ctx.beginPath(); ctx.rect(x, hy, cw, hh); ctx.clip();
	for (const [j, off] of [[si, -sf], [(si + 1) % 3, 1 - sf]]) {
		if (off <= -1 || off >= 1) continue; const ox = x + off * cw, [title, g] = SL[j];
		ctx.fillStyle = j === 1 ? RED : INK; ctx.globalAlpha *= 1; ctx.fillRect(ox, hy, cw, hh);
		hatch(ctx, gg => gg.rect(ox + cw * 0.55, hy, cw * 0.45, hh), 0.8, 6, 1, PAPER, 0.6, [ox + cw * 0.55, hy, cw * 0.45, hh]);
		txt(ctx, ox + 12, hy + hh * 0.46, title, Math.min(20, cw * 0.06), PAPER, "Anton"); txt(ctx, ox + 12, hy + hh * 0.46 + 16, "shop the collection →", 9, PAPER);
		garment(ctx, g, ox + cw * 0.77, hy + hh * 0.1, hh * 0.82, j === 1 ? INK : PAPER);
	}
	ctx.restore();
	[0, 1, 2].forEach(i => { ctx.save(); ctx.globalAlpha *= kk(1); ctx.fillStyle = i === si ? RED : INK; ctx.beginPath(); ctx.arc(x + cw / 2 + (i - 1) * 10, hy + hh + 7, 2.5, 0, TAU); ctx.fill(); ctx.restore(); });
	// product grid + add to cart
	const gy = hy + hh + 16, gh = y + ch - gy, gw = (cw - 18) / 4, PR = [["dress", "699 :-"], ["coat", "1 899 :-"], ["tee", "249 :-"], ["pants", "799 :-"]];
	PR.forEach(([g, price], i) => {
		const px = x + i * (gw + 6), on = i === act; ctx.save(); ctx.globalAlpha *= kk(2 + i * 0.5);
		box(ctx, px, gy, gw, gh, "#f7f2e8", INK, on ? 1.8 : 1);
		garment(ctx, g, px + gw / 2, gy + 6, gh * 0.46, i === 1 ? RED : i === 3 ? INK : PAPER);
		ctx.globalAlpha *= 0.45; ctx.fillStyle = INK; ctx.fillRect(px + 6, gy + gh * 0.6, gw * 0.6, 3); ctx.globalAlpha /= 0.45;
		txt(ctx, px + 6, gy + gh * 0.6 + 14, price, 9, INK);
		const press = on && f > 0.18 && f < 0.4; box(ctx, px + 6, gy + gh - 18, gw - 12, 13, press || (on && f >= 0.4) ? RED : INK, null);
		txt(ctx, px + gw / 2, gy + gh - 8, on && f >= 0.4 ? "ADDED ✓" : "ADD TO BAG", 7.5, PAPER, "Special Elite", "center");
		ctx.restore();
		if (on && f > 0.3 && f < 0.8) { const q = quadPath([px + gw / 2, gy + gh - 12], [px + gw / 2, y - 30], [bx + 7, by + 9], 24)[Math.round(smooth(f, 0.3, 0.78) * 24)]; ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, TAU); ctx.fill(); ctx.restore(); }
	});
}
function vvsIcon(ctx, kind, x, y, s, time) {
	ctx.save(); ctx.strokeStyle = INK; ctx.fillStyle = PAPER; ctx.lineWidth = 1.2; const c = [x + s / 2, y + s / 2];
	if (kind === 0) { box(ctx, x + 2, c[1] - s * 0.1, s - 4, s * 0.2, PAPER, INK, 1.2); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(c[0], c[1], s * 0.2, 0, TAU); ctx.fill(); ctx.stroke(); const an = -Math.PI / 2 + (Math.sin(time * 1.4) > 0 ? 0 : Math.PI / 2) * 1; ctx.strokeStyle = RED; ctx.lineWidth = s * 0.1; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(c[0], c[1] - s * 0.18); ctx.lineTo(c[0] + Math.cos(an + Math.PI / 2) * s * 0.36, c[1] - s * 0.18 + Math.sin(an + Math.PI / 2) * s * 0.08 - s * 0.12); ctx.stroke(); }
	if (kind === 1) { ctx.lineWidth = s * 0.22; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x + s * 0.2, y + s * 0.8, s * 0.55, -Math.PI / 2, 0); ctx.stroke(); ctx.lineWidth = s * 0.12; ctx.strokeStyle = PAPER; ctx.stroke(); }
	if (kind === 2) { box(ctx, x + 1, c[1] - s * 0.08, s * 0.3, s * 0.16, PAPER, INK, 1.2); box(ctx, c[0] - s * 0.08, y + 1, s * 0.16, s * 0.3, PAPER, INK, 1.2); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(c[0], c[1], s * 0.32, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const an = time * 4 + (i / 5) * TAU; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.quadraticCurveTo(c[0] + Math.cos(an) * s * 0.2, c[1] + Math.sin(an) * s * 0.2, c[0] + Math.cos(an + 0.6) * s * 0.26, c[1] + Math.sin(an + 0.6) * s * 0.26); ctx.stroke(); } }
	if (kind === 3) { box(ctx, x + 1, c[1] - s * 0.09, s - 2, s * 0.18, PAPER, INK, 1.2); [0.3, 0.7].forEach(u => { ctx.fillStyle = INK; ctx.beginPath(); polyPath(ctx, ngon(x + s * u, c[1], s * 0.18, 6, 0)); ctx.fill(); }); }
	ctx.restore();
}
function siteVVS(ctx, x, y, cw, ch, k, time) {
	const kk = i => smooth(k, i * 0.1, i * 0.1 + 0.5), Q = [["kulventil dn25", 1, 0], ["rörböj 90° 22 mm", 0, 1], ["cirkulationspump", 2, 2], ["klämkoppling 15 mm", 3, 3]], qi = Math.floor(time / 4) % 4, qf = (time % 4) / 4, [q, cat, row] = Q[qi];
	ctx.save(); ctx.globalAlpha *= kk(0);
	txt(ctx, x, y + 12, "VVS", 14, RED, "Anton"); txt(ctx, x + 30, y + 12, "GROSSHANDEL", 11, INK, "Anton");
	const sx = x + cw * 0.38, sw = cw * 0.62; box(ctx, sx, y, sw, 16, PAPER, INK, 1.2);
	const typed = q.slice(0, Math.ceil(q.length * smooth(qf, 0.02, 0.3))); txt(ctx, sx + 6, y + 11.5, "⌕ " + typed + (Math.floor(time * 2.5) % 2 ? "|" : ""), 9, INK);
	ctx.restore();
	const top = y + 26, sbw = cw * 0.25, CAT = ["RÖR & DELAR", "VENTILER", "PUMPAR", "KOPPLINGAR", "VERKTYG", "BADRUM"];
	CAT.forEach((c, i) => { const on = i === cat && qf > 0.3, yy = top + i * 18; ctx.save(); ctx.globalAlpha *= kk(1 + i * 0.3); if (on) box(ctx, x, yy - 2, sbw - 6, 16, INK, null); txt(ctx, x + 5, yy + 9, c, 8.5, on ? PAPER : INK); ctx.restore(); });
	ctx.save(); ctx.globalAlpha *= kk(2); txt(ctx, x + 5, top + 6 * 18 + 14, "B2B PRICES", 8, RED); txt(ctx, x + 5, top + 6 * 18 + 26, "net 30 days", 8, INK); ctx.restore();
	const mx = x + sbw, mw = cw - sbw, rh = (y + ch - top) / 4, P = [["Kulventil DN25", "ART 42-1025", 0.8, 320, "189 :-"], ["Rörböj 90° 22 mm", "ART 17-2290", 0.55, 1240, "24 :-"], ["Cirkulationspump", "ART 61-0340", 0.25, 18, "2 950 :-"], ["Klämkoppling 15 mm", "ART 33-1505", 0.92, 2600, "31 :-"]];
	P.forEach(([nm, art, stock, cnt, price], i) => {
		const yy = top + i * rh, on = i === row && qf > 0.3, ra = kk(1.5 + i * 0.6); ctx.save(); ctx.globalAlpha *= ra;
		box(ctx, mx, yy, mw, rh - 4, on ? "#f7f2e8" : null, INK, on ? 1.6 : 0.6); if (on) box(ctx, mx, yy, 4, rh - 4, RED, null);
		const s = Math.min(rh - 12, 36); vvsIcon(ctx, (i + 1) % 4 === 0 ? 3 : [0, 1, 2][i], mx + 8, yy + (rh - 4 - s) / 2, s, time);
		const tx = mx + s + 16; txt(ctx, tx, yy + rh * 0.3, nm, 9.5, INK); txt(ctx, tx, yy + rh * 0.3 + 12, art, 7.5, INK, "Special Elite", "left", 0.6);
		box(ctx, tx, yy + rh * 0.3 + 18, mw * 0.28, 4, null, INK, 0.6); ctx.fillStyle = stock < 0.3 ? RED : INK; ctx.fillRect(tx, yy + rh * 0.3 + 18, mw * 0.28 * stock * smooth(k, 0.5, 1), 4);
		txt(ctx, tx + mw * 0.28 + 6, yy + rh * 0.3 + 23, cnt + " st", 7.5, stock < 0.3 ? RED : INK);
		const qty = on ? 1 + Math.floor(smooth(qf, 0.45, 0.85) * 4) : 1, qx = mx + mw - 92; box(ctx, qx, yy + rh * 0.5 - 12, 34, 14, PAPER, INK, 0.8); txt(ctx, qx + 17, yy + rh * 0.5 - 2, "− " + qty + " +", 8, INK, "Special Elite", "center");
		txt(ctx, mx + mw - 6, yy + rh * 0.5 - 1, price, 10, on ? RED : INK, "Anton", "right");
		ctx.restore();
	});
}
function siteMetrics(ctx, x, y, cw, ch, k, time) {
	const kk = i => smooth(k, i * 0.12, i * 0.12 + 0.6), tw = (cw - 12) / 3, th = ch * 0.22;
	[["REVENUE", 1.84, " MSEK", 2, "▲ 12%"], ["MARGIN", 23.6, " %", 1, "▲ 3.1"], ["NEW CUSTOMERS", 148, "", 0, "▲ 22"]].forEach(([l, v, unit, dec, d], i) => {
		const tx = x + i * (tw + 6), c = kk(i * 0.5); ctx.save(); ctx.globalAlpha *= c;
		box(ctx, tx, y, tw, th, i === 0 ? INK : "#f7f2e8", INK, 1); const fg = i === 0 ? PAPER : INK;
		txt(ctx, tx + 7, y + 13, l, 8, fg); const val = v * smooth(k, 0.2, 1) * (1 + Math.sin(time * 0.9 + i) * 0.004);
		txt(ctx, tx + 7, y + th - 9, val.toFixed(dec).replace(".", ",") + unit, Math.min(20, th * 0.42), fg, "Anton"); txt(ctx, tx + tw - 6, y + 13, d, 8, i === 0 ? PAPER : RED, "Special Elite", "right");
		ctx.restore();
	});
	// five points radar
	const ry = y + th + 10, rh = ch - th - 10, rc = [x + cw * 0.215, ry + rh * 0.56], R = Math.min(cw * 0.12, rh * 0.36), AX = ["SALES", "MARKET", "OPS", "FINANCE", "PEOPLE"];
	const A = [0.55, 0.4, 0.7, 0.6, 0.45], B = [0.8, 0.72, 0.78, 0.7, 0.85], m = 0.5 - 0.5 * Math.cos(time * 0.6), ra = kk(1.5);
	ctx.save(); ctx.globalAlpha *= ra; ctx.strokeStyle = "rgba(20,18,16,.35)"; ctx.lineWidth = 0.8;
	[0.33, 0.66, 1].forEach(s => { ctx.beginPath(); polyPath(ctx, ngon(rc[0], rc[1], R * s, 5)); ctx.stroke(); });
	ngon(rc[0], rc[1], R, 5).forEach(([px, py], i) => { ctx.beginPath(); ctx.moveTo(...rc); ctx.lineTo(px, py); ctx.stroke(); const lp = lerpP(rc, [px, py], 1.28); txt(ctx, lp[0], lp[1] + 3, AX[i], 7, INK, "Special Elite", "center"); });
	const shp = vals => ngon(0, 0, 1, 5).map(([ux, uy], i) => [rc[0] + ux * R * vals[i] * smooth(k, 0.4, 1), rc[1] + uy * R * vals[i] * smooth(k, 0.4, 1)]);
	ctx.setLineDash([3, 3]); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); polyPath(ctx, shp(B)); ctx.stroke(); ctx.setLineDash([]);
	ctx.fillStyle = "rgba(200,16,46,.35)"; ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); polyPath(ctx, shp(A.map((v, i) => lerp(v, B[i], m * 0.85)))); ctx.fill(); ctx.stroke();
	ctx.restore();
	txt(ctx, rc[0], ry + 8, "5 POINTS · NOW vs GOAL", 8, RED, "Special Elite", "center", ra);
	// revenue trend + bars
	const lx = x + cw * 0.46, lw2 = cw * 0.54, ly = ry + 6, lh = rh - 12, la = kk(2.2);
	ctx.save(); ctx.globalAlpha *= la; box(ctx, lx, ly, lw2, lh, "#f7f2e8", INK, 1); txt(ctx, lx + 8, ly + 13, "REVENUE · 12 MONTHS", 8, INK);
	const n = 12, bw = (lw2 - 24) / n, base = ly + lh - 12;
	for (let i = 0; i < n; i++) { const v = (0.3 + i * 0.045 + 0.08 * Math.sin(i * 1.9)) * smooth(k, 0.6 + i * 0.03, 1); ctx.fillStyle = i === n - 1 ? RED : "rgba(20,18,16,.25)"; ctx.fillRect(lx + 12 + i * bw + 2, base - (lh - 40) * v, bw - 4, (lh - 40) * v); }
	const pts = Array.from({ length: n }, (_, i) => [lx + 12 + i * bw + bw / 2, base - (lh - 40) * (0.42 + i * 0.04 + 0.05 * Math.sin(i * 1.3))]);
	ctx.strokeStyle = INK; ctx.lineWidth = 1.8; drawPoly(ctx, pts, smooth(k, 0.7, 1));
	const fi = (time * 0.8) % (n - 1), p0 = pts[Math.floor(fi)], p1 = pts[Math.ceil(fi)], dp = lerpP(p0, p1, fi % 1);
	if (k >= 1) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(dp[0], dp[1], 3.5, 0, TAU); ctx.fill(); }
	ctx.restore();
}
function siteFitness(ctx, x, y, cw, ch, k, time) {
	const kk = i => smooth(k, i * 0.1, i * 0.1 + 0.5), D = ["MON", "TUE", "WED", "THU", "FRI"], T = ["07:00", "12:00", "18:00"];
	const C = [["SPIN", "YOGA", "HIIT", "SPIN", "CORE"], ["PILATES", "BOX", "YOGA", "STRENGTH", "RUN"], ["HIIT", "SPIN", "BODYPUMP", "BOX", "YOGA"]];
	ctx.save(); ctx.globalAlpha *= kk(0); txt(ctx, x, y + 12, "TRAIN", 14, INK, "Anton"); txt(ctx, x + 50, y + 12, "· BOOK A CLASS · WEEK 12", 9, INK); ctx.restore();
	const gx = x + 34, gy = y + 24, gw = (cw - 34) / 5, gh = (ch * 0.62 - 24) / 3, per = 1.8, n = Math.floor(time / per), f = (time % per) / per, cell = (n * 7) % 15;
	D.forEach((d, i) => txt(ctx, gx + i * gw + gw / 2, gy + 8, d, 8, INK, "Special Elite", "center", kk(1)));
	T.forEach((tm, r) => {
		txt(ctx, x, gy + 14 + r * gh + gh / 2 + 3, tm, 8, INK, "Special Elite", "left", kk(1 + r * 0.3));
		D.forEach((_, c) => {
			const id = r * 5 + c, cx0 = gx + c * gw + 2, cy0 = gy + 14 + r * gh + 2, w0 = gw - 4, h0 = gh - 4, on = id === cell, done = on && f > 0.35;
			const spots = 12, taken = Math.min(spots, ((id * 5) % 9) + 3 + (done ? 1 : 0)); ctx.save(); ctx.globalAlpha *= kk(1.5 + (r * 5 + c) * 0.12);
			box(ctx, cx0, cy0, w0, h0, done ? RED : "#f7f2e8", INK, on ? 1.6 : 0.7);
			txt(ctx, cx0 + 4, cy0 + 11, C[r][c], 8, done ? PAPER : INK, "Anton");
			for (let s = 0; s < spots; s++) { ctx.fillStyle = s < taken ? (done ? PAPER : INK) : "rgba(20,18,16,.18)"; ctx.fillRect(cx0 + 4 + (s % 6) * ((w0 - 8) / 6), cy0 + h0 - 12 + Math.floor(s / 6) * 5, (w0 - 8) / 6 - 2, 3); }
			if (done) txt(ctx, cx0 + w0 - 4, cy0 + 11, "✓", 10, PAPER, "Anton", "right");
			ctx.restore();
		});
	});
	// heart rate + weekly goal ring
	const by = y + ch * 0.66, bh = ch * 0.34, ba = kk(3.4); ctx.save(); ctx.globalAlpha *= ba;
	box(ctx, x, by, cw * 0.64, bh, INK, null); txt(ctx, x + 8, by + 13, "HEART RATE", 8, PAPER);
	const bpm = Math.round(138 + Math.sin(time * 0.7) * 9); txt(ctx, x + cw * 0.64 - 8, by + 18, bpm + " BPM", 14, RED, "Anton", "right");
	ctx.beginPath(); ctx.rect(x, by, cw * 0.64, bh); ctx.clip(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.beginPath();
	const mid = by + bh * 0.64; for (let px = 0; px <= cw * 0.64; px += 2) { const ph = ((px + time * 70) % 60) / 60, yv = ph > 0.42 && ph < 0.46 ? -bh * 0.38 : ph > 0.46 && ph < 0.5 ? bh * 0.16 : ph > 0.6 && ph < 0.7 ? -bh * 0.06 * Math.sin((ph - 0.6) * 31) : 0; px ? ctx.lineTo(x + px, mid + yv) : ctx.moveTo(x + px, mid + yv); } ctx.stroke(); ctx.restore();
	const rc = [x + cw * 0.83, by + bh / 2], rr = Math.min(bh * 0.36, cw * 0.1), goal = 0.6 + 0.2 * (Math.floor(time / 6) % 2);
	ctx.save(); ctx.globalAlpha *= ba; ctx.lineWidth = rr * 0.32; ctx.strokeStyle = "rgba(20,18,16,.15)"; ctx.beginPath(); ctx.arc(rc[0], rc[1], rr, 0, TAU); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(rc[0], rc[1], rr, -Math.PI / 2, -Math.PI / 2 + TAU * goal * smooth(k, 0.6, 1)); ctx.stroke(); ctx.restore();
	txt(ctx, rc[0], rc[1] + 4, Math.round(goal * 5) + "/5", 11, INK, "Anton", "center", ba); txt(ctx, rc[0], by + bh + 2, "sessions this week", 7, INK, "Special Elite", "center", ba);
}
const SITES = { fashion: siteFashion, vvs: siteVVS, metrics: siteMetrics, fitness: siteFitness };
function browser(ctx, x, y, bw, bh, t, kc, W, time) {
	if (t <= 0) return;
	panel(ctx, x, y, bw, bh, t);
	const al = smooth(t, 0, 0.4);
	ctx.save(); ctx.globalAlpha *= al; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + 24); ctx.lineTo(x + bw, y + 24); ctx.stroke();
	[0, 1, 2].forEach(i => { ctx.fillStyle = i === 0 ? RED : PAPER; ctx.beginPath(); ctx.arc(x + 12 + i * 13, y + 12, 4, 0, TAU); ctx.fill(); ctx.stroke(); });
	ctx.strokeRect(x + 56, y + 6, bw - 70, 13); ctx.restore();
	txt(ctx, x + 62, y + 16, W.url, 9, INK, "Special Elite", "left", al);
	ctx.save(); ctx.beginPath(); ctx.rect(x, y + 25, bw, bh - 25); ctx.clip(); ctx.globalAlpha *= al;
	SITES[W.k](ctx, x + 12, y + 34, bw - 24, bh - 46, kc, time);
	ctx.restore();
	tape(ctx, x + bw - 12 - W.n.length * 6.6, y - 10, W.n, 0.02, smooth(t, 0.6, 1), INK, PAPER, 10);
}
function drawWeb(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "HIQ", "CONSULTING", "2013 — 2016 · SOFTWARE DEVELOPER · KARLSKRONA");
	if (isMob(w, h)) { // phone: one full-width site (no carousel you can't swipe)
		const top = yb + 16, bot = h - MOB.peek - 16, BW = Math.min(w - 28, 540), BH = Math.min(bot - top, BW * 1.15), BY = top + (bot - top - BH) / 2;
		browser(ctx, (w - BW) / 2, BY, BW, BH, a(0.3, 0.9), a(0.7, 1.6), WINS[0], time);
		return;
	}
	typeBlock(ctx, w * 0.06, yb + 14, ["> php artisan make:model Order -mc", "> php artisan migrate ✓", "$('.cart').addClass('bump');", "> gulp build && deploy ✓"], a(0.8, 1.8), 13);
	const BW = w * 0.255, BH = h * 0.395;
	WINS.forEach((W, i) => browser(ctx, w * W.x, h * W.y, BW, BH, a(0.3 + i * 0.25, 0.9), a(0.7 + i * 0.25, 2.2), W, time));
	crows(ctx, w * 0.62, h * 0.03, 7, time, a(1.8, 1), 4);
}

/* ======================= ERICSSON — cheap energy + airtime money ======================= */
const AFRICA = [[[-17, 14.7], [-16.5, 19.5], [-17, 21], [-13, 27.5], [-9.5, 30], [-6, 35.8], [10, 37.3], [11, 33], [20, 31], [25, 31.5], [32, 31.3], [34, 27.5], [37.3, 22], [39, 15.5], [43.3, 12.6], [51.2, 11.8], [48, 4.5], [41, -2], [39.2, -6], [40.5, -11], [40.5, -15.5], [35, -20], [35.5, -24], [32.5, -29], [27.5, -33.8], [20, -34.8], [18.3, -33], [17, -29], [15, -26.5], [11.8, -17], [13.5, -11], [12, -5], [9, -1], [9.5, 3.5], [6, 4.3], [2, 6.2], [-4, 5.2], [-7.5, 4.4], [-13, 7.8], [-15, 11]], [[49.3, -12], [50.5, -15.5], [47, -25], [43.5, -22], [44.2, -16.5]]];
const CITIES = [["NAIROBI", 36.8, -1.3], ["LAGOS", 3.4, 6.5], ["KINSHASA", 15.3, -4.3], ["DAR ES SALAAM", 39.3, -6.8], ["ACCRA", -0.2, 5.6], ["KAMPALA", 32.6, 0.3], ["LUSAKA", 28.3, -15.4], ["DAKAR", -17.4, 14.7]];
// two cheap windows a day: the night valley and the midday dip
const SLOTS = [{ n: "NIGHT", h0: 0.5, h1: 5.5 }, { n: "MIDDAY", h0: 11, h1: 15 }];
const APPL = [{ n: "EV", k: "ev", h0: 0.5, h1: 5.5, kw: 7.4 }, { n: "WATER HEATER", k: "heater", h0: 1, h1: 4, kw: 3 }, { n: "DISHWASHER", k: "dish", h0: 11.5, h1: 13, kw: 1.8 }, { n: "WASHER", k: "wash", h0: 13, h1: 14.8, kw: 2.1 }];
const runs = (ap, hr) => hr >= ap.h0 && hr < ap.h1;
const evLevel = hr => hr < 0.5 ? 0.32 : hr < 5.5 ? lerp(0.32, 1, (hr - 0.5) / 5) : hr < 7.5 ? 1 : hr < 17.5 ? lerp(1, 0.32, (hr - 7.5) / 10) : 0.32;
const evOut = hr => smooth(hr, 7.3, 8.1) * (1 - smooth(hr, 17.2, 18)); // 0 parked, 1 away at work
function sportsCar(ctx, x, y, cw, a, time, moving) {
	if (a <= 0) return; const ch = cw * 0.3, P = (u, v) => [x + u * cw, y + v * ch];
	ctx.save(); ctx.globalAlpha *= a;
	const body = [[0.01, 0.78], [0, 0.5], [0.05, 0.4], [0.28, 0.34], [0.42, 0.08], [0.6, 0.06], [0.75, 0.32], [0.95, 0.44], [1, 0.6], [0.99, 0.78]].map(p => P(...p));
	ctx.fillStyle = RED; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); polyPath(ctx, body); ctx.fill(); ctx.stroke();
	const win = [[0.44, 0.15], [0.59, 0.13], [0.71, 0.34], [0.36, 0.36]].map(p => P(...p));
	ctx.fillStyle = INK; ctx.beginPath(); polyPath(ctx, win); ctx.fill();
	ctx.strokeStyle = PAPER; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...P(0.52, 0.14)); ctx.lineTo(...P(0.52, 0.35)); ctx.stroke();
	ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...P(0.06, 0.56)); ctx.lineTo(...P(0.94, 0.56)); ctx.stroke();
	ctx.fillStyle = PAPER; ctx.fillRect(...P(0.94, 0.48), cw * 0.04, ch * 0.06); // headlight
	ctx.fillStyle = INK; ctx.fillRect(...P(0.02, 0.42), cw * 0.03, ch * 0.12); // charge port
	[0.2, 0.8].forEach(u => { const [wx, wy] = P(u, 0.78), r = ch * 0.22; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, wy, r, 0, TAU); ctx.fill(); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(wx, wy, r * 0.5, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; const sp = moving ? time * 9 : 0; for (let k = 0; k < 5; k++) { const an = sp + (k / 5) * TAU; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(an) * r * 0.5, wy + Math.sin(an) * r * 0.5); ctx.stroke(); } });
	ctx.restore();
	return { port: P(0.02, 0.48), top: P(0.5, 0.06) };
}
function appliance(ctx, ap, x, y, bw, bh, run, a, time, hr) {
	if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; const jit = run && ap.k === "wash" ? Math.sin(time * 40) * 0.8 : 0; x += jit;
	if (ap.k === "dish") {
		box(ctx, x, y, bw, bh, PAPER, INK, 1.6); box(ctx, x, y, bw, bh * 0.16, INK, null);
		[0, 1, 2].forEach(i => { ctx.fillStyle = run && i === 0 ? RED : "rgba(239,232,220,.5)"; ctx.beginPath(); ctx.arc(x + bw * 0.14 + i * 7, y + bh * 0.08, 2, 0, TAU); ctx.fill(); });
		if (run) { const p = clamp((hr - ap.h0) / (ap.h1 - ap.h0)); ctx.fillStyle = RED; ctx.fillRect(x + bw * 0.5, y + bh * 0.06, bw * 0.4 * p, 3); }
		box(ctx, x + bw * 0.2, y + bh * 0.24, bw * 0.6, 4, INK, null);
		ctx.strokeStyle = "rgba(20,18,16,.35)"; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 6, y + bh * (0.42 + k * 0.14)); ctx.lineTo(x + bw - 6, y + bh * (0.42 + k * 0.14)); ctx.stroke(); }
		if (run) for (let k = 0; k < 6; k++) { const f = (time * 1.6 + k / 6) % 1; ctx.fillStyle = RED; ctx.globalAlpha = a * (1 - f); ctx.beginPath(); ctx.arc(x + bw * (0.2 + (k % 3) * 0.3), y + bh * (0.9 - f * 0.5), 1.8, 0, TAU); ctx.fill(); }
	}
	if (ap.k === "wash") {
		box(ctx, x, y, bw, bh, PAPER, INK, 1.6); box(ctx, x, y, bw, bh * 0.16, "#f7f2e8", INK, 1);
		ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x + bw * 0.78, y + bh * 0.08, bh * 0.05, 0, TAU); ctx.stroke(); ctx.fillStyle = run ? RED : INK; ctx.fillRect(x + bw * 0.12, y + bh * 0.05, bw * 0.3, 3);
		const c = [x + bw / 2, y + bh * 0.58], r = Math.min(bw, bh) * 0.3;
		ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, TAU); ctx.fill(); ctx.fillStyle = "#f7f2e8"; ctx.beginPath(); ctx.arc(c[0], c[1], r * 0.78, 0, TAU); ctx.fill();
		ctx.save(); ctx.beginPath(); ctx.arc(c[0], c[1], r * 0.78, 0, TAU); ctx.clip(); const sp = run ? time * 5 : 0;
		[[RED, 0], [INK, 2.1], ["rgba(20,18,16,.45)", 4.2]].forEach(([col, o]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(c[0] + Math.cos(sp + o) * r * 0.35, c[1] + Math.sin(sp + o) * r * 0.35 + r * 0.15, r * 0.32, r * 0.16, sp + o, 0, TAU); ctx.fill(); });
		if (run) { ctx.fillStyle = "rgba(20,18,16,.12)"; ctx.fillRect(c[0] - r, c[1] + r * 0.2 + Math.sin(time * 6) * 2, r * 2, r); }
		ctx.restore(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c[0], c[1], r * 0.6, -2.6, -1.9); ctx.stroke();
	}
	if (ap.k === "heater") {
		const tx = x + bw * 0.2, tw = bw * 0.6, top = y - bh * 0.05;
		ctx.strokeStyle = INK; ctx.lineWidth = 3; [0.35, 0.65].forEach(u => { ctx.beginPath(); ctx.moveTo(tx + tw * u, top); ctx.lineTo(tx + tw * u, top - 10); ctx.stroke(); });
		ctx.fillStyle = PAPER; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(tx, top, tw, bh * 1.05, tw * 0.4); ctx.fill(); ctx.stroke();
		const temp = run ? lerp(0.35, 0.95, (hr - ap.h0) / (ap.h1 - ap.h0)) : hr >= ap.h1 && hr < 20 ? lerp(0.95, 0.5, (hr - ap.h1) / 16) : 0.4;
		const gx = tx + tw * 0.32, gh = bh * 0.6, gy = top + bh * 0.3; box(ctx, gx, gy, tw * 0.36, gh, null, INK, 1); ctx.fillStyle = run ? RED : INK; ctx.fillRect(gx, gy + gh * (1 - temp), tw * 0.36, gh * temp);
		txt(ctx, tx + tw / 2, top + bh * 0.22, Math.round(lerp(20, 75, temp)) + "°", 9, run ? RED : INK, "Anton", "center");
		if (run) { ctx.strokeStyle = RED; ctx.lineWidth = 1.6; ctx.beginPath(); for (let k = 0; k <= 8; k++) { const px = tx + tw * 0.15 + (k / 8) * tw * 0.7, py = top + bh * 0.98 + (k % 2 ? -4 : 0); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
	}
	ctx.restore();
	txt(ctx, x + bw / 2, y + bh + 13, ap.n, 8.5, run ? RED : INK, "Special Elite", "center", a);
}
function drawEricsson(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "ERICSSON", "MOBILITY", "2013 — 2014 · SOFTWARE DEVELOPER · CONSULTANT, HIQ");
	typeBlock(ctx, w * 0.06, yb + 14, ["> schedule ev --charge overnight", "> schedule dishwasher --when cheapest", "> pay --nfc --with airtime"], a(0.8, 1.4), 13);
	const hr = t > 1.5 ? ((t - 1.5) * 2 + 18) % 24 : 18, hh = `${String(Math.floor(hr)).padStart(2, "0")}:${String(Math.floor((hr % 1) * 60)).padStart(2, "0")}`;
	const price = x => clamp(0.46 + 0.28 * Math.exp(-((x - 8) ** 2) / 5) + 0.36 * Math.exp(-((x - 18.5) ** 2) / 6) - 0.32 * Math.exp(-((x - 3) ** 2) / 4.5) - 0.24 * Math.exp(-((x - 13) ** 2) / 3) + 0.03 * Math.sin(x * 1.7));
	const cheap = SLOTS.find(s => hr >= s.h0 && hr < s.h1);
	// ---- spot price, two cheap windows ----
	const X0 = w * 0.43, X1 = w * 0.67, Y0 = h * 0.63, Y1 = h * 0.8, ca = a(1, 0.6), hx = x => lerp(X0, X1, x / 24), py = v => Y1 - v * (Y1 - Y0);
	tape(ctx, X0, Y0 - 24, "SPOT PRICE · 24 h · TWO CHEAP WINDOWS", -0.02, ca, INK, PAPER, 11);
	pencil(ctx, [[X0, Y0 - 8], [X0, Y1], [X1, Y1]], ca, 91, INK, 1.3, 2);
	SLOTS.forEach((sl, i) => {
		const V = [[hx(sl.h0), Y1], ...Array.from({ length: 21 }, (_, k) => { const x = sl.h0 + (k / 20) * (sl.h1 - sl.h0); return [hx(x), py(price(x))]; }), [hx(sl.h1), Y1]], on = cheap === sl;
		hatch(ctx, g => polyPath(g, V), 0.8, on ? 3 : 4.5, a(2 + i * 0.3, 0.8), RED, on ? 1.6 : 1.1, bbox(V));
		tape(ctx, hx((sl.h0 + sl.h1) / 2) - 26, Y0 - 2 + i * 22, sl.n, 0.02 * (i ? 1 : -1), a(2.3 + i * 0.3, 0.5), on ? RED : PAPER, on ? PAPER : RED, 10);
	});
	ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; drawPoly(ctx, Array.from({ length: 97 }, (_, i) => [hx(i / 4), py(price(i / 4))]), a(1.2, 1.4)); ctx.restore();
	APPL.forEach((ap, i) => { const ba = a(2.4 + i * 0.15, 0.5), yy = Y1 + 8 + i * 11, on = runs(ap, hr); txt(ctx, X0 - 6, yy + 7, ap.n === "WATER HEATER" ? "HEATER" : ap.n, 8, on ? RED : INK, "Special Elite", "right", ba); ctx.save(); ctx.globalAlpha = ba * (on ? 1 : 0.55); ctx.fillStyle = RED; ctx.fillRect(hx(ap.h0) + 1, yy, hx(ap.h1) - hx(ap.h0) - 2, 7); ctx.restore(); });
	["00", "06", "12", "18", "24"].forEach((s, i) => txt(ctx, hx(i * 6), Y1 + 62, s, 9, INK, "Special Elite", "center", ca));
	if (t > 1.5) { line(ctx, hx(hr), Y0 - 4, hx(hr), Y1 + 52, 1, RED, 1.5); txt(ctx, hx(hr) + 5, Y0 + 30, hh, 11, RED); }
	// ---- the house ----
	const HX = w * 0.43, HY = h * 0.1, HW = w * 0.17, HH = h * 0.42, wall = HY + HH * 0.28, fl = HY + HH * 0.6, ha = a(0.3, 1), gnd = HY + HH;
	pencil(ctx, [[HX, wall], [HX + HW / 2, HY], [HX + HW, wall], [HX + HW, gnd], [HX, gnd]], ha, 101, INK, 1.8, 3, true);
	pencil(ctx, [[HX, fl], [HX + HW, fl]], ha, 102, INK, 1.2, 2);
	const kw = (0.4 + APPL.reduce((s, ap) => s + (runs(ap, hr) ? ap.kw : 0), 0) + Math.sin(time * 3) * 0.05).toFixed(1);
	// the one screen: live price, load and each device's slot
	const sx = HX + HW * 0.08, sy = wall + (fl - wall) * 0.08, sw = HW * 0.84, sh = (fl - wall) * 0.84, scA = a(0.8, 0.6);
	if (scA > 0) {
		ctx.save(); ctx.globalAlpha = scA; box(ctx, sx + 4, sy + 5, sw, sh, INK, null); box(ctx, sx, sy, sw, sh, INK, INK, 1); box(ctx, sx + 3, sy + 3, sw - 6, sh - 6, null, "rgba(239,232,220,.3)", 1);
		txt(ctx, sx + 9, sy + 15, "HOME · " + hh, 9, PAPER); txt(ctx, sx + sw - 9, sy + 15, Math.round(10 + price(hr) * 110) + " öre/kWh", 9, cheap ? RED : PAPER, "Special Elite", "right");
		txt(ctx, sx + 9, sy + 36, kw + " kW", Math.min(20, sh * 0.2), RED, "Anton"); txt(ctx, sx + sw - 9, sy + 33, cheap ? "CHEAP NOW · " + cheap.n : "WAITING FOR CHEAP", 8, cheap ? RED : PAPER, "Special Elite", "right");
		const rx0 = sx + 54, rx1 = sx + sw - 10, rt = sy + 44, rhh = (sy + sh - 6 - rt) / APPL.length;
		APPL.forEach((ap, i) => { const yy = rt + i * rhh, on = runs(ap, hr); txt(ctx, sx + 9, yy + rhh * 0.7, ap.n === "WATER HEATER" ? "HEATER" : ap.n === "DISHWASHER" ? "DISH" : ap.n, 7.5, on ? RED : PAPER); ctx.fillStyle = "rgba(239,232,220,.18)"; ctx.fillRect(rx0, yy + rhh * 0.3, rx1 - rx0, rhh * 0.45); ctx.fillStyle = on ? RED : "rgba(200,16,46,.55)"; ctx.fillRect(lerp(rx0, rx1, ap.h0 / 24), yy + rhh * 0.3, (rx1 - rx0) * (ap.h1 - ap.h0) / 24, rhh * 0.45); });
		ctx.fillStyle = PAPER; ctx.fillRect(lerp(rx0, rx1, hr / 24), rt, 1.5, sy + sh - 6 - rt);
		ctx.restore();
	}
	// ground floor: dishwasher, washer, water heater
	const GA = APPL.slice(1), gy0 = fl + (gnd - fl) * 0.18, gbh = (gnd - fl) * 0.62, gbw = HW * 0.24;
	[GA[1], GA[2], GA[0]].forEach((ap, i) => appliance(ctx, ap, HX + HW * (0.06 + i * 0.32), gy0, gbw, gbh, t > 1.5 && runs(ap, hr), a(0.9 + i * 0.15, 0.6), time, hr));
	// carport + EV
	const CX0 = HX + HW, CX1 = CX0 + w * 0.09, roofY = fl - (gnd - fl) * 0.05, cpA = a(0.6, 0.8);
	pencil(ctx, [[CX0, roofY], [CX1 + 6, roofY + 6]], cpA, 103, INK, 2.4, 3); pencil(ctx, [[CX1, roofY + 6], [CX1, gnd]], cpA, 104, INK, 1.8, 2);
	pencil(ctx, [[CX0 - w * 0.02, gnd], [CX1 + w * 0.04, gnd]], cpA, 105, INK, 1.4, 2);
	const wb = [CX0 + 4, roofY + (gnd - roofY) * 0.25]; ctx.save(); ctx.globalAlpha = cpA; box(ctx, wb[0], wb[1], 12, 20, INK, null); ctx.fillStyle = runs(APPL[0], hr) ? RED : PAPER; ctx.fillRect(wb[0] + 4, wb[1] + 4, 4, 4); ctx.restore();
	const out = evOut(hr), carW = (CX1 - CX0) * 0.86, carX = CX0 + (CX1 - CX0) * 0.1 + out * w * 0.09, carA = a(1.1, 0.7) * (1 - smooth(out, 0.35, 0.8)), carY = gnd - carW * 0.3 * 1.0;
	const car = sportsCar(ctx, carX, carY, carW, carA, time, out > 0.02 && out < 0.98);
	const plugged = out < 0.02 && (hr > 18.2 || hr < 7.2), lvl = evLevel(hr);
	if (car && plugged) { ctx.save(); ctx.globalAlpha = carA; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wb[0] + 6, wb[1] + 20); ctx.bezierCurveTo(wb[0] + 6, gnd - 4, car.port[0] - 12, gnd - 2, car.port[0], car.port[1]); ctx.stroke(); ctx.restore(); }
	if (car && carA > 0.05) {
		const bx = carX + carW * 0.3, by = carY - 22, bw = carW * 0.42, on = runs(APPL[0], hr);
		ctx.save(); ctx.globalAlpha = carA; box(ctx, bx, by, bw, 11, PAPER, INK, 1.2); ctx.fillStyle = INK; ctx.fillRect(bx + bw, by + 3, 3, 5); ctx.fillStyle = on ? RED : INK; ctx.fillRect(bx + 2, by + 2, (bw - 4) * lvl, 7); ctx.restore();
		txt(ctx, bx + bw + 8, by + 10, Math.round(lvl * 100) + "%", 9, on ? RED : INK, "Anton", "left", carA);
		if (on) { ctx.save(); ctx.globalAlpha = carA * (0.6 + 0.4 * Math.sin(time * 6)); ctx.fillStyle = RED; ctx.beginPath(); [[0, -8], [-5, 1], [-1, 1], [-3, 9], [5, -2], [1, -2], [3, -8]].forEach(([dx, dy], i) => i ? ctx.lineTo(bx - 9 + dx, by + 5 + dy) : ctx.moveTo(bx - 9 + dx, by + 5 + dy)); ctx.fill(); ctx.restore(); }
	}
	const away = smooth(out, 0.6, 0.9); txt(ctx, (CX0 + CX1) / 2, gnd - 18, "at work · back 17:30", 8.5, INK, "Special Elite", "center", away * a(1.1, 0.6));
	txt(ctx, (CX0 + CX1) / 2, gnd + 14, runs(APPL[0], hr) ? "charging overnight" : out > 0.5 ? "" : hr >= 5.5 && hr < 8 ? "charged · ready to go" : "plugged in · waits for cheap power", 8.5, runs(APPL[0], hr) ? RED : INK, "Special Elite", "center", a(1.4, 0.6) * (1 - away));
	// ---- airtime as money: the map zooms into one market stall ----
	const AX = w * 0.715, AY = h * 0.06, AW = w * 0.21, AH = h * 0.47, af = polyDots("africa", AFRICA, { lon0: -19, lon1: 53, lat0: -36, lat1: 38 }, AX, AY, AW, AH, 5);
	paintReveal(ctx, w, h, "africa", g => drawDotMap(g, af, 1, [AX, AY]), a(0.6, 0.8), [AX, 0], [AX + AW, 0]);
	tape(ctx, AX, AY + 10, "AIRTIME = MONEY", -0.03, a(1.2, 0.6), RED, PAPER, 12);
	const cp = CITIES.map(([n, lo, la]) => [n, ...af.proj(lo, la)]), ma = a(1.4, 0.6), nb = cp[0];
	ctx.save(); ctx.globalAlpha = ma; ctx.fillStyle = RED; cp.forEach(([, x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3.5, 0, TAU); ctx.fill(); }); ctx.restore();
	// lens on Nairobi → callout below
	const LR = 16, BX = w * 0.715, BY = h * 0.6, BW2 = w * 0.215, BH2 = h * 0.3, la = a(1.8, 0.8);
	if (la > 0) {
		ring(ctx, nb[1], nb[2], LR, la, RED, 2);
		ctx.save(); ctx.globalAlpha = la * 0.8; ctx.strokeStyle = RED; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
		ctx.beginPath(); ctx.moveTo(nb[1] - LR, nb[2]); ctx.lineTo(BX, BY); ctx.moveTo(nb[1] + LR, nb[2]); ctx.lineTo(BX + BW2, BY); ctx.stroke(); ctx.restore();
		tape(ctx, nb[1] + LR + 4, nb[2] - 14, "NAIROBI", 0, la, INK, PAPER, 9);
	}
	panel(ctx, BX, BY, BW2, BH2, la);
	tape(ctx, BX + 12, BY - 8, "ZOOM · A MARKET STALL IN NAIROBI", -0.02, la, RED, PAPER, 10);
	const P2 = 4.4, cyc = Math.floor(Math.max(0, time) / P2), f = (Math.max(0, time) % P2) / P2, AMT = ["20 MIN", "50 MIN", "5 MIN", "100 MIN"][cyc % 4], dst = cp[1 + (cyc % (cp.length - 1))];
	const live = la >= 1 && t > 2.6, tap = live ? smooth(f, 0.12, 0.3) * (1 - smooth(f, 0.62, 0.8)) : 0, paid = live && f > 0.36 && f < 0.95;
	const PW = 84, PH = 108, FW = 56, FH = 104, pos = [BX + BW2 * 0.56, BY + BH2 * 0.3], rest = BX + BW2 * 0.1, phX = lerp(rest, pos[0] - FW - 14, tap), phY = BY + BH2 * 0.26 + Math.sin(tap * Math.PI) * -8;
	// the stall: striped awning on two poles
	ctx.save(); ctx.globalAlpha = la; const aw0 = BX + BW2 * 0.46, aw1 = BX + BW2 * 0.96, ay = BY + BH2 * 0.1, ah = BH2 * 0.1, ns = 8;
	ctx.strokeStyle = INK; ctx.lineWidth = 2; [aw0 + 4, aw1 - 4].forEach(px => { ctx.beginPath(); ctx.moveTo(px, ay + ah); ctx.lineTo(px, BY + BH2 * 0.7); ctx.stroke(); });
	for (let k = 0; k < ns; k++) { const x0 = lerp(aw0, aw1, k / ns), x1 = lerp(aw0, aw1, (k + 1) / ns); ctx.fillStyle = k % 2 ? PAPER : RED; ctx.beginPath(); ctx.moveTo(x0, ay); ctx.lineTo(x1, ay); ctx.lineTo(x1, ay + ah); ctx.arc((x0 + x1) / 2, ay + ah, (x1 - x0) / 2, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1; ctx.stroke(); }
	box(ctx, aw0 - 4, BY + BH2 * 0.66, aw1 - aw0 + 8, 6, INK, null);
	ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
	ctx.beginPath(); ctx.roundRect(pos[0], pos[1], PW, PH, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = paid ? RED : INK; ctx.fillRect(pos[0] + 8, pos[1] + 9, PW - 16, 36);
	ctx.fillStyle = "rgba(20,18,16,.3)"; for (let k = 0; k < 9; k++) ctx.fillRect(pos[0] + 11 + (k % 3) * ((PW - 22) / 3), pos[1] + 54 + Math.floor(k / 3) * 15, (PW - 22) / 3 - 5, 10);
	ctx.fillStyle = PAPER; ctx.beginPath(); ctx.roundRect(phX, phY, FW, FH, 9); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.fillRect(phX + 6, phY + 12, FW - 12, FH - 30);
	ctx.restore();
	txt(ctx, pos[0] + PW / 2, pos[1] + 26, paid ? "✓ PAID" : "PAY", 15, PAPER, "Anton", "center", la); txt(ctx, pos[0] + PW / 2, pos[1] + 40, paid ? AMT : "tap phone", 9, PAPER, "Special Elite", "center", la);
	txt(ctx, phX + FW / 2, phY + 44, AMT.split(" ")[0], 20, RED, "Anton", "center", la); txt(ctx, phX + FW / 2, phY + 60, "MIN", 10, PAPER, "Special Elite", "center", la);
	if (tap > 0.9) for (let k = 0; k < 3; k++) { const r = 6 + (((time * 1.6 + k / 3) % 1) * 18); ctx.save(); ctx.globalAlpha = la * (1 - ((time * 1.6 + k / 3) % 1)); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(phX + FW + 2, phY + FH * 0.45, r, -0.7, 0.7); ctx.stroke(); ctx.restore(); }
	// GPS pin on the stall
	const gp = [pos[0] + PW + 14, pos[1] + 12]; ctx.save(); ctx.globalAlpha = la; ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(gp[0], gp[1], 6, Math.PI, 0); ctx.lineTo(gp[0], gp[1] + 12); ctx.closePath(); ctx.fill(); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(gp[0], gp[1], 2.2, 0, TAU); ctx.fill(); ctx.restore();
	txt(ctx, gp[0] + 10, gp[1] + 4, "GPS ✓", 8.5, RED, "Special Elite", "left", la);
	typeBlock(ctx, BX + 14, BY + BH2 * 0.8, ["tap to pay with call minutes · NFC + GPS", "no bank needed · the operator is the wallet"], la, 10);
	// …and the same minutes travel across the continent
	if (live && f > 0.5) {
		const age = (f - 0.5) * P2, A = [nb[1], nb[2]], B = [dst[1], dst[2]], ctrl = [(A[0] + B[0]) / 2, Math.min(A[1], B[1]) - 50], Pp = quadPath(A, ctrl, B, 30), fa = 1 - smooth(f, 0.9, 1);
		ctx.save(); ctx.globalAlpha = fa; dashed(ctx, Pp, smooth(age, 0, 1), RED, 1.6, [4, 4]); ctx.restore();
		if (age > 1) { ring(ctx, B[0], B[1], 6 + (age - 1) * 10, 1, RED, 1.5 * fa); tape(ctx, B[0] + 8, B[1] - 8, AMT + " → " + dst[0], 0, fa * smooth(age, 1, 1.3), INK, PAPER, 9); }
	}
}

/* ======================= 3D VISION — a walk-through of the apartment ======================= */
// World in metres: x → east, z → north, y up. Apartment 10 × 7 m:
// living + kitchen (x 0–6) · hall with the front door (x 6–7.2) · bath (SE) · bedroom (NE).
const WH = 2.6, EYE = 1.55, PITCH = 0.17;
const ROOMS = [{ n: "LIVING ROOM", x0: 0, x1: 6, z0: 0, z1: 3.9, fl: "wood" }, { n: "KITCHEN", x0: 0, x1: 6, z0: 3.9, z1: 7, fl: "wood" }, { n: "HALL", x0: 6, x1: 7.2, z0: 0, z1: 7, fl: "wood" }, { n: "BATH", x0: 7.2, x1: 10, z0: 0, z1: 3.6, fl: "tile" }, { n: "BEDROOM", x0: 7.2, x1: 10, z0: 3.6, z1: 7, fl: "wood" }];
const roomAt = (x, z) => ROOMS.find(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) || ROOMS[2];
// walls: a → b, with openings along the wall (metres from a): door = gap up to 2.1 m, window = sill → top
const WALLS = [
	{ a: [0, 0], b: [6, 0], o: [[3.6, 5.4, "win", 0.9, 2.1]], tv: true }, { a: [6, 0], b: [7.2, 0], o: [[0.2, 1.0, "door"]], front: true }, { a: [7.2, 0], b: [10, 0], o: [[1.2, 2.0, "win", 1.3, 2.0]] },
	{ a: [0, 0], b: [0, 7], o: [[3.9, 6.1, "win", 0.9, 2.1]] },
	{ a: [0, 7], b: [6, 7], o: [[2.5, 4.1, "win", 1.15, 2.1]] }, { a: [6, 7], b: [7.2, 7], o: [] }, { a: [7.2, 7], b: [10, 7], o: [], wp: true },
	{ a: [10, 0], b: [10, 3.6], o: [] }, { a: [10, 3.6], b: [10, 7], o: [[1.4, 2.9, "win", 0.9, 2.1]] },
	{ a: [6, 0], b: [6, 7], o: [[2.3, 3.9, "door"]] },
	{ a: [7.2, 0], b: [7.2, 7], o: [[2.4, 3.2, "door"], [4.1, 5.0, "door"]] },
	{ a: [7.2, 3.6], b: [10, 3.6], o: [] },
];
// furniture boxes: [x0, x1, y0, y1, z0, z1, material]; "sofa", "kit", "chair" are the pieces you get to design
const FUR = [
	[1.3, 3.5, 0, 0.45, 2.55, 3.4, "sofa"], [1.3, 3.5, 0, 0.9, 3.2, 3.45, "sofa"], [1.1, 1.3, 0, 0.62, 2.55, 3.45, "sofa"], [3.5, 3.7, 0, 0.62, 2.55, 3.45, "sofa"],
	[1.9, 2.9, 0, 0.42, 1.35, 1.9, "paper"], [1.5, 3.3, 0, 0.42, 0.02, 0.4, "ink"],
	[4.1, 4.9, 0, 0.42, 1.3, 2.1, "ink"], [4.1, 4.9, 0, 0.85, 2.0, 2.15, "ink"], [5.5, 5.85, 0, 1.1, 0.15, 0.5, "plant"],
	[0.7, 1.6, 0, 0.74, 4.2, 5.8, "paper"], ...[4.4, 5.0, 5.6].flatMap(z => [[0.25, 0.6, 0, 0.45, z - 0.2, z + 0.2, "chair"], [0.25, 0.3, 0, 0.92, z - 0.2, z + 0.2, "chair"], [1.7, 2.05, 0, 0.45, z - 0.2, z + 0.2, "chair"], [2.0, 2.05, 0, 0.92, z - 0.2, z + 0.2, "chair"]]),
	[2.2, 5.25, 0, 0.88, 6.38, 7, "kit"], [2.15, 5.3, 0.88, 0.93, 6.33, 7, "ink"], [2.2, 2.5, 1.5, 2.2, 6.65, 7, "kit"], [4.1, 5.25, 1.5, 2.2, 6.65, 7, "kit"], [5.3, 5.98, 0, 2.05, 6.3, 7, "paper"],
	[3.0, 4.6, 0, 0.9, 4.85, 5.6, "kit"], [2.95, 4.65, 0.9, 0.95, 4.8, 5.65, "ink"], [3.2, 3.5, 0, 0.66, 4.35, 4.65, "ink"], [4.1, 4.4, 0, 0.66, 4.35, 4.65, "ink"],
	[6.05, 6.45, 0, 0.5, 0.6, 1.8, "ink"],
	[7.95, 9.55, 0, 0.4, 5.0, 6.95, "paper"], [7.95, 9.55, 0.4, 0.55, 5.0, 6.9, "red"], [8.1, 8.65, 0.55, 0.68, 6.4, 6.85, "paper"], [8.85, 9.4, 0.55, 0.68, 6.4, 6.85, "paper"], [7.9, 9.6, 0, 1.1, 6.9, 7, "ink"],
	[7.4, 7.85, 0, 0.5, 6.45, 6.95, "paper"], [9.65, 9.98, 0, 0.5, 6.45, 6.95, "paper"], [9.35, 9.98, 0, 2.1, 3.7, 4.95, "paper"],
	[8.3, 9.98, 0, 0.55, 0.02, 0.8, "paper"], [9.45, 9.98, 0, 0.85, 2.5, 3.1, "paper"], [9.5, 9.95, 0, 0.42, 1.4, 1.9, "paper"],
];
const RUGS = [[1.2, 3.6, 0.9, 2.35]];
const FUR_GROUPS = (() => { const G = [], hit = (o, b) => o[0] < b[1] - 1e-3 && b[0] < o[1] - 1e-3 && o[4] < b[5] - 1e-3 && b[4] < o[5] - 1e-3; FUR.forEach(b => { const m = G.filter(g => g.some(o => hit(o, b))); if (!m.length) G.push([b]); else { const g = m[0]; g.push(b); m.slice(1).forEach(o => { g.push(...o); G.splice(G.indexOf(o), 1); }); } }); return G; })();
// the walk: [x, z, yaw°, hold s]; the long holds are where you design something
// the walk: [x, z, yaw°, hold s]. Only the entrance and the four design moments stop (hold > 0);
// every other point is passed through on one smooth Catmull-Rom curve.
const TOUR = [[6.6, 0.5, 0, 1.2], [6.5, 2.4, -60, 0], [5.3, 3.0, -120, 4], [4.4, 3.2, -15, 4], [3.6, 3.9, -45, 0], [2.75, 4.05, -80, 4], [4.6, 3.6, 60, 0], [6.6, 3.65, 40, 0], [6.95, 4.45, 70, 0], [7.75, 4.45, 20, 4], [6.75, 4.35, -150, 0], [6.6, 1.7, -180, 0], [6.6, 0.5, 0, 0]];
const DESIGN = [
	{ stop: 2, n: "SOFA", m: "sofa", opts: [["LINEN", "#ddd3c2"], ["CHARCOAL", "#3a3632"], ["RED VELVET", RED]], pick: 2, at: [2.4, 1.0, 3.0] },
	{ stop: 3, n: "KITCHEN COUNTER", m: "kit", opts: [["WHITE OAK", "#f7f2e8"], ["BLACK", "#2d2a26"], ["RED LACQUER", RED]], pick: 2, at: [3.7, 1.3, 6.6] },
	{ stop: 5, n: "DINING CHAIRS", m: "chair", opts: [["ASH", "#efe6d6"], ["BLACK", "#2d2a26"], ["RED", RED]], pick: 1, at: [1.15, 1.1, 5.0] },
	{ stop: 9, n: "WALLPAPER", m: "wp", opts: [["PLAIN", PAPER], ["STRIPE", INK], ["TRASH POLKA", RED]], pick: 2, at: [8.6, 1.8, 7] },
];
const crS = (p0, p1, p2, p3, u) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
function tourCurve(sp) { // sp ∈ [0, n-1] → { x, z, yaw° }
	const n = TOUR.length, i = Math.min(n - 2, Math.floor(sp)), u = sp - i, P = k => TOUR[clamp(k, 0, n - 1)];
	return [0, 1, 2].map(c => crS(P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c], u));
}
const TOUR_PATH = (() => { // arc length (turning counts as distance too), sampled finely so the speed stays even
	const S = [], n = TOUR.length; let L = 0, prev = tourCurve(0);
	for (let k = 0; k <= (n - 1) * 60; k++) { const sp = k / 60, c = tourCurve(sp); L += Math.hypot(c[0] - prev[0], c[1] - prev[1]) + Math.abs(c[2] - prev[2]) / 110; S.push([sp, L]); prev = c; }
	return S;
})();
const TOUR_T = (() => { // one leg per stop: hold, then one eased glide to the next stop
	const stops = TOUR.map((p, i) => i).filter(i => i === 0 || TOUR[i][3] > 0 || i === TOUR.length - 1), lenAt = i => TOUR_PATH[i * 60][1];
	let t = 0; return stops.slice(0, -1).map((i, k) => { const j = stops[k + 1], len = lenAt(j) - lenAt(i), mv = Math.max(2.2, len / 0.85), e = { i, j, st: t, hold: TOUR[i][3], mv, L0: lenAt(i), L1: lenAt(j) }; t += e.hold + mv; e.end = t; return e; });
})();
function tourAt(tt0) {
	const L = TOUR_T[TOUR_T.length - 1].end, tt = ((tt0 % L) + L) % L, s = TOUR_T.find(e => tt < e.end) || TOUR_T[TOUR_T.length - 1];
	const target = lerp(s.L0, s.L1, easeInOut(clamp((tt - s.st - s.hold) / s.mv)));
	let lo = 0, hi = TOUR_PATH.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; TOUR_PATH[m][1] < target ? (lo = m) : (hi = m); }
	const A = TOUR_PATH[lo], B = TOUR_PATH[hi], sp = lerp(A[0], B[0], B[1] > A[1] ? (target - A[1]) / (B[1] - A[1]) : 0), [x, z, yaw] = tourCurve(sp);
	return { tt, x, z, yaw: (yaw * Math.PI) / 180 };
}
function designState(tt) {
	return DESIGN.map(d => {
		const s = TOUR_T.find(e => e.i === d.stop), hl = tt - s.st, on = hl >= 0 && hl < s.hold, hov = on ? Math.min(d.pick, Math.floor(Math.max(0, hl - 0.9) / 0.5)) : d.pick;
		return { d, on, hl, hov, sel: on ? smooth(hl, 0.1, 0.5) * (1 - smooth(hl, s.hold - 0.5, s.hold)) : 0, k: hl < 0 ? 0 : on ? smooth(hl, 2.3, 2.9) : 1, clicked: on && hl > 2.2 };
	});
}
const mixHex = (a, b, k) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(",")})`; };
function drawRoom(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d);
	const yb = header(ctx, w, h, a, "3D", "VISION", "2012 · SOFTWARE DEVELOPER · KARLSKRONA");
	const mob = isMob(w, h), stTop = yb + 4, stBot = h - MOB.peek - 8; // phone: viewer on top, floor plan under it, both full width
	const rx = mob ? 12 : Math.max(w * 0.42, Math.min(w * 0.05 + 530, w * 0.5)), ry = mob ? stTop + 16 : h * 0.1, RW = mob ? w - 24 : w * 0.95 - rx, RH = mob ? Math.min(RW * 0.85, (stBot - stTop) * 0.58) : h * 0.66, b = a(0.2, 1.2);
	const cam = tourAt(Math.max(0, t - 1.2)), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), F = RW / 2 / Math.tan((76 * Math.PI) / 360), CX = rx + RW / 2, CY = ry + RH * 0.5, cp0 = Math.cos(PITCH), sp0 = Math.sin(PITCH);
	const tc = (x, y, z) => { const dx = x - cam.x, dz = z - cam.z, yc = y - EYE, zc = dx * sy + dz * cy; return [dx * cy - dz * sy, yc * cp0 + zc * sp0, zc * cp0 - yc * sp0]; };
	const graze = (nx, nz, c) => { const vx = cam.x - c[0], vz = cam.z - c[2], l = Math.hypot(vx, vz) || 1; return 1 - Math.abs((nx * vx + nz * vz) / l); };
	const NEAR = 0.12, pj = p => [CX + (p[0] / p[2]) * F, CY - (p[1] / p[2]) * F];
	const clipPoly = P => { const out = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], ia = A[2] >= NEAR, ib = B[2] >= NEAR; if (ia) out.push(A); if (ia !== ib) { const k = (NEAR - A[2]) / (B[2] - A[2]); out.push([lerp(A[0], B[0], k), lerp(A[1], B[1], k), NEAR]); } } return out.length > 2 ? out.map(pj) : null; };
	const clipSeg = (A, B) => { if (A[2] < NEAR && B[2] < NEAR) return null; if (A[2] < NEAR) { const k = (NEAR - A[2]) / (B[2] - A[2]); A = [lerp(A[0], B[0], k), lerp(A[1], B[1], k), NEAR]; } if (B[2] < NEAR) { const k = (NEAR - B[2]) / (A[2] - B[2]); B = [lerp(B[0], A[0], k), lerp(B[1], A[1], k), NEAR]; } return [pj(A), pj(B)]; };
	const poly = (P, fill, stroke, lw = 1.1) => { const S = clipPoly(P.map(p => tc(...p))); if (!S) return null; ctx.beginPath(); polyPath(ctx, S); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } return S; };
	const seg = (A, B, color = INK, lw = 1.1) => { const S = clipSeg(tc(...A), tc(...B)); if (!S) return; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(...S[0]); ctx.lineTo(...S[1]); ctx.stroke(); };
	// design state: which piece is selected, which option is hovered, how far the repaint is
	const DS = designState(cam.tt), dsOf = m => DS.find(s => s.d.m === m);
	const matCol = m => { const s = dsOf(m); if (!s) return null; const from = s.d.opts[0][1], to = s.d.opts[s.d.pick][1]; return s.k <= 0 ? from : s.k >= 1 ? to : mixHex(from, to, s.k); };
	const fillOf = f => matCol(f) || (f === "ink" ? INK : f === "red" ? RED : f === "plant" ? "#3a3a34" : "#f7f2e8");
	const dark = c => c === INK || c === RED || /^#(2d|3a)/.test(c) || (c.startsWith("rgb(") && +c.slice(4).split(",")[0] < 120);
	const hot = m => { const s = dsOf(m); return s && s.sel > 0 ? s.sel : 0; };
	ctx.save(); ctx.globalAlpha = b; ctx.beginPath(); ctx.rect(rx, ry, RW, RH); ctx.clip();
	ctx.fillStyle = "#e9e1d3"; ctx.fillRect(rx, ry, RW, RH);
	// floor + ceiling first, they sit under everything
	poly([[0, WH, 0], [10, WH, 0], [10, WH, 7], [0, WH, 7]], "#e6ddcc");
	ROOMS.forEach(r => poly([[r.x0, 0, r.z0], [r.x1, 0, r.z0], [r.x1, 0, r.z1], [r.x0, 0, r.z1]], r.fl === "tile" ? "#f7f2e8" : "#efe6d6"));
	ROOMS.forEach(r => { if (r.fl === "wood") for (let x = r.x0 + 0.3; x < r.x1; x += 0.3) seg([x, 0, r.z0], [x, 0, r.z1], "rgba(20,18,16,.14)", 1); else { for (let x = r.x0 + 0.3; x < r.x1; x += 0.3) seg([x, 0, r.z0], [x, 0, r.z1], "rgba(20,18,16,.22)", 1); for (let z = r.z0 + 0.3; z < r.z1; z += 0.3) seg([r.x0, 0, z], [r.x1, 0, z], "rgba(20,18,16,.22)", 1); } });
	RUGS.forEach(([x0, x1, z0, z1]) => { poly([[x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1]], "rgba(200,16,46,.78)", INK, 1); for (let z = z0 + 0.12; z < z1; z += 0.12) seg([x0 + 0.06, 0.012, z], [x1 - 0.06, 0.012, z], "rgba(239,232,220,.35)", 1); });
	// things painted on a wall (TV, wallpaper): drawn inside each wall panel, so they sort with it
	const wpS = dsOf("wp"), wpK = wpS.k, wpOpt = wpS.on && !wpS.clicked ? wpS.hov : wpK > 0 ? wpS.d.pick : 0;
	const decal = (W, P) => {
		if (W.tv) {
			poly([P(1.62, 0.7), P(3.18, 0.7), P(3.18, 1.55), P(1.62, 1.55)], INK); poly([P(1.68, 0.75), P(3.12, 0.75), P(3.12, 1.5), P(1.68, 1.5)], "#2a2622");
			const sy0 = 1.02 + Math.sin(time * 0.4) * 0.08; poly(Array.from({ length: 18 }, (_, k) => { const an = (k / 18) * TAU; return P(2.4 + Math.cos(an) * 0.16, sy0 + Math.sin(an) * 0.16); }), RED);
			poly([P(1.68, 0.75), P(3.12, 0.75), P(3.12, 0.98), P(1.68, 0.98)], "#2a2622"); for (let k = 0; k < 4; k++) seg(P(1.72, 0.8 + k * 0.045), P(3.08, 0.8 + k * 0.045), "rgba(239,232,220,.35)", 1);
		}
		if (W.wp && wpOpt > 0) {
			const al = wpS.on && !wpS.clicked ? 0.55 : wpK; ctx.save(); ctx.globalAlpha *= al;
			if (wpOpt === 1) for (let u = 0.1; u < 2.8; u += 0.22) poly([P(u, 0), P(u + 0.07, 0), P(u + 0.07, WH), P(u, WH)], INK);
			if (wpOpt === 2) for (let r = 0; r < 9; r++) for (let c = 0; c < 10; c++) { const u = c * 0.3 + (r % 2) * 0.15, y = 0.1 + r * 0.29; poly([P(u, y), P(u + 0.12, y + 0.22), P(u + 0.24, y)], (r + c) % 3 ? INK : RED); }
			ctx.restore();
		}
	};
	// everything else, far to near
	const items = [], add = (c, draw) => { const d = Math.hypot(c[0] - cam.x, c[2] - cam.z, (c[1] - EYE) * 0.5); items.push({ d, draw }); };
	WALLS.forEach(W => {
		const [ax, az] = W.a, [bx, bz] = W.b, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, P = (u, y) => [ax + ux * u, y, az + uz * u];
		const cuts = new Set([0, L]); W.o.forEach(o => { cuts.add(o[0]); cuts.add(o[1]); }); const C0 = [...cuts].sort((p, q) => p - q), C = [];
		for (let i = 0; i < C0.length - 1; i++) { const n = Math.ceil((C0[i + 1] - C0[i]) / 0.6); for (let k = 0; k < n; k++) C.push([lerp(C0[i], C0[i + 1], k / n), lerp(C0[i], C0[i + 1], (k + 1) / n)]); }
		const hard = u => [...cuts].some(c => Math.abs(c - u) < 1e-6), wsel = W.wp ? hot("wp") : 0;
		C.forEach(([u0, u1]) => {
			const o = W.o.find(o => u0 >= o[0] - 1e-6 && u1 <= o[1] + 1e-6), rows = o ? (o[2] === "door" ? [[2.1, WH]] : [[0, o[3]], [o[4], WH]]) : [[0, 1.3], [1.3, WH]];
			rows.forEach(([y0, y1]) => add(P((u0 + u1) / 2, (y0 + y1) / 2), () => {
				const Q = [P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)], S = poly(Q, PAPER); if (!S) return;
				if (W.tv || W.wp) { ctx.save(); ctx.beginPath(); polyPath(ctx, S); ctx.clip(); decal(W, P); ctx.restore(); }
				const gz = graze(-uz, ux, P((u0 + u1) / 2, 0)); poly(Q, `rgba(20,18,16,${(0.02 + 0.13 * gz).toFixed(3)})`);
				const ec = wsel > 0 ? RED : INK, ew = wsel > 0 ? 1.1 + wsel * 1.6 : 1.1;
				if (y0 === 0 || (o && y0 > 0)) seg(Q[0], Q[1], ec, ew); if (y1 === WH || (o && y1 < WH)) seg(Q[3], Q[2], ec, ew);
				if (hard(u0)) seg(Q[0], Q[3], ec, ew); if (hard(u1)) seg(Q[1], Q[2], ec, ew);
			}));
			if (o && o[2] === "win") add(P((u0 + u1) / 2, (o[3] + o[4]) / 2), () => { const Q = [P(u0, o[3]), P(u1, o[3]), P(u1, o[4]), P(u0, o[4])]; poly(Q, "#fbf8f2"); poly(Q, "rgba(20,18,16,.05)"); seg(Q[0], Q[1], INK, 2); seg(Q[3], Q[2], INK, 2); if (hard(u0)) seg(Q[0], Q[3], INK, 2); if (hard(u1)) seg(Q[1], Q[2], INK, 2); seg(P(u0, (o[3] + o[4]) / 2), P(u1, (o[3] + o[4]) / 2), INK, 1); if (Math.abs((u0 + u1) / 2 - (o[0] + o[1]) / 2) < (u1 - u0) / 2 + 1e-6) seg(P((o[0] + o[1]) / 2, o[3]), P((o[0] + o[1]) / 2, o[4]), INK, 1); });
			if (o && o[2] === "door" && W.front) add(P((u0 + u1) / 2, 1.05), () => { const Q = [P(u0, 0), P(u1, 0), P(u1, 2.1), P(u0, 2.1)]; poly(Q, RED, INK, 1.4); });
		});
	});
	// furniture: each piece is sorted as a whole (nearest point), its boxes drawn bottom-up, so stacked parts never trade places
	const drawBox = ([x0, x1, y0, y1, z0, z1, f]) => {
		const col = fillOf(f), hs = hot(f), dk = dark(col), lc = hs > 0 ? RED : dk ? "rgba(239,232,220,.35)" : INK;
		const faces = [[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]], [[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [0, 0, 1]], [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0]], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]], [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, -1, 0]]];
		faces.forEach(([p0, p1, p2, p3, n]) => {
			const c = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2, (p0[2] + p2[2]) / 2];
			if (n[0] * (cam.x - c[0]) + n[1] * (EYE - c[1]) + n[2] * (cam.z - c[2]) <= 0) return;
			poly([p0, p1, p2, p3], col, lc, hs > 0 ? 1.1 + hs * 1.8 : 1.1);
			const gz = n[1] === 0 ? graze(n[0], n[2], c) : 0; if (n[1] === 0) poly([p0, p1, p2, p3], `rgba(20,18,16,${(0.04 + gz * (dk ? 0.25 : 0.16)).toFixed(3)})`);
		});
	};
	const bd = bx => Math.hypot((bx[0] + bx[1]) / 2 - cam.x, (bx[4] + bx[5]) / 2 - cam.z);
	FUR_GROUPS.forEach(G => {
		const x0 = Math.min(...G.map(o => o[0])), x1 = Math.max(...G.map(o => o[1])), y0 = Math.min(...G.map(o => o[2])), y1 = Math.max(...G.map(o => o[3])), z0 = Math.min(...G.map(o => o[4])), z1 = Math.max(...G.map(o => o[5]));
		const d = Math.hypot(clamp(cam.x, x0, x1) - cam.x, clamp(cam.z, z0, z1) - cam.z, (clamp(EYE, y0, y1) - EYE) * 0.5);
		items.push({ d, draw: () => [...G].sort((p, q) => p[2] - q[2] || bd(q) - bd(p)).forEach(drawBox) });
	});
	[[1.15, 5.0], [3.8, 5.2], [2.4, 2.1]].forEach(([x, z]) => add([x, 2.0, z], () => { seg([x, WH, z], [x, 2.0, z], INK, 1); poly([[x - 0.2, 1.75, z], [x - 0.07, 2.0, z], [x + 0.07, 2.0, z], [x + 0.2, 1.75, z]], RED, INK, 1); poly([[x, 1.75, z - 0.2], [x, 2.0, z - 0.07], [x, 2.0, z + 0.07], [x, 1.75, z + 0.2]], RED, INK, 1); }));
	items.sort((p, q) => q.d - p.d).forEach(it => it.draw());
	ctx.restore();
	// the design moment: selected piece, its options, the click
	DS.forEach(s => {
		if (s.sel <= 0) return; const A = tc(...s.d.at); if (A[2] < NEAR) return; const [axp, ayp] = pj(A), x = clamp(axp - 90, rx + 12, rx + RW - 260), y = clamp(ayp - 70, ry + 30, ry + RH - 90);
		ctx.save(); ctx.globalAlpha = s.sel * b; ring(ctx, axp, ayp, 9 + Math.sin(time * 6) * 2, 1, RED, 2); line(ctx, axp, ayp, x + 20, y + 34, 1, RED, 1.4);
		ctx.fillStyle = INK; ctx.fillRect(x + 4, y + 5, 250, 62); ctx.fillStyle = "#f7f2e8"; ctx.fillRect(x, y, 250, 62); ctx.restore();
		tape(ctx, x + 10, y - 8, "◉ " + s.d.n, -0.02, s.sel * b, RED, PAPER, 12);
		const cw = (250 - 20 - 12) / 3; s.d.opts.forEach(([nm, c], i) => {
			const bx = x + 10 + i * (cw + 6), by = y + 22, on = i === s.hov, picked = s.clicked && i === s.d.pick;
			ctx.save(); ctx.globalAlpha = s.sel * b; ctx.fillStyle = c; ctx.fillRect(bx, by, 14, 14); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(bx, by, 14, 14);
			if (on || picked) { ctx.strokeStyle = picked ? RED : INK; ctx.lineWidth = 2; ctx.strokeRect(bx - 3, by - 3, cw, 34); } ctx.restore();
			txt(ctx, bx + 18, by + 11, nm, 8.5, picked ? RED : INK, "Special Elite", "left", s.sel * b); if (picked) txt(ctx, bx + cw - 8, by + 25, "✓", 12, RED, "Anton", "right", s.sel * b);
		});
	});
	const here = roomAt(cam.x, cam.z), chosen = DS.filter(s => s.k >= 1).length;
	// viewer chrome
	ctx.save(); ctx.globalAlpha = b; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(rx, ry, RW, RH); ctx.restore();
	tape(ctx, rx + 12, ry - 2, "360° VIEWER · WEBGL · 2012", -0.02, a(0.8, 0.6), INK, PAPER, 12);
	tape(ctx, rx + RW - 150, ry + 14, "● " + here.n, 0.02, a(1.2, 0.6), RED, PAPER, 12);
	if (!mob) tape(ctx, rx + 14, ry + RH + 26, "LOOK AROUND · DESIGN IT YOURSELF", -0.01, a(1.4, 0.6), RED, PAPER, 11);
	tape(ctx, mob ? rx + 10 : rx + RW * 0.5, ry + RH + (mob ? 12 : 26), `YOUR CHOICES · ${chosen}/${DESIGN.length}`, 0.01, a(1.6, 0.6), INK, PAPER, mob ? 10 : 11);
	if (!mob) tape(ctx, rx + RW - 130, ry + RH + 26, "WALK-THROUGH ▶", 0, a(1.8, 0.6), PAPER, INK, 11);
	// floor plan: the same apartment from above, the camera walks it live
	const py = mob ? ry + RH + 42 : yb + 24, maxH = mob ? stBot - py - 24 : Math.max(90, h * 0.62 - py), S = mob ? Math.min((w - 24) / 10, maxH / 7) : Math.min((w * 0.3) / 10, maxH / 7), px = mob ? (w - 10 * S) / 2 : w * 0.06, pa = a(0.9, 0.8), M = (x, z) => [px + x * S, py + (7 - z) * S];
	if (pa > 0) {
		ctx.save(); ctx.globalAlpha = pa;
		ROOMS.forEach(r => { const [x0, y0] = M(r.x0, r.z1), on = r === here; ctx.fillStyle = on ? "rgba(200,16,46,.1)" : "rgba(247,242,232,.8)"; ctx.fillRect(x0, y0, (r.x1 - r.x0) * S, (r.z1 - r.z0) * S); if (r.fl === "tile") { ctx.strokeStyle = "rgba(20,18,16,.2)"; ctx.lineWidth = 0.6; ctx.beginPath(); for (let x = r.x0 + 0.3; x < r.x1; x += 0.3) { ctx.moveTo(...M(x, r.z0)); ctx.lineTo(...M(x, r.z1)); } for (let z = r.z0 + 0.3; z < r.z1; z += 0.3) { ctx.moveTo(...M(r.x0, z)); ctx.lineTo(...M(r.x1, z)); } ctx.stroke(); } });
		// wallpaper wall in the plan picks up the chosen pattern
		if (wpK > 0) { const [a0, b0] = M(7.2, 7), [a1] = M(10, 7); ctx.strokeStyle = RED; ctx.lineWidth = 4 * wpK; ctx.beginPath(); ctx.moveTo(a0, b0 + 3); ctx.lineTo(a1, b0 + 3); ctx.stroke(); }
		RUGS.forEach(([x0, x1, z0, z1]) => { const [a0, b0] = M(x0, z1); ctx.setLineDash([4, 3]); ctx.strokeStyle = RED; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(a0, b0, (x1 - x0) * S, (z1 - z0) * S, 6); ctx.stroke(); ctx.setLineDash([]); });
		FUR.forEach(([x0, x1, y0, y1, z0, z1, f]) => { if (y0 > 0.05) return; const [a0, b0] = M(x0, z1), hs = hot(f); ctx.fillStyle = fillOf(f); ctx.strokeStyle = hs > 0 ? RED : INK; ctx.lineWidth = hs > 0 ? 1 + hs * 1.4 : 0.9; ctx.beginPath(); ctx.roundRect(a0, b0, (x1 - x0) * S, (z1 - z0) * S, Math.min(3, (x1 - x0) * S / 3, (z1 - z0) * S / 3)); ctx.fill(); ctx.stroke(); });
		// TV on the living-room wall
		{ const [a0, b0] = M(1.62, 0.08), [a1] = M(3.18, 0); ctx.fillStyle = INK; ctx.fillRect(a0, b0, a1 - a0, 2.5); }
		WALLS.forEach(W => {
			const [ax, az] = W.a, [bx, bz] = W.b, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, Pp = u => M(ax + ux * u, az + uz * u), ext = ([0, 10].includes(ax) && ax === bx) || ([0, 7].includes(az) && az === bz);
			const cuts = [0, ...W.o.flatMap(o => [o[0], o[1]]), L].sort((p, q) => p - q);
			for (let i = 0; i < cuts.length - 1; i++) {
				const u0 = cuts[i], u1 = cuts[i + 1], o = W.o.find(o => o[0] === u0), A = Pp(u0), B = Pp(u1);
				if (o && o[2] === "door") { if (W.front) { ctx.strokeStyle = RED; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...A); ctx.arc(A[0], A[1], (u1 - u0) * S, -Math.PI / 2, 0); ctx.stroke(); } continue; }
				ctx.strokeStyle = INK; ctx.lineWidth = o ? 1 : ext ? 3.2 : 2.2; ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke();
				if (o) { const nx = -uz * 2.6, ny = -ux * 2.6; [-1, 1].forEach(sg => { ctx.beginPath(); ctx.moveTo(A[0] + nx * sg, A[1] + ny * sg); ctx.lineTo(B[0] + nx * sg, B[1] + ny * sg); ctx.stroke(); }); }
			}
		});
		const LBL = { "LIVING ROOM": [5.2, 1.2], KITCHEN: [5.3, 4.35], HALL: [6.6, 5.8], BATH: [8.2, 1.9], BEDROOM: [8.6, 3.85] };
		ROOMS.forEach(r => { const c = M(...LBL[r.n]); txt(ctx, c[0], c[1], r.n === "LIVING ROOM" ? "LIVING" : r.n, 7.5, r === here ? RED : INK, "Special Elite", "center"); });
		const door = M(6.6, 0); txt(ctx, door[0], door[1] + 18, "entrance ↑", 8, RED, "Special Elite", "center");
		ctx.setLineDash([2, 4]); ctx.strokeStyle = "rgba(200,16,46,.6)"; ctx.lineWidth = 1.2; ctx.beginPath(); TOUR_PATH.forEach(([sp], k) => { if (k % 4) return; const c = tourCurve(sp), q = M(c[0], c[1]); k ? ctx.lineTo(...q) : ctx.moveTo(...q); }); ctx.stroke(); ctx.setLineDash([]);
		const cp = M(cam.x, cam.z), ang = -Math.PI / 2 + cam.yaw; ctx.fillStyle = "rgba(200,16,46,.22)"; ctx.beginPath(); ctx.moveTo(...cp); ctx.arc(cp[0], cp[1], S * 2.2, ang - 0.7, ang + 0.7); ctx.closePath(); ctx.fill();
		ctx.restore(); disc(ctx, cp[0], cp[1], 5, pa, RED);
		txt(ctx, px, py + 7 * S + 18, "● you are here", 11, RED, "Special Elite", "left", a(1.4, 0.6));
		txt(ctx, px + 10 * S, py + 7 * S + 18, "1:100", 9, INK, "Special Elite", "right", pa);
	}
}

/* ======================= OFF THE CLOCK — open source + a tattoo flash sheet of hobbies ======================= */
// live npm numbers (CORS is open on api.npmjs.org); fallback values if the request fails
const NPM = { month: 2282839, weeks: null };
fetch("https://api.npmjs.org/downloads/range/last-year/totp-generator").then(r => r.json()).then(d => {
	const days = d.downloads || []; if (days.length < 60) return; const W = [];
	for (let i = days.length % 7; i + 7 <= days.length; i += 7) W.push(days.slice(i, i + 7).reduce((s, x) => s + x.downloads, 0));
	NPM.weeks = W.slice(-26); NPM.month = days.slice(-30).reduce((s, x) => s + x.downloads, 0);
}).catch(() => {});
const fmtM = n => (n >= 1e6 ? (n / 1e6).toFixed(2).replace(/0$/, "") + "M" : Math.round(n / 1e3) + "k");
function npmCard(ctx, x, y, cw, ch, t, time, slim) {
	if (t <= 0) return; panel(ctx, x, y, cw, ch, t, -0.01);
	ctx.save(); ctx.globalAlpha *= smooth(t, 0, 0.4);
	tape(ctx, x + 12, y - 8, "> npm i totp-generator", -0.02, 1, INK, PAPER, slim ? 10 : 12);
	const n = NPM.month * easeInOut(smooth(t, 0.15, 0.85)), big = slim ? 26 : 30;
	txt(ctx, x + 14, y + (slim ? 14 : 22) + big, fmtM(n), big, RED, "Anton"); ctx.font = `${big}px Anton`; const nw = ctx.measureText(fmtM(NPM.month)).width;
	txt(ctx, x + 22 + nw, y + (slim ? 14 : 22) + big * 0.5, "downloads", 10, INK); txt(ctx, x + 22 + nw, y + (slim ? 14 : 22) + big * 0.5 + 12, "every month", 10, INK);
	// weekly downloads, last 26 weeks
	const W = NPM.weeks || Array.from({ length: 26 }, (_, i) => 380000 + i * 7000 + Math.sin(i * 1.3) * 25000), mx = Math.max(...W), mn = Math.min(...W) * 0.8;
	const gx = slim ? x + cw * 0.5 : x + 14, gw = slim ? cw * 0.5 - 14 : cw * 0.5 - 28, gy = y + ch - (slim ? 12 : 30), gh = slim ? ch - 26 : ch - big - 64, bw = gw / W.length;
	W.forEach((v, i) => { const k = smooth(t, 0.3 + i * 0.015, 0.6 + i * 0.015), bh = (gh * (v - mn) / (mx - mn)) * k; ctx.fillStyle = i === W.length - 1 ? RED : INK; ctx.fillRect(gx + i * bw + 1, gy - bh, bw - 2, bh); });
	if (!slim) { txt(ctx, gx, gy + 13, "weekly downloads · 6 months", 8, INK); typeBlock(ctx, x + cw * 0.56, y + 38, ["TOTP one-time login codes", "a tiny dependency in", "a lot of login flows", "MIT · open source"], smooth(t, 0.3, 0.9), 9); }
	ctx.restore();
}
// ---- the flashes: each drawn in a 100 × 100 box (−50…50), black ink + red, gently alive ----
const FLASH = ["SAILING", "WINDSURFING", "ROCK'N'ROLL", "LIVE MUSIC", "PUB QUIZ", "SKYDIVING", "MOUNTAINS", "CRAFT BEER", "FOOD & WINE"];
const FLASH_SUB = ["MED · CARIBBEAN · ANDAMAN", "", "GBG SOUND", "", "PLAYING TO WIN", "", "", "", ""];
function waves(g, time, y0 = 32, n = 3) { g.strokeStyle = INK; g.lineWidth = 2; for (let k = 0; k < n; k++) { g.beginPath(); for (let x = -46; x <= 46; x += 4) { const y = y0 + k * 6 + Math.sin(x * 0.18 + time * 2 + k) * 1.8; x === -46 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } }
const P = (g, pts, fill, stroke = INK, lw = 2.2) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
function flashIcon(g, i, time) {
	g.lineJoin = "round"; g.lineCap = "round";
	if (i === 0) { // catamaran
		waves(g, time, 30); g.save(); g.translate(0, Math.sin(time * 1.6) * 1.5); g.rotate(Math.sin(time * 1.2) * 0.03);
		P(g, [[-34, 14], [34, 14], [29, 19], [-30, 19]], "#4a4540", null); P(g, [[-42, 18], [42, 18], [34, 27], [-36, 27]], INK, null);
		g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 16); g.lineTo(0, -46); g.stroke();
		P(g, [[2, -44], [2, 12], [36, 12]], PAPER); g.save(); g.clip(); g.strokeStyle = "rgba(20,18,16,.35)"; g.lineWidth = 1; for (let k = -44; k < 14; k += 5) { g.beginPath(); g.moveTo(2, k); g.lineTo(40, k + 12); g.stroke(); } g.restore();
		P(g, [[-2, -40], [-2, 10], [-30, 10]], RED); g.restore();
	}
	if (i === 1) { // windsurf
		waves(g, time, 32); for (let k = 0; k < 6; k++) { const f = (time * 0.8 + k / 6) % 1; g.fillStyle = INK; g.globalAlpha = 1 - f; g.beginPath(); g.arc(-30 - f * 14, 26 - f * 10 + k, 1.6, 0, TAU); g.fill(); } g.globalAlpha = 1;
		g.save(); g.translate(0, 26); g.rotate(-0.12 + Math.sin(time * 1.4) * 0.05); g.translate(0, -26);
		g.beginPath(); g.ellipse(0, 26, 36, 4, 0, 0, TAU); g.fillStyle = INK; g.fill();
		g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, 24); g.lineTo(6, -44); g.stroke();
		g.beginPath(); g.moveTo(6, -44); g.quadraticCurveTo(40, -10, 16, 22); g.lineTo(-3, 22); g.closePath(); g.fillStyle = RED; g.fill(); g.strokeStyle = INK; g.stroke();
		g.strokeStyle = PAPER; g.lineWidth = 1.4; [-26, -10, 6].forEach(y => { g.beginPath(); g.moveTo(3, y); g.lineTo(22, y + 6); g.stroke(); });
		g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-10, 0); g.lineTo(24, -4); g.stroke(); g.restore();
	}
	if (i === 2) { // rock'n'roll: bolt + guitar
		P(g, [[12, -48], [-16, 2], [2, 2], [-10, 48], [24, -8], [6, -8], [20, -48]], RED, null);
		g.save(); g.rotate(-0.55 + Math.sin(time * 3) * 0.03);
		g.fillStyle = INK; g.beginPath(); g.arc(0, 22, 17, 0, TAU); g.arc(0, 3, 12, 0, TAU); g.fill();
		g.fillStyle = PAPER; g.beginPath(); g.arc(0, 10, 5, 0, TAU); g.fill();
		g.fillStyle = INK; g.fillRect(-3, -46, 6, 44); g.fillRect(-5, -54, 10, 10);
		g.strokeStyle = PAPER; g.lineWidth = 0.8; [-1.5, 0, 1.5].forEach(d => { g.beginPath(); g.moveTo(d, -46); g.lineTo(d, 30); g.stroke(); });
		g.restore();
	}
	if (i === 3) { // live music: spotlights, mic, crowd
		const fl = 0.28 + 0.12 * Math.sin(time * 5);
		g.fillStyle = `rgba(200,16,46,${fl})`; P(g, [[-46, -46], [-38, -46], [6, 34], [-14, 34]], g.fillStyle, null); P(g, [[46, -46], [38, -46], [-6, 34], [14, 34]], `rgba(200,16,46,${0.4 - fl + 0.28})`, null);
		g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 30); g.moveTo(-10, 30); g.lineTo(10, 30); g.stroke();
		g.fillStyle = INK; g.beginPath(); g.ellipse(0, -16, 6, 10, 0, 0, TAU); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 1; for (let k = -22; k < -8; k += 3) { g.beginPath(); g.moveTo(-5, k); g.lineTo(5, k); g.stroke(); }
		for (let x = -44; x <= 44; x += 11) { const up = Math.sin(time * 4 + x) > 0.3; g.fillStyle = INK; g.beginPath(); g.arc(x, 42, 5, 0, TAU); g.fill(); if (up) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 3, 38); g.lineTo(x + 7, 26); g.stroke(); } }
	}
	if (i === 4) { // pub quiz pint
		P(g, [[-22, -34], [22, -34], [17, 40], [-17, 40]], PAPER);
		g.save(); P(g, [[-21, -24], [21, -24], [17, 39], [-17, 39]], "rgba(20,18,16,.12)", null); g.clip();
		for (let k = 0; k < 7; k++) { const f = (time * 0.35 + k / 7) % 1; g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.arc(-12 + (k * 23) % 24, 36 - f * 58, 1.6, 0, TAU); g.stroke(); } g.restore();
		g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 2; [[-16, -34], [-6, -38], [5, -37], [15, -34]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.stroke(); }); g.fillStyle = PAPER; g.fillRect(-22, -36, 44, 10);
		g.fillStyle = RED; g.font = "46px Anton"; g.textAlign = "center"; g.fillText("?", 0, 26);
	}
	if (i === 5) { // skydiving
		g.save(); g.translate(0, -30); g.rotate(Math.sin(time * 0.9) * 0.1);
		for (let k = 0; k < 6; k++) { const a0 = Math.PI + (k / 6) * Math.PI, a1 = Math.PI + ((k + 1) / 6) * Math.PI; g.beginPath(); g.moveTo(0, 10); g.ellipse(0, 10, 42, 26, 0, a0, a1); g.closePath(); g.fillStyle = k % 2 ? PAPER : RED; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
		g.fillStyle = PAPER; g.fillRect(-44, 10, 88, 4);
		g.strokeStyle = INK; g.lineWidth = 1; [-42, -21, 21, 42].forEach(x => { g.beginPath(); g.moveTo(x, 10); g.lineTo(0, 54); g.stroke(); });
		g.fillStyle = INK; g.beginPath(); g.arc(0, 52, 4.5, 0, TAU); g.fill(); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 56); g.lineTo(0, 68); g.moveTo(0, 68); g.lineTo(-5, 76); g.moveTo(0, 68); g.lineTo(5, 76); g.moveTo(-7, 58); g.lineTo(7, 58); g.stroke();
		g.restore();
	}
	if (i === 6) { // mountains + flag
		P(g, [[-50, 40], [-18, -4], [14, 40]], "#4a4540", null);
		P(g, [[-40, 40], [4, -36], [48, 40]], INK, null);
		P(g, [[4, -36], [-9, -16], [-3, -19], [3, -12], [10, -20], [17, -15]], PAPER, null);
		g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(4, -36); g.lineTo(4, -54); g.stroke();
		const wv = Math.sin(time * 4) * 3; P(g, [[4, -54], [22, -50 + wv], [4, -45]], RED, null);
	}
	if (i === 7) { // hop cone
		g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -38); g.quadraticCurveTo(4, -48, 12, -50); g.stroke();
		P(g, [[-2, -38], [-26, -46], [-20, -30]], RED, INK, 1.6); P(g, [[2, -38], [24, -44], [16, -28]], RED, INK, 1.6);
		const rows = [[1, -30], [2, -18], [3, -6], [3, 6], [2, 18], [1, 30]];
		rows.forEach(([n, y], r) => { for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 15 + Math.sin(time * 1.5 + r) * 0.6; g.beginPath(); g.moveTo(x, y - 11); g.quadraticCurveTo(x + 11, y, x, y + 12); g.quadraticCurveTo(x - 11, y, x, y - 11); g.fillStyle = PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x, y + 7); g.lineWidth = 1; g.stroke(); } });
	}
	if (i === 8) { // food & wine
		g.save(); g.rotate(0.55); g.fillStyle = INK; g.fillRect(-3, -44, 6, 34); g.beginPath(); g.moveTo(-3, -10); g.lineTo(3, -10); g.lineTo(4, 40); g.lineTo(-4, 40); g.fill(); g.restore();
		g.save(); g.rotate(-0.55); g.fillStyle = INK; g.fillRect(-2.5, -10, 5, 50); [-6, -2, 2, 6].forEach(x => g.fillRect(x - 1, -40, 2, 22)); g.fillRect(-7, -20, 14, 6); g.restore();
		g.save(); g.translate(0, -2); const bowl = () => { g.beginPath(); g.moveTo(-16, -36); g.lineTo(16, -36); g.quadraticCurveTo(19, 2, 0, 6); g.quadraticCurveTo(-19, 2, -16, -36); g.closePath(); }; bowl(); g.fillStyle = PAPER; g.fill(); g.save(); g.clip(); const sl = Math.sin(time * 1.8) * 2.5; P(g, [[-20, -14 + sl], [20, -14 - sl], [20, 10], [-20, 10]], RED, null); g.restore(); bowl(); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke();
		g.beginPath(); g.moveTo(0, 6); g.lineTo(0, 34); g.stroke(); g.beginPath(); g.ellipse(0, 36, 13, 3, 0, 0, TAU); g.fillStyle = INK; g.fill(); g.restore();
	}
}
// a flash drawn freely (no card): icon + marker label + number, for the looser layouts
function flashFree(ctx, i, cx, cy, size, rot, t, time, lab = "below", short = false) {
	if (t <= 0) return; const k = easeInOut(smooth(t, 0, 0.6));
	ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.globalAlpha *= smooth(t, 0, 0.4);
	ctx.save(); ctx.scale(size / 100, size / 100); flashIcon(ctx, i, time); ctx.restore();
	const fs = Math.max(11, size * 0.13); ctx.font = `${fs}px "Permanent Marker"`; ctx.fillStyle = INK; ctx.textAlign = lab === "below" ? "center" : lab === "right" ? "left" : "right";
	const lx = lab === "below" ? 0 : lab === "right" ? size * 0.56 : -size * 0.56, ly = lab === "below" ? size * 0.66 : size * 0.05;
	ctx.fillText(FLASH[i].toLowerCase(), lx, ly);
	if (FLASH_SUB[i] && !(short && FLASH_SUB[i].length > 14)) { ctx.font = `${Math.max(8, fs * 0.62)}px "Special Elite"`; ctx.fillStyle = RED; ctx.fillText(FLASH_SUB[i], lx, ly + fs * 0.95); }
	ctx.fillStyle = RED; ctx.font = `${Math.max(8, fs * 0.7)}px "Special Elite"`; ctx.textAlign = "left"; ctx.fillText(`no.${String(i + 1).padStart(2, "0")}`, -size * 0.5, -size * 0.46);
	ctx.restore();
}
// the sleeve: one big S of black ink with the designs scattered around it — loose and chaotic,
// but a small relaxation pass nudges anything that touches the stroke or a neighbour until it's clear
const SLEEVE_SIZE = [1.18, 0.82, 1.02, 0.9, 1.22, 0.78, 1.08, 0.86, 0.96], SLEEVE_ROT = [-0.12, 0.09, -0.05, 0.14, -0.08, 0.11, -0.13, 0.06, -0.1];
const _sleeve = {};
function sleeveLayout(R) {
	if (_sleeve[R.key]) return _sleeve[R.key];
	const vert = R.h > R.w * 1.1, pts = vert ? [[R.x + R.w * 0.6, R.y - 10], [R.x - R.w * 0.05, R.y + R.h * 0.35], [R.x + R.w * 1.05, R.y + R.h * 0.62], [R.x + R.w * 0.4, R.y + R.h + 10]] : [[R.x - 10, R.y + R.h * 0.7], [R.x + R.w * 0.3, R.y - R.h * 0.15], [R.x + R.w * 0.66, R.y + R.h * 1.2], [R.x + R.w + 10, R.y + R.h * 0.25]];
	const path = bezPath(pts, 140), base = Math.min(R.w, R.h) / (vert ? 3.7 : R.mob ? 4.3 : 3.4), half = base * 0.2;
	// start: alternate sides along the stroke, loosely
	const D = SLEEVE_SIZE.map((sz, i) => { const f = (i + 0.5) / 9, k = Math.round(f * 140), p = path[k], q = path[Math.min(140, k + 2)], an = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, side = i % 2 ? 1 : -1, size = base * sz * 0.8; return { size, r: size * 0.7, x: p[0] + Math.cos(an) * side * (size * 0.8 + half), y: p[1] + Math.sin(an) * side * (size * 0.8 + half) }; });
	// each design = icon circle + label circle; labels need their real width, and the slash zone on the right stays clear
	const xMax = R.x + R.w * (vert ? 0.9 : 0.94);
	D.forEach((d, i) => { const fs = Math.max(11, d.size * 0.13), sub = FLASH_SUB[i] && !(R.mob && FLASH_SUB[i].length > 14) ? FLASH_SUB[i].length * fs * 0.62 * 0.55 : 0; d.halfW = Math.max(d.size * 0.52, (Math.max(FLASH[i].length * fs * 0.58, sub)) / 2 + 4); d.labY = d.size * 0.72 + (sub ? fs * 0.5 : 0); d.labR = Math.max(fs * 1.1, d.halfW * 0.55); d.r = d.size * 0.52; });
	const parts = d => [[d.x, d.y, d.r], [d.x - d.halfW * 0.5, d.y + d.labY, d.labR], [d.x + d.halfW * 0.5, d.y + d.labY, d.labR]];
	for (let it = 0; it < 400; it++) {
		D.forEach((d, i) => {
			parts(d).forEach(([cx, cy, r]) => { for (let k = 0; k <= 140; k += 2) { const [px, py] = path[k], dx = cx - px, dy = cy - py, dist = Math.hypot(dx, dy) || 1, need = r + half + 5; if (dist < need) { d.x += (dx / dist) * (need - dist) * 0.4; d.y += (dy / dist) * (need - dist) * 0.4; } } });
			D.forEach((e, j) => { if (j <= i) return; parts(d).forEach(([ax, ay, ar]) => parts(e).forEach(([bx, by, br]) => { const dx = bx - ax, dy = by - ay, dist = Math.hypot(dx, dy) || 1, need = ar + br + 4; if (dist < need) { const m = (need - dist) / 4; d.x -= (dx / dist) * m; d.y -= (dy / dist) * m; e.x += (dx / dist) * m; e.y += (dy / dist) * m; } })); });
			d.x = clamp(d.x, R.x + d.halfW, xMax - d.halfW); d.y = clamp(d.y, R.y + d.size * 0.55, R.y + R.h - d.labY - 10);
		});
	}
	return (_sleeve[R.key] = { path, base, vert, D });
}
function lifeSleeve(ctx, R, t, time, a) {
	const { path, base, vert, D } = sleeveLayout(R);
	paintReveal(ctx, R.W, R.H, "life-sleeve2" + R.key, g => { charcoal(g, path, base * 0.42, 1, 9); brushPath(g, path, base * 0.26, INK, 1, 31, 0.9, 2); }, a(0.2, 0.9), vert ? [0, R.y] : [R.x, 0], vert ? [0, R.y + R.h] : [R.x + R.w, 0]);
	// the chaos: red + paper shards on the stroke, ink triangles and red dots scattered, halftone, a red slash, a splash
	const sh = rng(5); for (let k = 0; k < 14; k++) { const p = path[Math.round(((k + 0.5) / 14) * 140)], al = a(1 + k * 0.05, 0.5); if (al <= 0) continue; ctx.save(); ctx.globalAlpha = al; ctx.translate(p[0] + (sh() - 0.5) * base * 0.5, p[1] + (sh() - 0.5) * base * 0.5); ctx.rotate(sh() * TAU); ctx.fillStyle = k % 3 === 0 ? PAPER : RED; ctx.beginPath(); ctx.moveTo(0, -base * 0.16); ctx.lineTo(base * 0.09, base * 0.1); ctx.lineTo(-base * 0.08, base * 0.08); ctx.fill(); ctx.restore(); }
	const sc = rng(19); for (let k = 0; k < 16; k++) { const x = R.x + R.w * sc(), y = R.y + R.h * sc(), near = D.some(d => Math.hypot(d.x - x, d.y + d.size * 0.12 - y) < d.r + 6); if (near) continue; const al = a(1.3 + k * 0.04, 0.5); ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(sc() * TAU); if (k % 2) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, 2 + sc() * 4, 0, TAU); ctx.fill(); } else { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(5, 4); ctx.lineTo(-5, 4); ctx.fill(); } ctx.restore(); }
	dotGradient(ctx, R.x + R.w * (vert ? 0.5 : 0.62), R.y + R.h * (vert ? 0.04 : 0.02), R.w * 0.32, R.h * 0.14, -0.4, 10, 3.8, a(1.1));
	paintReveal(ctx, R.W, R.H, "life-sleeve-slash2" + R.key, g => slash(g, R.x + R.w * (vert ? 0.96 : 0.985), R.y - 6, R.y + R.h + 6, base * 0.14, 1, 7), a(0.6, 0.5), [0, R.y], [0, R.y + R.h]);
	inkSplash(ctx, R.x + R.w * 0.04, R.y + R.h * 0.92, base * 0.12, a(1.5, 0.4), 23, INK, -0.8, 1.3);
	D.forEach((d, i) => flashFree(ctx, i, d.x, d.y + Math.sin(time * 1.1 + i) * 1.5, d.size, SLEEVE_ROT[i], a(0.9 + i * 0.13, 0.7), time, "below", R.mob));
}
function drawLife(ctx, w, h, st) {
	paper(ctx, w, h);
	const t = st.tChap, time = st.time, a = (k, d = 0.9) => smooth(t, k, k + d), mob = isMob(w, h);
	const yb = header(ctx, w, h, a, "OFF THE", "CLOCK", "ADVENTURE · LOUD MUSIC · A GOOD TABLE");
	let R;
	if (mob) { // phone: a slim npm strip, the sleeve fills the rest
		const top = yb + 10, bot = h - MOB.peek - 8, roomy = bot - top > 330, nh = roomy ? 58 : 0; // small phones: the swirl needs the room more than the npm strip
		if (roomy) npmCard(ctx, 14, top + 8, w - 28, nh, a(0.4, 1), time, true);
		R = { x: 10, y: top + (roomy ? nh + 22 : 4), w: w - 20, h: bot - (top + (roomy ? nh + 22 : 4)), mob: true };
	} else {
		const x0 = w * 0.43, x1 = w * 0.95, y0 = h * 0.07, nH = Math.min(150, h * 0.17);
		npmCard(ctx, x0, h * 0.93 - nH, x1 - x0, nH, a(1.6, 1), time, false);
		R = { x: x0, y: y0, w: x1 - x0, h: h * 0.93 - nH - 30 - y0 };
	}
	R.W = w; R.H = h; R.key = [Math.round(R.x), Math.round(R.y), Math.round(R.w), Math.round(R.h)].join(",");
	lifeSleeve(ctx, R, t, time, a);
}

// phone versions: the cropped scenes above, wired in after every draw function exists
for (const name of Object.keys(MOBILE_CROP)) globalThis[name] = viaCrop(name, globalThis[name]);
