import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

const frontendRoot = fileURLToPath(new URL(".", import.meta.url));
const projectRoot = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  root: frontendRoot,
  base: "./",
  server: {
    // O front importa a ABI automaticamente de artifacts/, na raiz do projeto.
    fs: { allow: [projectRoot] },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
