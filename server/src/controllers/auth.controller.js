import * as authService from "../services/auth.service.js";

export const postLogin = async (req, res) => {
    const result = await authService.login(req.body);
    res.json(result);
};
