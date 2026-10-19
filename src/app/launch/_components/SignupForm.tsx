"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Globe, Mail, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE, M3_SPRING } from "@/components/expressive/motion";
import { DrawCheck } from "@/components/motion/icons";
import { LoadingIndicator, MorphShape } from "./m3";

type Platform = "android" | "web";
type Result = { status: "subscribed" | "already"; downloadUrl: string | null };

const PLATFORMS: { id: Platform; label: string; hint: string; Icon: typeof Smartphone }[] = [
	{ id: "android", label: "Android", hint: "APK by email", Icon: Smartphone },
	{ id: "web", label: "Web", hint: "iPhone · desktop", Icon: Globe },
];

/**
 * The launch sign-up: email + platform (an M3 connected button group), a
 * pill submit that squares up under the finger, the shape-shifting loading
 * indicator while it sends, and a success card that morphs in.
 */
export function SignupForm({ size = "lg", className, webHref = "/" }: { size?: "lg" | "md"; className?: string; webHref?: string }) {
	const uid = useId();
	const [email, setEmail] = useState("");
	const [platform, setPlatform] = useState<Platform>("android");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [shake, setShake] = useState(0);
	const [result, setResult] = useState<Result | null>(null);
	const [focused, setFocused] = useState(false);

	// iPhones can't install the APK: offer them the web app first.
	useEffect(() => {
		const ua = navigator.userAgent;
		if (/iphone|ipad|ipod/i.test(ua)) setPlatform("web");
	}, []);

	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (busy) return;
		const form = new FormData(e.currentTarget);
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
			setError("That doesn't look like an email address.");
			setShake((s) => s + 1);
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const params = new URLSearchParams(window.location.search);
			const res = await fetch("/api/v1/launch/signup", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					email,
					platform,
					source: params.get("utm_source") ?? params.get("ref") ?? undefined,
					company: form.get("company") ?? "",
				}),
			});
			const json = (await res.json().catch(() => null)) as { success?: boolean; data?: Result; error?: { message?: string } } | null;
			if (!res.ok || !json?.success || !json.data) throw new Error(json?.error?.message ?? "Something went wrong. Please try again.");
			if ("vibrate" in navigator) navigator.vibrate?.(12);
			setResult(json.data);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
			setShake((s) => s + 1);
		} finally {
			setBusy(false);
		}
	}

	const lg = size === "lg";

	return (
		<div className={cn("relative w-full", lg ? "max-w-xl" : "max-w-lg", className)}>
			<AnimatePresence mode="wait" initial={false}>
				{result ? (
					<SignupSuccess key="done" result={result} platform={platform} email={email} webHref={webHref} />
				) : (
					<motion.form
						key="form"
						onSubmit={submit}
						noValidate
						initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
						animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
						exit={{ opacity: 0, y: -8, scale: 0.97, filter: "blur(6px)", transition: { duration: 0.2, ease: EASE.accelerate } }}
						className="flex flex-col gap-3"
					>
						{/* M3 connected button group */}
						<div role="radiogroup" aria-label="Platform" className="flex gap-1 self-center rounded-full border border-[var(--lp-line)] bg-[var(--lp-surface)] p-1">
							{PLATFORMS.map(({ id, label, hint, Icon }) => {
								const on = platform === id;
								return (
									<motion.button
										key={id}
										type="button"
										role="radio"
										aria-checked={on}
										onClick={() => {
											setPlatform(id);
											navigator.vibrate?.(6);
										}}
										whileTap={{ scaleX: 1.06 }}
										transition={M3_SPRING.fastSpatial}
										className={cn(
											"relative flex items-center gap-2 px-4 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--lp-indigo)]",
											on ? "text-[var(--lp-on-primary-container)]" : "text-[var(--lp-muted)] hover:text-[var(--lp-fg)]"
										)}
										style={{ borderRadius: 999 }}
									>
										{on && (
											<motion.span
												layoutId={`${uid}-seg`}
												className="absolute inset-0 rounded-full bg-[var(--lp-primary-container)]"
												transition={M3_SPRING.defaultSpatial}
											/>
										)}
										<Icon className="relative size-4" />
										<span className="relative">{label}</span>
										<span className="relative hidden text-xs opacity-60 sm:inline">{hint}</span>
									</motion.button>
								);
							})}
						</div>

						<motion.div
							key={shake}
							animate={shake ? { x: [0, -10, 9, -6, 4, 0] } : undefined}
							transition={{ duration: 0.45, ease: "easeOut" }}
							className={cn(
								"relative flex items-center gap-2 rounded-full border bg-[var(--lp-surface)] p-1.5 pl-5 transition-[border-color,box-shadow] duration-300",
								focused ? "border-[var(--lp-line-strong)] shadow-[0_0_0_4px_rgb(129_140_248/0.18),0_0_60px_-10px_rgb(129_140_248/0.6)]" : "border-[var(--lp-line)]",
								error && "border-[#ff6166]/60"
							)}
						>
							<Mail className="size-4 shrink-0 text-[var(--lp-dim)]" aria-hidden />
							<label htmlFor={`${uid}-email`} className="sr-only">
								Email address
							</label>
							<input
								id={`${uid}-email`}
								type="email"
								inputMode="email"
								autoComplete="email"
								required
								placeholder="you@example.com"
								value={email}
								onChange={(e) => {
									setEmail(e.target.value);
									if (error) setError(null);
								}}
								onFocus={() => setFocused(true)}
								onBlur={() => setFocused(false)}
								aria-invalid={!!error}
								aria-describedby={`${uid}-msg`}
								className={cn(
									"min-w-0 flex-1 bg-transparent text-[var(--lp-fg)] outline-none placeholder:text-[var(--lp-dim)]",
									lg ? "h-11 text-base" : "h-10 text-[15px]"
								)}
							/>
							{/* Honeypot: hidden from people, filled by bots. */}
							<input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
							<motion.button
								type="submit"
								aria-busy={busy}
								whileHover={{ scale: 1.02 }}
								whileTap={{ scale: 0.96, borderRadius: 14 }}
								transition={M3_SPRING.fastSpatial}
								style={{ borderRadius: 999 }}
								className={cn(
									"group relative flex shrink-0 items-center gap-2 overflow-hidden bg-white font-semibold text-black outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-indigo)] focus-visible:ring-offset-2 focus-visible:ring-offset-black",
									lg ? "h-11 px-5 text-[15px]" : "h-10 px-4 text-sm"
								)}
							>
								<AnimatePresence mode="popLayout" initial={false}>
									{busy ? (
										<motion.span key="busy" className="flex items-center gap-2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
											<LoadingIndicator className="size-5 text-[#4f46e5]" />
											Sending
										</motion.span>
									) : (
										<motion.span key="idle" className="flex items-center gap-2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
											<span className="hidden min-[400px]:inline">{platform === "android" ? "Get the app" : "Get the link"}</span>
											<span className="min-[400px]:hidden">Send</span>
											<ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
										</motion.span>
									)}
								</AnimatePresence>
							</motion.button>
						</motion.div>

						<p id={`${uid}-msg`} aria-live="polite" className="min-h-5 text-center text-[13px]">
							<AnimatePresence mode="wait" initial={false}>
								{error ? (
									<motion.span key="err" className="text-[#ff8a8e]" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
										{error}
									</motion.span>
								) : (
									<motion.span key="hint" className="text-[var(--lp-dim)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
										{platform === "android"
											? "We'll email you the Android download. Nothing else, ever."
											: "We'll email you the web link, ready for your home screen."}
									</motion.span>
								)}
							</AnimatePresence>
						</p>
					</motion.form>
				)}
			</AnimatePresence>
		</div>
	);
}

function SignupSuccess({ result, platform, email, webHref }: { result: Result; platform: Platform; email: string; webHref: string }) {
	const again = result.status === "already";
	return (
		<motion.div
			initial={{ opacity: 0, scale: 0.92, borderRadius: 999 }}
			animate={{ opacity: 1, scale: 1, borderRadius: 28 }}
			transition={M3_SPRING.defaultSpatial}
			className="relative flex flex-col items-center gap-4 overflow-hidden border border-[var(--lp-line)] bg-[var(--lp-surface)] px-6 py-7 text-center"
			role="status"
		>
			<div className="pointer-events-none absolute -top-24 left-1/2 size-56 -translate-x-1/2 rounded-full bg-[var(--lp-indigo)] opacity-25 blur-3xl" />
			<motion.div
				initial={{ scale: 0, rotate: -90 }}
				animate={{ scale: 1, rotate: 0 }}
				transition={{ ...M3_SPRING.fastSpatial, delay: 0.08 }}
				className="relative grid size-16 place-items-center text-[var(--lp-primary-container)]"
			>
				<MorphShape shape="cookie9" rotate={30} className="absolute inset-0 size-full" />
				<DrawCheck className="relative size-7 text-[var(--lp-on-primary-container)]" />
			</motion.div>
			<div className="relative">
				<p className="text-xl font-bold tracking-[-0.03em] text-white">{again ? "You're already on the list." : "You're in. Check your inbox."}</p>
				<p className="mt-1.5 text-sm text-[var(--lp-muted)]">
					{again ? (
						<>
							<span className="text-[var(--lp-fg)]">{email}</span> is signed up already.
						</>
					) : platform === "android" ? (
						<>
							The download link is on its way to <span className="text-[var(--lp-fg)]">{email}</span>.
						</>
					) : (
						<>
							Your link is on its way to <span className="text-[var(--lp-fg)]">{email}</span>.
						</>
					)}
				</p>
			</div>
			<div className="relative flex flex-wrap items-center justify-center gap-2">
				{result.downloadUrl && platform === "android" && (
					<motion.a
						href={result.downloadUrl}
						whileTap={{ scale: 0.96, borderRadius: 14 }}
						style={{ borderRadius: 999 }}
						transition={M3_SPRING.fastSpatial}
						className="flex h-10 items-center gap-2 bg-white px-5 text-sm font-semibold text-black"
					>
						Download the APK
					</motion.a>
				)}
				<motion.a
					href={webHref}
					whileTap={{ scale: 0.96 }}
					transition={M3_SPRING.fastSpatial}
					className="flex h-10 items-center gap-1.5 rounded-full border border-[var(--lp-line-strong)] px-5 text-sm font-medium text-[var(--lp-fg)] transition-colors hover:bg-white/5"
				>
					Open the web app <ArrowRight className="size-3.5" />
				</motion.a>
			</div>
		</motion.div>
	);
}
