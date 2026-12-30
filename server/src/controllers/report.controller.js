import * as reportService from "../services/report.service.js";

export const getSummary = async (req, res) => {
    res.json(await reportService.getSummary(req.validQuery));
};

export const getPeriods = async (req, res) => {
    res.json(await reportService.listPeriods(req.validQuery));
};
