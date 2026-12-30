// hace un pedido al servidor y devuelve los datos, o lanza un error con un mensaje para mostrar
export const api = async (path, { method = "GET", body } = {}) => {
    const res = await fetch(`/api${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
    }).catch(() => null); // sin conexión, fetch lanza un error en vez de responder
    const data = await res?.json().catch(() => null);

    if (!data) throw new Error("No se pudo conectar con el servidor. Fijate que esté prendido y probá de nuevo.");
    if (!res.ok) throw new Error(data.error);
    return data;
};
