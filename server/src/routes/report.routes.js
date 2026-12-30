import { Router } from "express";
import { getPeriods, getRanking, getSummary } from "../controllers/report.controller.js";
import { requireOwner } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { dateRangeSchema, periodsSchema, rankingSchema } from "../validators/sale.validator.js";

const router = Router();

// los reportes muestran costos y ganancias: solo el dueño
router.use(requireOwner);

router.get("/summary", validate(dateRangeSchema, "query"), getSummary);
router.get("/periods", validate(periodsSchema, "query"), getPeriods);
router.get("/ranking", validate(rankingSchema, "query"), getRanking);

export default router;
