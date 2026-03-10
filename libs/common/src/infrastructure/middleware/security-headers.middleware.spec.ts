import { Request, Response } from 'express';

import { securityHeadersMiddleware } from './security-headers.middleware';

describe('securityHeadersMiddleware', () => {
  let middleware: ReturnType<typeof securityHeadersMiddleware>;
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: jest.Mock;

  beforeEach(() => {
    middleware = securityHeadersMiddleware();
    req = {
      method: 'GET',
      url: '/health',
      headers: {},
      on: jest.fn(),
    };
    res = {
      setHeader: jest.fn().mockReturnThis(),
      removeHeader: jest.fn().mockReturnThis(),
      getHeader: jest.fn(),
      on: jest.fn(),
      writeHead: jest.fn(),
    };
    next = jest.fn();
  });

  it('should return a middleware function', () => {
    expect(typeof middleware).toBe('function');
  });

  it('should set X-Content-Type-Options to nosniff', () => {
    middleware(req as Request, res as Response, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      'X-Content-Type-Options',
      'nosniff',
    );
  });

  it('should set X-Frame-Options to DENY', () => {
    middleware(req as Request, res as Response, next);

    expect(res.setHeader).toHaveBeenCalledWith('X-Frame-Options', 'DENY');
  });

  it('should set Strict-Transport-Security with correct directives', () => {
    middleware(req as Request, res as Response, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      'Strict-Transport-Security',
      expect.stringContaining('max-age=31536000'),
    );
    expect(res.setHeader).toHaveBeenCalledWith(
      'Strict-Transport-Security',
      expect.stringContaining('includeSubDomains'),
    );
    expect(res.setHeader).toHaveBeenCalledWith(
      'Strict-Transport-Security',
      expect.stringContaining('preload'),
    );
  });

  it('should remove X-Powered-By header', () => {
    middleware(req as Request, res as Response, next);

    expect(res.removeHeader).toHaveBeenCalledWith('X-Powered-By');
  });

  it('should set Referrer-Policy', () => {
    middleware(req as Request, res as Response, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      'Referrer-Policy',
      'strict-origin-when-cross-origin',
    );
  });

  it('should set Content-Security-Policy', () => {
    middleware(req as Request, res as Response, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Security-Policy',
      expect.stringContaining("default-src 'self'"),
    );
  });

  it('should call next()', () => {
    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalled();
  });
});
