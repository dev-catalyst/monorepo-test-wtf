import { RootState } from '../store';

export const selectAuth = (s: RootState) => s.auth;
export const selectUser = (s: RootState) => s.auth.user;
export const selectIsAuthenticating = (s: RootState) => s.auth.authenticating;
export const selectIsAuthenticated = (s: RootState) => Boolean(s.auth.user);
