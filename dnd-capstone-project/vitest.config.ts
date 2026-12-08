// <reference types="vitest/config" />

import { defineConfig } from 'vitest/config';
import react from "@vitejs/plugin-react";
import path from 'path';

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            "@shared": path.resolve(__dirname, "./shared"),
            "@tests": path.resolve(__dirname, "./tests"),
        },
    },
    test: {
        environment: 'jsdom',
        globals: true,
        clearMocks: true,
        restoreMocks: true,
        setupFiles: './tests/setup'
    }
});