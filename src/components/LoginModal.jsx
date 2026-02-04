import React, { useState } from 'react';
import { X } from 'lucide-react';

/**
 * Login modal component
 * @param {object} props
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {function} props.onClose - Close modal callback
 * @param {function} props.onLogin - Login callback (username, password) => Promise<boolean>
 * @param {string} props.error - Error message to display
 * @param {boolean} props.isLoading - Whether login is in progress
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 */
export function LoginModal({ isOpen, onClose, onLogin, error, isLoading, theme, t }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const success = await onLogin(username, password);
    if (success) {
      setUsername('');
      setPassword('');
      onClose();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]"
      onClick={onClose}
    >
      <div
        className={`${theme.cardBg} ${theme.text} rounded-lg shadow-xl p-6 w-80 mx-4`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{t.login}</h2>
          <button
            onClick={onClose}
            className={`p-1 rounded ${theme.buttonSecondary}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={`block text-sm ${theme.textSecondary} mb-1`}>
              {t.username}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={`w-full p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
              autoFocus
              disabled={isLoading}
            />
          </div>
          <div>
            <label className={`block text-sm ${theme.textSecondary} mb-1`}>
              {t.password}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
              className={`w-full p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
              disabled={isLoading}
            />
          </div>
          {error && (
            <p className="text-red-500 text-sm">{error}</p>
          )}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-2 rounded-lg ${theme.button} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isLoading ? '...' : t.login}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginModal;
