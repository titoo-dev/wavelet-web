import type { Metadata, Viewport } from "next";
import "./launch.css";
import { LaunchPage } from "./_components/LaunchPage";

const TITLE = "wavelet 1.5: Music that moves you";
const DESCRIPTION =
	"A Material 3 music client for your own server. Search all of Deezer, play full tracks, follow synced lyrics and take whole albums offline. On Android and the web.";

export const metadata: Metadata = {
	title: TITLE,
	description: DESCRIPTION,
	openGraph: {
		title: TITLE,
		description: DESCRIPTION,
		type: "website",
		images: [{ url: "/launch/og.jpg", width: 1200, height: 675, alt: "wavelet 1.5" }],
		videos: [{ url: "/launch/wavelet-film.mp4", width: 1920, height: 1080, type: "video/mp4" }],
	},
	twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/launch/og.jpg"] },
};

export const viewport: Viewport = {
	themeColor: "#000000",
	colorScheme: "dark",
};

/** The host shown in the browser mock-up: the deployment's own origin. */
function webHost() {
	try {
		return new URL(process.env.BETTER_AUTH_URL ?? "").host || "wavelet.app";
	} catch {
		return "wavelet.app";
	}
}

// GET /launch — public launch page (no session needed).
export default function Page() {
	return <LaunchPage webHost={webHost()} />;
}
