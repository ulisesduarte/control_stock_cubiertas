import { useEffect, useState } from "react";
import { api } from "./api.js";

// pide datos al mostrar la pantalla y cada vez que cambia path; con path vacío no pide nada.
// devuelve los datos solo si son de ese path, para no mostrar los de un período con las fechas de otro
export const useApi = (path) => {
    const [answer, setAnswer] = useState({});
    const [version, setVersion] = useState(0);
    useEffect(() => {
        if (!path) return;
        let current = true; // si path cambia antes de que llegue la respuesta, esa respuesta se descarta
        api(path).then(
            (data) => current && setAnswer({ path, data }),
            (err) => current && setAnswer({ path, error: err.message }));
        return () => { current = false; };
    }, [path, version]);

    const { data, error } = answer.path === path ? answer : {};
    return { data, error, loading: Boolean(path) && !data && !error, reload: () => setVersion((v) => v + 1) };
};
