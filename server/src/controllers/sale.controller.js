import * as saleService from "../services/sale.service.js";
import { parseId } from "../utils/parseId.js";

export const postSale = async (req, res) => {
    const sale = await saleService.createSale(req.body, req.user);
    res.status(201).json(sale);
};

// listar ventas (filtros ya validados por el middleware)
export const getSales = async (req, res) => {
    const sales = await saleService.listSales(req.validQuery);
    res.json(sales);
};

// ver una venta por id
export const getSale = async (req, res) => {
    const sale = await saleService.getSaleById(parseId(req.params.id));
    res.json(sale);
};

// anular una venta
export const cancelSale = async (req, res) => {
    const sale = await saleService.cancelSale(parseId(req.params.id), req.user);
    res.json(sale);
};
