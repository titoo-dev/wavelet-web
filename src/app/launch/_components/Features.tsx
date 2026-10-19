"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useRef } from "react";
import { Disc3, Globe, Heart, Music2, Search, Server, Smartphone, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE, M3_SPRING, reveal } from "@/components/expressive/motion";
import { Equalizer, PlayPauseIcon } from "@/components/motion/icons";
import { WavyProgress } from "@/components/motion/WavyProgress";
import { MorphShape, SpotlightCard } from "./m3";
import type { ShapeKind } from "../_lib/shapes";

/** Re-run `fn` every `ms` while the card is on screen (and motion is allowed). */
function useTicker(ms: number) {
	const ref = useRef<HTMLDivElement>(null);
	const inView = useInView(ref, { margin: "-10% 0px" });
	const reduce = useReducedMotion();
	const [tick, setTick] = useState(0);
	useEffect(() => {
		if (!inView || reduce) return;
		const id = window.setInterval(() => setTick((t) => t + 1), ms);
		return () => window.clearInterval(id);
	}, [inView, reduce, ms]);
	return { ref, tick, inView };
}

function Card({ title, body, children, className, index }: { title: string; body: string; children: ReactNode; className?: string; index: number }) {
	return (
		<motion.div {...reveal} transition={{ ...reveal.transition, delay: (index % 3) * 0.08 }} className={className}>
			<SpotlightCard className="flex h-full flex-col">
				<div className="relative z-[3] min-h-[220px] flex-1 sm:min-h-[260px]">{children}</div>
				<div className="relative z-[3] border-t border-[var(--lp-line)] p-6">
					<h3 className="text-lg font-semibold tracking-[-0.03em] text-white">{title}</h3>
					<p className="mt-1.5 text-[15px] leading-relaxed text-[var(--lp-muted)]">{body}</p>
				</div>
			</SpotlightCard>
		</motion.div>
	);
}

// ── 1. Colour from the artwork ──

const PALETTES = [
	{ name: "Midnight", a: "#1e3a8a", b: "#38bdf8", container: "#173156", on: "#cfe6ff", shape: "cookie9" as ShapeKind },
	{ name: "Bloom", a: "#831843", b: "#f472b6", container: "#4c1530", on: "#ffd8e8", shape: "clover4" as ShapeKind },
	{ name: "Citrus", a: "#713f12", b: "#facc15", container: "#3f3110", on: "#fff1b8", shape: "sunny" as ShapeKind },
	{ name: "Mint", a: "#064e3b", b: "#34d399", container: "#0f3a2e", on: "#c6f7e2", shape: "gem" as ShapeKind },
];

function ArtworkColour() {
	const { ref, tick } = useTicker(2600);
	const pal = PALETTES[tick % PALETTES.length];
	return (
		<div ref={ref} className="relative flex h-full items-center justify-center gap-6 overflow-hidden p-6 sm:gap-10">
			<motion.div
				aria-hidden
				className="absolute inset-0 opacity-40"
				animate={{ background: `radial-gradient(60% 80% at 30% 50%, ${pal.b}55, transparent 70%)` }}
				transition={{ duration: 1, ease: EASE.emphasized }}
			/>
			<motion.div
				className="relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-[22px] shadow-2xl sm:size-40"
				animate={{ background: `linear-gradient(135deg, ${pal.a}, ${pal.b})` }}
				transition={{ duration: 0.9, ease: EASE.emphasized }}
			>
				<MorphShape shape={pal.shape} rotate={tick * 60} className="size-[62%] text-white/25" />
				<AnimatePresence mode="popLayout">
					<motion.span
						key={pal.name}
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -8 }}
						className="absolute bottom-2.5 left-3 text-xs font-bold tracking-[-0.02em] text-white"
					>
						{pal.name}
					</motion.span>
				</AnimatePresence>
			</motion.div>
			<div className="relative flex w-full max-w-[17rem] flex-col gap-2.5">
				<motion.div
					className="flex items-center gap-3 rounded-[20px] p-2.5"
					animate={{ backgroundColor: pal.container, color: pal.on }}
					transition={{ duration: 0.8, ease: EASE.emphasized }}
				>
					<motion.span className="size-9 shrink-0 rounded-lg" animate={{ background: `linear-gradient(135deg, ${pal.a}, ${pal.b})` }} />
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-semibold">Now playing</p>
						<div className="mt-1 h-1 overflow-hidden rounded-full bg-current/20">
							<motion.div className="h-full rounded-full bg-current" animate={{ width: `${30 + ((tick * 23) % 60)}%` }} transition={M3_SPRING.slowSpatial} />
						</div>
					</div>
					<motion.span className="grid size-8 place-items-center rounded-full" animate={{ backgroundColor: pal.b, color: pal.a }}>
						<PlayPauseIcon playing className="size-3.5" />
					</motion.span>
				</motion.div>
				<div className="flex gap-2">
					{["Play", "Shuffle", "Save"].map((l, i) => (
						<motion.span
							key={l}
							className="rounded-full px-3 py-1.5 text-xs font-semibold"
							animate={i === 0 ? { backgroundColor: pal.b, color: pal.a } : { backgroundColor: pal.container, color: pal.on }}
							transition={{ duration: 0.8, ease: EASE.emphasized, delay: i * 0.05 }}
						>
							{l}
						</motion.span>
					))}
				</div>
			</div>
		</div>
	);
}

// ── 2. Lyrics in sync ──

const LYRICS = ["Streetlights hum a slower tune", "we drift on the edge of June", "turn it up, let the night begin", "every chorus pulls you in", "hold the note, don't let it end", "play it back again, my friend"];

function Lyrics() {
	const { ref, tick } = useTicker(1500);
	const at = tick % LYRICS.length;
	return (
		<div ref={ref} className="relative h-full overflow-hidden p-6 [mask-image:linear-gradient(transparent,#000_22%,#000_78%,transparent)]">
			<motion.div animate={{ y: -at * 44 + 72 }} transition={M3_SPRING.slowSpatial} className="flex flex-col">
				{LYRICS.map((line, i) => (
					<motion.p
						key={line}
						className="h-11 origin-left text-[22px] leading-[44px] font-bold tracking-[-0.035em] whitespace-nowrap"
						animate={{ opacity: i === at ? 1 : i < at ? 0.22 : 0.35, scale: i === at ? 1 : 0.94 }}
						transition={M3_SPRING.defaultEffects}
					>
						<span className={i === at ? "lp-gradient-text" : "text-white"}>{line}</span>
					</motion.p>
				))}
			</motion.div>
		</div>
	);
}

// ── 3. Offline ──

function Offline() {
	const ref = useRef<HTMLDivElement>(null);
	const inView = useInView(ref, { margin: "-10% 0px" });
	const reduce = useReducedMotion();
	const v = useMotionValue(reduce ? 1 : 0);
	const tracks = useTransform(v, (x) => Math.round(x * 13));
	const mb = useTransform(v, (x) => (x * 68.4).toFixed(1));
	const [value, setValue] = useState(reduce ? 1 : 0);

	useEffect(() => {
		if (!inView || reduce) return;
		let cancelled = false;
		const run = async () => {
			while (!cancelled) {
				v.set(0);
				await animate(v, 1, { duration: 4.2, ease: [0.4, 0, 0.2, 1], onUpdate: (x) => setValue(x) });
				await new Promise((r) => setTimeout(r, 1800));
			}
		};
		run();
		return () => {
			cancelled = true;
			v.stop();
		};
	}, [inView, reduce, v]);

	return (
		<div ref={ref} className="flex h-full items-center justify-center p-6">
			<WavyProgress
				value={value}
				size={176}
				stroke={12}
				waves={10}
				amplitude={3.2}
				still={value >= 1}
				trackClassName="stroke-white/10"
				indicatorClassName="stroke-[var(--lp-sky)]"
			>
				<motion.span className="text-4xl font-bold tracking-[-0.05em] text-white tabular-nums">{tracks}</motion.span>
				<span className="text-xs text-[var(--lp-muted)]">
					tracks · <motion.span className="tabular-nums">{mb}</motion.span> MB
				</span>
			</WavyProgress>
		</div>
	);
}

// ── 4. Your server ──

function ServerFlow() {
	const reduce = useReducedMotion();
	const flow = reduce ? {} : { animate: { strokeDashoffset: [0, -32] }, transition: { repeat: Infinity, duration: 1.2, ease: "linear" as const } };
	// One frame for the curves and the nodes (percentages of the 580 × 240 viewBox), so they stay joined at any width.
	const paths = ["M180 120 C 290 120, 300 60, 400 60", "M180 120 C 290 120, 300 180, 400 180"];
	return (
		<div className="flex h-full items-center justify-center p-6">
			<div className="relative aspect-[580/240] w-full max-w-xl">
				<svg viewBox="0 0 580 240" className="absolute inset-0 size-full" aria-hidden>
					<defs>
						<linearGradient id="lp-flow" x1="0" x2="1">
							<stop offset="0" stopColor="#38bdf8" />
							<stop offset="0.5" stopColor="#818cf8" />
							<stop offset="1" stopColor="#f472b6" />
						</linearGradient>
					</defs>
					{paths.map((d) => (
						<g key={d}>
							<path d={d} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth={10} strokeLinecap="round" />
							<motion.path d={d} fill="none" stroke="url(#lp-flow)" strokeWidth={2.5} strokeLinecap="round" strokeDasharray="4 12" {...flow} />
						</g>
					))}
				</svg>
				<Node style={{ left: "31%", top: "50%" }} className="-translate-x-full -translate-y-1/2" icon={<Server className="size-5" />} label="Your server" sub="wavelet" big />
				<Node style={{ left: "69%", top: "25%" }} className="-translate-y-1/2" icon={<Smartphone className="size-4" />} label="Android" />
				<Node style={{ left: "69%", top: "75%" }} className="-translate-y-1/2" icon={<Globe className="size-4" />} label="Web" />
			</div>
		</div>
	);
}

function Node({ className, style, icon, label, sub, big }: { className?: string; style?: CSSProperties; icon: ReactNode; label: string; sub?: string; big?: boolean }) {
	return (
		<div style={style} className={cn("lp-glass absolute flex items-center gap-2 rounded-2xl border border-[var(--lp-line-strong)] p-1.5 pr-3 whitespace-nowrap sm:gap-2.5 sm:p-2 sm:pr-3.5", className)}>
			<span className={cn("grid place-items-center rounded-xl bg-[var(--lp-primary-container)] text-[var(--lp-on-primary-container)]", big ? "size-8 sm:size-10" : "size-7 sm:size-8")}>{icon}</span>
			<span className="text-left">
				<span className="block text-sm font-semibold text-white">{label}</span>
				{sub && <span className="block font-mono text-[11px] text-[var(--lp-dim)]">{sub}</span>}
			</span>
		</div>
	);
}

// ── 5. Expressive motion ──

const SHOWCASE: ShapeKind[] = ["cookie9", "clover4", "sunny", "pentagon", "square", "cookie4", "soft-burst", "gem", "clover8", "circle"];

function Expressive() {
	const { ref, tick } = useTicker(1100);
	const shape = SHOWCASE[tick % SHOWCASE.length];
	return (
		<div ref={ref} className="relative flex h-full items-center justify-center p-6">
			<div className="relative grid size-40 place-items-center">
				<MorphShape shape={shape} rotate={tick * 72} className="absolute inset-0 size-full" fill="url(#lp-shape-grad)" />
				<svg width="0" height="0" className="absolute" aria-hidden>
					<defs>
						<linearGradient id="lp-shape-grad" x1="0" y1="0" x2="1" y2="1">
							<stop offset="0" stopColor="#38bdf8" />
							<stop offset="0.5" stopColor="#818cf8" />
							<stop offset="1" stopColor="#f472b6" />
						</linearGradient>
					</defs>
				</svg>
				<span className="relative grid size-14 place-items-center rounded-full bg-black/80 text-white">
					<PlayPauseIcon playing={tick % 2 === 0} className="size-6" />
				</span>
			</div>
			<span className="absolute right-5 bottom-5 flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 font-mono text-[11px] text-[var(--lp-muted)]">
				<Equalizer playing className="h-3 text-[var(--lp-pink)]" /> {shape}
			</span>
		</div>
	);
}

// ── 6. Search ──

const RESULTS = [
	{ icon: User, kind: "Artist", title: "Daft Punk", sub: "Top result" },
	{ icon: Disc3, kind: "Album", title: "Random Access Memories", sub: "2013 · 13 tracks" },
	{ icon: Music2, kind: "Track", title: "Instant Crush", sub: "Daft Punk · 5:37" },
];

function SearchDemo() {
	const { ref, tick } = useTicker(140);
	const reduce = useReducedMotion();
	const q = "daft punk";
	const cycle = 60;
	const t = reduce ? cycle - 1 : tick % cycle;
	const typed = q.slice(0, Math.min(q.length, Math.max(0, t - 2)));
	const shown = t > q.length + 4 ? Math.min(RESULTS.length, Math.floor((t - q.length - 4) / 3) + 1) : 0;
	return (
		<div ref={ref} className="flex h-full flex-col justify-center gap-3 p-6">
			<div className="flex items-center gap-3 rounded-full border border-[var(--lp-line-strong)] bg-black/40 px-4 py-3">
				<Search className="size-4 text-[var(--lp-muted)]" />
				<span className="text-[15px] text-white">
					{typed}
					<span className="lp-caret ml-px inline-block h-4 w-px translate-y-0.5 bg-[var(--lp-indigo)]" />
				</span>
				{!typed && <span className="-ml-2 text-[15px] text-[var(--lp-dim)]">Search all of Deezer</span>}
			</div>
			<div className="flex min-h-[168px] flex-col gap-2">
				<AnimatePresence>
					{RESULTS.slice(0, shown).map((r, i) => (
						<motion.div
							key={r.title}
							initial={{ opacity: 0, y: 14, scale: 0.97 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, transition: { duration: 0.15 } }}
							transition={M3_SPRING.defaultSpatial}
							className={cn("flex items-center gap-3 rounded-2xl p-2.5", i === 0 ? "bg-[var(--lp-primary-container)]" : "bg-white/[0.04]")}
						>
							<span className={cn("grid size-9 place-items-center", i === 0 ? "rounded-full bg-white/15" : "rounded-lg bg-white/[0.06]")}>
								<r.icon className="size-4 text-white" />
							</span>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-white">{r.title}</p>
								<p className="truncate text-xs text-[var(--lp-muted)]">
									{r.kind} · {r.sub}
								</p>
							</div>
							{i > 0 && <Heart className="size-4 text-[var(--lp-dim)]" />}
						</motion.div>
					))}
				</AnimatePresence>
			</div>
		</div>
	);
}

export function Features() {
	return (
		<section id="features" className="relative px-4 py-24 sm:py-36">
			<motion.div {...reveal} className="mx-auto mb-14 max-w-6xl sm:mb-20">
				<p className="lp-eyebrow text-[var(--lp-indigo)]">Features</p>
				<h2 className="lp-display mt-4 max-w-4xl text-[clamp(2.5rem,6.5vw,5.25rem)] text-white">
					Everything you love about music. <span className="text-[var(--lp-dim)]">Nothing you don&apos;t.</span>
				</h2>
			</motion.div>
			<div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
				<Card index={0} className="md:col-span-2" title="Colour from the artwork." body="Every album re-themes the screen: the hero, the buttons and the player take the cover's palette, like Material You.">
					<ArtworkColour />
				</Card>
				<Card index={1} title="Lyrics, line by line." body="Synced lyrics light up as they're sung, right inside the player.">
					<Lyrics />
				</Card>
				<Card index={2} title="Offline, all of it." body="Whole albums and playlists, on the device, ready for the metro.">
					<Offline />
				</Card>
				<Card index={3} className="md:col-span-2" title="Your server. Your rules." body="wavelet streams from the server you run: your library, your accounts, no ads and nobody else's algorithm.">
					<ServerFlow />
				</Card>
				<Card index={4} title="Expressive by design." body="Material 3 Expressive throughout: spring physics, morphing shapes, wavy progress.">
					<Expressive />
				</Card>
				<Card index={5} className="md:col-span-2" title="Search everything." body="The whole Deezer catalogue in one field. Artists, albums and tracks rise in as you type.">
					<SearchDemo />
				</Card>
			</div>
		</section>
	);
}
