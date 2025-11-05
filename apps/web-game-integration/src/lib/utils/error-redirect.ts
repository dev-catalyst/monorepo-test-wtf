export type ErrorType =
  | 'game-not-found'
  | 'session-not-found'
  | 'invalid-session'
  | 'authentication-failed'
  | 'merchant-not-found'
  | 'invalid-merchant'
  | 'access-denied'
  | 'service-unavailable'
  | 'network-error'
  | 'insufficient-balance'
  | 'unknown';

interface ErrorRedirectOptions {
  type: ErrorType;
  message?: string;
  code?: string;
}

export interface ErrorDetails {
  title: string;
  description: string;
  icon: string;
  suggestion: string;
}

export function getErrorUrl(options: ErrorRedirectOptions): string {
  const params = new URLSearchParams();

  params.set('type', options.type);

  if (options.message) {
    params.set('message', options.message);
  }

  if (options.code) {
    params.set('code', options.code);
  }

  return `/error?${params.toString()}`;
}

/**
 * Error type constants for convenience
 */
export const ErrorTypes = {
  GAME_NOT_FOUND: 'game-not-found' as const,
  SESSION_NOT_FOUND: 'session-not-found' as const,
  INVALID_SESSION: 'invalid-session' as const,
  AUTHENTICATION_FAILED: 'authentication-failed' as const,
  MERCHANT_NOT_FOUND: 'merchant-not-found' as const,
  INVALID_MERCHANT: 'invalid-merchant' as const,
  ACCESS_DENIED: 'access-denied' as const,
  SERVICE_UNAVAILABLE: 'service-unavailable' as const,
  NETWORK_ERROR: 'network-error' as const,
  UNKNOWN: 'unknown' as const,
};

export const errorDetails: Record<ErrorType, ErrorDetails> = {
  'game-not-found': {
    title: 'Game Not Found',
    description:
      'The requested game could not be found or is no longer available.',
    icon: '🎮',
    suggestion:
      'Please check the game ID and try again, or contact support for assistance.',
  },
  'session-not-found': {
    title: 'Session Not Found',
    description: 'Your game session could not be found or has expired.',
    icon: '⏱️',
    suggestion: 'Please restart the game from your casino dashboard.',
  },
  'invalid-session': {
    title: 'Invalid Session',
    description:
      'The session credentials provided are invalid or have been corrupted.',
    icon: '🔐',
    suggestion: 'Please close this window and start a new game session.',
  },
  'authentication-failed': {
    title: 'Authentication Failed',
    description:
      'We could not verify your identity with the provided credentials.',
    icon: '🚫',
    suggestion:
      'Please ensure you are logged in and try launching the game again.',
  },
  'merchant-not-found': {
    title: 'Casino Not Found',
    description: 'The casino configuration could not be found in our system.',
    icon: '🏢',
    suggestion: 'Please contact your casino operator for assistance.',
  },
  'invalid-merchant': {
    title: 'Invalid Casino',
    description: 'The casino credentials are invalid or have been revoked.',
    icon: '⚠️',
    suggestion: 'Please contact your casino operator to resolve this issue.',
  },
  'access-denied': {
    title: 'Access Denied',
    description: 'You do not have permission to access this game.',
    icon: '🔒',
    suggestion: 'Please verify your account permissions or contact support.',
  },
  'service-unavailable': {
    title: 'Service Unavailable',
    description: 'The game service is temporarily unavailable.',
    icon: '🛠️',
    suggestion:
      'Please try again in a few moments. If the problem persists, contact support.',
  },
  'network-error': {
    title: 'Network Error',
    description: 'A network error occurred while trying to load the game.',
    icon: '📡',
    suggestion: 'Please check your internet connection and try again.',
  },
  'insufficient-balance': {
    title: 'Insufficient Balance',
    description: 'Your account balance is insufficient to start the game.',
    icon: '💰',
    suggestion:
      'Please deposit funds to your account and try again, or contact support for assistance.',
  },
  unknown: {
    title: 'Something Went Wrong',
    description: 'An unexpected error occurred while loading the game.',
    icon: '❌',
    suggestion:
      'Please try again later or contact support if the problem persists.',
  },
};
