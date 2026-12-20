import React, {createContext, useState, useEffect} from "react";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

// eslint-disable-next-line react-refresh/only-export-components
export const UserContext = createContext();

const PUBLIC_PATHS = new Set(["/", "/login", "/signUp", "/accept-invite"]);

const UserProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(() => !PUBLIC_PATHS.has(window.location.pathname));

    useEffect(() => {
        if (PUBLIC_PATHS.has(window.location.pathname)) {
            return undefined;
        }

        let active = true;
        axiosInstance
            .get(API_PATHS.AUTH.GET_PROFILE)
            .then((response) => {
                if (active) {
                    setUser(response.data.data || response.data);
                }
            })
            .catch(() => {
                if (active) {
                    setUser(null);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    const updateUser = (userData) => {
        setUser(userData);
    };

    const clearUser = () => {
        setUser(null);
    };

    return (
        <UserContext.Provider value={{ user, loading, updateUser, clearUser }}>
            {children}
        </UserContext.Provider>
    );
};

export default UserProvider;
