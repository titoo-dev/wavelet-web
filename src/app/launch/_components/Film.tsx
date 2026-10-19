"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "motion/react";
import { Maximize2, Volume2, VolumeX } from "lucide-react";
import { M3_SPRING, reveal } from "@/components/expressive/motion";
import { PlayPauseIcon } from "@/components/motion/icons";
import { MorphShape, WavyLinear } from "./m3";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * The 24-second launch film. It rises and un-tilts into place as you scroll,
 * plays as a silent ambient loop while on screen, and the morphing play
 * button restarts it from the top with sound and M3 wavy-progress controls.
 */
export function Film() {
	const section = useRef<HTMLElement>(null);
	const video = useRef<HTMLVideoElement>(null);
	const frame = useRef<HTMLDivElement>(null);
	const [watching, setWatching] = useState(false);
	const [playing, setPlaying] = useState(false);
	const [muted, setMuted] = useState(true);
	const [time, setTime] = useState(0);
	const [duration, setDuration] = useState(24);
	const [hover, setHover] = useState(false);

	const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "center center"] });
	const p = useSpring(scrollYProgress, { stiffness: 110, damping: 26, restDelta: 0.0005 });
	const scale = useTransform(p, [0, 1], [0.8, 1]);
	const rotateX = useTransform(p, [0, 1], [24, 0]);
	const radius = useTransform(p, [0, 1], [64, 28]);
	const glow = useTransform(p, [0, 1], [0, 0.55]);

	// Ambient preview: silent loop while the film is on screen, until someone presses play.
	useEffect(() => {
		const v = video.current;
		if (!v) return;
		const io = new IntersectionObserver(
			([e]) => {
				if (watching) {
					if (!e.isIntersecting) v.pause();
					return;
				}
				if (e.isIntersecting) v.play().catch(() => {});
				else v.pause();
			},
			{ threshold: 0.35 }
		);
		io.observe(v);
		return () => io.disconnect();
	}, [watching]);

	function watch() {
		const v = video.current;
		if (!v) return;
		if (!watching) {
			v.currentTime = 0;
			v.muted = false;
			v.loop = false;
			setMuted(false);
			setWatching(true);
			v.play().catch(() => {});
			return;
		}
		if (v.paused) v.play().catch(() => {});
		else v.pause();
	}

	function toggleMute() {
		const v = video.current;
		if (!v) return;
		v.muted = !v.muted;
		setMuted(v.muted);
	}

	const showBigButton = !watching || !playing;

	return (
		<section id="film" ref={section} className="relative px-4 pt-24 pb-28 sm:pt-32 sm:pb-40">
			<motion.div {...reveal} className="mx-auto mb-12 max-w-3xl text-center sm:mb-16">
				<p className="lp-eyebrow text-[var(--lp-indigo)]">The film</p>
				<h2 className="lp-display mt-4 text-[clamp(2.6rem,7vw,5.5rem)] text-white">
					24 seconds.
					<br />
					<span className="text-[var(--lp-dim)]">Every reason.</span>
				</h2>
			</motion.div>

			<div className="mx-auto max-w-6xl [perspective:1800px]">
				<motion.div
					ref={frame}
					style={{ scale, rotateX, borderRadius: radius, transformOrigin: "50% 100%" }}
					className="group relative aspect-video overflow-hidden border border-[var(--lp-line-strong)] bg-black"
					onPointerEnter={() => setHover(true)}
					onPointerLeave={() => setHover(false)}
				>
					<motion.div
						aria-hidden
						style={{ opacity: glow }}
						className="pointer-events-none absolute -inset-px -z-10 rounded-[inherit] shadow-[0_0_140px_10px_rgb(129_140_248/0.5)]"
					/>
					<video
						ref={video}
						src="/launch/wavelet-film.mp4"
						poster="/launch/film-poster.webp"
						muted
						loop
						playsInline
						preload="metadata"
						aria-label="wavelet 1.5 launch film"
						className="size-full object-cover"
						onClick={watching ? watch : undefined}
						onPlay={() => setPlaying(true)}
						onPause={() => setPlaying(false)}
						onEnded={() => setPlaying(false)}
						onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
						onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 24)}
					/>

					{/* Veil over the ambient loop */}
					<AnimatePresence>
						{!watching && (
							<motion.div
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								exit={{ opacity: 0 }}
								className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.15),rgb(0_0_0/0.65))]"
							/>
						)}
					</AnimatePresence>

					{/* Big morphing play button */}
					<AnimatePresence>
						{showBigButton && (
							<motion.button
								key="big"
								type="button"
								onClick={watch}
								aria-label={watching ? "Resume the film" : "Watch the film with sound"}
								initial={{ opacity: 0, scale: 0.6 }}
								animate={{ opacity: 1, scale: 1 }}
								exit={{ opacity: 0, scale: 0.6 }}
								whileTap={{ scale: 0.9 }}
								transition={M3_SPRING.defaultSpatial}
								className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 outline-none"
							>
								<span className="relative grid size-24 place-items-center text-white sm:size-32">
									<MorphShape
										shape={hover ? "sunny" : "cookie12"}
										rotate={hover ? 45 : 0}
										className="absolute inset-0 size-full drop-shadow-[0_10px_40px_rgb(129_140_248/0.6)]"
									/>
									<PlayPauseIcon playing={false} className="relative size-9 translate-x-0.5 text-black sm:size-11" />
								</span>
								<span className="lp-glass rounded-full border border-[var(--lp-line-strong)] px-4 py-1.5 text-sm font-medium text-white">
									{watching ? "Resume" : "Watch with sound"} <span className="text-[var(--lp-muted)]">· {fmt(duration)}</span>
								</span>
							</motion.button>
						)}
					</AnimatePresence>

					{/* Controls */}
					<AnimatePresence>
						{watching && (
							<motion.div
								initial={{ opacity: 0, y: 24 }}
								animate={{ opacity: hover || !playing ? 1 : 0.0, y: hover || !playing ? 0 : 12 }}
								exit={{ opacity: 0, y: 24 }}
								transition={M3_SPRING.defaultEffects}
								className="lp-glass absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-full border border-[var(--lp-line-strong)] px-2 py-1.5 sm:inset-x-6 sm:bottom-6"
							>
								<motion.button
									type="button"
									onClick={watch}
									aria-label={playing ? "Pause" : "Play"}
									whileTap={{ scale: 0.88, borderRadius: 10 }}
									style={{ borderRadius: 999 }}
									transition={M3_SPRING.fastSpatial}
									className="grid size-9 shrink-0 place-items-center bg-white text-black"
								>
									<PlayPauseIcon playing={playing} className="size-4" />
								</motion.button>
								<WavyLinear
									value={duration ? time / duration : 0}
									playing={playing}
									onSeek={(v) => {
										if (video.current) video.current.currentTime = v * duration;
									}}
									label="Seek the film"
									className="flex-1"
								/>
								<span className="hidden shrink-0 font-mono text-xs text-[var(--lp-muted)] tabular-nums sm:block">
									{fmt(time)} / {fmt(duration)}
								</span>
								<motion.button
									type="button"
									onClick={toggleMute}
									aria-label={muted ? "Unmute" : "Mute"}
									whileTap={{ scale: 0.85 }}
									className="grid size-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/10"
								>
									<AnimatePresence mode="popLayout" initial={false}>
										<motion.span key={muted ? "off" : "on"} initial={{ scale: 0.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.4, opacity: 0 }} transition={M3_SPRING.fastSpatial}>
											{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
										</motion.span>
									</AnimatePresence>
								</motion.button>
								<button
									type="button"
									onClick={() => frame.current?.requestFullscreen?.().catch(() => {})}
									aria-label="Full screen"
									className="mr-1 hidden size-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/10 sm:grid"
								>
									<Maximize2 className="size-4" />
								</button>
							</motion.div>
						)}
					</AnimatePresence>
				</motion.div>
			</div>
		</section>
	);
}
