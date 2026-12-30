import * as customerService from "../services/customer.service.js";
import { AppError } from "../utils/AppError.js";
import { parseId } from "../utils/parseId.js";

// conseguir todos los clientes
export const getCustomers = async(req,res) => {
    const customers = await customerService.listCustomers();
    res.json(customers);
}

// conseguir clientes por ID
export const getCustomer = async(req,res) => {
    const customer = await customerService.getCustomerById(parseId(req.params.id));
    res.json(customer);
}

// crear cliente
export const postCustomer = async(req,res) => {
    const customer = await customerService.createCustomer(req.body);
    res.status(201).json(customer);
}

// editar cliente
export const patchCustomer = async(req,res) => {
    // sin esto, un empleado podría desactivar clientes editando "active" y saltarse el permiso del DELETE
    if ("active" in req.body && req.user.role !== "DUENO") {
        throw new AppError("No tenés permiso para hacer esto", 403);
    }
    const customer = await customerService.updateCustomer(
        parseId(req.params.id),
        req.body);
        res.json(customer);
}

// desactivar cliente
export const removeCustomer = async(req,res) => {
    const customer = await customerService.deactiveCustomer(parseId(req.params.id));
    res.json(customer);
}