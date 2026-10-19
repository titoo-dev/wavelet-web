// ─────────────────────────────────────────────────────────────────────────────
// Material 3 Expressive shapes as polar curves. Every shape is the same number
// of radii sampled round the circle, so any two of them morph point to point
// (a lerp of the radii) and the result is drawn as one smooth closed path.
// ─────────────────────────────────────────────────────────────────────────────

export const SHAPE_SAMPLES = 96;

export type ShapeKind =
	| "circle"
	| "cookie4"
	| "cookie6"
	| "cookie9"
	| "cookie12"
	| "clover4"
	| "clover8"
	| "sunny"
	| "soft-burst"
	| "pentagon"
	| "gem"
	| "square";

const superellipse = (t: number, n: number) => Math.pow(Math.pow(Math.abs(Math.cos(t)), n) + Math.pow(Math.abs(Math.sin(t)), n), -1 / n);

/** Petals: `k` lobes whose valleys dip to `1 - depth`, rounder than a cosine. */
const clover = (t: number, k: number, depth: number) => 1 - depth * (1 - Math.pow(Math.abs(Math.cos((k / 2) * t)), 0.7));

const RADIUS: Record<ShapeKind, (t: number) => number> = {
	circle: () => 1,
	cookie4: (t) => 1 + 0.1 * Math.cos(4 * t),
	cookie6: (t) => 1 + 0.075 * Math.cos(6 * t),
	cookie9: (t) => 1 + 0.055 * Math.cos(9 * t),
	cookie12: (t) => 1 + 0.04 * Math.cos(12 * t),
	clover4: (t) => clover(t, 4, 0.32),
	clover8: (t) => clover(t, 8, 0.2),
	sunny: (t) => 1 + 0.07 * Math.cos(8 * t) + 0.02 * Math.cos(16 * t),
	"soft-burst": (t) => 1 + 0.09 * Math.cos(10 * t),
	pentagon: (t) => 1 + 0.085 * Math.cos(5 * t),
	gem: (t) => 1 + 0.12 * Math.cos(3 * t),
	square: (t) => superellipse(t + Math.PI / 4, 4.2),
};

/** Radii of `kind` (max radius 1), starting at 12 o'clock and going clockwise. */
export function shapeRadii(kind: ShapeKind, samples = SHAPE_SAMPLES): number[] {
	const f = RADIUS[kind];
	const raw = Array.from({ length: samples }, (_, i) => f((i / samples) * Math.PI * 2));
	const max = Math.max(...raw);
	return raw.map((r) => r / max);
}

/** Point-to-point blend of two radius sets; `t` may overshoot 0…1 (springs). */
export function lerpRadii(a: number[], b: number[], t: number): number[] {
	return a.map((r, i) => r + ((b[i] ?? r) - r) * t);
}

/**
 * Closed smooth path through the radii: Catmull-Rom through the samples,
 * converted to cubic Béziers. `rotation` in degrees.
 */
export function radiiPath(radii: number[], cx: number, cy: number, size: number, rotation = 0): string {
	const n = radii.length;
	const rot = (rotation * Math.PI) / 180;
	const pts = radii.map((r, i) => {
		const t = (i / n) * Math.PI * 2 + rot;
		return [cx + size * r * Math.sin(t), cy - size * r * Math.cos(t)] as const;
	});
	const f = (v: number) => +v.toFixed(2);
	const parts = [`M${f(pts[0][0])} ${f(pts[0][1])}`];
	for (let i = 0; i < n; i++) {
		const p0 = pts[(i - 1 + n) % n];
		const p1 = pts[i];
		const p2 = pts[(i + 1) % n];
		const p3 = pts[(i + 2) % n];
		parts.push(
			`C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
		);
	}
	return `${parts.join("")}Z`;
}

/** The shape sequence of the M3 Expressive loading indicator. */
export const LOADING_SHAPES: ShapeKind[] = ["soft-burst", "cookie9", "pentagon", "clover4", "sunny", "cookie4", "gem"];
