// ─────────────────────────────────────────────────────────────────────────────
// Launch sign-ups (the public /launch page): parse what the form sends, and
// mail the Android download link through Resend when it is configured.
// ─────────────────────────────────────────────────────────────────────────────

export const LAUNCH_PLATFORMS = ["android", "web"] as const;
export type LaunchPlatform = (typeof LAUNCH_PLATFORMS)[number];

export interface LaunchSignupInput {
	email: string;
	platform: LaunchPlatform;
	source: string | null;
}

export type ParsedSignup =
	| { ok: true; value: LaunchSignupInput; bot: boolean }
	| { ok: false; code: "INVALID_EMAIL" | "INVALID_PLATFORM"; message: string };

/** RFC 5321 caps an address at 254 characters. */
const MAX_EMAIL = 254;
/** One "@", no spaces, a dot in the domain, a 2+ letter TLD. */
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[a-z]{2,}$/i;

export function normalizeEmail(raw: unknown): string | null {
	if (typeof raw !== "string") return null;
	const email = raw.trim().toLowerCase();
	if (!email || email.length > MAX_EMAIL || !EMAIL_RE.test(email)) return null;
	return email;
}

/** utm_source / ref tag of the visit: short, url-safe, else dropped. */
export function normalizeSource(raw: unknown): string | null {
	if (typeof raw !== "string") return null;
	const source = raw.trim().toLowerCase().slice(0, 48);
	return /^[a-z0-9._-]+$/.test(source) ? source : null;
}

/**
 * Validate the form body. `company` is a honeypot field hidden from people:
 * when a bot fills it the sign-up is accepted but not stored (`bot: true`).
 */
export function parseSignup(body: Record<string, unknown>): ParsedSignup {
	const email = normalizeEmail(body.email);
	if (!email) return { ok: false, code: "INVALID_EMAIL", message: "Enter a valid email address." };

	const platform = body.platform ?? "android";
	if (!LAUNCH_PLATFORMS.includes(platform as LaunchPlatform)) {
		return { ok: false, code: "INVALID_PLATFORM", message: "Platform must be android or web." };
	}

	const bot = typeof body.company === "string" && body.company.trim() !== "";
	return { ok: true, value: { email, platform: platform as LaunchPlatform, source: normalizeSource(body.source) }, bot };
}

// ── Download-link email ──

export interface LaunchMailConfig {
	apiKey: string;
	from: string;
	apkUrl: string;
	webUrl: string | null;
}

/** Resend key, sender and APK link; null (nothing is sent) unless all three are set. */
export function launchMailConfig(env: Record<string, string | undefined> = process.env): LaunchMailConfig | null {
	const apiKey = env.RESEND_API_KEY?.trim();
	const from = env.LAUNCH_FROM_EMAIL?.trim();
	const apkUrl = env.LAUNCH_APK_URL?.trim();
	if (!apiKey || !from || !apkUrl) return null;
	return { apiKey, from, apkUrl, webUrl: env.BETTER_AUTH_URL?.trim() || null };
}

/** The public APK link shown right after a sign-up, when there is one. */
export function launchApkUrl(env: Record<string, string | undefined> = process.env): string | null {
	return env.LAUNCH_APK_URL?.trim() || null;
}

const escapeHtml = (s: string) =>
	s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function downloadEmail(config: LaunchMailConfig): { subject: string; html: string; text: string } {
	const apk = escapeHtml(config.apkUrl);
	const web = config.webUrl ? escapeHtml(config.webUrl) : null;
	const subject = "Your wavelet download is ready";
	const text = [
		"Thanks for signing up for wavelet 1.5.",
		"",
		`Get the Android app: ${config.apkUrl}`,
		...(config.webUrl ? [`Or listen in your browser: ${config.webUrl}`] : []),
		"",
		"Music that moves you. On your own server.",
	].join("\n");
	const html = `<!doctype html><html><body style="margin:0;background:#08080a;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#ededed">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:48px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#111114;border:1px solid #232327;border-radius:28px">
<tr><td style="height:6px;border-radius:28px 28px 0 0;background:linear-gradient(90deg,#38bdf8,#818cf8,#f472b6)"></td></tr>
<tr><td style="padding:36px 32px 8px">
<p style="margin:0 0 8px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a1a1aa">wavelet 1.5</p>
<h1 style="margin:0;font-size:30px;line-height:1.1;letter-spacing:-.03em;font-weight:800;color:#fff">Music that moves you.</h1>
<p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:#a1a1aa">Every track one tap away, lyrics in sync, and whole albums you can take offline. Here is your copy.</p>
</td></tr>
<tr><td style="padding:28px 32px 8px"><a href="${apk}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#fff;color:#08080a;font-weight:700;font-size:15px;text-decoration:none">Download for Android</a></td></tr>
${web ? `<tr><td style="padding:12px 32px 0"><a href="${web}" style="font-size:14px;color:#818cf8;text-decoration:none">Or open wavelet on the web &rarr;</a></td></tr>` : ""}
<tr><td style="padding:28px 32px 32px;font-size:12px;color:#71717a">You got this email because you asked for wavelet on its launch page.</td></tr>
</table></td></tr></table></body></html>`;
	return { subject, html, text };
}

/** Send the download link. Throws on a non-2xx answer so the caller can leave `sentAt` empty. */
export async function sendDownloadEmail(
	to: string,
	config: LaunchMailConfig,
	fetchImpl: typeof fetch = fetch
): Promise<void> {
	const { subject, html, text } = downloadEmail(config);
	const res = await fetchImpl("https://api.resend.com/emails", {
		method: "POST",
		headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
		body: JSON.stringify({ from: config.from, to: [to], subject, html, text }),
		signal: AbortSignal.timeout(10_000),
	});
	if (!res.ok) throw new Error(`Resend answered ${res.status}`);
}
