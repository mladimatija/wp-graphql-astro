/**
 * Social preview images (og:image / twitter:image) for posts, 1200x630.
 *
 * The post's featured image, darkened, with the title, site name and date set
 * over it. Posts without a featured image get the same card on a plain
 * background. Text is laid out by satori, which turns it into SVG paths, so the
 * result does not depend on the fonts installed on the build machine.
 */
import fs from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import sharp from "sharp";
import { log } from "./constants";
import { SOCIAL_IMAGE_HEIGHT, SOCIAL_IMAGE_WIDTH } from "./socialImageMeta";

const BRAND_BLUE = "#29aae1";
const BRAND_BLACK = "#192226";

const fontFile = (name: string) =>
	fs.readFile(
		path.join(process.cwd(), "node_modules/@fontsource/open-sans/files", name),
	);

// Loaded once per build. latin-ext carries the Croatian letters (č, ć, đ, š, ž);
// satori falls back from one family to the next per character.
let assets: Promise<{
	fonts: { name: string; data: Buffer; weight: 400 | 700; style: "normal" }[];
	logo: string;
}>;

function loadAssets() {
	assets ??= (async () => {
		const [bold, boldExt, regular, regularExt, logo] = await Promise.all([
			fontFile("open-sans-latin-700-normal.woff"),
			fontFile("open-sans-latin-ext-700-normal.woff"),
			fontFile("open-sans-latin-400-normal.woff"),
			fontFile("open-sans-latin-ext-400-normal.woff"),
			fs.readFile(path.join(process.cwd(), "public/logo.svg")),
		]);
		const font = (name: string, data: Buffer, weight: 400 | 700) => ({
			name,
			data,
			weight,
			style: "normal" as const,
		});
		return {
			// The subsets need different family names: satori keeps one file per
			// name and weight, and would silently drop the second.
			fonts: [
				font("Open Sans", bold, 700),
				font("Open Sans Ext", boldExt, 700),
				font("Open Sans", regular, 400),
				font("Open Sans Ext", regularExt, 400),
			],
			logo: `data:image/svg+xml;base64,${logo.toString("base64")}`,
		};
	})();
	return assets;
}

/** The featured image, cropped to the card. `null` if it cannot be fetched. */
async function fetchBackground(url: string): Promise<Buffer | null> {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		return await sharp(Buffer.from(await response.arrayBuffer()))
			.resize(SOCIAL_IMAGE_WIDTH, SOCIAL_IMAGE_HEIGHT, { fit: "cover" })
			.toBuffer();
	} catch (error) {
		// A missing photo should cost the picture, not the build
		log.warn(`Social image: could not use ${url} (${error})`, { force: true });
		return null;
	}
}

export interface SocialImageInput {
	title: string;
	siteName: string;
	/** ISO date of the post */
	date: string;
	/** Featured image to use as the background, if the post has one */
	backgroundUrl?: string | null;
}

export async function renderSocialImage({
	title,
	siteName,
	date,
	backgroundUrl,
}: SocialImageInput): Promise<Buffer> {
	const { fonts, logo } = await loadAssets();
	const background = backgroundUrl
		? await fetchBackground(backgroundUrl)
		: null;
	const onPhoto = background !== null;

	const formattedDate = new Intl.DateTimeFormat("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
	}).format(new Date(date));

	const el = (
		type: string,
		style: Record<string, unknown>,
		children?: unknown,
		props: Record<string, unknown> = {},
	) => ({ type, props: { style, children, ...props } });

	const card = el(
		"div",
		{
			// Explicit size and border-box, so the padding stays inside the card
			width: SOCIAL_IMAGE_WIDTH,
			height: SOCIAL_IMAGE_HEIGHT,
			boxSizing: "border-box",
			display: "flex",
			flexDirection: "column",
			justifyContent: "space-between",
			padding: 64,
			fontFamily: "Open Sans, Open Sans Ext",
			color: onPhoto ? "#fff" : BRAND_BLACK,
			// Over a photo: darken towards the bottom, where the text sits
			backgroundImage: onPhoto
				? "linear-gradient(to bottom, rgba(0,0,0,0.25), rgba(0,0,0,0.8))"
				: undefined,
			backgroundColor: onPhoto ? undefined : "#fff",
			borderTop: onPhoto ? undefined : `16px solid ${BRAND_BLUE}`,
		},
		[
			el("img", { width: 96, height: 96 }, undefined, {
				src: logo,
				width: 96,
				height: 96,
			}),
			el("div", { display: "flex", flexDirection: "column" }, [
				el(
					"div",
					{
						// Long titles get a smaller size so three lines always fit
						fontSize: title.length > 60 ? 50 : 64,
						fontWeight: 700,
						lineHeight: 1.2,
						display: "block",
						lineClamp: 3,
					},
					title,
				),
				el(
					"div",
					{
						marginTop: 28,
						fontSize: 28,
						fontWeight: 400,
						color: onPhoto ? "#fff" : BRAND_BLUE,
					},
					`${siteName} · ${formattedDate}`,
				),
			]),
		],
	);

	const overlay = await satori(card as Parameters<typeof satori>[0], {
		width: SOCIAL_IMAGE_WIDTH,
		height: SOCIAL_IMAGE_HEIGHT,
		fonts,
	});

	const base = background
		? sharp(background)
		: sharp({
				create: {
					width: SOCIAL_IMAGE_WIDTH,
					height: SOCIAL_IMAGE_HEIGHT,
					channels: 3,
					background: "#fff",
				},
			});

	return base
		.composite([{ input: Buffer.from(overlay) }])
		.jpeg({ quality: 82, mozjpeg: true })
		.toBuffer();
}
