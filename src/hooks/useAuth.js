import { useState, useEffect, useCallback } from 'react';
import { API_URL, SESSION_TIMEOUT } from '../utils/config';
import logger from '../utils/logger';

/**
 * Custom hook for authentication state management
 * Handles login, logout, session persistence, and activity tracking
 */
export function useAuth() {
  const [currentUser, setCurrentUser] = useState(() => {
    // Load user from localStorage on init
    const saved = localStorage.getItem('currentUser');
    const lastActivity = localStorage.getItem('lastActivity');

    if (saved && lastActivity) {
      const timeSinceActivity = Date.now() - parseInt(lastActivity);

      // Auto-logout after session timeout
      if (timeSinceActivity > SESSION_TIMEOUT) {
        logger.info('Session expired due to inactivity');
        localStorage.removeItem('currentUser');
        localStorage.removeItem('lastActivity');
        return null;
      }
    }

    return saved ? JSON.parse(saved) : null;
  });

  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Persist user session
  useEffect(() => {
    if (currentUser) {
      // Sanitize user data - never store sensitive fields
      const safeUserData = {
        id: currentUser.id,
        username: currentUser.username,
        displayName: currentUser.displayName,
        groupId: currentUser.groupId,
        isAdmin: currentUser.isAdmin,
      };
      localStorage.setItem('currentUser', JSON.stringify(safeUserData));
      localStorage.setItem('lastActivity', Date.now().toString());
    } else {
      localStorage.removeItem('currentUser');
      localStorage.removeItem('lastActivity');
    }
  }, [currentUser]);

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
   * Login with username and password
   * @param {string} username
   * @param {string} password
   * @returns {Promise<boolean>} Success status
   */
  const login = useCallback(async (username, password) => {
    setIsLoggingIn(true);
    setLoginError('');

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setLoginError(errorData.message || 'Invalid username or password');
        return false;
      }

      const data = await response.json();
      setCurrentUser({
        id: data.user.id,
        username: data.user.username,
        displayName: data.user.displayName,
        groupId: data.user.groupId,
        isAdmin: data.user.isAdmin,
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
   * Logout the current user
   */
  const logout = useCallback(() => {
    setCurrentUser(null);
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
    isAuthenticated: !!currentUser,
    isAdmin: currentUser?.isAdmin || false,
    loginError,
    isLoggingIn,
    login,
    logout,
    clearError,
  };
}

export default useAuth;
