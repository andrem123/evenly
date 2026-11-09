// Runtime config comes from /env.js, which the Docker image writes at startup
// from the API_URL env var. That way one build works in every environment.
declare global {
  interface Window {
    __env?: { apiUrl?: string };
  }
}

export const API_URL = (window.__env?.apiUrl || 'http://localhost:8000/api').replace(/\/$/, '');
