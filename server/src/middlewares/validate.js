//middleware es una funcion que se ejecuta antes del controller y decide si la peticion sigue o se corta
// source dice qué parte del pedido validar: "body" (lo que se envía) o "query" (lo que va en la URL después del ?)
export const validate = (schema, source = "body") => (req, res, next) => {
    const result = schema.safeParse(req[source]);

    //si la validacion falla, se envia un error 400 con los detalles de la validacion
    if(!result.success) {
        return res.status(400).json({
            error: "Datos de entrada inválidos",
            details: result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
        });
    }

    // en Express 5 req.query es de solo lectura, por eso los filtros limpios van a req.validQuery
    if (source === "query") req.validQuery = result.data;
    else req.body = result.data;
    next();
}