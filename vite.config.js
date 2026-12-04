import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "url";

// The souls page is a plain file in public/. The live site serves it at
// /souls/, but the dev server only knows it by its full name and would hand
// back the front page instead. This makes the dev server agree with the site.
const soulsIndex = {
  name: "souls-index",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/souls\/(\?|$)/.test(req.url)) {
        req.url = req.url.replace("/souls/", "/souls/index.html");
      }
      next();
    });
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), soulsIndex],
  base: "/",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
