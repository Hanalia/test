import React, { useEffect, useRef } from 'react';
import { Place, UserLocation } from '../types';

// Declaration for Leaflet global
declare global {
  interface Window {
    L: any;
  }
}

interface MapViewProps {
  places: Place[];
  userLocation?: UserLocation;
}

export const MapView: React.FC<MapViewProps> = ({ places, userLocation }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (!mapRef.current || !window.L) return;

    // Initialize map if not already initialized
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = window.L.map(mapRef.current).setView(
        userLocation ? [userLocation.latitude, userLocation.longitude] : [37.7749, -122.4194],
        13
      );

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add User Location Marker
    if (userLocation) {
      const userIcon = window.L.divIcon({
        html: '<div class="bg-blue-500 w-4 h-4 rounded-full border-2 border-white shadow-md pulse"></div>',
        className: 'bg-transparent flex items-center justify-center',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });

      const userMarker = window.L.marker([userLocation.latitude, userLocation.longitude], { icon: userIcon })
        .addTo(map)
        .bindPopup("<b>You are here</b>");
      markersRef.current.push(userMarker);
    }

    // Add Place Markers
    const bounds = window.L.latLngBounds([]);
    if (userLocation) {
      bounds.extend([userLocation.latitude, userLocation.longitude]);
    }

    places.forEach((place) => {
      const placeIcon = window.L.divIcon({
        html: '<i class="fas fa-map-marker-alt text-red-600 text-3xl drop-shadow-md transform -translate-y-3"></i>',
        className: 'bg-transparent',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -35]
      });

      const marker = window.L.marker([place.latitude, place.longitude], { icon: placeIcon })
        .addTo(map)
        .bindPopup(`
          <div class="text-sm">
            <strong class="block text-base mb-1">${place.name}</strong>
            <p class="text-gray-600">${place.description}</p>
          </div>
        `);
        
      markersRef.current.push(marker);
      bounds.extend([place.latitude, place.longitude]);
    });

    // Fit bounds if there are markers
    if (places.length > 0 || userLocation) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
    
    // Invalidate size to handle container resizing/appearing
    setTimeout(() => {
        map.invalidateSize();
    }, 100);

  }, [places, userLocation]);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden shadow-inner border border-gray-200">
       <div ref={mapRef} className="w-full h-full z-0" style={{ minHeight: '300px' }} />
       {places.length === 0 && !userLocation && (
           <div className="absolute inset-0 flex items-center justify-center bg-gray-100/50 backdrop-blur-sm z-10">
               <p className="text-gray-500 font-medium bg-white px-4 py-2 rounded-lg shadow-sm">
                   No locations to display yet.
               </p>
           </div>
       )}
    </div>
  );
};