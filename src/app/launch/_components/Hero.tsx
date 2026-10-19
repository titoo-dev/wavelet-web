"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowRight, Download, Mic2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE, M3_SPRING } from "@/components/expressive/motion";
import { Equalizer, PlayPauseIcon } from "@/components/motion/icons";
import { WavyProgress } from "@/components/motion/WavyProgress";
import { WaveField } from "./WaveField";
import { Phone } from "./Phone";
import { SignupForm } from "./SignupForm";

const LINE_1 = ["Music", "that"];
const LINE_2 = ["moves", "you."];

function Word({ children, index, gradient = false }: { children: ReactNode; index: number; gradient?: boolean }) {
	return (
		<motion.span
			className={cn("mr-[0.2em] inline-block pr-[0.04em] pb-[0.08em] last:mr-0", gradient && "lp-gradient-text")}
			initial={{ opacity: 0, y: "0.45em", filter: "blur(18px)" }}
			animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
			transition={{ duration: 1.1, ease: EASE.emphasized, delay: 0.35 + index * 0.09 }}
		>
			{children}
		</motion.span>
	);
}

/** A floating glass chip around the hero phone, on its own parallax layer. */
function Chip({ children, className, y, delay }: { children: ReactNode; className?: string; y: MotionValue<number>; delay: number }) {
	return (
		<motion.div style={{ y }} className={cn("absolute z-10", className)}>
			<motion.div
				initial={{ opacity: 0, scale: 0.8, y: 20 }}
				animate={{ opacity: 1, scale: 1, y: 0 }}
				transition={{ ...M3_SPRING.slowSpatial, delay }}
				className="lp-glass rounded-[20px] border border-[var(--lp-line-strong)] p-3 shadow-[0_30px_60px_-24px_rgb(0_0_0/0.9)]"
			>
				{children}
			</motion.div>
		</motion.div>
	);
}

function TypedQuery({ text }: { text: string }) {
	const [n, setN] = useState(0);
	const reduce = useReducedMotion();
	useEffect(() => {
		if (reduce) return;
		let i = 0;
		const id = window.setInterval(() => {
			i = (i + 1) % (text.length + 14);
			setN(Math.min(i, text.length));
		}, 120);
		return () => window.clearInterval(id);
	}, [text, reduce]);
	return (
		<span className="font-medium text-white">
			{reduce ? text : text.slice(0, n)}
			<span className="lp-caret ml-px inline-block h-3.5 w-px translate-y-0.5 bg-[var(--lp-indigo)]" />
		</span>
	);
}

function OfflineRing() {
	const [v, setV] = useState(0.08);
	const reduce = useReducedMotion();
	useEffect(() => {
		if (reduce) return;
		const id = window.setInterval(() => setV((x) => (x >= 1 ? 0.08 : Math.min(1, x + 0.16))), 700);
		return () => window.clearInterval(id);
	}, [reduce]);
	return (
		<WavyProgress
			value={reduce ? 1 : v}
			size={44}
			stroke={5}
			waves={8}
			amplitude={1.6}
			still={v >= 1}
			trackClassName="stroke-white/15"
			indicatorClassName="stroke-[var(--lp-sky)]"
		>
			<Download className="size-4 text-white" />
		</WavyProgress>
	);
}

export function Hero() {
	const ref = useRef<HTMLElement>(null);
	const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
	const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.0005 });

	const copyY = useTransform(p, [0, 1], [0, -160]);
	const copyOpacity = useTransform(p, [0, 0.45], [1, 0]);
	const copyBlur = useTransform(p, [0, 0.45], ["blur(0px)", "blur(8px)"]);
	const waveY = useTransform(p, [0, 1], [0, 220]);
	const gridY = useTransform(p, [0, 1], [0, 120]);
	const phoneRotate = useTransform(p, [0, 0.42], [28, 0]);
	const phoneY = useTransform(p, [0, 1], [60, -140]);
	const phoneScale = useTransform(p, [0, 0.42], [0.9, 1]);
	const chipSlow = useTransform(p, [0, 1], [0, -90]);
	const chipFast = useTransform(p, [0, 1], [0, -260]);
	const chipMid = useTransform(p, [0, 1], [0, -180]);

	return (
		<section id="top" ref={ref} className="relative isolate overflow-hidden pt-28 sm:pt-36">
			{/* Background layers */}
			<motion.div style={{ y: gridY }} className="lp-grid absolute inset-0 -z-10" aria-hidden />
			<div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
				<div className="lp-aurora top-[-10%] left-[8%] h-[42vh] w-[38vw] bg-[#38bdf8]/40" />
				<div className="lp-aurora top-[10%] right-[4%] h-[46vh] w-[36vw] bg-[#f472b6]/30 [animation-delay:-8s]" />
				<div className="lp-aurora top-[46%] left-[30%] h-[40vh] w-[40vw] bg-[#818cf8]/30 [animation-delay:-14s]" />
			</div>
			<motion.div style={{ y: waveY }} className="absolute inset-x-0 top-[6%] -z-10 h-[78vh] sm:top-[2%]" aria-hidden>
				<WaveField calm={p} className="size-full" />
			</motion.div>

			{/* Copy + sign-up */}
			<motion.div style={{ y: copyY, opacity: copyOpacity, filter: copyBlur }} className="relative mx-auto flex max-w-6xl flex-col items-center px-4 text-center">
				<motion.a
					href="#tour"
					initial={{ opacity: 0, y: -10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.6, ease: EASE.decelerate, delay: 0.1 }}
					className="lp-gradient-border group mb-7 flex items-center gap-2 rounded-full bg-[var(--lp-surface)]/80 py-1 pr-3 pl-1 text-[13px] text-[var(--lp-muted)] backdrop-blur"
				>
					<span className="rounded-full bg-[var(--lp-primary-container)] px-2.5 py-0.5 text-xs font-semibold text-[var(--lp-on-primary-container)]">New</span>
					<span>
						wavelet 1.5 · <span className="text-white">take it all offline</span>
					</span>
					<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
				</motion.a>

				<h1 className="lp-display text-[clamp(3.4rem,11.5vw,9.5rem)] text-white">
					<span className="block">
						{LINE_1.map((w, i) => (
							<Word key={w} index={i}>
								{w}
							</Word>
						))}
					</span>
					<span className="block">
						{LINE_2.map((w, i) => (
							<Word key={w} index={i + LINE_1.length} gradient>
								{w}
							</Word>
						))}
					</span>
				</h1>

				<motion.p
					initial={{ opacity: 0, y: 16 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8, ease: EASE.decelerate, delay: 0.85 }}
					className="relative mt-6 max-w-xl text-balance text-[17px] leading-relaxed text-[#b4b4b8] [text-shadow:0_1px_18px_#000,0_0_4px_#000] before:absolute before:-inset-x-10 before:-inset-y-6 before:-z-10 before:rounded-full before:bg-black/60 before:blur-2xl sm:text-lg"
				>
					A Material 3 music client for your own server. Search all of Deezer, play full tracks, follow the lyrics as
					they&apos;re sung, and take whole albums offline. On Android and on the web.
				</motion.p>

				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8, ease: EASE.decelerate, delay: 1.05 }}
					className="mt-9 flex w-full justify-center"
				>
					<SignupForm />
				</motion.div>
			</motion.div>

			{/* Phone stage */}
			<div className="relative mx-auto mt-10 h-[min(150vw,760px)] max-w-6xl [perspective:1600px] sm:mt-14 sm:h-[820px]">
				<motion.div
					style={{ rotateX: phoneRotate, y: phoneY, scale: phoneScale, transformOrigin: "50% 0%" }}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ duration: 1, delay: 0.9 }}
					className="absolute left-1/2 w-[min(62vw,330px)] -translate-x-1/2"
				>
					<Phone video="/launch/loop-home.mp4" poster="/launch/loop-home.webp" alt="wavelet home screen, now playing" />
				</motion.div>

				<Chip y={chipMid} delay={1.4} className="top-[8%] left-[2%] hidden w-64 sm:block lg:left-[12%]">
					<div className="flex items-center gap-3">
						<div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[conic-gradient(from_200deg,#38bdf8,#818cf8,#f472b6,#38bdf8)]">
							<Equalizer playing className="h-4 text-white" />
						</div>
						<div className="min-w-0 flex-1 text-left">
							<p className="lp-eyebrow text-[9px] text-[var(--lp-dim)]">Now playing</p>
							<p className="truncate text-sm font-semibold text-white">Give Life Back to Music</p>
							<p className="truncate text-xs text-[var(--lp-muted)]">Daft Punk</p>
						</div>
						<span className="grid size-9 place-items-center rounded-full bg-white text-black">
							<PlayPauseIcon playing className="size-4" />
						</span>
					</div>
				</Chip>

				<Chip y={chipFast} delay={1.6} className="top-[30%] right-[2%] hidden w-60 sm:block lg:right-[12%]">
					<div className="flex items-start gap-3 text-left">
						<span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--lp-tertiary-container)] text-[var(--lp-on-tertiary-container)]">
							<Mic2 className="size-4" />
						</span>
						<div className="text-sm leading-snug">
							<p className="text-[var(--lp-dim)]">and the night opens wide</p>
							<p className="font-semibold text-white">every beat a little light</p>
							<p className="text-[var(--lp-dim)]">carry me home</p>
						</div>
					</div>
				</Chip>

				<Chip y={chipSlow} delay={1.8} className="top-[56%] left-[4%] w-auto lg:left-[16%]">
					<div className="flex items-center gap-3 pr-2">
						<OfflineRing />
						<div className="text-left">
							<p className="text-sm font-semibold text-white">Offline</p>
							<p className="text-xs text-[var(--lp-muted)]">13 tracks · 68.4 MB</p>
						</div>
					</div>
				</Chip>

				<Chip y={chipMid} delay={2} className="top-[66%] right-[4%] w-auto lg:right-[18%]">
					<div className="flex items-center gap-2.5 rounded-full pr-2 text-sm">
						<span className="grid size-8 place-items-center rounded-full bg-[var(--lp-primary-container)] text-[var(--lp-on-primary-container)]">
							<Search className="size-4" />
						</span>
						<TypedQuery text="daft punk" />
					</div>
				</Chip>

				<div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/80 to-transparent" />
			</div>
		</section>
	);
}
