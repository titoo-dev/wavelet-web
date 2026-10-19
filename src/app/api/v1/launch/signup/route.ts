import { NextRequest, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, ok, readJsonBody } from "../../_lib/helpers";
import { clientAddress, createRateLimiter } from "@/lib/wavelet/cache/rate-limit";
import { launchApkUrl, launchMailConfig, parseSignup, sendDownloadEmail } from "@/lib/launch/signup";
import { describeErrorForLog } from "@/lib/log-safe";

/** Sign-ups per client address and 10 minutes, per instance. */
const signupLimiter = createRateLimiter({ limit: 6, windowMs: 10 * 60_000 });

const isUniqueViolation = (e: unknown) =>
	typeof e === "object" && e !== null && (e as { code?: unknown }).code === "P2002";

// POST /api/v1/launch/signup
// Public, no auth. Body: { email, platform?: "android" | "web", source?, company? (honeypot) }.
// Stores the email once (lower-cased); signing up again only refreshes the
// platform and answers status "already". When the mail is configured, the
// download link goes out after the response, once per address.
export async function POST(request: NextRequest) {
	const limit = signupLimiter.take(clientAddress(request.headers));
	if (!limit.ok) {
		const res = fail("RATE_LIMITED", "Too many sign-ups from this network. Try again in a few minutes.", 429);
		res.headers.set("Retry-After", String(limit.retryAfterSec));
		return res;
	}

	const { body, error } = await readJsonBody(request);
	if (error) return error;

	const parsed = parseSignup(body);
	if ("code" in parsed) return fail(parsed.code, parsed.message, 400);

	const downloadUrl = launchApkUrl();
	if (parsed.bot) return ok({ status: "subscribed", downloadUrl: null }, 201);

	const { email, platform, source } = parsed.value;
	try {
		let status: "subscribed" | "already" = "subscribed";
		let row: { id: string; sentAt: Date | null };
		const existing = await prisma.launchSignup.findUnique({ where: { email }, select: { id: true, sentAt: true } });
		if (existing) {
			status = "already";
			row = await prisma.launchSignup.update({ where: { email }, data: { platform }, select: { id: true, sentAt: true } });
		} else {
			try {
				row = await prisma.launchSignup.create({ data: { email, platform, source }, select: { id: true, sentAt: true } });
			} catch (e) {
				if (!isUniqueViolation(e)) throw e;
				// Two submits raced: the other one stored it.
				status = "already";
				row = await prisma.launchSignup.findUniqueOrThrow({ where: { email }, select: { id: true, sentAt: true } });
			}
		}

		const mail = launchMailConfig();
		if (mail && !row.sentAt) {
			after(async () => {
				try {
					await sendDownloadEmail(email, mail);
					await prisma.launchSignup.update({ where: { id: row.id }, data: { sentAt: new Date() } });
				} catch (e) {
					console.error("[launch] download email failed:", describeErrorForLog(e));
				}
			});
		}

		return ok({ status, downloadUrl }, status === "subscribed" ? 201 : 200);
	} catch (e) {
		console.error("[launch] sign-up failed:", describeErrorForLog(e));
		return fail("INTERNAL_ERROR", "An unexpected error occurred.", 500);
	}
}
