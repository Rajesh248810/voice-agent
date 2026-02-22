import React, { createContext, useState, useEffect } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        const role = localStorage.getItem('user_role');
        const phone = localStorage.getItem('user_phone');

        if (token && role && phone) {
            setUser({ role, phone_number: phone });
            setUser({ role, phone_number: phone, name });
        }
        setLoading(false);
    }, []);

    const login = async (phone_number, password) => {
        try {
            const res = await api.post('users/login/', { phone_number, password });
            localStorage.setItem('access_token', res.data.access);
            localStorage.setItem('refresh_token', res.data.refresh);

            const realRole = res.data.role; // Fetch real role from backend
            localStorage.setItem('user_role', realRole);
            localStorage.setItem('user_phone', res.data.phone_number);
            localStorage.setItem('user_name', res.data.name); // Store user name

            setUser({ role: realRole, phone_number: res.data.phone_number, name: res.data.name });
            return { success: true, role: realRole };
        } catch (err) {
            return { success: false, error: err.response?.data?.detail || 'Login failed' };
        }
    };

    const register = async (phone_number, name, password, role = 'customer') => {
        try {
            await api.post('users/register/', { phone_number, name, password, role });
            return await login(phone_number, password);
        } catch (err) {
            return { success: false, error: 'Registration failed' };
        }
    };

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_role');
        localStorage.removeItem('user_phone');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, setUser, login, logout, register, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
