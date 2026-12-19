import { Router } from "express";
import { getSale, getSales, postSale } from "../controllers/sale.controller.js";
import { validate } from "../middlewares/validate.js";
import { createSaleSchema, listSalesSchema } from "../validators/sale.validator.js";

const router = Router();

router.get("/", validate(listSalesSchema, "query"), getSales);
router.get("/:id", getSale);
router.post("/", validate(createSaleSchema), postSale);

export default router;
