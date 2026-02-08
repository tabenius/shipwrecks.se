import React, { useState } from 'react';
import { X, Mail, Lock, User, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

/**
 * Combined Authentication Modal
 * Handles login, registration, password reset, and email verification
 */
export function AuthModal({
  isOpen,
  onClose,
  onLogin,
  onRegister,
  onForgotPassword,
  onResendVerification,
  error,
  isLoading,
  theme,
  t
}) {
  const [mode, setMode] = useState('login'); // 'login', 'register', 'forgot', 'verify-sent', 'reset-sent'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [localError, setLocalError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setDisplayName('');
    setLocalError('');
    setSuccessMessage('');
  };

  const switchMode = (newMode) => {
    resetForm();
    setMode(newMode);
  };

  const handleLogin = async (e) => {
    e?.preventDefault();
    setLocalError('');

    if (!email || !password) {
      setLocalError(t.missingCredentials || 'Please enter email and password');
      return;
    }

    const success = await onLogin(email, password);
    if (success) {
      resetForm();
      onClose();
    }
  };

  const handleRegister = async (e) => {
    e?.preventDefault();
    setLocalError('');

    if (!email || !password) {
      setLocalError(t.missingCredentials || 'Please enter email and password');
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setLocalError(t.invalidEmail || 'Please enter a valid email address');
      return;
    }

    // Validate password length
    if (password.length < 8) {
      setLocalError(t.passwordTooShort || 'Password must be at least 8 characters');
      return;
    }

    // Confirm passwords match
    if (password !== confirmPassword) {
      setLocalError(t.passwordMismatch || 'Passwords do not match');
      return;
    }

    const success = await onRegister(email, password, displayName);
    if (success) {
      setMode('verify-sent');
      setSuccessMessage(t.verificationSent || 'Verification email sent! Please check your inbox.');
    }
  };

  const handleForgotPassword = async (e) => {
    e?.preventDefault();
    setLocalError('');

    if (!email) {
      setLocalError(t.enterEmail || 'Please enter your email address');
      return;
    }

    const success = await onForgotPassword(email);
    if (success) {
      setMode('reset-sent');
      setSuccessMessage(t.resetLinkSent || 'If an account exists with this email, a reset link has been sent.');
    }
  };

  const handleResendVerification = async () => {
    if (!email) {
      setLocalError(t.enterEmail || 'Please enter your email address');
      return;
    }

    const success = await onResendVerification(email);
    if (success) {
      setSuccessMessage(t.verificationResent || 'Verification email sent again. Please check your inbox.');
    }
  };

  const displayError = localError || error;
  const isEmailNotVerifiedError = error && (
    error.includes('verify your email') ||
    error.includes('verifiera din e-post') ||
    error.includes('EMAIL_NOT_VERIFIED')
  );

  const renderLogin = () => (
    <form onSubmit={handleLogin} className="space-y-4">
      <div>
        <label className={`block text-sm ${theme.textSecondary} mb-1`}>
          {t.email || 'Email'}
        </label>
        <div className="relative">
          <Mail className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${theme.textSecondary}`} />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full pl-10 pr-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
            placeholder="namn@example.com"
            autoFocus
            disabled={isLoading}
          />
        </div>
      </div>
      <div>
        <label className={`block text-sm ${theme.textSecondary} mb-1`}>
          {t.password}
        </label>
        <div className="relative">
          <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${theme.textSecondary}`} />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full pl-10 pr-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
            disabled={isLoading}
          />
        </div>
      </div>

      {displayError && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-red-500 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{displayError}</span>
          </div>
          {isEmailNotVerifiedError && email && (
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isLoading}
              className={`text-blue-500 hover:underline text-sm ${isLoading ? 'opacity-50' : ''}`}
            >
              {t.resendVerification || 'Resend verification email'}
            </button>
          )}
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 text-green-600 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-2.5 rounded-lg ${theme.button} font-medium ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            {t.loggingIn || 'Logging in...'}
          </span>
        ) : (
          t.login
        )}
      </button>

      <div className="flex flex-col gap-2 text-center text-sm">
        <button
          type="button"
          onClick={() => switchMode('forgot')}
          className={`${theme.textSecondary} hover:underline`}
        >
          {t.forgotPassword || 'Forgot password?'}
        </button>
        <div className={theme.textSecondary}>
          {t.noAccount || "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => switchMode('register')}
            className="text-blue-500 hover:underline font-medium"
          >
            {t.createAccount || 'Create one'}
          </button>
        </div>
      </div>
    </form>
  );

  const renderRegister = () => (
    <form onSubmit={handleRegister} className="space-y-4">
      <div>
        <label className={`block text-sm ${theme.textSecondary} mb-1`}>
          {t.email || 'Email'} *
        </label>
        <div className="relative">
          <Mail className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${theme.textSecondary}`} />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full pl-10 pr-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
            placeholder="namn@example.com"
            autoFocus
            disabled={isLoading}
            required
          />
        </div>
      </div>

      <div>
        <label className={`block text-sm ${theme.textSecondary} mb-1`}>
          {t.displayName || 'Display Name'}
        </label>
        <div className="relative">
          <User className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${theme.textSecondary}`} />
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={`w-full pl-10 pr-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
            placeholder={t.optional || 'Optional'}
            disabled={isLoading}
          />
        </div>
      </div>

      <div>
        <label className={`block text-sm ${theme.textSecondary} mb-1`}>
          {t.password} * <span className="text-xs">({t.minChars || 'min 8 characters'})</span>
        </label>
        <div className="relative">
          <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${theme.textSecondary}`} />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full pl-10 pr-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
            disabled={isLoading}
            required
            minLength={8}
          />
        </div>
      </div>

      <div>
        <label className={`block text-sm ${theme.textSecondary} mb-1`}>
          {t.confirmPassword || 'Confirm Password'} *
        </label>
        <div className="relative">
          <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${theme.textSecondary}`} />
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={`w-full pl-10 pr-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
            disabled={isLoading}
            required
          />
        </div>
      </div>

      {displayError && (
        <div className="flex items-center gap-2 text-red-500 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-2.5 rounded-lg ${theme.button} font-medium ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            {t.creatingAccount || 'Creating account...'}
          </span>
        ) : (
          t.createAccount || 'Create Account'
        )}
      </button>

      <div className="text-center text-sm">
        <span className={theme.textSecondary}>{t.haveAccount || 'Already have an account?'}</span>{' '}
        <button
          type="button"
          onClick={() => switchMode('login')}
          className="text-blue-500 hover:underline font-medium"
        >
          {t.login}
        </button>
      </div>
    </form>
  );

  const renderForgotPassword = () => (
    <form onSubmit={handleForgotPassword} className="space-y-4">
      <p className={`text-sm ${theme.textSecondary}`}>
        {t.forgotPasswordDesc || 'Enter your email address and we\'ll send you a link to reset your password.'}
      </p>

      <div>
        <label className={`block text-sm ${theme.textSecondary} mb-1`}>
          {t.email || 'Email'}
        </label>
        <div className="relative">
          <Mail className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${theme.textSecondary}`} />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full pl-10 pr-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
            placeholder="namn@example.com"
            autoFocus
            disabled={isLoading}
          />
        </div>
      </div>

      {displayError && (
        <div className="flex items-center gap-2 text-red-500 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full py-2.5 rounded-lg ${theme.button} font-medium ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            {t.sending || 'Sending...'}
          </span>
        ) : (
          t.sendResetLink || 'Send Reset Link'
        )}
      </button>

      <div className="text-center">
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={`text-sm ${theme.textSecondary} hover:underline`}
        >
          {t.backToLogin || 'Back to login'}
        </button>
      </div>
    </form>
  );

  const renderSuccessMessage = () => (
    <div className="text-center space-y-4">
      <div className="flex justify-center">
        <CheckCircle className="w-16 h-16 text-green-500" />
      </div>
      <p className={`${theme.text}`}>{successMessage}</p>

      {mode === 'verify-sent' && (
        <div className="space-y-3">
          <p className={`text-sm ${theme.textSecondary}`}>
            {t.didntReceiveEmail || "Didn't receive the email?"}
          </p>
          <button
            onClick={handleResendVerification}
            disabled={isLoading}
            className={`text-blue-500 hover:underline text-sm ${isLoading ? 'opacity-50' : ''}`}
          >
            {t.resendVerification || 'Resend verification email'}
          </button>
        </div>
      )}

      <button
        onClick={() => switchMode('login')}
        className={`w-full py-2.5 rounded-lg ${theme.button} font-medium mt-4`}
      >
        {t.backToLogin || 'Back to login'}
      </button>
    </div>
  );

  const getTitle = () => {
    switch (mode) {
      case 'register':
        return t.createAccount || 'Create Account';
      case 'forgot':
        return t.resetPassword || 'Reset Password';
      case 'verify-sent':
        return t.checkEmail || 'Check Your Email';
      case 'reset-sent':
        return t.emailSent || 'Email Sent';
      default:
        return t.login;
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]"
      onClick={onClose}
    >
      <div
        className={`${theme.cardBg} ${theme.text} rounded-lg shadow-xl p-6 w-96 max-w-[90vw] mx-4`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">{getTitle()}</h2>
          <button
            onClick={onClose}
            className={`p-1 rounded ${theme.buttonSecondary}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {(mode === 'verify-sent' || mode === 'reset-sent') ? (
          renderSuccessMessage()
        ) : mode === 'register' ? (
          renderRegister()
        ) : mode === 'forgot' ? (
          renderForgotPassword()
        ) : (
          renderLogin()
        )}
      </div>
    </div>
  );
}

export default AuthModal;
