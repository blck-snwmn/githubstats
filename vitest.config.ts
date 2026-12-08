import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';
import { woffDataPlugin } from './tests/woff-data-plugin';

export default defineConfig({
	plugins: [woffDataPlugin()],
	test: {
		environment: 'jsdom',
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
		// Exact-match aliases mirroring wrangler.config.ts, plus Node stand-ins for
		// the CompiledWasm modules that Wrangler provides in the Worker bundle.
		alias: [
			{ find: /^@\//, replacement: '/src/' },
			{ find: /^satori\/layout\.wasm$/, replacement: resolve(process.cwd(), 'src/test-utils/layout-wasm.ts') },
			{ find: /^harfbuzzjs\/dist\/harfbuzz\.wasm$/, replacement: resolve(process.cwd(), 'src/test-utils/harfbuzz-wasm.ts') },
			{ find: /^harfbuzzjs\/dist\/harfbuzz\.js$/, replacement: resolve(process.cwd(), 'node_modules/harfbuzzjs/dist/harfbuzz.js') },
			{ find: /^harfbuzzjs$/, replacement: resolve(process.cwd(), 'src/shared/lib/harfbuzz-worker.ts') },
		],
	},
});
