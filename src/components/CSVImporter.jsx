import React, { useState } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle, X } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const CSVImporter = ({ onImportSuccess, currentTheme }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [serverFile, setServerFile] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      
      // Detect delimiter based on extension
      const delimiter = file.name.endsWith('.tsv') ? '\t' : ',';
      formData.append('delimiter', delimiter);

      const response = await fetch(`${API_URL}/api/import/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        // Parse error response for specific error message
        let errorMessage = 'Upload failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          // If JSON parsing fails, use status text
          errorMessage = `Upload failed: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      setResult(data);

      if (data.valid > 0 && onImportSuccess) {
        onImportSuccess(data.wrecks);
      }
    } catch (err) {
      setError(err.message || 'Failed to upload file');
    } finally {
      setLoading(false);
    }
  };

  const handleServerImport = async () => {
    if (!serverFile) {
      setError('Please enter a filename');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(`${API_URL}/api/import/server`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filename: serverFile,
          delimiter: serverFile.endsWith('.tsv') ? '\t' : ','
        }),
      });

      if (!response.ok) {
        // Parse error response for specific error message
        let errorMessage = 'Server import failed';
        try {
          const errorData = await response.json();
          if (errorData.error) {
            errorMessage = errorData.error;
            // If allowed files list is provided, show it
            if (errorData.allowedFiles) {
              errorMessage += `\n\nAllowed files: ${errorData.allowedFiles.join(', ')}`;
            }
          }
        } catch (e) {
          // If JSON parsing fails, use status text
          errorMessage = `Import failed: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      setResult(data);

      if (data.valid > 0 && onImportSuccess) {
        onImportSuccess(data.wrecks);
      }
    } catch (err) {
      setError(err.message || 'Failed to import from server');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    setError(null);
    setServerFile('');
  };

  return (
    <div className={`${currentTheme.cardBg} border ${currentTheme.border} rounded-lg p-6 max-w-2xl mx-auto`}>
      <div className="flex items-center justify-between mb-6">
        <h2 className={`text-xl font-bold ${currentTheme.text}`}>
          Import Shipwrecks
        </h2>
        <button
          onClick={handleClose}
          className={`p-2 rounded ${currentTheme.buttonSecondary}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Upload from file */}
      <div className="mb-6">
        <h3 className={`text-sm font-semibold ${currentTheme.text} mb-3`}>
          Upload CSV/TSV File
        </h3>
        <div className="flex items-center space-x-3">
          <label className={`flex-1 cursor-pointer`}>
            <div className={`border-2 border-dashed ${currentTheme.border} rounded-lg p-4 text-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors`}>
              {file ? (
                <div className="flex items-center justify-center space-x-2">
                  <FileText className={`w-5 h-5 ${currentTheme.text}`} />
                  <span className={`text-sm ${currentTheme.text}`}>{file.name}</span>
                </div>
              ) : (
                <div>
                  <Upload className={`w-8 h-8 mx-auto mb-2 ${currentTheme.textSecondary}`} />
                  <p className={`text-sm ${currentTheme.textSecondary}`}>
                    Click to select CSV or TSV file
                  </p>
                </div>
              )}
            </div>
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <button
            onClick={handleUpload}
            disabled={!file || loading}
            className={`px-4 py-2 rounded ${currentTheme.button} text-white disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </div>

      {/* Divider */}
      <div className="relative my-6">
        <div className={`absolute inset-0 flex items-center`}>
          <div className={`w-full border-t ${currentTheme.border}`}></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className={`px-2 ${currentTheme.cardBg} ${currentTheme.textSecondary}`}>
            OR
          </span>
        </div>
      </div>

      {/* Import from server */}
      <div className="mb-6">
        <h3 className={`text-sm font-semibold ${currentTheme.text} mb-3`}>
          Import from Server
        </h3>
        <div className="flex items-center space-x-3">
          <input
            type="text"
            value={serverFile}
            onChange={(e) => setServerFile(e.target.value)}
            placeholder="example-wrecks.csv"
            className={`flex-1 px-3 py-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text}`}
          />
          <button
            onClick={handleServerImport}
            disabled={!serverFile || loading}
            className={`px-4 py-2 rounded ${currentTheme.button} text-white disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading ? 'Importing...' : 'Import'}
          </button>
        </div>
        <p className={`text-xs ${currentTheme.textSecondary} mt-2`}>
          File must be in the server's data/ directory
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded flex items-start space-x-2">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-red-700 dark:text-red-400 whitespace-pre-wrap">{error}</div>
        </div>
      )}

      {/* Success result */}
      {result && (
        <div className={`border ${currentTheme.border} rounded-lg p-4`}>
          <div className="flex items-center space-x-2 mb-3">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <h4 className={`font-semibold ${currentTheme.text}`}>Import Complete</h4>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className={`text-center p-3 ${currentTheme.bg} rounded`}>
              <div className={`text-2xl font-bold ${currentTheme.text}`}>{result.total}</div>
              <div className={`text-xs ${currentTheme.textSecondary}`}>Total Rows</div>
            </div>
            <div className={`text-center p-3 ${currentTheme.bg} rounded`}>
              <div className="text-2xl font-bold text-green-600">{result.valid}</div>
              <div className={`text-xs ${currentTheme.textSecondary}`}>Valid</div>
            </div>
            <div className={`text-center p-3 ${currentTheme.bg} rounded`}>
              <div className="text-2xl font-bold text-red-600">{result.invalid}</div>
              <div className={`text-xs ${currentTheme.textSecondary}`}>Invalid</div>
            </div>
          </div>

          {result.errors && result.errors.length > 0 && (
            <div>
              <h5 className={`text-sm font-semibold ${currentTheme.text} mb-2`}>Errors:</h5>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {result.errors.map((err, idx) => (
                  <div key={idx} className={`text-xs ${currentTheme.textSecondary} p-2 ${currentTheme.bg} rounded`}>
                    Row {err.row}: {err.errors.join(', ')}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Required format info */}
      <div className={`mt-6 p-4 ${currentTheme.bg} rounded-lg`}>
        <h4 className={`text-sm font-semibold ${currentTheme.text} mb-2`}>
          Required CSV Format:
        </h4>
        <code className={`text-xs ${currentTheme.textSecondary} block`}>
          name,latitude,longitude,year,description,miscellaneous
        </code>
        <p className={`text-xs ${currentTheme.textSecondary} mt-2`}>
          All fields required except miscellaneous. Coordinates must be valid numbers.
        </p>
      </div>
    </div>
  );
};

export default CSVImporter;
