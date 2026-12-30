import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const clientRoot = path.dirname(fileURLToPath(import.meta.url));
const repoAssets = path.resolve(clientRoot, "../../assets");

export default defineConfig({
  server: {
    port: 5173,
    fs: {
      allow: [clientRoot, repoAssets],
    },
    proxy: {
      "/ws": {
        target: "ws://localhost:8787",
        ws: true,
      },
      "/api": {
        target: "http://localhost:8787",
      },
    },
  },
});