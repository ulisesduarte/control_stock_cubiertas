import { Router } from "express";
import {
        getProducts,
        getProduct,
        postProduct,
        patchProduct,
        removeProduct,
} from "../controllers/product.controller.js";
import { getMovements, postAdjustment, postIngress } from "../controllers/stock.controller.js";
import { requireOwner } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createProductSchema, updateProductSchema } from "../validators/product.validator.js";
import { createAdjustmentSchema, createIngressSchema } from "../validators/stock.validator.js";

//ruta para productos
const router = Router();

//listar todos los productos
router.get("/", getProducts);
router.get("/:id", getProduct);
router.get("/:id/movements", requireOwner, getMovements);
//primero valida los datos de entrada y si esta todo OK crea el producto, si no, devuelve un error 400 con los detalles de la validacion
router.post("/", requireOwner, validate(createProductSchema), postProduct);
router.post("/:id/adjustments", requireOwner, validate(createAdjustmentSchema), postAdjustment);
router.post("/:id/ingresses", requireOwner, validate(createIngressSchema), postIngress);
router.patch("/:id", requireOwner, validate(updateProductSchema), patchProduct);
router.delete("/:id", requireOwner, removeProduct);


export default router;