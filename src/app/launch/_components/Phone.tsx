"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * A Pixel-style device frame around a real screen recording (muted loop that
 * only plays while on screen) or a screenshot.
 */
export function Phone({
	video,
	image,
	poster,
	alt,
	className,
	children,
	priority = false,
}: {
	video?: string;
	image?: string;
	poster?: string;
	alt: string;
	className?: string;
	children?: ReactNode;
	priority?: boolean;
}) {
	const ref = useRef<HTMLVideoElement>(null);

	useEffect(() => {
		const v = ref.current;
		if (!v) return;
		const io = new IntersectionObserver(([e]) => {
			if (e.isIntersecting) v.play().catch(() => {});
			else v.pause();
		});
		io.observe(v);
		return () => io.disconnect();
	}, []);

	return (
		<div
			className={cn(
				"relative aspect-[1080/2340] rounded-[13%/6%] bg-gradient-to-b from-[#26262c] to-[#0b0b0d] p-[3.2%] shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_40px_120px_-20px_rgb(0_0_0/0.9),0_0_80px_-10px_rgb(129_140_248/0.35)]",
				className
			)}
		>
			{/* Side keys */}
			<span className="absolute top-[18%] -right-[1.2%] h-[7%] w-[1.4%] rounded-r bg-[#2a2a30]" />
			<span className="absolute top-[28%] -right-[1.2%] h-[12%] w-[1.4%] rounded-r bg-[#2a2a30]" />
			<div className="relative size-full overflow-hidden rounded-[10.5%/4.9%] bg-black">
				{video ? (
					<video
						ref={ref}
						src={video}
						poster={poster}
						muted
						loop
						playsInline
						preload="metadata"
						aria-label={alt}
						className="size-full object-cover"
					/>
				) : image ? (
					<Image src={image} alt={alt} fill sizes="(min-width: 768px) 320px, 60vw" priority={priority} className="object-cover" />
				) : null}
				{children}
				{/* Punch-hole camera + glass glare */}
				<span className="absolute top-[1.6%] left-1/2 size-[3.6%] -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
				<span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/0.08),transparent_28%,transparent_70%,rgb(255_255_255/0.04))]" />
			</div>
		</div>
	);
}
