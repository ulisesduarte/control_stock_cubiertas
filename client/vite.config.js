import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        strictPort: true,
        // lo que empieza con /api se lo pasa al servidor de la app
        proxy: { "/api": "http://localhost:3000" },
    },
});
