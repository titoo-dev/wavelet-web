"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, Globe, Lock, Smartphone } from "lucide-react";
import { M3_SPRING, reveal } from "@/components/expressive/motion";
import { Equalizer, LogoMark, PlayPauseIcon } from "@/components/motion/icons";
import { Phone } from "./Phone";

const COVERS = [
	"linear-gradient(135deg,#0ea5e9,#1e3a8a)",
	"linear-gradient(135deg,#f472b6,#7c3aed)",
	"linear-gradient(135deg,#f59e0b,#be123c)",
	"linear-gradient(135deg,#34d399,#0f766e)",
	"linear-gradient(135deg,#818cf8,#312e81)",
];

/** The web client in a browser window, drawn from the real layout (glass header, hero, cards, floating player). */
function BrowserWindow({ host }: { host: string }) {
	return (
		<div className="overflow-hidden rounded-[20px] border border-[var(--lp-line-strong)] bg-[#0a0a0a] shadow-[0_50px_120px_-30px_rgb(0_0_0/0.95),0_0_0_1px_rgb(255_255_255/0.04)]">
			<div className="flex items-center gap-2 border-b border-[var(--lp-line)] bg-[#111113] px-4 py-3">
				<span className="size-3 rounded-full bg-[#ff5f57]" />
				<span className="size-3 rounded-full bg-[#febc2e]" />
				<span className="size-3 rounded-full bg-[#28c840]" />
				<span className="mx-auto flex items-center gap-1.5 rounded-md bg-black/50 px-3 py-1 font-mono text-[11px] text-[var(--lp-muted)]">
					<Lock className="size-3" /> {host}
				</span>
				<span className="w-12" />
			</div>
			<div className="relative aspect-[16/10] overflow-hidden">
				{/* Glass header */}
				<div className="flex items-center gap-3 border-b border-[var(--lp-line)] px-5 py-3">
					<LogoMark className="size-5" />
					<span className="text-[13px] font-semibold tracking-[-0.03em] text-white">wavelet</span>
					<div className="ml-4 hidden gap-1 text-[11px] text-[var(--lp-muted)] sm:flex">
						<span className="rounded-full bg-white/[0.08] px-2.5 py-1 text-white">Home</span>
						<span className="px-2.5 py-1">Library</span>
						<span className="px-2.5 py-1">Playlists</span>
					</div>
					<span className="ml-auto hidden rounded-md border border-[var(--lp-line)] px-2 py-1 font-mono text-[10px] text-[var(--lp-dim)] sm:block">⌘K</span>
				</div>
				{/* Hero */}
				<div className="relative mx-5 mt-4 overflow-hidden rounded-[18px] p-5" style={{ background: "linear-gradient(120deg,#0b1d3a,#1a1440 55%,#3b0f2c)" }}>
					<div className="absolute -top-10 -right-6 size-40 rounded-full bg-[#818cf8]/40 blur-3xl" />
					<p className="lp-eyebrow relative text-[9px] text-white/60">Monday</p>
					<p className="relative mt-1 text-[clamp(1rem,2.4vw,1.9rem)] leading-none font-bold tracking-[-0.04em] text-white">
						Good evening, <span className="lp-gradient-text">listener</span>
					</p>
					<div className="relative mt-3 flex gap-1.5">
						<span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-black">Play all</span>
						<span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold text-white">Shuffle</span>
					</div>
				</div>
				{/* Cards */}
				<p className="mx-5 mt-4 text-[11px] font-semibold text-white">Jump back in</p>
				<div className="mx-5 mt-2 grid grid-cols-5 gap-2.5">
					{COVERS.map((bg, i) => (
						<div key={i}>
							<div className="aspect-square rounded-[10px]" style={{ background: bg }} />
							<div className="mt-1.5 h-1.5 w-3/4 rounded-full bg-white/20" />
							<div className="mt-1 h-1.5 w-1/2 rounded-full bg-white/10" />
						</div>
					))}
				</div>
				{/* Floating player pill */}
				<div className="lp-glass absolute bottom-3 left-1/2 flex w-[62%] -translate-x-1/2 items-center gap-2.5 rounded-full border border-[var(--lp-line-strong)] p-1.5 pr-3">
					<span className="grid size-7 place-items-center rounded-full" style={{ background: COVERS[1] }}>
						<Equalizer playing className="h-2.5 text-white" />
					</span>
					<div className="min-w-0 flex-1">
						<p className="truncate text-[10px] font-semibold text-white">Give Life Back to Music</p>
						<div className="mt-1 h-[3px] rounded-full bg-white/15">
							<div className="h-full w-2/5 rounded-full bg-[image:var(--lp-gradient)]" />
						</div>
					</div>
					<span className="grid size-6 place-items-center rounded-full bg-white text-black">
						<PlayPauseIcon playing className="size-3" />
					</span>
				</div>
			</div>
		</div>
	);
}

/** Web + Android, side by side, drifting apart on scroll. */
export function Everywhere({ webHost }: { webHost: string }) {
	const ref = useRef<HTMLElement>(null);
	const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
	const p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, restDelta: 0.0005 });
	const browserY = useTransform(p, [0, 1], [60, -60]);
	const phoneY = useTransform(p, [0, 1], [180, -160]);
	const phoneRotate = useTransform(p, [0, 1], [10, -6]);

	return (
		<section id="everywhere" ref={ref} className="relative overflow-hidden px-4 py-24 sm:py-36">
			<motion.div {...reveal} className="mx-auto mb-14 max-w-6xl text-center sm:mb-20">
				<p className="lp-eyebrow text-[var(--lp-indigo)]">Web + Android</p>
				<h2 className="lp-display mx-auto mt-4 max-w-4xl text-[clamp(2.5rem,6.5vw,5.25rem)] text-white">
					One library. <span className="lp-gradient-text">Every screen.</span>
				</h2>
				<p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-[var(--lp-muted)]">
					Your likes, playlists and downloads follow you from the Android app to any browser, and back.
				</p>
			</motion.div>

			<div className="relative mx-auto max-w-5xl pb-16 sm:pb-24">
				<motion.div style={{ y: browserY }} className="w-[92%] sm:w-[86%]">
					<BrowserWindow host={webHost} />
				</motion.div>
				<motion.div style={{ y: phoneY, rotate: phoneRotate }} className="absolute right-0 bottom-0 w-[34%] max-w-[260px] sm:right-[2%]">
					<Phone video="/launch/loop-lyrics.mp4" poster="/launch/loop-lyrics.webp" alt="Synced lyrics on Android" />
				</motion.div>
			</div>

			<div className="mx-auto mt-10 grid max-w-5xl gap-4 sm:mt-16 sm:grid-cols-2">
				{[
					{ Icon: Globe, title: "On the web", body: "Open it in any browser, add it to your home screen on iPhone. Nothing to install.", cta: "Open the web app", href: "/" },
					{ Icon: Smartphone, title: "On Android", body: "The native Material 3 app, with offline downloads. We email you the APK.", cta: "Get the Android app", href: "#get" },
				].map(({ Icon, title, body, cta, href }, i) => (
					<motion.a
						key={title}
						href={href}
						{...reveal}
						transition={{ ...reveal.transition, delay: i * 0.08 }}
						whileTap={{ scale: 0.98 }}
						className="group flex flex-col gap-4 rounded-[28px] border border-[var(--lp-line)] bg-[var(--lp-surface)] p-6 transition-colors hover:border-[var(--lp-line-strong)] hover:bg-[var(--lp-surface-2)]"
					>
						<motion.span
							className="grid size-12 place-items-center bg-[var(--lp-primary-container)] text-[var(--lp-on-primary-container)]"
							initial={{ borderRadius: 16 }}
							whileHover={{ borderRadius: 999, rotate: -8 }}
							transition={M3_SPRING.fastSpatial}
						>
							<Icon className="size-5" />
						</motion.span>
						<div>
							<h3 className="text-xl font-semibold tracking-[-0.03em] text-white">{title}</h3>
							<p className="mt-1.5 text-[15px] leading-relaxed text-[var(--lp-muted)]">{body}</p>
						</div>
						<span className="mt-auto flex items-center gap-1.5 text-sm font-semibold text-white">
							{cta} <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
						</span>
					</motion.a>
				))}
			</div>
		</section>
	);
}
