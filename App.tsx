import React, { useState, useEffect } from 'react';
import { extractDataFromImage } from './services/geminiService';
import { PlayerData, ProcessingStatus } from './types';
import UploadZone from './components/UploadZone';
import ResultsTable from './components/ResultsTable';
import { Download, RefreshCw, AlertCircle, Hash } from 'lucide-react';
import * as XLSX from 'xlsx';

const App: React.FC = () => {
  const [data, setData] = useState<PlayerData[]>([]);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warzone, setWarzone] = useState<string>('');

  // Global paste handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (isProcessing) return;
      // Only process paste if not focused on an input (like the warzone input)
      if (document.activeElement instanceof HTMLInputElement) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) files.push(file);
        }
      }

      if (files.length > 0) {
        processFiles(files);
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [isProcessing, warzone]); // Add warzone dependency to ensure we have the latest value

  const processFiles = async (files: File[]) => {
    if (!warzone.trim()) {
      setError("Please enter a Warzone number before uploading.");
      return;
    }

    if (files.length > 30) {
      setError("Maximum 30 images allowed at once.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    setData([]); // Clear previous data
    
    const newStatus: ProcessingStatus[] = files.map(f => ({
      fileName: f.name,
      status: 'pending'
    }));
    setProcessingStatus(newStatus);

    const allData: PlayerData[] = [];
    const currentWarzone = warzone.trim();

    // Process sequentially to maintain some order and handle progress
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      setProcessingStatus(prev => prev.map((s, idx) => 
        idx === i ? { ...s, status: 'processing' } : s
      ));

      try {
        const base64 = await fileToBase64(file);
        // Remove the data URL prefix for the API
        const base64Data = base64.split(',')[1];
        
        const extracted = await extractDataFromImage(base64Data);
        
        // Merge extracted data with the manual warzone input
        const completeData: PlayerData[] = extracted.map(item => ({
          ...item,
          server: currentWarzone
        }));

        allData.push(...completeData);

        setProcessingStatus(prev => prev.map((s, idx) => 
          idx === i ? { ...s, status: 'completed' } : s
        ));
      } catch (err) {
        console.error(`Error processing ${file.name}:`, err);
        setProcessingStatus(prev => prev.map((s, idx) => 
          idx === i ? { ...s, status: 'error', error: 'Failed to extract' } : s
        ));
      }
    }

    // Sort by rank ascending initially
    allData.sort((a, b) => a.rank - b.rank);
    setData(allData);
    setIsProcessing(false);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const downloadXLSX = () => {
    if (data.length === 0) return;

    // Map data to the requested headers
    // Removed brackets from the 'Alliance' header and value
    const wsData = data.map(row => ({
      "Rank": row.rank,
      "Alliance": row.alliance ? row.alliance.replace(/[\[\]]/g, '') : '', 
      "Name": row.name,
      "#warzone": row.server,
      "Power": row.power
    }));

    const worksheet = XLSX.utils.json_to_sheet(wsData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Leaderboard");
    
    XLSX.writeFile(workbook, `last_war_warzone_${warzone}_leaderboard.xlsx`);
  };

  const handleReset = () => {
    setData([]);
    setProcessingStatus([]);
    setError(null);
    // We don't reset warzone as user might want to process another batch for same warzone
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Last War <span className="text-blue-600">Analytics</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Upload screenshots to extract leaderboard data.
          </p>
        </div>

        {/* Input & Action Area */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="p-8 space-y-6">
            
            {/* Warzone Input */}
            <div className="max-w-xs mx-auto">
              <label htmlFor="warzone" className="block text-sm font-medium text-slate-700 mb-2">
                Warzone Number
              </label>
              <div className="relative rounded-md shadow-sm">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Hash className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  name="warzone"
                  id="warzone"
                  value={warzone}
                  onChange={(e) => setWarzone(e.target.value)}
                  disabled={isProcessing}
                  className="block w-full rounded-md border-slate-300 pl-10 focus:border-blue-500 focus:ring-blue-500 py-3 text-lg sm:text-sm border p-2"
                  placeholder="e.g. 708"
                />
              </div>
              <p className="mt-1 text-xs text-slate-500 text-center">
                This number will be used for the #warzone column.
              </p>
            </div>

            <UploadZone 
              onFilesSelected={processFiles} 
              isProcessing={isProcessing} 
            />
            
            {/* Status Feedback */}
            {processingStatus.length > 0 && (
              <div className="mt-6 space-y-2">
                <div className="text-sm font-medium text-slate-700 mb-2">Processing Status:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {processingStatus.map((status, idx) => (
                    <div 
                      key={idx} 
                      className={`
                        text-xs px-3 py-2 rounded-lg flex items-center justify-between border
                        ${status.status === 'completed' ? 'bg-green-50 text-green-700 border-green-100' : 
                          status.status === 'error' ? 'bg-red-50 text-red-700 border-red-100' :
                          status.status === 'processing' ? 'bg-blue-50 text-blue-700 border-blue-100 animate-pulse' :
                          'bg-slate-50 text-slate-500 border-slate-100'}
                      `}
                    >
                      <span className="truncate max-w-[120px]">{status.fileName}</span>
                      <span className="uppercase font-bold text-[10px] ml-2 tracking-wide">{status.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 text-red-700 animate-pulse">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Results Area */}
        {data.length > 0 && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <h2 className="text-xl font-bold text-slate-900">
                Extracted Data 
                <span className="ml-2 text-sm font-normal text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                  {data.length} records
                </span>
              </h2>
              <div className="flex gap-3 w-full sm:w-auto">
                 <button
                  onClick={handleReset}
                  className="flex-1 sm:flex-none items-center justify-center inline-flex px-4 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 transition-colors"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Clear
                </button>
                <button
                  onClick={downloadXLSX}
                  className="flex-1 sm:flex-none items-center justify-center inline-flex px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Excel
                </button>
              </div>
            </div>
            
            <ResultsTable data={data} />
          </div>
        )}

      </div>
    </div>
  );
};

export default App;