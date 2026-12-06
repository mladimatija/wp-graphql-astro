/**
 * Guess whether a post is in Croatian or English, since WordPress has no
 * language per post: count letters Croatian has and English does not.
 */
const CROATIAN_LETTERS = /[čćđšž]/gi;
const THRESHOLD = 3;

export function guessPostLang(text: string): "hr" | "en" {
	const matches = text.match(CROATIAN_LETTERS);
	return matches && matches.length >= THRESHOLD ? "hr" : "en";
}
