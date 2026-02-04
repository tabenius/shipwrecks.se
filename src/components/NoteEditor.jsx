import React, { useState } from 'react';
import MDEditor from '@uiw/react-md-editor';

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
        <MDEditor
          value={localNoteText}
          onChange={(value) => setLocalNoteText(value || '')}
          preview="edit"
          height={300}
          visibleDragbar={false}
          extraCommands={[]}
        />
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
