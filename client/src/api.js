const KEY = "session";

// sessionStorage: la sesión aguanta una recarga y se borra al cerrar la pestaña, por si la compu es compartida
export const getSession = () => JSON.parse(sessionStorage.getItem(KEY));
export const saveSession = (session) => sessionStorage.setItem(KEY, JSON.stringify(session));
export const clearSession = () => sessionStorage.removeItem(KEY);

const noServer = () => new Error("No se pudo conectar con el servidor. Fijate que esté prendido y probá de nuevo.");

// hace un pedido al servidor y devuelve la respuesta, o lanza un error con un mensaje para mostrar
const request = async (path, { method = "GET", body } = {}) => {
    const token = getSession()?.token;
    const res = await fetch(`/api${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
        body: body && JSON.stringify(body),
    }).catch(() => { throw noServer(); }); // sin conexión, fetch lanza un error en vez de responder
    if (res.ok) return res;

    const data = await res.json().catch(() => { throw noServer(); });
    // había sesión pero el servidor ya no la acepta: App vuelve al login
    if (res.status === 401 && token) window.dispatchEvent(new Event("session-expired"));
    throw Object.assign(new Error(data.error), { status: res.status });
};

export const api = async (path, options) =>
    (await request(path, options)).json().catch(() => { throw noServer(); });

// baja un archivo. Un enlace común no serviría: no manda el pase de la sesión
export const download = async (path, fileName) => {
    const url = URL.createObjectURL(await (await request(path)).blob());
    Object.assign(document.createElement("a"), { href: url, download: fileName }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000); // libera la memoria cuando ya se guardó
};
