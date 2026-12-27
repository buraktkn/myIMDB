import { createContext, useContext } from "react";

export const ToastContext = createContext(null);
export const AuthContext = createContext(null);
export const LibraryContext = createContext(null);
export const ProfileContext = createContext(null);

export const useToast = () => useContext(ToastContext);
export const useAuth = () => useContext(AuthContext);
export const useLibrary = () => useContext(LibraryContext);
export const useProfile = () => useContext(ProfileContext);
