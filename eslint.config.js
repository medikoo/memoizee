"use strict";

const { join }              = require("path")
    , { includeIgnoreFile } = require("eslint/config")
    , es5Config             = require("eslint-config-medikoo/es5");

module.exports = [
	includeIgnoreFile(join(__dirname, ".gitignore")), ...es5Config,
	{ languageOptions: { globals: { setTimeout: "readonly", clearTimeout: "readonly" } } },
	{
		files: ["eslint.config.js"],
		languageOptions: { ecmaVersion: "latest", globals: { __dirname: "readonly" } },
	},
];
