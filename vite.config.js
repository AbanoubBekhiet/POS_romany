import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import inertia from '@inertiajs/vite';
import { nativephp } from './vendor/nativephp/electron/resources/js/vite-plugin.js';

export default defineConfig({
    plugins: [
        react(),
        inertia(),
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.jsx'],
            refresh: false,
            fonts: [
                bunny('Instrument Sans', {
                    weights: [400, 500, 600],
                }),
            ],
        }),
        tailwindcss(),
        nativephp(), 
    ],
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
    build: {
        minify: 'esbuild', 
        sourcemap: false, 
        drop: ['console', 'debugger'], 
    }
});