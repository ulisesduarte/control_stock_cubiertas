import * as userService from "../services/user.service.js";

export const postUser = async (req, res) => {
    const user = await userService.createUser(req.body);
    res.status(201).json(user);
};
