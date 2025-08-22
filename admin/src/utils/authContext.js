import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from './apiClient.js';

// Create Authentication Context
const AuthContext = createContext();

// Authentication Provider Component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastAuthCheck, setLastAuthCheck] = useState(0);
  
  // Check if user is authenticated on component mount
  useEffect(() => {
    initializeAuth();
  }, []);
  // Initialize authentication state from localStorage
  const initializeAuth = () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      const cachedUser = localStorage.getItem('user');
      
      if (token && cachedUser) {
        try {
          const userData = JSON.parse(cachedUser);
          
          // Set token in apiClient
          apiClient.setToken(token);
            // Set user state
          setUser(userData);
          setIsAuthenticated(true);
          setLoading(false);
          
          return;
        } catch (e) {
          localStorage.removeItem('user');
          localStorage.removeItem('token');
        }
      }
      
      // No valid cache, user needs to login
      setIsAuthenticated(false);
      setUser(null);      setLoading(false);
    } catch (error) {
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
    }
  };

  const checkAuthStatus = async () => {    // Rate limiting: don't check more than once every 30 seconds
    const now = Date.now();
    if (now - lastAuthCheck < 30000) {
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      setLastAuthCheck(now);
      
      const token = apiClient.getToken();
      if (!token) {
        setIsAuthenticated(false);
        setUser(null);
        setLoading(false);
        return;
      }

      // Check if we already have user data in localStorage
      const cachedUser = localStorage.getItem('user');
      if (cachedUser) {
        try {
          const userData = JSON.parse(cachedUser);
          setUser(userData);
          setIsAuthenticated(true);
          setLoading(false);
          return; // Skip API call if we have cached user data
        } catch (e) {
          localStorage.removeItem('user');
        }
      }

      // Only verify token with backend if no cached user data
      const response = await apiClient.getCurrentUser();
      
      if (response.status === 'success' && response.data) {
        const userData = response.data.user || response.data;
        setUser(userData);
        setIsAuthenticated(true);
        // Cache user data
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        // Invalid token
        apiClient.removeToken();
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        setUser(null);
      }    } catch (error) {
      
      // If it's a rate limit error (429), don't clear the token immediately
      if (error.message.includes('429') || error.message.includes('Too Many Requests')) {
        // Try to use cached user data
        const cachedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        if (cachedUser && token) {
          try {
            const userData = JSON.parse(cachedUser);
            setUser(userData);
            setIsAuthenticated(true);
            setLoading(false);
            return;
          } catch (e) {
            // Failed to parse cached user during rate limit
          }
        }
      }
      
      // For other errors, clear auth state
      if (!error.message.includes('429') && !error.message.includes('Too Many Requests')) {
        setError(error.message);
        apiClient.removeToken();
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };const login = async (email, password) => {
    try {
      // Don't set global loading - let Login component handle its own loading state
      setError(null);

      const response = await apiClient.login(email, password);
      
      // Backend returns: { status: 'success', token: '...', data: { user: {...} } }
      if (response.status === 'success' && response.token && response.data) {
        const { token, data: { user: userData } } = response;
        
        // Set token in apiClient
        apiClient.setToken(token);
        
        // Cache user data
        localStorage.setItem('user', JSON.stringify(userData));
        
        // Update auth state
        setUser(userData);
        setIsAuthenticated(true);
        return { success: true, user: userData };
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error) {
      setError(error.message);
      throw error;
    }
    // No finally block - let Login component handle loading state
  };
  const logout = async () => {
    try {
      setLoading(true);
        // Call logout endpoint
      await apiClient.logout();
    } catch (error) {
      // Logout failed, but continue with cleanup
    } finally {
      // Clear auth state regardless of API call result
      apiClient.removeToken();
      localStorage.removeItem('user');
      setUser(null);
      setIsAuthenticated(false);
      setError(null);
      setLoading(false);
    }
  };  const updateUser = (userData) => {
    console.log('🔄 updateUser called with:', userData);
    console.log('🔄 Previous user:', user);
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    console.log('✅ User updated in state and localStorage');
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    error,
    login,
    logout,
    updateUser,
    checkAuthStatus,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Higher-order component for protected routes
export const withAuth = (WrappedComponent) => {
  return (props) => {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
      return React.createElement('div', {
        className: 'flex justify-center items-center min-h-screen'
      }, [
        React.createElement('div', {
          key: 'spinner',
          className: 'animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500'
        }),
        React.createElement('span', {
          key: 'text',
          className: 'ml-3 text-gray-600'
        }, 'Loading...')
      ]);
    }

    if (!isAuthenticated) {
      return React.createElement('div', {
        className: 'flex justify-center items-center min-h-screen'
      }, [
        React.createElement('div', {
          key: 'message',
          className: 'text-center'
        }, [
          React.createElement('h2', {
            key: 'title',
            className: 'text-xl font-semibold text-gray-800 mb-2'
          }, 'Access Denied'),
          React.createElement('p', {
            key: 'description',
            className: 'text-gray-600'
          }, 'Please login to access this page.')
        ])
      ]);
    }

    return React.createElement(WrappedComponent, props);
  };
};

export default AuthContext;
