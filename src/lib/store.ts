import { create } from 'zustand';

interface UserState {
  user: any | null;       // NextAuth user object
  profile: any | null;    // DB mapped user profile
  roleId: string | null;  // Current effective role
  accessToken: string | null; // Google APIs Token
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: any) => void;
  setProfile: (profile: any) => void;
  setAccessToken: (token: string) => void;
  logout: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  profile: null,
  roleId: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,
  setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false }),
  setProfile: (profile) => set({ profile, roleId: profile?.roleId || null }),
  setAccessToken: (accessToken) => set({ accessToken }),
  logout: () => set({ user: null, profile: null, roleId: null, accessToken: null, isAuthenticated: false }),
}));
