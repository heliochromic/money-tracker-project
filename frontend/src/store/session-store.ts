import { create } from "zustand";

type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  emailVerifiedAt: string | null;
};

type SessionState = {
  user: User | null;
  setUser: (user: User | null) => void;
  clearUser: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null })
}));
