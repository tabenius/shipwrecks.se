import React, { useState, useEffect } from 'react';
import { GitBranch, Upload, Download, Save, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const GitIntegration = ({ wrecks, currentTheme }) => {
  const [status, setStatus] = useState(null);
  const [log, setLog] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [commitMessage, setCommitMessage] = useState('Update wrecks data');

  useEffect(() => {
    fetchStatus();
    fetchLog();
  }, []);

  const fetchStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/api/git/status`);
      if (response.ok) {
        const data = await response.json();
        setStatus(data);
      }
    } catch (error) {
      console.error('Failed to fetch git status:', error);
    }
  };

  const fetchLog = async () => {
    try {
      const response = await fetch(`${API_URL}/api/git/log?limit=5`);
      if (response.ok) {
        const data = await response.json();
        setLog(data.commits || []);
      }
    } catch (error) {
      console.error('Failed to fetch git log:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/api/wrecks/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wrecks,
          commitMessage
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setMessage('✅ Changes saved and committed to Git!');
        await fetchStatus();
        await fetchLog();
        setCommitMessage('Update wrecks data');
      } else {
        setMessage(`⚠️ ${data.message}`);
      }
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePush = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/api/git/push`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();
      
      if (data.success) {
        setMessage('✅ Pushed to remote repository!');
        await fetchStatus();
      } else {
        setMessage(`❌ Push failed: ${data.error}`);
      }
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePull = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(`${API_URL}/api/git/pull`, {
        method: 'POST',
      });

      const data = await response.json();
      
      if (data.success) {
        setMessage('✅ Pulled latest changes!');
        await fetchStatus();
        await fetchLog();
        // Reload page to get updated wrecks
        window.location.reload();
      } else {
        setMessage(`❌ Pull failed: ${data.error}`);
      }
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`${currentTheme.cardBg} border ${currentTheme.border} rounded-lg p-6`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <GitBranch className={`w-5 h-5 ${currentTheme.text}`} />
          <h2 className={`text-xl font-bold ${currentTheme.text}`}>
            Git Integration
          </h2>
        </div>
        <button
          onClick={() => { fetchStatus(); fetchLog(); }}
          className={`p-2 rounded ${currentTheme.buttonSecondary}`}
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Status */}
      {status && (
        <div className={`mb-6 p-4 ${currentTheme.bg} rounded-lg`}>
          <div className={`text-sm ${currentTheme.text} mb-2`}>
            <strong>Branch:</strong> {status.branch}
          </div>
          {status.modified && status.modified.length > 0 && (
            <div className={`text-sm ${currentTheme.textSecondary}`}>
              Modified files: {status.modified.join(', ')}
            </div>
          )}
          {status.ahead > 0 && (
            <div className="text-sm text-blue-600 dark:text-blue-400">
              ↑ {status.ahead} commit(s) ahead
            </div>
          )}
          {status.behind > 0 && (
            <div className="text-sm text-orange-600 dark:text-orange-400">
              ↓ {status.behind} commit(s) behind
            </div>
          )}
        </div>
      )}

      {/* Save and Commit */}
      <div className="mb-6">
        <label className={`block text-sm font-medium ${currentTheme.text} mb-2`}>
          Commit Message
        </label>
        <input
          type="text"
          value={commitMessage}
          onChange={(e) => setCommitMessage(e.target.value)}
          placeholder="Enter commit message..."
          className={`w-full px-3 py-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text}`}
        />
        <button
          onClick={handleSave}
          disabled={loading || !commitMessage}
          className={`mt-3 w-full py-2 px-4 rounded ${currentTheme.button} text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2`}
        >
          <Save className="w-4 h-4" />
          <span>{loading ? 'Saving...' : 'Save & Commit'}</span>
        </button>
      </div>

      {/* Push/Pull */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={handlePush}
          disabled={loading}
          className={`py-2 px-4 rounded ${currentTheme.buttonSecondary} disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2`}
        >
          <Upload className="w-4 h-4" />
          <span>Push</span>
        </button>
        <button
          onClick={handlePull}
          disabled={loading}
          className={`py-2 px-4 rounded ${currentTheme.buttonSecondary} disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2`}
        >
          <Download className="w-4 h-4" />
          <span>Pull</span>
        </button>
      </div>

      {/* Message */}
      {message && (
        <div className={`mb-6 p-3 rounded ${
          message.includes('✅') 
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400' 
            : message.includes('⚠️')
            ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-400'
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400'
        }`}>
          {message}
        </div>
      )}

      {/* Recent Commits */}
      <div>
        <h3 className={`text-sm font-semibold ${currentTheme.text} mb-3`}>
          Recent Commits
        </h3>
        <div className="space-y-2">
          {log.length === 0 ? (
            <p className={`text-sm ${currentTheme.textSecondary}`}>
              No commits yet
            </p>
          ) : (
            log.map((commit, idx) => (
              <div key={idx} className={`p-3 ${currentTheme.bg} rounded text-sm`}>
                <div className={`font-mono text-xs ${currentTheme.textSecondary} mb-1`}>
                  {commit.hash.substring(0, 7)}
                </div>
                <div className={`${currentTheme.text}`}>{commit.message}</div>
                <div className={`text-xs ${currentTheme.textSecondary} mt-1`}>
                  {commit.author} • {new Date(commit.date).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default GitIntegration;
