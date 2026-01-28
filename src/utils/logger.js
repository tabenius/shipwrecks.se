// Debug logging utility
// Set DEBUG=true in environment or localStorage to enable debug logs

const isDebugEnabled = () => {
  // Check environment variable (Vite uses VITE_ prefix)
  if (import.meta.env.VITE_DEBUG === 'true') return true;

  // Check localStorage for runtime toggle
  try {
    return localStorage.getItem('DEBUG') === 'true';
  } catch {
    return false;
  }
};

const logger = {
  debug: (...args) => {
    if (isDebugEnabled()) {
      console.log('[DEBUG]', ...args);
    }
  },
  info: (...args) => {
    console.log('[INFO]', ...args);
  },
  warn: (...args) => {
    console.warn('[WARN]', ...args);
  },
  error: (...args) => {
    console.error('[ERROR]', ...args);
  }
};

export default logger;
