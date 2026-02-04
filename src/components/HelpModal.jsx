import React from 'react';
import { X } from 'lucide-react';

/**
 * Keyboard shortcuts help modal
 * @param {object} props
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {function} props.onClose - Close modal callback
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 */
export function HelpModal({ isOpen, onClose, theme, t }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]"
      onClick={onClose}
    >
      <div
        className={`${theme.cardBg} ${theme.text} rounded-lg shadow-xl p-6 max-w-md mx-4`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{t.keyboardShortcuts}</h2>
          <button onClick={onClose} className={`p-1 rounded ${theme.buttonSecondary}`}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3 text-sm">
          <div>
            <h3 className="font-semibold mb-1">{t.navigation}</h3>
            <div className={`grid grid-cols-2 gap-x-4 gap-y-1 ${theme.textSecondary}`}>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">h</kbd> {t.panLeft}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">l</kbd> {t.panRight}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">k</kbd> {t.panUp}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">j</kbd> {t.panDown}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">+</kbd> {t.zoomIn}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">-</kbd> {t.zoomOut}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">g</kbd> {t.goToGps}</span>
            </div>
          </div>
          <div>
            <h3 className="font-semibold mb-1">{t.mapLayers}</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">m</kbd> {t.toggleLayers}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">1</kbd> OpenStreetMap</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">2</kbd> Lantmäteriet</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">3</kbd> {t.navigation}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">4</kbd> Terrain</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">5</kbd> Satellite</span>
            </div>
          </div>
          <div>
            <h3 className="font-semibold mb-1">{t.general}</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">/</kbd> {t.searchKey}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">?</kbd> {t.thisHelp}</span>
              <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">Esc</kbd> {t.closeOverlay}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HelpModal;
