import { createContext } from 'react';

/** Контекст авторизации. Провайдер — AuthProvider, доступ — хук useAuth. */
export const AuthContext = createContext(null);
