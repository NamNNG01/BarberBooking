import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../api/endpoints';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    bootstrap();
  }, []);

  const bootstrap = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      if (storedToken) {
        setToken(storedToken);
        setUser(storedUser ? JSON.parse(storedUser) : null);
        try {
          const response = await authApi.me();
          const nextUser = response.data.data;
          setUser(nextUser);
          await AsyncStorage.setItem('user', JSON.stringify(nextUser));
        } catch (_) {
          await logout();
        }
      }
    } finally {
      setBooting(false);
    }
  };

  const login = async ({ phone, password }) => {
    const response = await authApi.login({ phone, password });
    const data = response.data.data;
    await AsyncStorage.setItem('token', data.token);
    await AsyncStorage.setItem('user', JSON.stringify(data));
    setToken(data.token);
    setUser(data);
    return data;
  };

  const register = async ({ name, phone, password, role }) => {
  try {
    console.log("sending:", {
      name,
      phone,
      password,
      role
    });

    const response = await authApi.register({
      name,
      phone,
      password,
      role
    });

    console.log("response:", response.data);

    const data = response.data.data;

    await AsyncStorage.setItem('token', data.token);
    await AsyncStorage.setItem('user', JSON.stringify(data));

    setToken(data.token);
    setUser(data);

    return data;

  } catch (err) {
    console.log(
      "register error:",
      err.response?.data || err.message
    );

    throw err;
  }
};

  const logout = async () => {
    await AsyncStorage.multiRemove(['token', 'user']);
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({ user, token, booting, login, register, logout }), [user, token, booting]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
