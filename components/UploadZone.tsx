import React, { useCallback } from 'react';
import { Upload, FileImage, Loader2 } from 'lucide-react';

interface UploadZoneProps {
  onFilesSelected: (files: File[]) => void;
  isProcessing: boolean;
}

const UploadZone: React.FC<UploadZoneProps> = ({ onFilesSelected, isProcessing }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (isProcessing) return;
      
      const files = Array.from(e.dataTransfer.files).filter((file: File) =>
        file.type.startsWith('image/')
      );
      if (files.length > 0) {
        onFilesSelected(files);
      }
    },
    [onFilesSelected, isProcessing]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files).filter((file: File) =>
        file.type.startsWith('image/')
      );
      onFilesSelected(files);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={`
        relative group cursor-pointer
        border-2 border-dashed rounded-xl p-12
        transition-all duration-200 ease-in-out
        ${isProcessing 
          ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60' 
          : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 bg-white'
        }
      `}
    >
      <input
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileInput}
        disabled={isProcessing}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
      
      <div className="flex flex-col items-center justify-center text-center space-y-4">
        <div className={`
          p-4 rounded-full 
          ${isProcessing ? 'bg-slate-100' : 'bg-blue-100 group-hover:bg-blue-200 text-blue-600'}
          transition-colors duration-200
        `}>
          {isProcessing ? (
            <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
          ) : (
            <Upload className="w-8 h-8" />
          )}
        </div>
        
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            {isProcessing ? 'Processing Images...' : 'Upload Screenshots'}
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Drag & drop up to 30 images, paste from clipboard, or click to browse.
          </p>
        </div>

        {!isProcessing && (
          <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
            <FileImage className="w-4 h-4" />
            <span>Supports PNG, JPG, JPEG</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadZone;