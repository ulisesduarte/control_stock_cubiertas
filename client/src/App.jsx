import { useEffect, useState } from "react";
import { clearSession, getSession, saveSession } from "./api.js";
import Layout from "./Layout.jsx";
import Login from "./Login.jsx";

export default function App() {
    const [session, setSession] = useState(getSession);
    const [notice, setNotice] = useState("");

    const login = (data) => {
        saveSession(data);
        setSession(data);
        setNotice("");
    };
    const logout = (message = "") => {
        clearSession();
        window.location.hash = "";
        setSession(null);
        setNotice(message);
    };

    useEffect(() => {
        const expired = () => logout("Tu sesión venció. Entrá de nuevo para seguir.");
        window.addEventListener("session-expired", expired);
        return () => window.removeEventListener("session-expired", expired);
    }, []);

    return session ? <Layout user={session.user} onLogout={() => logout()} /> : <Login notice={notice} onLogin={login} />;
}
