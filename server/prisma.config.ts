import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Configuración de Prisma 7: la URL de la base se lee del .env (no se sube a GitHub)
export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: {
        path: "prisma/migrations",
    },
    datasource: {
        url: env("DATABASE_URL"),
    },
});
