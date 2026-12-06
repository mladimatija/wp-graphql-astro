import type { APIRoute, GetStaticPaths } from "astro";
import {
	getSocialImagePosts,
	settingsQuery,
	type SocialImagePost,
} from "../../lib/api";
import { renderSocialImage } from "../../lib/socialImage";
import { socialImagePath } from "../../lib/socialImageMeta";

// One social preview image per post, generated at build time.
// MainLayout points og:image / twitter:image at these for posts.
export const getStaticPaths: GetStaticPaths = async () => {
	const posts = await getSocialImagePosts();
	return posts.map((post) => ({
		// "/og/hello-world.jpg" -> slug "hello-world"
		params: {
			slug: socialImagePath(post.uri).slice("/og/".length, -".jpg".length),
		},
		props: { post },
	}));
};

export const GET: APIRoute<{ post: SocialImagePost }> = async ({ props }) => {
	const { post } = props;
	const { generalSettings } = (await settingsQuery()).data;

	const image = await renderSocialImage({
		title: post.title,
		siteName: generalSettings.title,
		date: post.date,
		backgroundUrl: post.featuredImage?.node.sourceUrl,
	});

	return new Response(new Uint8Array(image), {
		headers: { "Content-Type": "image/jpeg" },
	});
};
