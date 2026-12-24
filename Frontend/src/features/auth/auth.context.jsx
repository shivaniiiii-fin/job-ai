import { useEffect, useState } from "react";
import { AuthContext } from "./authContext";
import { getMe } from "./services/auth.api";

export const AuthProvider = ({ children }) => {
    const [ user, setUser ] = useState(null);
    const [ loading, setLoading ] = useState(true);

    useEffect(() => {
        let active = true;
        const hydrateUser = async () => {
            try {
                const data = await getMe();
                if (active) {
                    setUser(data?.user ?? null);
                }
            } catch {
                if (active) {
                    setUser(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };
        hydrateUser();
        return () => {
            active = false;
        };
    }, []);

    return (
        <AuthContext.Provider value={{ user, setUser, loading, setLoading }}>
            {children}
        </AuthContext.Provider>
    );
};
