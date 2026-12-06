/** @type {import('stylelint').Config} */
export default {
	extends: ["stylelint-config-standard"],
	rules: {
		"color-named": "never",
		"font-family-name-quotes": null,
		"font-weight-notation": "named-where-possible",
		"function-url-quotes": "always",
		"value-keyword-case": "lower",
		"unit-disallowed-list": [],
		"no-descending-specificity": null,
		"no-duplicate-selectors": true,
		"font-family-no-missing-generic-family-keyword": null,
		"at-rule-no-unknown": [
			true,
			{
				ignoreAtRules: [
					"tailwind",
					"apply",
					"layer",
					"theme",
					"source",
					"import",
					"custom-variant",
				],
			},
		],
		"no-invalid-position-at-import-rule": null,
		"comment-empty-line-before": null,
		"property-no-unknown": [
			true,
			{ ignoreProperties: ["view-transition-name"] },
		],
		"declaration-block-no-redundant-longhand-properties": null,
		"color-function-alias-notation": "without-alpha",
		"property-no-vendor-prefix": null,
		"selector-pseudo-class-no-unknown": [
			true,
			{
				ignorePseudoClasses: [
					"global",
					"view-transition",
					"view-transition-group",
					"view-transition-image-pair",
					"view-transition-new",
					"view-transition-old",
				],
			},
		],
		"function-no-unknown": null,
		"declaration-property-value-no-unknown": null,
		"selector-no-vendor-prefix": null,
		"alpha-value-notation": null,
		"color-function-notation": "modern",
		"shorthand-property-no-redundant-values": null,
		"keyframes-name-pattern": null,
		"rule-empty-line-before": null,
		"at-rule-empty-line-before": null,
		"media-feature-range-notation": null,
		"import-notation": null,
		"selector-class-pattern": [".*", {}],
		"at-rule-prelude-no-invalid": [true, { ignoreAtRules: ["apply"] }],
		// `content` is a view-transition name here, not the deprecated element
		"selector-no-deprecated": [true, { ignoreSelectors: ["content"] }],
	},
	ignoreFiles: ["node_modules/*", "dist/*"],
	defaultSeverity: "error",
	overrides: [
		{
			files: ["**/*.astro"],
			customSyntax: "postcss-html",
		},
	],
};
