"use client";

import { useEffect, useId, useRef } from "react";
import { motion, useReducedMotion, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { EASE } from "@/components/expressive/motion";
import { waveletPath } from "@/lib/logo";

const W = 1600;
const H = 600;

/** The ribbon: the logo's wavelet plus fainter echoes that lag behind in phase. */
const LAYERS = [
	{ amp: 1, phase: 0, width: 3.5, opacity: 1 },
	{ amp: 0.72, phase: 0.55, width: 1.5, opacity: 0.42 },
	{ amp: 0.48, phase: 1.1, width: 1.25, opacity: 0.26 },
	{ amp: 0.28, phase: 1.65, width: 1, opacity: 0.16 },
	{ amp: -0.35, phase: 2.4, width: 1, opacity: 0.12 },
] as const;

/**
 * The brand wavelet as a living, full-bleed ribbon. It writes itself across on
 * mount, its carrier travels under the envelope, it swells as the pointer comes
 * near, and `calm` (0…1, e.g. scroll progress) flattens it.
 */
export function WaveField({
	className,
	amplitude = 170,
	speed = 1,
	calm,
	interactive = true,
	draw = true,
}: {
	className?: string;
	amplitude?: number;
	speed?: number;
	calm?: MotionValue<number>;
	interactive?: boolean;
	draw?: boolean;
}) {
	const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
	const svgRef = useRef<SVGSVGElement>(null);
	const paths = useRef<(SVGPathElement | null)[]>([]);
	const glows = useRef<(SVGPathElement | null)[]>([]);
	const reduce = useReducedMotion();

	useEffect(() => {
		const svg = svgRef.current;
		if (!svg) return;
		let raf = 0;
		let last = performance.now();
		let phase = 0;
		let swell = 1;
		let target = 1;
		let visible = true;

		const render = () => {
			const a = amplitude * swell * (1 - 0.85 * (calm?.get() ?? 0));
			LAYERS.forEach((l, i) => {
				const d = waveletPath({ x0: -60, x1: W + 60, cy: H / 2, amplitude: a * l.amp, phase: phase - l.phase, samples: 72 });
				paths.current[i]?.setAttribute("d", d);
				if (i === 0) glows.current.forEach((g) => g?.setAttribute("d", d));
			});
		};

		const tick = (now: number) => {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			phase += dt * 1.8 * speed;
			swell += (target - swell) * Math.min(1, dt * 4);
			render();
			if (visible) raf = requestAnimationFrame(tick);
		};

		const onMove = (e: PointerEvent) => {
			const r = svg.getBoundingClientRect();
			const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
			const nx = (e.clientX - r.left) / r.width;
			// Strongest when the pointer sits on the crest (centre), falls off at the edges.
			target = 1 + 0.45 * Math.exp(-(ny * ny) * 1.6) * Math.exp(-((nx - 0.5) ** 2) * 3);
		};
		const onLeave = () => (target = 1);

		if (reduce) {
			render();
			return;
		}
		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) {
				last = performance.now();
				cancelAnimationFrame(raf);
				raf = requestAnimationFrame(tick);
			}
		});
		io.observe(svg);
		if (interactive) {
			window.addEventListener("pointermove", onMove, { passive: true });
			document.addEventListener("pointerleave", onLeave);
		}
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			window.removeEventListener("pointermove", onMove);
			document.removeEventListener("pointerleave", onLeave);
		};
	}, [amplitude, speed, calm, interactive, reduce]);

	const initial = waveletPath({ x0: -60, x1: W + 60, cy: H / 2, amplitude, samples: 72 });

	return (
		<svg
			ref={svgRef}
			viewBox={`0 0 ${W} ${H}`}
			preserveAspectRatio="xMidYMid slice"
			aria-hidden
			className={cn("pointer-events-none", className)}
		>
			<defs>
				<linearGradient id={`${uid}-g`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={W} y2={0}>
					<stop offset="0.12" stopColor="#38bdf8" stopOpacity={0} />
					<stop offset="0.3" stopColor="#38bdf8" />
					<stop offset="0.5" stopColor="#818cf8" />
					<stop offset="0.7" stopColor="#f472b6" />
					<stop offset="0.88" stopColor="#f472b6" stopOpacity={0} />
				</linearGradient>
				<clipPath id={`${uid}-c`}>
					<motion.rect
						x={0}
						y={0}
						height={H}
						initial={{ width: draw && !reduce ? 0 : W }}
						animate={{ width: W }}
						transition={{ duration: 1.8, ease: EASE.emphasized, delay: 0.15 }}
					/>
				</clipPath>
			</defs>
			<g clipPath={`url(#${uid}-c)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
				{/* Faked glow: wide, faint strokes instead of a blur filter repainted every frame. */}
				{[28, 14].map((width, i) => (
					<path
						key={width}
						ref={(el) => {
							glows.current[i] = el;
						}}
						d={initial}
						stroke={`url(#${uid}-g)`}
						strokeWidth={width}
						opacity={i === 0 ? 0.06 : 0.12}
					/>
				))}
				{LAYERS.map((l, i) => (
					<path
						key={i}
						ref={(el) => {
							paths.current[i] = el;
						}}
						d={initial}
						stroke={`url(#${uid}-g)`}
						strokeWidth={l.width}
						opacity={l.opacity}
					/>
				))}
			</g>
		</svg>
	);
}
