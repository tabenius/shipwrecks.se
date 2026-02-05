import React, { useState, lazy, Suspense } from 'react';

// Lazy load MDEditor (1MB+ chunk) - only loads when NoteEditor is actually rendered
const MDEditor = lazy(() => import('@uiw/react-md-editor'));

const EditorLoading = () => (
  <div className="h-[300px] flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded">
    <div className="animate-pulse text-gray-500">Loading editor...</div>
  </div>
);

/**
 * Markdown note editor component
 * @param {object} props
 * @param {string} props.initialValue - Initial note text
 * @param {function} props.onSave - Save callback (noteText) => void
 * @param {function} props.onCancel - Cancel callback
 * @param {string} props.colorMode - Color mode ('light' or 'dark')
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 */
export const NoteEditor = React.memo(({ initialValue, onSave, onCancel, colorMode, theme, t }) => {
  const [localNoteText, setLocalNoteText] = useState(initialValue);

  return (
    <div className="space-y-2">
      <div data-color-mode={colorMode}>
        <Suspense fallback={<EditorLoading />}>
          <MDEditor
            value={localNoteText}
            onChange={(value) => setLocalNoteText(value || '')}
            preview="edit"
            height={300}
            visibleDragbar={false}
            extraCommands={[]}
          />
        </Suspense>
      </div>
      <div className="flex space-x-2">
        <button
          onClick={() => onSave(localNoteText)}
          className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}
        >
          {t.save}
        </button>
        <button
          onClick={onCancel}
          className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}
        >
          {t.cancel}
        </button>
      </div>
    </div>
  );
});

NoteEditor.displayName = 'NoteEditor';

export default NoteEditor;
