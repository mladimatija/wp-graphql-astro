/**
 * Where a post's generated social preview image lives, and its size.
 *
 * Kept apart from socialImage.ts so that pages which only need the URL do not
 * pull the image renderer (satori, sharp) into their bundle.
 */

export const SOCIAL_IMAGE_WIDTH = 1200;
export const SOCIAL_IMAGE_HEIGHT = 630;

/** URL path of the generated image for a post URI such as "/hello-world/" */
export function socialImagePath(postUri: string): string {
	return `/og/${postUri.replace(/^\/|\/$/g, "")}.jpg`;
}
