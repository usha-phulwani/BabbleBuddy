import React from 'react';
import { AlertTriangle, RefreshCw, FileText } from 'lucide-react';

interface ErrorBannerProps {
  error: string;
  onRetry: () => void;
  onLoadFallback?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  error,
  onRetry,
  onLoadFallback,
}) => {
  return (
    <div
      id="vocab-error-banner"
      role="alert"
      className="w-full bg-[#e63946] text-white p-5 rounded-[28px] shadow-[0_8px_30px_rgba(230,57,70,0.15)] border-2 border-white/20 my-4"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/20 rounded-2xl text-[#f4d35e]">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">
              Error loading vocab.json. Please check your file format!
            </h2>
            <p className="text-white/90 text-xs sm:text-sm mt-0.5 font-medium">
              {error || 'Could not fetch or parse external vocab.json from directory.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            id="retry-vocab-fetch-btn"
            onClick={onRetry}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-white text-[#e63946] hover:bg-[#fff5f5] font-extrabold px-5 py-2.5 rounded-full shadow transition active:scale-95 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Retry Fetch
          </button>
          {onLoadFallback && (
            <button
              id="load-default-vocab-btn"
              onClick={onLoadFallback}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-black/20 hover:bg-black/30 text-white font-extrabold px-5 py-2.5 rounded-full shadow transition active:scale-95 text-sm"
            >
              <FileText className="w-4 h-4" />
              Load Backup
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
