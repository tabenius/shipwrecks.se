import React, { createContext, useContext, useState, useCallback } from 'react';

const WreckContext = createContext(null);

/**
 * Provider for wreck editing state
 * Reduces prop drilling for Sidebar and child components
 */
export function WreckProvider({ children }) {
  // Editing state
  const [editingField, setEditingField] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [editingNote, setEditingNote] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(true);
  const [copiedCoords, setCopiedCoords] = useState(false);

  // Form state for external images/docs
  const [newExternalImage, setNewExternalImage] = useState({ url: '', title: '', source: '' });
  const [newDocLink, setNewDocLink] = useState({ url: '', title: '', type: 'article' });

  // Editing helpers
  const startEditing = useCallback((field, value) => {
    setEditingField(field);
    setEditValues(prev => ({ ...prev, [field]: value ?? '' }));
  }, []);

  const cancelEditing = useCallback(() => {
    setEditingField(null);
  }, []);

  const copyCoordinates = useCallback((wreck) => {
    if (wreck) {
      const coords = `${wreck.latitude}, ${wreck.longitude}`;
      navigator.clipboard.writeText(coords);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 2000);
    }
  }, []);

  const resetExternalImageForm = useCallback(() => {
    setNewExternalImage({ url: '', title: '', source: '' });
  }, []);

  const resetDocLinkForm = useCallback(() => {
    setNewDocLink({ url: '', title: '', type: 'article' });
  }, []);

  const value = {
    // Editing state
    editingField, setEditingField,
    editValues, setEditValues,
    editingNote, setEditingNote,
    notesExpanded, setNotesExpanded,
    copiedCoords, setCopiedCoords,
    // Form state
    newExternalImage, setNewExternalImage,
    newDocLink, setNewDocLink,
    // Helpers
    startEditing,
    cancelEditing,
    copyCoordinates,
    resetExternalImageForm,
    resetDocLinkForm
  };

  return (
    <WreckContext.Provider value={value}>
      {children}
    </WreckContext.Provider>
  );
}

export function useWreck() {
  const context = useContext(WreckContext);
  if (!context) {
    throw new Error('useWreck must be used within a WreckProvider');
  }
  return context;
}

export default WreckContext;
