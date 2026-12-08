const isProduction = process.env.NODE_ENV === "production";

module.exports = {
	plugins: {
		"postcss-import": {},
		"postcss-preset-env": {
			stage: 1,
			features: {
				"custom-selectors": true,
				"nesting-rules": true,
				"custom-media-queries": true,
				"logical-properties-and-values": true,
				// Layers are used natively; the polyfill breaks their order across files
				"cascade-layers": false,
				// Used natively too; the polyfill inlines custom properties at
				// build time and bakes in the wrong colour where one is set locally
				"light-dark-function": false,
				// Supported everywhere; the polyfill only warns about selectors it cannot rewrite
				"is-pseudo-class": false,
			},
			preserve: true,
		},
		...(isProduction ? { cssnano: {} } : {}),
	},
};
