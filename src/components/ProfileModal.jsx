import React, { useState, useRef } from 'react';
import { X, Camera, User, Save, Loader2, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import { API_URL } from '../utils/config';

/**
 * Profile Modal Component
 * Allows users to view and edit their profile, including avatar upload
 */
export function ProfileModal({
  isOpen,
  onClose,
  user,
  authToken,
  onProfileUpdate,
  theme,
  t
}) {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl || null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);

  if (!isOpen || !user) return null;

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError(t.invalidFileType || 'Please select an image file');
      return;
    }

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      setError(t.fileTooLarge || 'Image must be smaller than 2MB');
      return;
    }

    setError('');
    setIsUploading(true);

    // Show preview immediately
    const reader = new FileReader();
    reader.onload = (e) => {
      setAvatarPreview(e.target.result);
    };
    reader.readAsDataURL(file);

    // Upload to server
    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const response = await fetch(`${API_URL}/api/profile/avatar`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to upload avatar');
      }

      setAvatarPreview(data.avatarUrl);
      setSuccess(t.avatarUpdated || 'Avatar updated successfully');

      // Notify parent of profile change
      if (onProfileUpdate) {
        onProfileUpdate({ ...user, avatarUrl: data.avatarUrl });
      }

    } catch (err) {
      setError(err.message);
      setAvatarPreview(user?.avatarUrl || null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (!user.avatarUrl && !avatarPreview) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/profile/avatar`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to delete avatar');
      }

      setAvatarPreview(null);
      setSuccess(t.avatarDeleted || 'Avatar deleted');

      if (onProfileUpdate) {
        onProfileUpdate({ ...user, avatarUrl: null });
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          displayName: displayName.trim(),
          bio: bio.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile');
      }

      setSuccess(t.profileUpdated || 'Profile updated successfully');

      if (onProfileUpdate) {
        onProfileUpdate({
          ...user,
          displayName: data.user.displayName,
          bio: data.user.bio
        });
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getAvatarDisplay = () => {
    if (avatarPreview) {
      // If it's a full URL (from FileReader), use as-is
      if (avatarPreview.startsWith('data:') || avatarPreview.startsWith('http')) {
        return avatarPreview;
      }
      // Otherwise, construct full URL from API
      return `${API_URL}${avatarPreview}`;
    }
    return null;
  };

  const avatarUrl = getAvatarDisplay();

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]"
      onClick={onClose}
    >
      <div
        className={`${theme.cardBg} ${theme.text} rounded-lg shadow-xl p-6 w-[28rem] max-w-[90vw] mx-4 max-h-[90vh] overflow-y-auto`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">{t.profile || 'Profile'}</h2>
          <button
            onClick={onClose}
            className={`p-1 rounded ${theme.buttonSecondary}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Avatar Section */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative group">
            <div
              onClick={handleAvatarClick}
              className={`w-24 h-24 rounded-full overflow-hidden cursor-pointer border-4 ${theme.border} bg-gray-200 dark:bg-gray-700 flex items-center justify-center`}
            >
              {isUploading ? (
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              ) : avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={t.avatar || 'Avatar'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-12 h-12 text-gray-400" />
              )}
            </div>
            <button
              onClick={handleAvatarClick}
              className="absolute bottom-0 right-0 p-2 bg-blue-500 rounded-full text-white hover:bg-blue-600 transition-colors"
              title={t.changeAvatar || 'Change avatar'}
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          {(avatarPreview || user?.avatarUrl) && (
            <button
              onClick={handleDeleteAvatar}
              disabled={isLoading}
              className="mt-2 text-sm text-red-500 hover:text-red-600 flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              {t.removeAvatar || 'Remove avatar'}
            </button>
          )}

          <p className={`text-xs ${theme.textSecondary} mt-2`}>
            {t.avatarHint || 'Click to upload (max 2MB, JPG/PNG/GIF/WebP)'}
          </p>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className={`block text-sm ${theme.textSecondary} mb-1`}>
              {t.email || 'Email'}
            </label>
            <input
              type="text"
              value={user.email}
              disabled
              className={`w-full px-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.textSecondary} opacity-60 cursor-not-allowed`}
            />
            <p className={`text-xs ${theme.textSecondary} mt-1`}>
              {t.emailCannotChange || 'Email cannot be changed'}
            </p>
          </div>

          <div>
            <label className={`block text-sm ${theme.textSecondary} mb-1`}>
              {t.displayName || 'Display Name'}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t.enterDisplayName || 'Enter your display name'}
              className={`w-full px-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
              disabled={isLoading}
            />
          </div>

          <div>
            <label className={`block text-sm ${theme.textSecondary} mb-1`}>
              {t.bio || 'Bio'}
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t.enterBio || 'Tell us about yourself...'}
              rows={3}
              maxLength={500}
              className={`w-full px-3 py-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text} resize-none`}
              disabled={isLoading}
            />
            <p className={`text-xs ${theme.textSecondary} text-right`}>
              {bio.length}/500
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-500 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 text-green-600 text-sm">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-2.5 rounded-lg ${theme.button} font-medium flex items-center justify-center gap-2 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.saving || 'Saving...'}
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {t.saveProfile || 'Save Profile'}
              </>
            )}
          </button>
        </form>

        {/* Account Info */}
        <div className={`mt-6 pt-4 border-t ${theme.border}`}>
          <p className={`text-xs ${theme.textSecondary}`}>
            {t.memberSince || 'Member since'}: {new Date(user.createdAt || Date.now()).toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
}

export default ProfileModal;
