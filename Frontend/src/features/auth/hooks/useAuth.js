import { useContext } from "react";
import { AuthContext } from "../authContext";
import { login, register, logout } from "../services/auth.api";

export const useAuth = () => {  //custom hook
    const context = useContext(AuthContext)
    const { user, setUser, loading, setLoading } = context

    const handleLogin = async ({ email, password }) => {
        if (!email?.trim() || !password?.trim()) {
            return { ok: false, message: "Please enter email and password." }
        }

        setLoading(true)
        try {
            const data = await login({ email, password })
            if (data?.user) {
                setUser(data.user)
                return { ok: true, user: data.user }
            }
            return { ok: false, message: "Login failed. Please try again." }
        } catch (err) {
            return {
                ok: false,
                message: err?.response?.data?.message || "Invalid email or password."
            }
        } finally {
            setLoading(false)
        }
    }

    const handleRegister = async ({ username, email, password }) => {
        if (!username?.trim() || !email?.trim() || !password?.trim()) {
            return { ok: false, message: "Please fill in username, email, and password." }
        }

        setLoading(true)
        try {
            const data = await register({ username, email, password })
            if (data?.user) {
                setUser(data.user)
                return { ok: true, user: data.user }
            }
            return { ok: false, message: "Registration failed. Please try again." }
        } catch (err) {
            return {
                ok: false,
                message: err?.response?.data?.message || "Registration failed. Please try again."
            }
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = async () => {
        setLoading(true)
        try {
            await logout()
        } catch (err) {
            console.error("Logout failed:", err)
        } finally {
            setUser(null)
            setLoading(false)
        }
    }

    return { user, loading, handleLogin, handleRegister, handleLogout }
}

//Hook Layer