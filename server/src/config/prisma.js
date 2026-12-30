import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.ts";

// Configuración de Prisma con PostgreSQL
const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
});

// Inicializa el cliente de Prisma con el adaptador de PostgreSQL
// omit: el hash de la contraseña no sale en ninguna consulta, salvo que se pida a propósito
const prisma = new PrismaClient({ adapter, omit: { user: { passwordHash: true } } });
export default prisma;