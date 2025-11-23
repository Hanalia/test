import React from 'react';
import { GroundingMetadata } from '../types';

interface GroundingChipsProps {
  metadata?: GroundingMetadata;
}

export const GroundingChips: React.FC<GroundingChipsProps> = ({ metadata }) => {
  if (!metadata || !metadata.groundingChunks || metadata.groundingChunks.length === 0) {
    return null;
  }

  // Filter out chunks that are not maps or don't have a URI
  const mapSources = metadata.groundingChunks
    .map((chunk) => chunk.maps)
    .filter((mapSource) => mapSource && mapSource.uri && mapSource.title);

  if (mapSources.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <div className="w-full text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        Found on Google Maps
      </div>
      {mapSources.map((source, index) => (
        <a
          key={`${source?.title}-${index}`}
          href={source?.uri}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 bg-white border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 hover:bg-blue-50 transition-all duration-200 rounded-lg px-3 py-2 text-sm text-gray-700 max-w-full"
        >
          <div className="bg-red-500 rounded-full p-1 w-6 h-6 flex items-center justify-center flex-shrink-0">
             <i className="fas fa-map-marker-alt text-white text-xs"></i>
          </div>
          <span className="truncate font-medium">{source?.title || 'Unknown Place'}</span>
          <i className="fas fa-external-link-alt text-gray-400 text-xs ml-auto"></i>
        </a>
      ))}
    </div>
  );
};
