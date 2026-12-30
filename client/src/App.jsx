import { useEffect, useState } from "react";
import { clearSession, getSession, saveSession } from "./api.js";
import Layout from "./Layout.jsx";
import Login from "./Login.jsx";
import { FirstPassword } from "./Password.jsx";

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

    if (!session) return <Login notice={notice} onLogin={login} />;
    const Page = session.user.mustChangePassword ? FirstPassword : Layout;
    return <Page user={session.user} onSession={login} onLogout={() => logout()} />;
}
