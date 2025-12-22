import { APIError, GameClientError } from './types';

export class Fetcher {
  constructor(private readonly baseUrl: string) {
    if (!baseUrl) {
      throw new GameClientError('Base URL is required for Fetcher');
    }
  }

  async post<T>(endpoint: string, body: unknown): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      // Parse response body
      let data: T | APIError;
      try {
        data = (await response.json()) as T | APIError;
      } catch (parseError) {
        throw new GameClientError(
          `Failed to parse response from ${endpoint}`,
          response.status,
          parseError,
        );
      }

      // Handle non-2xx responses
      if (!response.ok) {
        const apiError = data as APIError;
        throw new GameClientError(
          apiError.message || `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          apiError,
        );
      }

      return data as T;
    } catch (error) {
      // Re-throw GameClientError as-is
      if (error instanceof GameClientError) {
        throw error;
      }

      // Wrap network errors
      if (error instanceof TypeError) {
        throw new GameClientError(
          `Network error: Failed to connect to ${url}`,
          undefined,
          error,
        );
      }

      // Wrap unknown errors
      throw new GameClientError(
        `Unexpected error during POST ${endpoint}`,
        undefined,
        error,
      );
    }
  }
}
