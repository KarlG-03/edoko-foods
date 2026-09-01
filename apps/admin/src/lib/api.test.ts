import { afterEach, describe, expect, it, vi } from 'vitest';
import { getApiBaseUrl } from './api';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getApiBaseUrl', () => {
  it('returns empty when VITE_API_URL is unset', () => {
    vi.stubEnv('VITE_API_URL', '');
    expect(getApiBaseUrl()).toBe('');
  });

  it('rejects a bare service slug (no dot, not localhost)', () => {
    vi.stubEnv('VITE_API_URL', 'edoko-api');
    expect(getApiBaseUrl()).toBe('');
  });

  it('prefixes https:// when the scheme is missing', () => {
    vi.stubEnv('VITE_API_URL', 'api.example.com');
    expect(getApiBaseUrl()).toBe('https://api.example.com');
  });

  it('strips trailing slashes and keeps the origin', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com/');
    expect(getApiBaseUrl()).toBe('https://api.example.com');
  });

  it('allows localhost with a port', () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:2010');
    expect(getApiBaseUrl()).toBe('http://localhost:2010');
  });
});
