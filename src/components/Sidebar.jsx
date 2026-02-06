import React, { lazy, Suspense, useState, useMemo } from 'react';
import { Star, Printer, X, Edit2, Copy, ChevronUp, ChevronDown, Upload, Eye, Users, Lock } from 'lucide-react';
import { WeatherWidget } from './WeatherWidget';
import { TideWidget } from './TideWidget';
import { NoteEditor } from './NoteEditor';
import { ImageLightbox } from './ImageLightbox';
import { SidebarSkeleton } from './Skeleton';
import { calculateDistance, formatDistance } from '../utils/distance';
import { decodeHtmlEntities } from '../utils/htmlEntities';
import { useWreck } from '../contexts/WreckContext';

// Lazy load MDEditor
const MDEditor = lazy(() => import('@uiw/react-md-editor'));

/**
 * Sidebar component for displaying and editing wreck details
 */
export function Sidebar({
  theme,
  t,
  selectedWreck,
  wrecks,
  setWrecks,
  setSelectedWreck,
  setSidebarOpen,
  weatherData,
  weatherLoading,
  tideData,
  tideLoading,
  userLocation,
  showAddExternalImage,
  setShowAddExternalImage,
  showAddDocLink,
  setShowAddDocLink,
  // Functions
  toggleStarred,
  formatYear,
  formatDepth,
  getDiveCertification,
  saveNote,
  handleImageUpload,
  removeImage,
  addExternalImage,
  removeExternalImage,
  addDocumentationLink,
  removeDocLink,
  updateNoteVisibility,
  themeMode,
  loading
}) {
  // Get editing state from context
  const {
    editingField, setEditingField,
    editValues, setEditValues,
    editingNote, setEditingNote,
    notesExpanded, setNotesExpanded,
    copiedCoords,
    newExternalImage, setNewExternalImage,
    newDocLink, setNewDocLink,
    startEditing,
    cancelEditing,
    copyCoordinates
  } = useWreck();

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Combine all images for lightbox
  const allImages = useMemo(() => {
    if (!selectedWreck) return [];
    const images = [];
    // Add uploaded images
    if (selectedWreck.images) {
      selectedWreck.images.forEach(img => {
        images.push({ url: img.url, title: img.name, source: t.uploaded });
      });
    }
    // Add external images
    if (selectedWreck.external_images) {
      selectedWreck.external_images.forEach(img => {
        images.push({ url: img.url, title: img.title, source: img.source });
      });
    }
    return images;
  }, [selectedWreck, t.uploaded]);

  const openLightbox = (index) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const saveField = (field) => {
    if (selectedWreck) {
      let value = editValues[field];
      // Convert year to number if it's the year field and not empty
      if (field === 'year' && value !== '') {
        value = parseInt(value, 10) || null;
      }
      // Convert coordinates to numbers
      if (field === 'latitude' || field === 'longitude') {
        value = parseFloat(value) || 0;
      }
      const updatedWrecks = wrecks.map(wreck =>
        wreck.id === selectedWreck.id ? { ...wreck, [field]: value } : wreck
      );
      setWrecks(updatedWrecks);
      setSelectedWreck({ ...selectedWreck, [field]: value });
      setEditingField(null);
    }
  };

  return (
    <div className={`sidebar w-96 ${theme.cardBg} border-l ${theme.border} p-6 overflow-y-auto`}>
      <div className="flex justify-between items-center mb-4">
        <h2 className={`text-xl font-bold ${theme.text}`}>{t.wreckDetails}</h2>
        <div className="flex items-center space-x-2">
          {selectedWreck && (
            <>
              <button
                onClick={() => toggleStarred(selectedWreck.id)}
                className={`p-2 rounded-lg ${theme.buttonSecondary}`}
                title={selectedWreck.starred ? t.removeFromFavorites : t.addToFavorites}
              >
                <Star className={`w-4 h-4 ${selectedWreck.starred ? 'fill-yellow-400 text-yellow-400' : ''}`} />
              </button>
              <button
                onClick={() => window.print()}
                className={`p-2 rounded-lg ${theme.buttonSecondary}`}
                title={t.printWreckDetails}
              >
                <Printer className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            onClick={() => setSidebarOpen(false)}
            className={`p-2 rounded-lg ${theme.buttonSecondary}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Show skeleton when loading */}
      {loading && !selectedWreck && (
        <SidebarSkeleton theme={theme} />
      )}

      {selectedWreck && (
        <div className="space-y-4">
          {/* Name field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className={`${theme.textSecondary} text-xs`}>{t.name}</span>
              {editingField !== 'name' && (
                <button
                  onClick={() => startEditing('name', selectedWreck.name)}
                  className={`p-1 rounded ${theme.buttonSecondary}`}
                  title="Edit name"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'name' ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={editValues.name || ''}
                  onChange={(e) => setEditValues({ ...editValues, name: e.target.value })}
                  className={`w-full p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
                />
                <div className="flex space-x-2">
                  <button onClick={() => saveField('name')} className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}>{t.save}</button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <h3 className={`text-2xl font-bold ${theme.text}`}>{decodeHtmlEntities(selectedWreck.name) || t.unknown}</h3>
            )}
          </div>

          {/* Year range field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className={`${theme.textSecondary} text-xs`}>{t.yearRange}</span>
              {editingField !== 'yearRange' && (
                <button
                  onClick={() => {
                    setEditingField('yearRange');
                    setEditValues({
                      ...editValues,
                      yearStart: selectedWreck.yearStart || '',
                      yearEnd: selectedWreck.yearEnd || ''
                    });
                  }}
                  className={`p-1 rounded ${theme.buttonSecondary}`}
                  title="Edit year range"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'yearRange' ? (
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="number"
                    min="1000"
                    max="9999"
                    value={editValues.yearStart || ''}
                    onChange={(e) => setEditValues({ ...editValues, yearStart: e.target.value })}
                    placeholder="1588 (4 digits)"
                    className={`flex-1 p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
                  />
                  <span className={`${theme.text} self-center`}>–</span>
                  <input
                    type="number"
                    min="1000"
                    max="9999"
                    value={editValues.yearEnd || ''}
                    onChange={(e) => setEditValues({ ...editValues, yearEnd: e.target.value })}
                    placeholder="1628 (4 digits)"
                    className={`flex-1 p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      if (selectedWreck) {
                        // Validate years are 4 digits
                        let yearStart = null;
                        let yearEnd = null;

                        if (editValues.yearStart) {
                          const yearStartStr = String(editValues.yearStart);
                          if (/^\d{4}$/.test(yearStartStr)) {
                            yearStart = parseInt(editValues.yearStart);
                          } else {
                            alert('Year start must be exactly 4 digits (e.g., 1588)');
                            return;
                          }
                        }

                        if (editValues.yearEnd) {
                          const yearEndStr = String(editValues.yearEnd);
                          if (/^\d{4}$/.test(yearEndStr)) {
                            yearEnd = parseInt(editValues.yearEnd);
                          } else {
                            alert('Year end must be exactly 4 digits (e.g., 1628)');
                            return;
                          }
                        }

                        // If only yearStart provided, set yearEnd to same
                        if (yearStart && !yearEnd) {
                          yearEnd = yearStart;
                        }

                        const updatedWrecks = wrecks.map(wreck =>
                          wreck.id === selectedWreck.id ? { ...wreck, yearStart, yearEnd } : wreck
                        );
                        setWrecks(updatedWrecks);
                        setSelectedWreck({ ...selectedWreck, yearStart, yearEnd });
                        setEditingField(null);
                      }
                    }}
                    className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}
                  >
                    {t.save}
                  </button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${theme.text}`}>{formatYear(selectedWreck.yearStart, selectedWreck.yearEnd)}</p>
            )}
          </div>

          {/* Depth field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className={`${theme.textSecondary} text-xs`}>{t.depth}</span>
              {editingField !== 'depth' && (
                <button
                  onClick={() => startEditing('depth', selectedWreck.depth)}
                  className={`p-1 rounded ${theme.buttonSecondary}`}
                  title="Edit depth"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'depth' ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    value={editValues.depth || ''}
                    onChange={(e) => setEditValues({ ...editValues, depth: e.target.value })}
                    placeholder="Depth in meters"
                    className={`flex-1 p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
                  />
                  <span className={`${theme.textSecondary}`}>{t.depthMeters}</span>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      if (selectedWreck) {
                        const depth = editValues.depth ? parseFloat(editValues.depth) : null;
                        const updatedWrecks = wrecks.map(wreck =>
                          wreck.id === selectedWreck.id ? { ...wreck, depth } : wreck
                        );
                        setWrecks(updatedWrecks);
                        setSelectedWreck({ ...selectedWreck, depth });
                        setEditingField(null);
                      }
                    }}
                    className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}
                  >
                    {t.save}
                  </button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <div>
                <p className={`${theme.text}`}>{formatDepth(selectedWreck.depth)}</p>
                {getDiveCertification(selectedWreck.depth) && (
                  <div className="mt-3">
                    <span className={`${theme.textSecondary} text-xs block mb-1.5`}>{t.certificationRequired}</span>
                    <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${getDiveCertification(selectedWreck.depth).bgColor} ${getDiveCertification(selectedWreck.depth).textColor}`}>
                      <span className="mr-2">{getDiveCertification(selectedWreck.depth).icon}</span>
                      {getDiveCertification(selectedWreck.depth).level}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Coordinates field */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className={`${theme.textSecondary} text-xs`}>{t.coordinates}</span>
              <div className="flex items-center space-x-1">
                {editingField !== 'coordinates' && (
                  <button
                    onClick={() => {
                      setEditingField('coordinates');
                      setEditValues({
                        ...editValues,
                        latitude: selectedWreck.latitude,
                        longitude: selectedWreck.longitude
                      });
                    }}
                    className={`p-1 rounded ${theme.buttonSecondary}`}
                    title="Edit coordinates"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={() => copyCoordinates(selectedWreck)}
                  className={`flex items-center space-x-1 px-2 py-1 rounded text-xs ${theme.buttonSecondary}`}
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedCoords ? t.copied : t.copy}</span>
                </button>
              </div>
            </div>
            {editingField === 'coordinates' ? (
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="number"
                    step="any"
                    value={editValues.latitude || ''}
                    onChange={(e) => setEditValues({ ...editValues, latitude: e.target.value })}
                    placeholder="Latitude"
                    className={`flex-1 p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
                  />
                  <input
                    type="number"
                    step="any"
                    value={editValues.longitude || ''}
                    onChange={(e) => setEditValues({ ...editValues, longitude: e.target.value })}
                    placeholder="Longitude"
                    className={`flex-1 p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      if (selectedWreck) {
                        const lat = parseFloat(editValues.latitude) || 0;
                        const lng = parseFloat(editValues.longitude) || 0;
                        const updatedWrecks = wrecks.map(wreck =>
                          wreck.id === selectedWreck.id ? { ...wreck, latitude: lat, longitude: lng } : wreck
                        );
                        setWrecks(updatedWrecks);
                        setSelectedWreck({ ...selectedWreck, latitude: lat, longitude: lng });
                        setEditingField(null);
                      }
                    }}
                    className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}
                  >
                    {t.save}
                  </button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${theme.text} text-sm font-mono`}>
                {selectedWreck.latitude}, {selectedWreck.longitude}
              </p>
            )}
          </div>

          {/* Weather Information */}
          <WeatherWidget
            weatherData={weatherData}
            isLoading={weatherLoading}
            theme={theme}
            t={t}
          />

          {/* Tide Information */}
          <TideWidget
            tideData={tideData}
            isLoading={tideLoading}
            theme={theme}
            t={t}
          />

          {userLocation && (
            <div>
              <h4 className={`font-semibold ${theme.text} mb-2`}>{t.distanceFromYou}</h4>
              <p className={`${theme.textSecondary} text-sm`}>
                {formatDistance(
                  calculateDistance(
                    userLocation.latitude,
                    userLocation.longitude,
                    selectedWreck.latitude,
                    selectedWreck.longitude
                  )
                )}
              </p>
            </div>
          )}

          {/* Description field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <h4 className={`font-semibold ${theme.text}`}>{t.description}</h4>
              {editingField !== 'description' && (
                <button
                  onClick={() => startEditing('description', selectedWreck.description)}
                  className={`p-1 rounded ${theme.buttonSecondary}`}
                  title="Edit description"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'description' ? (
              <div className="space-y-2">
                <textarea
                  value={editValues.description || ''}
                  onChange={(e) => setEditValues({ ...editValues, description: e.target.value })}
                  className={`w-full h-24 p-2 border ${theme.border} rounded-lg resize-none ${theme.cardBg} ${theme.text}`}
                />
                <div className="flex space-x-2">
                  <button onClick={() => saveField('description')} className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}>{t.save}</button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${theme.textSecondary} text-sm`}>{decodeHtmlEntities(selectedWreck.description) || t.unknown}</p>
            )}
          </div>

          {/* Additional Info field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <h4 className={`font-semibold ${theme.text}`}>{t.additionalInfo}</h4>
              {editingField !== 'miscellaneous' && (
                <button
                  onClick={() => startEditing('miscellaneous', selectedWreck.miscellaneous)}
                  className={`p-1 rounded ${theme.buttonSecondary}`}
                  title="Edit additional info"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'miscellaneous' ? (
              <div className="space-y-2">
                <textarea
                  value={editValues.miscellaneous || ''}
                  onChange={(e) => setEditValues({ ...editValues, miscellaneous: e.target.value })}
                  className={`w-full h-24 p-2 border ${theme.border} rounded-lg resize-none ${theme.cardBg} ${theme.text}`}
                />
                <div className="flex space-x-2">
                  <button onClick={() => saveField('miscellaneous')} className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}>{t.save}</button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${theme.textSecondary} text-sm`}>{decodeHtmlEntities(selectedWreck.miscellaneous) || t.unknown}</p>
            )}
          </div>

          {/* Notes section */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <button
                onClick={() => setNotesExpanded(!notesExpanded)}
                className={`flex items-center space-x-2 ${theme.text} hover:opacity-80`}
              >
                <h4 className="font-semibold">{t.myNotes}</h4>
                {notesExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {!editingNote && notesExpanded && (
                <button
                  onClick={() => setEditingNote(true)}
                  className={`flex items-center space-x-1 px-2 py-1 rounded text-xs ${theme.buttonSecondary}`}
                >
                  <Edit2 className="w-3 h-3" />
                  <span>{t.edit}</span>
                </button>
              )}
            </div>

            {notesExpanded && (
              <>
                {editingNote ? (
                  <NoteEditor
                    initialValue={selectedWreck.userNote || ''}
                    onSave={saveNote}
                    onCancel={() => setEditingNote(false)}
                    colorMode={themeMode === 'dark' || themeMode === 'solarizedDark' || themeMode === 'solarizedGruvbox' ? 'dark' : 'light'}
                    theme={theme}
                    t={t}
                  />
                ) : (
                  <div className={`${theme.textSecondary} text-sm min-h-[2rem] p-2 border ${theme.border} rounded-lg`}>
                    {selectedWreck.userNote ? (
                      <Suspense fallback={<div className="animate-pulse">Loading...</div>}>
                        <div data-color-mode={themeMode === 'dark' || themeMode === 'solarizedDark' || themeMode === 'solarizedGruvbox' ? 'dark' : 'light'}>
                          <MDEditor.Markdown source={selectedWreck.userNote} />
                        </div>
                      </Suspense>
                    ) : (
                      t.noNotes
                    )}
                  </div>
                )}
              </>
            )}

            {/* Note visibility selector */}
            <div className="flex items-center justify-between mt-2">
              <span className={`text-xs ${theme.textSecondary}`}>{t.noteVisibility}</span>
              <div className="flex space-x-1">
                <button
                  onClick={() => updateNoteVisibility(selectedWreck.id, 'public')}
                  className={`p-1.5 rounded ${selectedWreck.noteVisibility === 'public' ? theme.button : theme.buttonSecondary}`}
                  title={t.public}
                >
                  <Eye className="w-3 h-3" />
                </button>
                <button
                  onClick={() => updateNoteVisibility(selectedWreck.id, 'group')}
                  className={`p-1.5 rounded ${selectedWreck.noteVisibility === 'group' ? theme.button : theme.buttonSecondary}`}
                  title={t.group}
                >
                  <Users className="w-3 h-3" />
                </button>
                <button
                  onClick={() => updateNoteVisibility(selectedWreck.id, 'private')}
                  className={`p-1.5 rounded ${selectedWreck.noteVisibility === 'private' ? theme.button : theme.buttonSecondary}`}
                  title={t.private}
                >
                  <Lock className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Images section */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className={`font-semibold ${theme.text}`}>{t.images}</h4>
              <label className={`flex items-center space-x-1 px-2 py-1 rounded text-xs cursor-pointer ${theme.buttonSecondary}`}>
                <Upload className="w-3 h-3" />
                <span>{t.upload}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {selectedWreck.images && selectedWreck.images.map((image, index) => (
                <div key={image.id} className="relative group">
                  <img
                    src={image.url}
                    alt={image.name}
                    className="w-full h-20 object-cover rounded-lg border border-gray-300 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => openLightbox(index)}
                  />
                  <button
                    onClick={(e) => { e.stopPropagation(); removeImage(image.id); }}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* External Images */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className={`font-semibold ${theme.text}`}>{t.externalImages}</h4>
              <button
                onClick={() => setShowAddExternalImage(!showAddExternalImage)}
                className={`px-2 py-1 rounded text-xs ${theme.buttonSecondary}`}
              >
                {t.addExternalImage}
              </button>
            </div>

            {showAddExternalImage && (
              <div className={`mb-3 p-3 border ${theme.border} rounded-lg space-y-2`}>
                <input
                  type="text"
                  placeholder={t.imageUrl}
                  value={newExternalImage.url}
                  onChange={(e) => setNewExternalImage({ ...newExternalImage, url: e.target.value })}
                  className={`w-full p-2 border ${theme.border} rounded ${theme.cardBg} ${theme.text} text-sm`}
                />
                <input
                  type="text"
                  placeholder={t.imageTitle}
                  value={newExternalImage.title}
                  onChange={(e) => setNewExternalImage({ ...newExternalImage, title: e.target.value })}
                  className={`w-full p-2 border ${theme.border} rounded ${theme.cardBg} ${theme.text} text-sm`}
                />
                <input
                  type="text"
                  placeholder={t.imageSource}
                  value={newExternalImage.source}
                  onChange={(e) => setNewExternalImage({ ...newExternalImage, source: e.target.value })}
                  className={`w-full p-2 border ${theme.border} rounded ${theme.cardBg} ${theme.text} text-sm`}
                />
                <div className="flex space-x-2">
                  <button
                    onClick={addExternalImage}
                    className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}
                  >
                    {t.add}
                  </button>
                  <button
                    onClick={() => setShowAddExternalImage(false)}
                    className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}
                  >
                    {t.cancel}
                  </button>
                </div>
              </div>
            )}

            {selectedWreck.external_images && selectedWreck.external_images.length > 0 && (
              <div className="space-y-2">
                {selectedWreck.external_images.map((img, index) => {
                  const uploadedCount = selectedWreck.images?.length || 0;
                  return (
                    <div key={index} className={`p-2 border ${theme.border} rounded group relative`}>
                      {img.url && (
                        <img
                          src={img.url}
                          alt={img.title || 'External image'}
                          className="w-full h-32 object-cover rounded mb-2 cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => openLightbox(uploadedCount + index)}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      )}
                      <p className={`text-sm font-medium ${theme.text}`}>{img.title}</p>
                      {img.source && (
                        <p className={`text-xs ${theme.textSecondary}`}>Source: {img.source}</p>
                      )}
                      <button
                        onClick={() => removeExternalImage(index)}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Documentation Links */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className={`font-semibold ${theme.text}`}>{t.documentation}</h4>
              <button
                onClick={() => setShowAddDocLink(!showAddDocLink)}
                className={`px-2 py-1 rounded text-xs ${theme.buttonSecondary}`}
              >
                {t.addDocLink}
              </button>
            </div>

            {showAddDocLink && (
              <div className={`mb-3 p-3 border ${theme.border} rounded-lg space-y-2`}>
                <input
                  type="text"
                  placeholder={t.linkUrl}
                  value={newDocLink.url}
                  onChange={(e) => setNewDocLink({ ...newDocLink, url: e.target.value })}
                  className={`w-full p-2 border ${theme.border} rounded ${theme.cardBg} ${theme.text} text-sm`}
                />
                <input
                  type="text"
                  placeholder={t.linkTitle}
                  value={newDocLink.title}
                  onChange={(e) => setNewDocLink({ ...newDocLink, title: e.target.value })}
                  className={`w-full p-2 border ${theme.border} rounded ${theme.cardBg} ${theme.text} text-sm`}
                />
                <select
                  value={newDocLink.type}
                  onChange={(e) => setNewDocLink({ ...newDocLink, type: e.target.value })}
                  className={`w-full p-2 border ${theme.border} rounded ${theme.cardBg} ${theme.text} text-sm`}
                >
                  <option value="article">{t.article}</option>
                  <option value="video">{t.video}</option>
                  <option value="website">{t.website}</option>
                </select>
                <div className="flex space-x-2">
                  <button
                    onClick={addDocumentationLink}
                    className={`px-3 py-1 rounded text-sm text-white ${theme.button}`}
                  >
                    {t.add}
                  </button>
                  <button
                    onClick={() => setShowAddDocLink(false)}
                    className={`px-3 py-1 rounded text-sm ${theme.buttonSecondary}`}
                  >
                    {t.cancel}
                  </button>
                </div>
              </div>
            )}

            {selectedWreck.documentation_links && selectedWreck.documentation_links.length > 0 && (
              <div className="space-y-2">
                {selectedWreck.documentation_links.map((link, index) => (
                  <div key={index} className={`p-2 border ${theme.border} rounded group relative`}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`text-sm font-medium ${theme.text} hover:underline`}
                    >
                      {link.title || link.url}
                    </a>
                    <p className={`text-xs ${theme.textSecondary} mt-1`}>
                      {link.type}
                    </p>
                    <button
                      onClick={() => removeDocLink(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      <ImageLightbox
        images={allImages}
        initialIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        t={t}
      />
    </div>
  );
}

export default Sidebar;
