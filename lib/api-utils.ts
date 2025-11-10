// Utility functions for API calls with automatic token expiry handling

/**
 * Handles API responses and dispatches auth:expired event for 401 responses
 * @param response - The fetch response
 * @returns The response if not 401, or throws error for 401
 */
export function handleApiResponse(response: Response): Response {
  if (response.status === 401) {
    // Dispatch global auth-expired event for UI to handle (e.g., show modal)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    throw new Error('Authentication expired');
  }
  return response;
}

/**
 * Makes an authenticated API call with automatic token expiry handling
 * @param url - The API endpoint URL
 * @param options - Fetch options
 * @returns Promise<Response>
 */
export async function authenticatedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  // Get any available token
  const orgToken = sessionStorage.getItem('orgToken');
  const userToken = sessionStorage.getItem('userToken');
  const ownerToken = sessionStorage.getItem('ownerToken');
  const gatekeeperToken = sessionStorage.getItem('gatekeeper_token');
  
  const token = orgToken || userToken || ownerToken || gatekeeperToken;
  
  if (!token) {
    throw new Error('No authentication token available');
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...(options.headers as Record<string, string>),
  };

  // Only set Content-Type if it's not already set and body is not FormData
  if (!headers['Content-Type'] && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 401 responses by dispatching auth:expired event
  if (response.status === 401) {
    // Dispatch global auth-expired event for UI to handle (e.g., show modal)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    throw new Error('Authentication expired');
  }

  return response;
}

/**
 * Makes an authenticated API call with retry logic for token refresh
 * This is a simplified version that doesn't handle refresh tokens
 * @param url - The API endpoint URL
 * @param options - Fetch options
 * @returns Promise<Response>
 */
export async function authenticatedFetchWithRetry(url: string, options: RequestInit = {}): Promise<Response> {
  try {
    return await authenticatedFetch(url, options);
  } catch (error) {
    // If it's an auth error, the event has already been dispatched
    // Just re-throw the error
    throw error;
  }
}
