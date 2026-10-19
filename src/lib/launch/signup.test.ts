import { describe, it, expect, vi } from "vitest";
import {
	downloadEmail,
	launchMailConfig,
	normalizeEmail,
	normalizeSource,
	parseSignup,
	sendDownloadEmail,
} from "./signup";

const config = { apiKey: "re_test", from: "wavelet <hi@example.com>", apkUrl: "https://x.dev/a.apk?v=1&b=2", webUrl: null };

describe("normalizeEmail", () => {
	it.each([
		["Fan@Example.com", "fan@example.com"],
		["  a.b+tag@mail.co.uk ", "a.b+tag@mail.co.uk"],
	])("accepts %s", (raw, expected) => expect(normalizeEmail(raw)).toBe(expected));

	it.each(["", "fan", "fan@", "@example.com", "a b@example.com", "a@b", "a@b.c", "a@@b.com", 42, null])(
		"rejects %j",
		(raw) => expect(normalizeEmail(raw)).toBeNull()
	);

	it("rejects an address longer than 254 characters", () => {
		expect(normalizeEmail(`${"a".repeat(250)}@x.com`)).toBeNull();
	});
});

describe("normalizeSource", () => {
	it("keeps a short url-safe tag, lower-cased", () => expect(normalizeSource("Product_Hunt")).toBe("product_hunt"));
	it("drops anything else", () => {
		expect(normalizeSource("<script>")).toBeNull();
		expect(normalizeSource(7)).toBeNull();
		expect(normalizeSource("")).toBeNull();
	});
	it("truncates to 48 characters", () => expect(normalizeSource("a".repeat(80))).toHaveLength(48));
});

describe("parseSignup", () => {
	it("defaults the platform to android", () => {
		expect(parseSignup({ email: "fan@example.com" })).toEqual({
			ok: true,
			value: { email: "fan@example.com", platform: "android", source: null },
			bot: false,
		});
	});

	it("flags a filled honeypot as a bot", () => {
		const parsed = parseSignup({ email: "fan@example.com", company: "x" });
		expect(parsed.ok && parsed.bot).toBe(true);
	});

	it("rejects an unknown platform", () => {
		expect(parseSignup({ email: "fan@example.com", platform: "ios" })).toMatchObject({ ok: false, code: "INVALID_PLATFORM" });
	});
});

describe("launchMailConfig", () => {
	it("is null unless the key, the sender and the APK link are all set", () => {
		expect(launchMailConfig({})).toBeNull();
		expect(launchMailConfig({ RESEND_API_KEY: "k", LAUNCH_FROM_EMAIL: "f" })).toBeNull();
		expect(
			launchMailConfig({ RESEND_API_KEY: "k", LAUNCH_FROM_EMAIL: "f", LAUNCH_APK_URL: "u", BETTER_AUTH_URL: "https://w.dev" })
		).toEqual({ apiKey: "k", from: "f", apkUrl: "u", webUrl: "https://w.dev" });
	});
});

describe("downloadEmail", () => {
	it("escapes the links in the HTML and keeps them raw in the text part", () => {
		const { html, text } = downloadEmail(config);
		expect(html).toContain("https://x.dev/a.apk?v=1&amp;b=2");
		expect(text).toContain("https://x.dev/a.apk?v=1&b=2");
		expect(html).not.toContain("open wavelet on the web");
	});

	it("adds the web link when there is one", () => {
		expect(downloadEmail({ ...config, webUrl: "https://w.dev" }).html).toContain('href="https://w.dev"');
	});
});

describe("sendDownloadEmail", () => {
	it("posts the message to Resend with the API key", async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
		await sendDownloadEmail("fan@example.com", config, fetchMock);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe("https://api.resend.com/emails");
		expect(init.headers.Authorization).toBe("Bearer re_test");
		expect(JSON.parse(init.body)).toMatchObject({ from: config.from, to: ["fan@example.com"] });
	});

	it("throws on a non-2xx answer", async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response("nope", { status: 422 }));
		await expect(sendDownloadEmail("fan@example.com", config, fetchMock)).rejects.toThrow("422");
	});
});
