// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { nitro } from "nitro/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
    prerender: { enabled: false }, // Crucial: Disable prerendering for Vercel
  },
  vite: {
    plugins: [
      tanstackStart(),
      nitro({
        preset: "vercel", // This tells Vercel how to run your server
      }),
      viteReact(),
    ],
    server: {
      port: 8081,
    },
  },
});