export class ScryError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(code: string, message: string, statusCode = 500, details?: unknown) {
    super(message);
    this.name = 'ScryError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends ScryError {
  constructor(message: string, details?: unknown) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

export class AuthError extends ScryError {
  constructor(message = 'Authentication required') {
    super('UNAUTHORIZED', message, 401);
    this.name = 'AuthError';
  }
}

export class ForbiddenError extends ScryError {
  constructor(message = 'Permission denied') {
    super('FORBIDDEN', message, 403);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends ScryError {
  constructor(resource: string, id?: string) {
    super('NOT_FOUND', id ? `${resource} '${id}' not found` : `${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends ScryError {
  constructor(message: string, details?: unknown) {
    super('CONFLICT', message, 409, details);
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends ScryError {
  constructor(message = 'Rate limit exceeded', details?: unknown) {
    super('RATE_LIMITED', message, 429, details);
    this.name = 'RateLimitError';
  }
}

export class ProviderUnavailableError extends ScryError {
  constructor(provider: string, message: string, details?: unknown) {
    super('PROVIDER_UNAVAILABLE', `${provider}: ${message}`, 503, details);
    this.name = 'ProviderUnavailableError';
  }
}

export class BlockchainError extends ScryError {
  constructor(message: string, details?: unknown) {
    super('BLOCKCHAIN_ERROR', message, 502, details);
    this.name = 'BlockchainError';
  }
}
