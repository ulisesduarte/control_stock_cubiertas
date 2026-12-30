import { useState } from "react";
import Layout from "./Layout.jsx";
import Login from "./Login.jsx";

const KEY = "session";

export default function App() {
    // sessionStorage: la sesión aguanta una recarga y se borra al cerrar la pestaña, por si la compu es compartida
    const [session, setSession] = useState(() => JSON.parse(sessionStorage.getItem(KEY)));

    const login = (data) => {
        sessionStorage.setItem(KEY, JSON.stringify(data));
        setSession(data);
    };
    const logout = () => {
        sessionStorage.removeItem(KEY);
        window.location.hash = "";
        setSession(null);
    };

    return session ? <Layout user={session.user} onLogout={logout} /> : <Login onLogin={login} />;
}
