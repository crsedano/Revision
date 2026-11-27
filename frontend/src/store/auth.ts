import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "../lib/api";

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string | null;
  role: "admin" | "operator";
  sede_ids: number[];
}

interface AuthState {
  user: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  syncUser: () => Promise<void>;
  isAdmin: () => boolean;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,

      login: async (username, password) => {
        const form = new FormData();
        form.append("username", username);
        form.append("password", password);
        const { data } = await api.post("/auth/login", form);
        set({ user: data.user });
      },

      logout: async () => {
        await api.post("/auth/logout").catch(() => null);
        set({ user: null });
        window.location.href = "/login";
      },

      syncUser: async () => {
        try {
          const { data } = await api.get("/auth/me");
          set({ user: data });
        } catch {
          set({ user: null });
        }
      },

      isAdmin: () => get().user?.role === "admin",
    }),
    {
      name: "rtv-auth",
      partialize: (s) => ({ user: s.user }),
    }
  )
);
