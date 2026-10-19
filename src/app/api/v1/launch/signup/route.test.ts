import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/helpers/mockPrisma";
import { makeNextRequest, readJson } from "@/test/helpers/nextRequest";

const { afterMock, sendMock } = vi.hoisted(() => ({ afterMock: vi.fn(), sendMock: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/server", async (importOriginal) => ({
	...(await importOriginal<typeof import("next/server")>()),
	after: afterMock,
}));
vi.mock("@/lib/launch/signup", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/launch/signup")>()),
	sendDownloadEmail: sendMock,
}));

import { POST } from "./route";

let ip = 0;
function signup(body: unknown, address = `10.0.0.${++ip}`) {
	return POST(
		makeNextRequest({
			url: "http://localhost:3000/api/v1/launch/signup",
			method: "POST",
			headers: { "x-forwarded-for": address },
			body,
		})
	);
}

const row = (sentAt: Date | null = null) => ({ id: "s1", sentAt });

beforeEach(() => {
	resetPrismaMock();
	afterMock.mockReset();
	sendMock.mockReset();
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
});

describe("POST /api/v1/launch/signup", () => {
	it("stores a new email lower-cased and answers 201 subscribed", async () => {
		prismaMock.launchSignup.findUnique.mockResolvedValue(null);
		prismaMock.launchSignup.create.mockResolvedValue(row());

		const res = await signup({ email: "  Fan@Example.COM ", platform: "web", source: "Twitter" });

		expect(res.status).toBe(201);
		expect(await readJson(res)).toEqual({ success: true, data: { status: "subscribed", downloadUrl: null } });
		expect(prismaMock.launchSignup.create).toHaveBeenCalledWith(
			expect.objectContaining({ data: { email: "fan@example.com", platform: "web", source: "twitter" } })
		);
	});

	it("answers 200 already for a known email and only refreshes the platform", async () => {
		prismaMock.launchSignup.findUnique.mockResolvedValue(row());
		prismaMock.launchSignup.update.mockResolvedValue(row());

		const res = await signup({ email: "fan@example.com" });

		expect(res.status).toBe(200);
		expect((await readJson<{ data: { status: string } }>(res))?.data.status).toBe("already");
		expect(prismaMock.launchSignup.create).not.toHaveBeenCalled();
		expect(prismaMock.launchSignup.update).toHaveBeenCalledWith(
			expect.objectContaining({ where: { email: "fan@example.com" }, data: { platform: "android" } })
		);
	});

	it("treats a unique violation on create as already (two submits raced)", async () => {
		prismaMock.launchSignup.findUnique.mockResolvedValue(null);
		prismaMock.launchSignup.create.mockRejectedValue(Object.assign(new Error("dup"), { code: "P2002" }));
		prismaMock.launchSignup.findUniqueOrThrow.mockResolvedValue(row());

		const res = await signup({ email: "fan@example.com" });

		expect(res.status).toBe(200);
		expect((await readJson<{ data: { status: string } }>(res))?.data.status).toBe("already");
	});

	it.each([
		[{ email: "not-an-email" }, "INVALID_EMAIL"],
		[{ email: "a@b" }, "INVALID_EMAIL"],
		[{}, "INVALID_EMAIL"],
		[{ email: "fan@example.com", platform: "ios" }, "INVALID_PLATFORM"],
	])("rejects %j with 400 %s", async (body, code) => {
		const res = await signup(body);
		expect(res.status).toBe(400);
		expect((await readJson<{ error: { code: string } }>(res))?.error.code).toBe(code);
		expect(prismaMock.launchSignup.create).not.toHaveBeenCalled();
	});

	it("rejects a non-object body with 400 INVALID_BODY", async () => {
		const res = await signup("[1,2]");
		expect(res.status).toBe(400);
		expect((await readJson<{ error: { code: string } }>(res))?.error.code).toBe("INVALID_BODY");
	});

	it("accepts a honeypot hit without storing it", async () => {
		const res = await signup({ email: "bot@example.com", company: "ACME" });
		expect(res.status).toBe(201);
		expect(prismaMock.launchSignup.findUnique).not.toHaveBeenCalled();
		expect(prismaMock.launchSignup.create).not.toHaveBeenCalled();
	});

	it("rate-limits one address after 6 sign-ups in the window with 429 + Retry-After", async () => {
		prismaMock.launchSignup.findUnique.mockResolvedValue(row());
		prismaMock.launchSignup.update.mockResolvedValue(row());
		for (let i = 0; i < 6; i++) expect((await signup({ email: `f${i}@example.com` }, "203.0.113.9")).status).toBe(200);

		const res = await signup({ email: "f7@example.com" }, "203.0.113.9");

		expect(res.status).toBe(429);
		expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
	});

	it("answers 500 with a generic message when the database fails", async () => {
		prismaMock.launchSignup.findUnique.mockRejectedValue(new Error("db down"));

		const res = await signup({ email: "fan@example.com" });

		expect(res.status).toBe(500);
		expect((await readJson<{ error: { message: string } }>(res))?.error.message).not.toMatch(/db down/);
	});

	describe("download email", () => {
		beforeEach(() => {
			vi.stubEnv("RESEND_API_KEY", "re_test");
			vi.stubEnv("LAUNCH_FROM_EMAIL", "wavelet <hi@example.com>");
			vi.stubEnv("LAUNCH_APK_URL", "https://example.com/wavelet.apk");
		});

		it("returns the APK link and mails it after the response, then sets sentAt", async () => {
			prismaMock.launchSignup.findUnique.mockResolvedValue(null);
			prismaMock.launchSignup.create.mockResolvedValue(row());
			sendMock.mockResolvedValue(undefined);

			const res = await signup({ email: "fan@example.com" });

			expect((await readJson<{ data: { downloadUrl: string } }>(res))?.data.downloadUrl).toBe(
				"https://example.com/wavelet.apk"
			);
			expect(sendMock).not.toHaveBeenCalled();
			expect(afterMock).toHaveBeenCalledTimes(1);
			await (afterMock.mock.calls[0][0] as () => Promise<void>)();
			expect(sendMock).toHaveBeenCalledWith("fan@example.com", expect.objectContaining({ apiKey: "re_test" }));
			expect(prismaMock.launchSignup.update).toHaveBeenCalledWith({
				where: { id: "s1" },
				data: { sentAt: expect.any(Date) },
			});
		});

		it("does not mail an address that already got the link", async () => {
			prismaMock.launchSignup.findUnique.mockResolvedValue(row(new Date()));
			prismaMock.launchSignup.update.mockResolvedValue(row(new Date()));

			await signup({ email: "fan@example.com" });

			expect(afterMock).not.toHaveBeenCalled();
		});

		it("leaves sentAt empty when the mail provider fails", async () => {
			prismaMock.launchSignup.findUnique.mockResolvedValue(null);
			prismaMock.launchSignup.create.mockResolvedValue(row());
			sendMock.mockRejectedValue(new Error("Resend answered 500"));

			await signup({ email: "fan@example.com" });
			await (afterMock.mock.calls[0][0] as () => Promise<void>)();

			expect(prismaMock.launchSignup.update).not.toHaveBeenCalled();
		});
	});

	it("sends nothing when the mail is not configured", async () => {
		prismaMock.launchSignup.findUnique.mockResolvedValue(null);
		prismaMock.launchSignup.create.mockResolvedValue(row());

		await signup({ email: "fan@example.com" });

		expect(afterMock).not.toHaveBeenCalled();
	});
});
