"use client";

import { useState, useEffect, useRef } from 'react';
import { GOOGLE_MAPS_CONFIG } from '../lib/maps-config';
import { LocationData } from '@/types/location';

interface LocationPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onLocationSelect: (location: LocationData) => void;
  onSaveAddress?: (address: string) => void;
  initialLocation?: LocationData;
}

export default function GoogleMapsLocationPicker({
  isOpen,
  onClose,
  onLocationSelect,
  onSaveAddress,
  initialLocation
}: LocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(initialLocation || null);
  const [isLoading, setIsLoading] = useState(false);

  // Load Google Maps script
  useEffect(() => {
    if (!isOpen) return;

    const loadGoogleMaps = () => {
      if (window.google && window.google.maps) {
        setIsLoaded(true);
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_CONFIG.apiKey}&libraries=places&callback=initMap`;
      script.async = true;
      script.defer = true;
      
      window.initMap = () => {
        setIsLoaded(true);
      };

      document.head.appendChild(script);

      return () => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
        delete window.initMap;
      };
    };

    const cleanup = loadGoogleMaps();
    return cleanup;
  }, [isOpen]);

  // Initialize map when Google Maps is loaded
  useEffect(() => {
    if (!isLoaded || !mapRef.current || !isOpen) return;

    const center = initialLocation || GOOGLE_MAPS_CONFIG.defaultCenter;
    
    const map = new google.maps.Map(mapRef.current, {
      center,
      zoom: 15,
      styles: GOOGLE_MAPS_CONFIG.mapStyles,
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: true,
      zoomControl: true,
    });

    const geocoder = new google.maps.Geocoder();
    let marker: google.maps.Marker | null = null;

    // Add initial marker if location is provided
    if (initialLocation) {
      marker = new google.maps.Marker({
        position: { lat: initialLocation.lat, lng: initialLocation.lng },
        map: map,
        title: 'Selected Location',
        draggable: true,
      });
    }

    // Add click listener for location selection
    map.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        const lat = event.latLng.lat();
        const lng = event.latLng.lng();
        
        setIsLoading(true);
        
        // Reverse geocode to get address
        geocoder.geocode(
          { location: { lat, lng } },
          (results, status) => {
              setIsLoading(false);
              if (status === 'OK' && results && results[0]) {
                const formatted_address = results[0].formatted_address;
                const location = { formatted_address, lat, lng };
                
                setSelectedLocation(location);
              
              // Update marker
              if (marker) {
                marker.setPosition({ lat, lng });
              } else {
                marker = new google.maps.Marker({
                  position: { lat, lng },
                  map: map,
                  title: 'Selected Location',
                  draggable: true,
                });
              }
            }
          }
        );
      }
    });

    // Add marker drag listener
    if (marker) {
      marker.addListener('dragend', () => {
        const position = marker!.getPosition();
        if (position) {
          const lat = position.lat();
          const lng = position.lng();
          
          setIsLoading(true);
          
          geocoder.geocode(
            { location: { lat, lng } },
            (results, status) => {
              setIsLoading(false);
              if (status === 'OK' && results && results[0]) {
                const formatted_address = results[0].formatted_address;
                const location = { formatted_address, lat, lng };
                setSelectedLocation(location);
              }
            }
          );
        }
      });
    }

    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          map.setCenter(userLocation);
        },
        (error) => {
          console.log('Geolocation error:', error);
        }
      );
    }
  }, [isLoaded, isOpen, initialLocation]);

  const handleConfirm = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation);
      onClose();
    }
  };

  const handleClear = () => {
    setSelectedLocation(null);
  };

    const handleSaveAddress = () => {
      if (selectedLocation && onSaveAddress) {
        onSaveAddress(selectedLocation.formatted_address);
      }
    };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl mx-4 bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Select Event Location</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close"
          >
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Map Container */}
        <div className="relative">
          <div ref={mapRef} className="w-full h-96" />
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80">
              <div className="flex items-center gap-2 text-gray-600">
                <div className="w-5 h-5 border-2 border-[#f09536] border-t-transparent rounded-full animate-spin"></div>
                <span>Getting address...</span>
              </div>
            </div>
          )}
        </div>

        {/* Selected Location Info */}
        {selectedLocation && (
          <div className="p-6 border-t border-gray-200">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Selected Location:</h3>
              <p className="text-gray-600 text-sm">{selectedLocation.formatted_address}</p>
              <p className="text-gray-500 text-xs mt-1">
                Coordinates: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
              </p>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="px-6 pb-4">
          <p className="text-sm text-gray-500">
            Click on the map to select the event location, or drag the marker to adjust the position.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 sticky bottom-0 bg-white">
          <button
            onClick={handleClear}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Clear Selection
          </button>
          <div className="flex gap-3">
            {selectedLocation && onSaveAddress && (
              <button
                onClick={handleSaveAddress}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Save Address
              </button>
            )}
            <button
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={!selectedLocation}
              className="px-6 py-2 bg-[#f09536] text-white rounded-lg hover:bg-[#d07820] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirm Location
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
