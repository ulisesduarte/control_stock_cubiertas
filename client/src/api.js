const KEY = "session";

// sessionStorage: la sesión aguanta una recarga y se borra al cerrar la pestaña, por si la compu es compartida
export const getSession = () => JSON.parse(sessionStorage.getItem(KEY));
export const saveSession = (session) => sessionStorage.setItem(KEY, JSON.stringify(session));
export const clearSession = () => sessionStorage.removeItem(KEY);

// hace un pedido al servidor y devuelve los datos, o lanza un error con un mensaje para mostrar
export const api = async (path, { method = "GET", body } = {}) => {
    const token = getSession()?.token;
    const res = await fetch(`/api${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
        body: body && JSON.stringify(body),
    }).catch(() => null); // sin conexión, fetch lanza un error en vez de responder
    const data = await res?.json().catch(() => null);

    if (!data) throw new Error("No se pudo conectar con el servidor. Fijate que esté prendido y probá de nuevo.");
    // había sesión pero el servidor ya no la acepta: App vuelve al login
    if (res.status === 401 && token) window.dispatchEvent(new Event("session-expired"));
    if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
    return data;
};
