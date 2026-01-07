import { PayloadAction, createSlice } from '@reduxjs/toolkit';

export type AuthUser = {
  id: string;
  email?: string;
  name?: string;
  walletAddress?: string;
} | null;

export type AuthState = {
  user: AuthUser; // null = not authenticated
  lastCheckedAt?: string; // ISO stamp (optional)
  authenticating: boolean;
  error?: string | null;
};

export const initialAuthState: AuthState = {
  user: null,
  error: null,
  authenticating: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    setAuth: (_s, a: PayloadAction<AuthState>) => a.payload,
    clearAuth: () => initialAuthState,
  },
});

export const { setAuth, clearAuth } = authSlice.actions;
export default authSlice.reducer;
