import * as stockService from "../services/stock.service.js";
import { parseId } from "../utils/parseId.js";

//historial de movimientos de stock de un producto
export const getMovements = async (req, res) => {
    const movements = await stockService.listMovements(parseId(req.params.id));
    res.json(movements);
};

//crea movimiento de stock por ajuste
export const postAdjustment = async (req, res) => {
    const result = await stockService.registerAdjustment(
    parseId(req.params.id),
    req.body,
    req.user
    );
    res.status(201).json(result);
};


export const postIngress = async (req, res) => {
    const result = await stockService.registerIngress(
    parseId(req.params.id),
    req.body,
    req.user
    );
    res.status(201).json(result);
};