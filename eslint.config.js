import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

export default defineConfig(
	{
		ignores: ['src/lib/types/pocketbase-types.ts'] // otomatik üretildiği için eslint denetimine ihtiyaç yok.
	},
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } },
		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off',
			'no-unused-vars': 'off',
			// Bilerek kullanılmayanlar `_` ile başlar; `...rest` için ayrıştırılan değişkenler sayılmaz
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					argsIgnorePattern: '^_',
					varsIgnorePattern: '^_',
					caughtErrorsIgnorePattern: '^_',
					destructuredArrayIgnorePattern: '^_',
					ignoreRestSiblings: true
				}
			]
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		// type'sız <button> form içinde gönderme düğmesi olur (ör. toast ya da sayfalama bir formun içine düşerse)
		rules: { 'svelte/button-has-type': 'error' }
	},
	// PocketBase hooks için özel kurallar
	{
		files: ['**/.slc-development/pocketbase/**/*.js', '**/.slc-local/pocketbase/**/*.js', '**/.slc-production/pocketbase/**/*.js'],
		languageOptions: {
			ecmaVersion: 5,
			sourceType: 'script'
		},
		rules: {
			'no-var': 'off',
			'prefer-const': 'off',
			'prefer-template': 'off',
			'@typescript-eslint/no-require-imports': 'off',
			'@typescript-eslint/triple-slash-reference': 'off',
			'no-undef': 'off',
			// Svelte kuralları bu dosyalara uygulanmaz; no-inner-declarations ES5 script kapsamında çöküyordu (isStrict null)
			'svelte/no-inner-declarations': 'off',
			// PocketBase JSVM'de tarayıcı globalleri yok; üst kapsamdaki `find` gibi adlar window.find ile çakışmaz
			'no-redeclare': ['error', { builtinGlobals: false }],
			// Migration geri alma fonksiyonu `(app) => …` imzasını korur
			'@typescript-eslint/no-unused-vars': ['error', { args: 'none', caughtErrorsIgnorePattern: '^_' }]
		}
	}
);
