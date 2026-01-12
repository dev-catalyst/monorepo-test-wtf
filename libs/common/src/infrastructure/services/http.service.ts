import axios from 'axios';

import { IHttpService } from '../../application';
import { ApiErrorCode } from '../../domain';
import { BusinessLogicException } from '../exceptions';

export class HttpService implements IHttpService {
  async get<T>(url: string, headers?: Record<string, string>): Promise<T> {
    try {
      const response = await axios.get<T>(url, { headers });
      return response.data;
    } catch (e) {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `HTTP GET request to ${url} failed`,
        `${(e as Error).message}`,
      );
    }
  }
  async post<T>(
    url: string,
    data: unknown,
    headers?: Record<string, string>,
  ): Promise<T> {
    try {
      const response = await axios.post<T>(url, data, { headers });
      return response.data;
    } catch (e) {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `HTTP POST request to ${url} failed`,
        `${(e as Error).message}`,
      );
    }
  }
  async put<T>(
    url: string,
    data: unknown,
    headers?: Record<string, string>,
  ): Promise<T> {
    try {
      const response = await axios.put<T>(url, data, { headers });
      return response.data;
    } catch (e) {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `HTTP PUT request to ${url} failed`,
        `${(e as Error).message}`,
      );
    }
  }
  async patch<T>(
    url: string,
    data: unknown,
    headers?: Record<string, string>,
  ): Promise<T> {
    try {
      const response = await axios.patch<T>(url, data, { headers });
      return response.data;
    } catch (e) {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `HTTP PATCH request to ${url} failed`,
        `${(e as Error).message}`,
      );
    }
  }
  async delete<T>(url: string, headers?: Record<string, string>): Promise<T> {
    try {
      const response = await axios.delete<T>(url, { headers });
      return response.data;
    } catch (e) {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        `HTTP DELETE request to ${url} failed`,
        `${(e as Error).message}`,
      );
    }
  }
}
