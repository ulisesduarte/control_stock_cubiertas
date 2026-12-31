import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import prisma from "./config/prisma.js";

import productRoutes from "./routes/product.routes.js"
import customerRoutes from "./routes/customer.routes.js";
import { notFound, errorHandler } from "./middlewares/errorHandler.js";
import saleRoutes from "./routes/sale.routes.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import reportRoutes from "./routes/report.routes.js";
import { requireAuth, requireOwnPassword, hideCosts } from "./middlewares/auth.js";

const app = express();

//publicada, los pedidos llegan por intermediarios: esto recupera la IP de cada persona, que usa el límite de login
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

//encabezados de seguridad para el navegador
app.use(helmet());
//desde un navegador, solo la página del frontend puede usar la app (por defecto, la dirección de Vite)
// con || y no ??: si CORS_ORIGIN quedara vacío, cors dejaría pasar a cualquier página
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
//las pantallas ya armadas (npm run build en client/); mientras se desarrolla las muestra Vite
app.use(express.static(fileURLToPath(new URL("../../client/dist", import.meta.url))));
//permite que el servidor reciba datos en formato JSON
app.use(express.json());

//rutas de login, productos, clientes y ventas
app.use("/api/auth", authRoutes);
//de acá para abajo, todo lo que empiece con /api pide haber iniciado sesión
app.use("/api", requireAuth, requireOwnPassword, hideCosts);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/reports", reportRoutes);

//ruta de prueba para verificar que el servidor esta corriendo
app.get("/health", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ status: "ok", db: "connected" })
    } catch (error) {
        console.error("Error en la base de datos:", error.message);
        res.status(503).json({ status: "error", db: "disconnected" });
    }
});

//midleware de manejo de errores
app.use(notFound);
app.use(errorHandler);

export default app;
