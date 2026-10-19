"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { reveal } from "@/components/expressive/motion";
import { LogoMark } from "@/components/motion/icons";
import { WaveField } from "./WaveField";
import { SignupForm } from "./SignupForm";

const MARQUEE = ["Search all of Deezer", "Full tracks", "Lyrics in sync", "Offline albums", "Artwork colour", "Your own server", "Android + Web", "Material 3 Expressive"];

/** A Vercel-style mono ticker between sections. */
export function Marquee() {
	return (
		<div className="lp-marquee-wrap relative overflow-hidden border-y border-[var(--lp-line)] py-5 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
			<div className="lp-marquee flex w-max gap-10">
				{[...MARQUEE, ...MARQUEE].map((item, i) => (
					<span key={i} className="lp-eyebrow flex items-center gap-10 text-[var(--lp-muted)]">
						{item}
						<svg viewBox="0 0 24 24" className="size-3.5 text-[var(--lp-indigo)]" aria-hidden>
							<path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" fill="currentColor" />
						</svg>
					</span>
				))}
			</div>
		</div>
	);
}

export function FinalCta() {
	const ref = useRef<HTMLElement>(null);
	const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
	const titleScale = useTransform(scrollYProgress, [0, 1], [0.86, 1]);
	const titleY = useTransform(scrollYProgress, [0, 1], [80, 0]);

	return (
		<section id="get" ref={ref} className="relative isolate overflow-hidden px-4 pt-20 pb-20 sm:pt-28">
			<div className="absolute inset-x-0 top-[12%] -z-10 h-[70vh]" aria-hidden>
				<WaveField amplitude={200} speed={0.8} className="size-full opacity-90" draw={false} />
			</div>
			<div className="lp-grid absolute inset-0 -z-20 opacity-70" aria-hidden />
			<div className="mx-auto flex max-w-4xl flex-col items-center text-center">
				<motion.div {...reveal}>
					<LogoMark animated className="size-16 drop-shadow-[0_10px_40px_rgb(129_140_248/0.5)] sm:size-20" />
				</motion.div>
				<motion.h2 style={{ scale: titleScale, y: titleY }} className="lp-display mt-8 text-[clamp(3.4rem,12vw,10rem)] text-white">
					Get <span className="lp-gradient-text">wavelet.</span>
				</motion.h2>
				<motion.p {...reveal} className="mt-5 max-w-lg text-[17px] leading-relaxed text-[#b4b4b8] [text-shadow:0_1px_18px_#000,0_0_4px_#000]">
					Leave your email and the Android app lands in your inbox. On iPhone or desktop, we&apos;ll send you the web link.
				</motion.p>
				<motion.div {...reveal} className="mt-10 flex w-full justify-center">
					<SignupForm />
				</motion.div>
			</div>
		</section>
	);
}

export function Footer() {
	return (
		<footer className="border-t border-[var(--lp-line)] px-4 py-10">
			<div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 text-sm text-[var(--lp-dim)] sm:flex-row">
				<div className="flex items-center gap-2.5">
					<LogoMark className="size-6" />
					<span className="font-semibold tracking-[-0.03em] text-[var(--lp-fg)]">wavelet</span>
					<span>· Music that moves you.</span>
				</div>
				<nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
					<a href="#film" className="transition-colors hover:text-white">
						Film
					</a>
					<a href="#features" className="transition-colors hover:text-white">
						Features
					</a>
					<Link href="/" className="transition-colors hover:text-white">
						Web app
					</Link>
					<a href="#get" className="transition-colors hover:text-white">
						Android
					</a>
				</nav>
				<p>© {new Date().getFullYear()} wavelet. Your email is only used to send the app.</p>
			</div>
		</footer>
	);
}
