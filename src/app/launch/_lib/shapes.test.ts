import { describe, it, expect } from "vitest";
import { LOADING_SHAPES, SHAPE_SAMPLES, lerpRadii, radiiPath, shapeRadii, type ShapeKind } from "./shapes";

const KINDS: ShapeKind[] = ["circle", "cookie4", "cookie6", "cookie9", "cookie12", "clover4", "clover8", "sunny", "soft-burst", "pentagon", "gem", "square"];

describe("shapeRadii", () => {
	it.each(KINDS)("%s has the shared sample count and a max radius of 1", (kind) => {
		const radii = shapeRadii(kind);
		expect(radii).toHaveLength(SHAPE_SAMPLES);
		expect(Math.max(...radii)).toBeCloseTo(1, 6);
		expect(Math.min(...radii)).toBeGreaterThan(0.5);
	});
});

describe("lerpRadii", () => {
	it("goes from a to b and extrapolates past 1 for spring overshoot", () => {
		const a = shapeRadii("circle");
		const b = shapeRadii("cookie4");
		expect(lerpRadii(a, b, 0)).toEqual(a);
		expect(lerpRadii(a, b, 1)).toEqual(b);
		expect(lerpRadii(a, b, 1.1)[0]).toBeGreaterThan(Math.max(a[0], b[0]) - 1e-9);
	});
});

describe("radiiPath", () => {
	it("draws one closed cubic path with a segment per sample", () => {
		const d = radiiPath(shapeRadii("sunny"), 50, 50, 40);
		expect(d.startsWith("M")).toBe(true);
		expect(d.endsWith("Z")).toBe(true);
		expect(d.match(/C/g)).toHaveLength(SHAPE_SAMPLES);
	});

	it("starts at 12 o'clock, and rotation moves the start point", () => {
		expect(radiiPath(shapeRadii("circle"), 50, 50, 40).startsWith("M50 10")).toBe(true);
		expect(radiiPath(shapeRadii("circle"), 50, 50, 40, 90).startsWith("M90 50")).toBe(true);
	});
});

it("the loading indicator cycles through distinct shapes", () => {
	expect(new Set(LOADING_SHAPES).size).toBe(LOADING_SHAPES.length);
});
