import { useState, useEffect, useCallback } from 'react';
import { API_URL, SESSION_TIMEOUT } from '../utils/config';
import logger from '../utils/logger';

/**
 * Custom hook for authentication state management
 * Handles login, registration, logout, session persistence, and JWT tokens
 */
export function useAuth() {
  const [currentUser, setCurrentUser] = useState(() => {
    // Load user from localStorage on init
    const saved = localStorage.getItem('currentUser');
    const token = localStorage.getItem('authToken');
    const lastActivity = localStorage.getItem('lastActivity');

    if (saved && lastActivity) {
      const timeSinceActivity = Date.now() - parseInt(lastActivity);

      // Auto-logout after session timeout
      if (timeSinceActivity > SESSION_TIMEOUT) {
        logger.info('Session expired due to inactivity');
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        localStorage.removeItem('lastActivity');
        return null;
      }
    }

    return saved ? JSON.parse(saved) : null;
  });

  const [authToken, setAuthToken] = useState(() => {
    return localStorage.getItem('authToken') || null;
  });

  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Persist user session
  useEffect(() => {
    if (currentUser) {
      // Sanitize user data - never store sensitive fields
      const safeUserData = {
        id: currentUser.id,
        email: currentUser.email,
        username: currentUser.username,
        displayName: currentUser.displayName,
        groupId: currentUser.groupId,
        isAdmin: currentUser.isAdmin,
        emailVerified: currentUser.emailVerified,
        avatarUrl: currentUser.avatarUrl,
        bio: currentUser.bio,
      };
      localStorage.setItem('currentUser', JSON.stringify(safeUserData));
      localStorage.setItem('lastActivity', Date.now().toString());
    } else {
      localStorage.removeItem('currentUser');
      localStorage.removeItem('authToken');
      localStorage.removeItem('lastActivity');
    }
  }, [currentUser]);

  // Persist auth token
  useEffect(() => {
    if (authToken) {
      localStorage.setItem('authToken', authToken);
    } else {
      localStorage.removeItem('authToken');
    }
  }, [authToken]);

  // Track user activity
  useEffect(() => {
    if (!currentUser) return;

    const updateActivity = () => {
      localStorage.setItem('lastActivity', Date.now().toString());
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(event => window.addEventListener(event, updateActivity));

    return () => {
      events.forEach(event => window.removeEventListener(event, updateActivity));
    };
  }, [currentUser]);

  /**
   * Get authorization headers for API requests
   */
  const getAuthHeaders = useCallback(() => {
    if (authToken) {
      return {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      };
    }
    return {
      'Content-Type': 'application/json',
    };
  }, [authToken]);

  /**
   * Register a new user
   * @param {string} email
   * @param {string} password
   * @param {string} displayName
   * @returns {Promise<boolean>} Success status
   */
  const register = useCallback(async (email, password, displayName) => {
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, displayName }),
      });

      const data = await response.json();

      if (!response.ok) {
        setLoginError(data.message || 'Registration failed');
        return false;
      }

      return true;
    } catch (error) {
      logger.error('Registration error:', error);
      setLoginError('Registration failed. Please try again.');
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  /**
   * Login with email and password
   * @param {string} email
   * @param {string} password
   * @returns {Promise<boolean>} Success status
   */
  const login = useCallback(async (email, password) => {
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.code === 'EMAIL_NOT_VERIFIED') {
          setLoginError('Please verify your email address before logging in.');
        } else {
          setLoginError(data.message || 'Invalid email or password');
        }
        return false;
      }

      // Store token and user
      setAuthToken(data.token);
      setCurrentUser({
        id: data.user.id,
        email: data.user.email,
        username: data.user.username,
        displayName: data.user.displayName,
        groupId: data.user.groupId,
        isAdmin: data.user.isAdmin,
        emailVerified: data.user.emailVerified !== false,
        avatarUrl: data.user.avatarUrl,
        bio: data.user.bio,
      });
      return true;
    } catch (error) {
      logger.error('Login error:', error);
      setLoginError('Login failed. Please try again.');
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  /**
   * Request password reset
   * @param {string} email
   * @returns {Promise<boolean>} Success status
   */
  const forgotPassword = useCallback(async (email) => {
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      await response.json();
      return true;
    } catch (error) {
      logger.error('Forgot password error:', error);
      return true; // Don't reveal errors
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  /**
   * Resend verification email
   * @param {string} email
   * @returns {Promise<boolean>} Success status
   */
  const resendVerification = useCallback(async (email) => {
    setIsLoggingIn(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/resend-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      await response.json();
      return true;
    } catch (error) {
      logger.error('Resend verification error:', error);
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  /**
   * Update user profile data
   * @param {Object} updates - Profile fields to update
   */
  const updateUserProfile = useCallback((updates) => {
    setCurrentUser(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  /**
   * Logout the current user
   */
  const logout = useCallback(() => {
    setCurrentUser(null);
    setAuthToken(null);
    setLoginError('');
  }, []);

  /**
   * Clear login error
   */
  const clearError = useCallback(() => {
    setLoginError('');
  }, []);

  return {
    currentUser,
    authToken,
    isAuthenticated: !!currentUser,
    isAdmin: currentUser?.isAdmin || false,
    loginError,
    isLoggingIn,
    login,
    register,
    forgotPassword,
    resendVerification,
    logout,
    clearError,
    getAuthHeaders,
    updateUserProfile,
  };
}

export default useAuth;
