import { describe, it, expect, vi, afterEach } from "vitest";
import sharp from "sharp";
import { renderSocialImage } from "../socialImage";
import { socialImagePath } from "../socialImageMeta";

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("socialImagePath", () => {
	it("maps a post URI to its image", () => {
		expect(socialImagePath("/hello-world/")).toBe("/og/hello-world.jpg");
		expect(socialImagePath("/2019/10/a-post/")).toBe("/og/2019/10/a-post.jpg");
	});
});

describe("renderSocialImage", () => {
	const input = {
		title: "Čežnja za osjećajem važnosti na ovoj strani ludosti",
		siteName: "Test Site",
		date: "2019-10-17T15:52:14",
	};

	it("renders a 1200x630 JPEG without a featured image", async () => {
		const image = await renderSocialImage(input);
		const meta = await sharp(image).metadata();
		expect([meta.format, meta.width, meta.height]).toEqual(["jpeg", 1200, 630]);
	});

	it("uses the featured image as the background", async () => {
		const photo = await sharp({
			create: { width: 1600, height: 900, channels: 3, background: "#c00" },
		})
			.jpeg()
			.toBuffer();
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(new Response(new Uint8Array(photo))),
		);

		const image = await renderSocialImage({
			...input,
			backgroundUrl: "https://example.com/photo.jpg",
		});

		// Top-right corner: red photo under the light end of the gradient
		const { data } = await sharp(image)
			.extract({ left: 1150, top: 10, width: 1, height: 1 })
			.raw()
			.toBuffer({ resolveWithObject: true });
		expect(data[0]).toBeGreaterThan(100);
		expect(data[1]).toBeLessThan(40);
	});

	it("still renders when the featured image cannot be fetched", async () => {
		vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

		const image = await renderSocialImage({
			...input,
			backgroundUrl: "https://example.com/missing.jpg",
		});

		const meta = await sharp(image).metadata();
		expect(meta.width).toBe(1200);
	});
});
