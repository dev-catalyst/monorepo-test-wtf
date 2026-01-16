import axios, { AxiosError, AxiosInstance } from 'axios';

import { APIError, GameClientError } from './types';

export class Fetcher {
  private readonly client: AxiosInstance;

  constructor(baseUrl: string) {
    if (!baseUrl) {
      throw new GameClientError('Base URL is required for Fetcher');
    }

    this.client = axios.create({
      baseURL: baseUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    try {
      const response = await this.client.get<T>(endpoint, { params });
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'GET', endpoint);
    }
  }

  async post<T>(endpoint: string, body: unknown): Promise<T> {
    try {
      const response = await this.client.post<T>(endpoint, body);
      return response.data;
    } catch (error) {
      throw this.handleError(error, 'POST', endpoint);
    }
  }

  private handleError(
    error: unknown,
    method: string,
    endpoint: string,
  ): GameClientError {
    if (error instanceof GameClientError) {
      return error;
    }

    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<APIError>;

      // Network error (no response)
      if (!axiosError.response) {
        return new GameClientError(
          `Network error: Failed to connect to ${endpoint}`,
          undefined,
          error,
        );
      }

      // API error response
      const apiError = axiosError.response.data;
      const statusCode = axiosError.response.status;

      return new GameClientError(
        apiError?.message ||
          `HTTP ${statusCode}: ${axiosError.response.statusText}`,
        statusCode,
        apiError,
      );
    }

    // Unknown error
    return new GameClientError(
      `Unexpected error during ${method} ${endpoint}`,
      undefined,
      error,
    );
  }
}
