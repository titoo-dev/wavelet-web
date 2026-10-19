"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import { M3_SPRING } from "@/components/expressive/motion";
import { LogoMark } from "@/components/motion/icons";

const LINKS = [
	{ href: "#film", label: "Film" },
	{ href: "#tour", label: "Tour" },
	{ href: "#features", label: "Features" },
	{ href: "#everywhere", label: "Web + Android" },
];

/**
 * An M3 Expressive floating toolbar in Vercel glass: full width at the top,
 * it tucks into a compact pill once you scroll. A gradient hairline tracks
 * the reading progress.
 */
export function Nav() {
	const { scrollY, scrollYProgress } = useScroll();
	const [compact, setCompact] = useState(false);
	useMotionValueEvent(scrollY, "change", (y) => setCompact(y > 48));
	const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });

	return (
		<>
			<motion.div aria-hidden className="fixed inset-x-0 top-0 z-50 h-px origin-left bg-[image:var(--lp-gradient)]" style={{ scaleX: progress }} />
			<div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-4 pt-3 sm:pt-4">
				<motion.nav
					layout
					transition={M3_SPRING.defaultSpatial}
					className={cn(
						"lp-glass pointer-events-auto flex items-center gap-1 border",
						compact ? "w-auto border-[var(--lp-line-strong)] py-1.5 pr-1.5 pl-3 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)]" : "w-full max-w-6xl border-transparent bg-transparent py-2 pr-2 pl-2 backdrop-blur-none"
					)}
					style={{ borderRadius: 999 }}
				>
					<a href="#top" className="flex items-center gap-2 rounded-full pr-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-indigo)]">
						<LogoMark animated className="size-7" />
						<span className="text-[15px] font-semibold tracking-[-0.03em]">wavelet</span>
						<span className="rounded-full bg-[var(--lp-primary-container)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--lp-on-primary-container)]">1.5</span>
					</a>
					<div className={cn("hidden items-center md:flex", compact ? "mx-2" : "mx-auto")}>
						{LINKS.map((l) => (
							<a
								key={l.href}
								href={l.href}
								className="rounded-full px-3 py-1.5 text-sm text-[var(--lp-muted)] transition-colors hover:bg-white/[0.06] hover:text-white"
							>
								{l.label}
							</a>
						))}
					</div>
					<div className={cn("flex items-center gap-1", !compact && "ml-auto md:ml-0")}>
						<Link href="/" className="hidden rounded-full px-3 py-1.5 text-sm text-[var(--lp-muted)] transition-colors hover:text-white sm:block">
							Open web app
						</Link>
						<motion.a
							href="#get"
							whileTap={{ scale: 0.95, borderRadius: 12 }}
							transition={M3_SPRING.fastSpatial}
							style={{ borderRadius: 999 }}
							className="bg-white px-4 py-2 text-sm font-semibold text-black"
						>
							Get the app
						</motion.a>
					</div>
				</motion.nav>
			</div>
		</>
	);
}
