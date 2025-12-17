import { isObject, isString } from '@nestjs/common/utils/shared.utils';

export class Utilities {
  /**
   * Recursively Loop through the object, then apply transform function to value if the key of the object matches
   * `targetKeys`.
   * Return a copy of the modified object.
   *
   * Usage:
   * ```
   *  const result = Utilities.transformObjectValues({
   *     id: 123,
   *     email: 'test@test.com',
   *     password: 'myPass'
   *  }, ['password'], (value) => {
   *    return `encrypted[${value}]`
   *  });
   * ```
   * Result:
   * ```
   *  {
   *    id: 123,
   *    email: 'test@test.com',
   *    password: 'encrypted[myPass]',
   *  }
   * ```
   *
   * @param payload
   * @param targetKeys The object keys to transform
   * @param transformFn The transform function that returns the transformed value
   */
  static transformObjectValues<TPayload extends { [key: string]: any }>(
    payload: TPayload,
    targetKeys: string | string[],
    transformFn: (value: string) => any,
  ): TPayload {
    const targetKeyList = isString(targetKeys) ? [targetKeys] : targetKeys;
    const result: any = {};

    // We assume payload is a plain object
    Object.keys(payload).forEach((key) => {
      const value = payload[key];

      if (isObject(value)) {
        result[key] = Utilities.transformObjectValues(
          value,
          targetKeyList,
          transformFn,
        );
      } else if (isString(value) && targetKeyList.indexOf(key) >= 0) {
        result[key] = transformFn(value);
      } else {
        result[key] = value;
      }
    });

    return result as TPayload;
  }

  /**
   * Recursively crawl through an object and use `transformFn` on each of the key
   * @param payload
   * @param transformFn
   */
  static transformObjectKeys<T>(
    payload: any,
    transformFn: (value: string) => string,
  ): T {
    const result: any = {};
    Object.keys(payload).forEach((key) => {
      const newKey = transformFn(key);
      const value = payload[key];

      if (isObject(value)) {
        result[newKey] = Utilities.transformObjectKeys(value, transformFn);
      } else {
        result[newKey] = value;
      }
    });

    return result as T;
  }

  /**
   * Check User Agent to determine if the request is from a mobile device
   * @param userAgent
   * @returns boolean
   */
  static isMobile(userAgent: string): boolean {
    return /Mobile|Android|iP(hone|od|ad)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(
      userAgent,
    );
  }

  /**
   * Converts a JSON object into a URL query parameter string.
   * Handles nested objects, arrays, and encodes values properly.
   *
   * @param obj - The object to convert
   * @returns Query parameter string (without leading '?')
   *
   * @example
   * ```
   * Utilities.toQueryString({ id: 123, name: 'test', active: true })
   * // Returns: "id=123&name=test&active=true"
   *
   * Utilities.toQueryString({ filters: { type: 'game', status: 'active' } })
   * // Returns: "filters[type]=game&filters[status]=active"
   * ```
   */
  static toQueryString(obj: Record<string, any>): string {
    const params = new URLSearchParams();

    const flatten = (data: any, prefix = '') => {
      if (data === null || data === undefined) {
        return;
      }

      if (Array.isArray(data)) {
        let index = 0;
        for (const item of data) {
          flatten(item, `${prefix}[${index}]`);
          index++;
        }
      } else if (typeof data === 'object' && !(data instanceof Date)) {
        for (const key of Object.keys(data)) {
          const newKey = prefix ? `${prefix}[${key}]` : key;
          flatten(data[key], newKey);
        }
      } else {
        params.append(prefix, String(data));
      }
    };

    flatten(obj);

    return params.toString();
  }
}
