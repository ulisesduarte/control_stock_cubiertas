import * as reportService from "../services/report.service.js";
import { buildSalesExcel } from "../services/excel.service.js";

export const getSummary = async (req, res) => {
    res.json(await reportService.getSummary(req.validQuery));
};

export const getPeriods = async (req, res) => {
    res.json(await reportService.listPeriods(req.validQuery));
};

export const getRanking = async (req, res) => {
    res.json(await reportService.getRanking(req.validQuery));
};

export const getSoldItems = async (req, res) => {
    res.json(await reportService.listSoldItems(req.validQuery));
};

export const getSalesExcel = async (req, res) => {
    const file = await buildSalesExcel(req.validQuery);
    res.attachment("ventas.xlsx").send(file); // attachment: el navegador lo descarga en vez de abrirlo
};
