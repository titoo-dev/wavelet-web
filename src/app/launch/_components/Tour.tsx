"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import { EASE, M3_SPRING } from "@/components/expressive/motion";
import { Phone } from "./Phone";

const CHAPTERS = [
	{
		n: "01",
		title: "Search all of Deezer.",
		body: "Artists, albums, tracks and playlists: the whole catalogue in one field, with the top result front and centre.",
		screen: "/launch/screen-search.webp",
		alt: "Search results for daft punk",
		tint: "#38bdf8",
	},
	{
		n: "02",
		title: "Full tracks, one tap.",
		body: "Open an album, press play. The hero, the mini player and the full player all take their colour from the artwork.",
		screen: "/launch/screen-album.webp",
		alt: "Album page with artwork-coloured hero",
		tint: "#818cf8",
	},
	{
		n: "03",
		title: "Lyrics, in sync.",
		body: "Every line lights up as it's sung, while the wavy seek bar flows with the music.",
		screen: "/launch/screen-lyrics.webp",
		alt: "Synced lyrics in the full player",
		tint: "#f472b6",
	},
	{
		n: "04",
		title: "Take it offline.",
		body: "New in 1.5: download whole albums and playlists, watch the wavy ring fill, and play them anywhere, no signal needed.",
		screen: "/launch/screen-downloads.webp",
		alt: "An album downloading for offline play",
		tint: "#a78bfa",
	},
] as const;

/**
 * A pinned, scroll-driven tour: the phone stays put while four chapters
 * scroll past. Its screen, the tint behind it and the chapter list follow
 * the scroll position.
 */
export function Tour() {
	const ref = useRef<HTMLElement>(null);
	const [active, setActive] = useState(0);
	const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
	const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.0005 });
	useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(v * CHAPTERS.length)))));

	const rotateY = useTransform(p, [0, 1], [-14, 14]);
	const rotateZ = useTransform(p, [0, 0.5, 1], [-3, 0, 3]);
	const rail = useTransform(p, [0, 1], [0, 1]);

	const jump = (i: number) => {
		const el = ref.current;
		if (!el) return;
		const top = el.getBoundingClientRect().top + window.scrollY;
		const span = el.offsetHeight - window.innerHeight;
		window.scrollTo({ top: top + span * ((i + 0.5) / CHAPTERS.length), behavior: "smooth" });
	};

	const chapter = CHAPTERS[active];

	return (
		<section id="tour" ref={ref} className="relative" style={{ height: `${CHAPTERS.length * 100 + 40}svh` }}>
			<div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
				{/* Tint field */}
				<motion.div
					aria-hidden
					animate={{ backgroundColor: chapter.tint }}
					transition={{ duration: 0.9, ease: EASE.emphasized }}
					className="pointer-events-none absolute top-1/2 left-1/2 size-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[120px] md:left-[68%]"
				/>
				<div className="lp-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />

				<div className="relative mx-auto grid w-full max-w-6xl items-center gap-6 px-4 md:grid-cols-[1fr_auto] md:gap-16 md:px-8">
					{/* Chapters (desktop list) */}
					<div className="relative order-2 md:order-1">
						<p className="lp-eyebrow mb-6 hidden text-[var(--lp-indigo)] md:block">The tour</p>
						<div className="relative hidden pl-8 md:block">
							<div className="absolute top-0 bottom-0 left-0 w-px bg-[var(--lp-line-strong)]" />
							<motion.div style={{ scaleY: rail }} className="absolute top-0 bottom-0 left-0 w-px origin-top bg-[linear-gradient(var(--lp-sky),var(--lp-indigo),var(--lp-pink))]" />
							{CHAPTERS.map((c, i) => {
								const on = i === active;
								return (
									<button key={c.n} type="button" onClick={() => jump(i)} className="group relative block w-full py-5 text-left outline-none">
										<motion.span
											className="absolute top-[30px] -left-[37px] size-[11px] rounded-full border border-[var(--lp-line-strong)]"
											animate={{ backgroundColor: on ? c.tint : "#000", scale: on ? 1.25 : 1 }}
											transition={M3_SPRING.fastSpatial}
										/>
										<span className={cn("lp-eyebrow transition-colors", on ? "text-white" : "text-[var(--lp-dim)]")}>{c.n}</span>
										<motion.span
											className="mt-1 block font-bold tracking-[-0.04em]"
											animate={{ opacity: on ? 1 : 0.32, x: on ? 0 : -4 }}
											transition={M3_SPRING.defaultEffects}
											style={{ fontSize: "clamp(1.8rem, 3.4vw, 3.2rem)", lineHeight: 1.02 }}
										>
											{c.title}
										</motion.span>
										<AnimatePresence initial={false}>
											{on && (
												<motion.span
													initial={{ height: 0, opacity: 0 }}
													animate={{ height: "auto", opacity: 1 }}
													exit={{ height: 0, opacity: 0 }}
													transition={{ duration: 0.45, ease: EASE.emphasized }}
													className="block overflow-hidden"
												>
													<span className="block max-w-md pt-3 text-[17px] leading-relaxed text-[var(--lp-muted)]">{c.body}</span>
												</motion.span>
											)}
										</AnimatePresence>
									</button>
								);
							})}
						</div>

						{/* Phone-sized layout: one chapter at a time */}
						<div className="relative min-h-[11.5rem] text-center md:hidden">
							<AnimatePresence mode="wait">
								<motion.div
									key={active}
									initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
									animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
									exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
									transition={{ duration: 0.4, ease: EASE.emphasized }}
								>
									<p className="lp-eyebrow text-[var(--lp-dim)]">
										{chapter.n} / 0{CHAPTERS.length}
									</p>
									<p className="mt-2 text-[2rem] leading-[1.05] font-bold tracking-[-0.04em] text-white">{chapter.title}</p>
									<p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-[var(--lp-muted)]">{chapter.body}</p>
								</motion.div>
							</AnimatePresence>
							<div className="mt-4 flex justify-center gap-1.5">
								{CHAPTERS.map((c, i) => (
									<motion.span
										key={c.n}
										className="h-1.5 rounded-full bg-white"
										animate={{ width: i === active ? 22 : 6, opacity: i === active ? 1 : 0.25 }}
										transition={M3_SPRING.fastSpatial}
									/>
								))}
							</div>
						</div>
					</div>

					{/* Pinned phone */}
					<div className="order-1 flex justify-center [perspective:1400px] md:order-2">
						<motion.div style={{ rotateY, rotateZ }} className="w-[min(56vw,25svh,300px)] md:w-[min(26vw,310px)]">
							<Phone alt={chapter.alt}>
								{CHAPTERS.map((c, i) => (
									<motion.div
										key={c.n}
										className="absolute inset-0"
										initial={false}
										animate={{
											opacity: i === active ? 1 : 0,
											scale: i === active ? 1 : i < active ? 0.94 : 1.06,
											filter: i === active ? "blur(0px)" : "blur(8px)",
										}}
										transition={{ duration: 0.6, ease: EASE.emphasized }}
									>
										<Image src={c.screen} alt={i === active ? c.alt : ""} fill sizes="(min-width: 768px) 310px, 46vw" className="object-cover" />
									</motion.div>
								))}
							</Phone>
						</motion.div>
					</div>
				</div>
			</div>
		</section>
	);
}
