// Frontend authentication utilities
export interface AuthUser {
  id: string;
  role: 'OWNER' | 'ORGANISER' | 'GATEKEEPER' | 'USER';
  orgId?: string;
  eventId?: string;
  username?: string;
  email?: string;
  name?: string;
  mobile?: string;
  status?: string;
  createdAt?: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  refreshToken?: string;
  user?: AuthUser;
  gateKeeper?: any;
  event?: any;
}

class AuthService {
  private baseURL = '/api';

  // Unified login method for all user types
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${this.baseURL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();
    
    if (response.ok) {
      // Store token and user info based on role (using sessionStorage for session-based auth)
      const role = data?.user?.role || 'USER';
      
      switch (role) {
        case 'ORGANISER':
          sessionStorage.setItem('orgToken', data.token);
          if (data.user) sessionStorage.setItem('orgUser', JSON.stringify(data.user));
          break;
        case 'OWNER':
          sessionStorage.setItem('ownerToken', data.token);
          if (data.user) sessionStorage.setItem('ownerUser', JSON.stringify(data.user));
          break;
        case 'GATEKEEPER':
          sessionStorage.setItem('gatekeeper_token', data.token);
          if (data.gateKeeper || data.event) {
            sessionStorage.setItem('gatekeeper_data', JSON.stringify({
              gateKeeper: data.gateKeeper,
              event: data.event
            }));
          }
          break;
        case 'USER':
        default:
          sessionStorage.setItem('userToken', data.token);
          if (data.user) sessionStorage.setItem('user', JSON.stringify(data.user));
          break;
      }
    }
    
    return data;
  }

  // Backward compatibility methods
  async loginOrganiser(email: string, password: string): Promise<LoginResponse> {
    return this.login(email, password);
  }

  async loginOwner(email: string, password: string): Promise<LoginResponse> {
    return this.login(email, password);
  }

  async loginGatekeeper(username: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${this.baseURL}/gatekeeper/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();
    
    if (response.ok) {
      sessionStorage.setItem('gatekeeper_token', data.token);
      
      if (data.gateKeeper && data.event) {
        sessionStorage.setItem('gatekeeper_data', JSON.stringify({
          gateKeeper: data.gateKeeper,
          event: data.event
        }));
      }
    }
    
    return data;
  }

  // Token refresh
  async refreshToken(): Promise<LoginResponse> {
    const response = await fetch(`${this.baseURL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // Include cookies
    });

    const data = await response.json();
    
    if (response.ok && data.token) {
      // Update stored tokens based on user role
      const user = data.user;
      if (user) {
        switch (user.role) {
          case 'ORGANISER':
            sessionStorage.setItem('orgToken', data.token);
            break;
          case 'OWNER':
            sessionStorage.setItem('ownerToken', data.token);
            break;
          case 'GATEKEEPER':
            sessionStorage.setItem('gatekeeper_token', data.token);
            break;
          case 'USER':
            sessionStorage.setItem('userToken', data.token);
            break;
        }
      }
    }
    
    return data;
  }

  // Logout
  async logout(): Promise<void> {
    try {
      await fetch(`${this.baseURL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      // Logout request failed
    } finally {
      // Clear all stored tokens and user data
      sessionStorage.removeItem('orgToken');
      sessionStorage.removeItem('orgUser');
      sessionStorage.removeItem('ownerToken');
      sessionStorage.removeItem('ownerUser');
      sessionStorage.removeItem('userToken');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('gatekeeper_token');
      sessionStorage.removeItem('gatekeeper_data');
    }
  }

  // Get current user token
  getCurrentToken(): string | null {
    // Check for tokens in order of priority
    const orgToken = sessionStorage.getItem('orgToken');
    const ownerToken = sessionStorage.getItem('ownerToken');
    const gatekeeperToken = sessionStorage.getItem('gatekeeper_token');
    const userToken = sessionStorage.getItem('userToken');
    
    return orgToken || ownerToken || gatekeeperToken || userToken;
  }

  // Get current user info
  getCurrentUser(): AuthUser | null {
    const orgUser = sessionStorage.getItem('orgUser');
    const ownerUser = sessionStorage.getItem('ownerUser');
    const userData = sessionStorage.getItem('user');
    const gatekeeperData = sessionStorage.getItem('gatekeeper_data');
    
    if (orgUser) return JSON.parse(orgUser);
    if (ownerUser) return JSON.parse(ownerUser);
    if (userData) return JSON.parse(userData);
    if (gatekeeperData) {
      const data = JSON.parse(gatekeeperData);
      return data.gateKeeper;
    }
    
    return null;
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.getCurrentToken() !== null;
  }

  // Get authorization header for API calls
  getAuthHeader(): { Authorization: string } | {} {
    const token = this.getCurrentToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // Make authenticated API request
  async authenticatedFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const token = this.getCurrentToken();
    
    if (!token) {
      throw new Error('No authentication token available');
    }

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    // If token is expired, try to refresh
    if (response.status === 401) {
      try {
        const refresh = await this.refreshToken();
        if (!refresh || !refresh.token) {
          // Dispatch global auth-expired event for UI to handle (e.g., show modal)
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('auth:expired'));
          }
          this.logout();
          return response;
        }
        const newToken = this.getCurrentToken();
        
        if (newToken) {
          // Retry the request with new token
          const retryHeaders = {
            ...headers,
            Authorization: `Bearer ${newToken}`,
          };
          
          return fetch(url, {
            ...options,
            headers: retryHeaders,
          });
        }
      } catch (error) {
        // Token refresh failed; notify UI and logout
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('auth:expired'));
        }
        this.logout();
      }
    }

    return response;
  }
}

// Export singleton instance
export const authService = new AuthService();

// Export individual functions for convenience
export const {
  login,
  loginOrganiser,
  loginOwner,
  loginGatekeeper,
  refreshToken,
  logout,
  getCurrentToken,
  getCurrentUser,
  isAuthenticated,
  getAuthHeader,
  authenticatedFetch,
} = authService;

