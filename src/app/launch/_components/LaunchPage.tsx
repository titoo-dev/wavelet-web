"use client";

import { MotionConfig } from "motion/react";
import { Nav } from "./Nav";
import { Hero } from "./Hero";
import { Film } from "./Film";
import { Tour } from "./Tour";
import { Features } from "./Features";
import { Everywhere } from "./Everywhere";
import { FinalCta, Footer, Marquee } from "./FinalCta";

export function LaunchPage({ webHost }: { webHost: string }) {
	return (
		<MotionConfig reducedMotion="user">
			<div className="lp min-h-dvh font-sans">
				<Nav />
				<main>
					<Hero />
					<Marquee />
					<Film />
					<Tour />
					<Features />
					<Everywhere webHost={webHost} />
					<FinalCta />
				</main>
				<Footer />
			</div>
		</MotionConfig>
	);
}
