import * as userService from "../services/user.service.js";
import { AppError } from "../utils/AppError.js";
import { parseId } from "../utils/parseId.js";

export const getUsers = async (req, res) => {
    res.json(await userService.listUsers());
};

export const postUser = async (req, res) => {
    const user = await userService.createUser(req.body);
    res.status(201).json(user);
};

export const removeUser = async (req, res) => {
    const id = parseId(req.params.id);
    // si el único dueño se desactivara por error, nadie podría administrar la app
    if (id === req.user.id) {
        throw new AppError("No podés desactivar tu propia cuenta", 400);
    }
    res.json(await userService.deactiveUser(id));
};
