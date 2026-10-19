"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import { M3_SPRING } from "@/components/expressive/motion";
import { LOADING_SHAPES, lerpRadii, radiiPath, shapeRadii, type ShapeKind } from "../_lib/shapes";

// ─────────────────────────────────────────────────────────────────────────────
// Material 3 Expressive primitives for the launch page: morphing shapes, the
// shape-shifting loading indicator, the wavy linear progress, and the cursor
// spotlight card.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * An M3 shape that morphs to `shape` with a spatial spring (overshoot and all).
 * Filled with `currentColor` unless `fill` is given.
 */
export function MorphShape({
	shape,
	rotate = 0,
	className,
	fill = "currentColor",
	style,
}: {
	shape: ShapeKind;
	rotate?: number;
	className?: string;
	fill?: string;
	style?: CSSProperties;
}) {
	const radii = useRef<{ from: number[]; to: number[] } | null>(null);
	radii.current ??= { from: shapeRadii(shape), to: shapeRadii(shape) };
	const t = useMotionValue(1);
	const rot = useMotionValue(rotate);
	const d = useTransform(() => radiiPath(lerpRadii(radii.current!.from, radii.current!.to, t.get()), 50, 50, 48, rot.get()));

	useEffect(() => {
		const r = radii.current!;
		r.from = lerpRadii(r.from, r.to, t.get());
		r.to = shapeRadii(shape);
		t.set(0);
		const morph = animate(t, 1, M3_SPRING.defaultSpatial);
		const turn = animate(rot, rotate, M3_SPRING.slowSpatial);
		return () => {
			morph.stop();
			turn.stop();
		};
	}, [shape, rotate, t, rot]);

	return (
		<svg viewBox="0 0 100 100" aria-hidden className={cn("overflow-visible", className)} style={style}>
			<motion.path d={d} fill={fill} />
		</svg>
	);
}

/** The M3 Expressive loading indicator: a shape that keeps morphing while it turns. */
export function LoadingIndicator({ className, contained = false }: { className?: string; contained?: boolean }) {
	const [step, setStep] = useState(0);
	const reduce = useReducedMotion();
	useEffect(() => {
		if (reduce) return;
		const id = window.setInterval(() => setStep((s) => s + 1), 650);
		return () => window.clearInterval(id);
	}, [reduce]);

	return (
		<span role="status" aria-label="Loading" className={cn("relative inline-grid size-6 place-items-center", className)}>
			{contained && <span className="absolute inset-0 rounded-full bg-current opacity-15" />}
			<MorphShape
				shape={LOADING_SHAPES[step % LOADING_SHAPES.length]}
				rotate={step * 140}
				className={contained ? "size-[62%]" : "size-full"}
			/>
		</span>
	);
}

/**
 * M3 Expressive linear progress: the played part is a travelling wave (flat
 * while paused), then a gap, the flat track and the stop dot. Click or drag
 * to seek when `onSeek` is set.
 */
export function WavyLinear({
	value,
	playing,
	onSeek,
	className,
	label = "Seek",
}: {
	value: number;
	playing: boolean;
	onSeek?: (value: number) => void;
	className?: string;
	label?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
	const [w, setW] = useState(0);
	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	const h = 16;
	const cy = h / 2;
	const lambda = 28;
	const p = Math.min(1, Math.max(0, value));
	const x = p * w;
	let wave = `M${-lambda} ${cy}`;
	for (let i = -lambda; i <= w + lambda; i += 2) wave += ` L${i} ${(cy + 3.2 * Math.sin((i / lambda) * Math.PI * 2)).toFixed(2)}`;

	const seek = (e: PointerEvent<HTMLDivElement>) => {
		const r = e.currentTarget.getBoundingClientRect();
		onSeek?.(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
	};

	return (
		<div
			ref={ref}
			role="slider"
			tabIndex={onSeek ? 0 : -1}
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(p * 100)}
			className={cn("relative h-4 w-full touch-none select-none", onSeek && "cursor-pointer", className)}
			onPointerDown={(e) => {
				if (!onSeek) return;
				e.currentTarget.setPointerCapture(e.pointerId);
				seek(e);
			}}
			onPointerMove={(e) => {
				if (onSeek && e.currentTarget.hasPointerCapture(e.pointerId)) seek(e);
			}}
			onKeyDown={(e) => {
				if (!onSeek) return;
				if (e.key === "ArrowRight") onSeek(Math.min(1, p + 0.05));
				if (e.key === "ArrowLeft") onSeek(Math.max(0, p - 0.05));
			}}
		>
			{w > 0 && (
				<svg width={w} height={h} className="absolute inset-0 overflow-visible" aria-hidden>
					<defs>
						<clipPath id={`${uid}-clip`}>
							<rect x={0} y={-4} width={Math.max(0, x - 3)} height={h + 8} />
						</clipPath>
						<linearGradient id={`${uid}-grad`} x1="0" x2="1">
							<stop offset="0" stopColor="var(--lp-sky)" />
							<stop offset="0.55" stopColor="var(--lp-indigo)" />
							<stop offset="1" stopColor="var(--lp-pink)" />
						</linearGradient>
					</defs>
					<g clipPath={`url(#${uid}-clip)`}>
						<g
							style={{ transform: `scaleY(${playing ? 1 : 0.02})`, transformOrigin: `0 ${cy}px`, transition: "transform 420ms cubic-bezier(0.2,0,0,1)" }}
						>
							<path
								d={wave}
								fill="none"
								stroke={`url(#${uid}-grad)`}
								strokeWidth={3.5}
								strokeLinecap="round"
								className={playing ? "lp-wave-x" : undefined}
								style={{ ["--lp-wavelength" as string]: `${lambda}px` }}
							/>
						</g>
					</g>
					{w - x > 10 && <line x1={x + 6} x2={w - 2} y1={cy} y2={cy} stroke="rgb(255 255 255 / 0.22)" strokeWidth={3.5} strokeLinecap="round" />}
					<circle cx={w - 2} cy={cy} r={2} fill="var(--lp-indigo)" />
					<rect x={x - 2} y={0} width={4} height={h} rx={2} fill="#fff" />
				</svg>
			)}
		</div>
	);
}

/** A Vercel-style card whose border and surface light up under the cursor. */
export function SpotlightCard({ children, className }: { children: ReactNode; className?: string }) {
	return (
		<div
			className={cn("lp-spot overflow-hidden rounded-[28px] border border-[var(--lp-line)] bg-[var(--lp-surface)]", className)}
			onPointerMove={(e) => {
				const r = e.currentTarget.getBoundingClientRect();
				e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
				e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
			}}
		>
			{children}
		</div>
	);
}
