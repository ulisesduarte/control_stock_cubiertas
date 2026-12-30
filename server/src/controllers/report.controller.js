import * as reportService from "../services/report.service.js";

export const getSummary = async (req, res) => {
    res.json(await reportService.getSummary(req.validQuery));
};
