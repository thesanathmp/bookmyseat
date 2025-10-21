'use client';
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import the visual editor to avoid SSR issues
const VisualEditor = dynamic(() => import('../app/organiser/visual-editor/page'), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center p-8">Loading editor...</div>
});

interface AuditoriumEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: any;
  onSave: (auditoriumData: any) => void;
  title?: string;
}

export default function AuditoriumEditorModal({
  isOpen,
  onClose,
  initialData,
  onSave,
  title = "Customize Auditorium for This Event"
}: AuditoriumEditorModalProps) {
  const [auditoriumData, setAuditoriumData] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (isOpen && initialData) {
      setAuditoriumData(initialData);
      setHasChanges(false);
    }
  }, [isOpen, initialData]);

  const handleSave = async () => {
    if (!auditoriumData) return;
    
    setIsSaving(true);
    try {
      await onSave(auditoriumData);
      onClose();
    } catch (error) {
      console.error('Error saving auditorium:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAuditoriumChange = (auditoriumJson: string) => {
    try {
      const parsed = JSON.parse(auditoriumJson);
      setAuditoriumData(parsed);
      setHasChanges(true);
    } catch (error) {
      console.error('Error parsing auditorium JSON:', error);
    }
  };

  // Handle direct data changes from the VisualEditor
  const handleVisualEditorSubmit = async (payload: any) => {
    setAuditoriumData(payload);
    setHasChanges(true);
  };


  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose}></div>
      
      {/* Modal */}
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
            <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleSave}
                disabled={isSaving || !auditoriumData || !hasChanges}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Saving...' : hasChanges ? 'Save Changes' : 'No Changes'}
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>

          {/* Content with scrollbar */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> You're customizing a copy of this auditorium for this event only. 
                  Changes won't affect the original auditorium created by the owner.
                </p>
              </div>
              
              <VisualEditor
                initialData={auditoriumData}
                isEventMode={true}
                hideAuditoriumDropdown={true}
                onCustomAuditoriumChange={handleAuditoriumChange}
                submitLabel=""
                onSubmit={handleVisualEditorSubmit}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
