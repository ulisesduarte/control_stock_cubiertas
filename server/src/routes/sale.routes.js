import { Router } from "express";
import { cancelSale, getSale, getSales, postSale } from "../controllers/sale.controller.js";
import { validate } from "../middlewares/validate.js";
import { createSaleSchema, listSalesSchema } from "../validators/sale.validator.js";

const router = Router();

router.get("/", validate(listSalesSchema, "query"), getSales);
router.get("/:id", getSale);
router.post("/", validate(createSaleSchema), postSale);
router.post("/:id/cancel", cancelSale);

export default router;
