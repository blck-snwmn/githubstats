import { configDefaults, defineConfig } from 'vitest/config';
import { woffDataPlugin } from './tests/woff-data-plugin';

export default defineConfig({
	plugins: [woffDataPlugin()],
	test: {
		environment: 'jsdom',
		exclude: [...configDefaults.exclude, 'tests/visual/**'],
		globals: true,
		css: true,
		coverage: {
			provider: 'v8',
			reporter: ['text', 'json', 'html'],
			exclude: [
				'node_modules/',
				'src/test-utils/**',
				'**/*.d.ts',
				'**/*.config.ts',
				'**/types/**',
			],
		},
	},
	resolve: {
		alias: {
			'@': '/src',
		},
	},
});
