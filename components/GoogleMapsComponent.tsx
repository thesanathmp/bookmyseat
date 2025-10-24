"use client";

import { useEffect, useRef, useState, useCallback } from 'react';
import { GOOGLE_MAPS_CONFIG, SavedLocation } from '../lib/maps-config';

// Google Maps type declarations
declare global {
  interface Window {
    google: typeof google;
    initMap: () => void;
  }
}

// Basic Google Maps types
declare namespace google {
  namespace maps {
    class Map {
      constructor(mapDiv: HTMLElement, opts?: MapOptions);
      setCenter(latLng: LatLng | LatLngLiteral): void;
      setZoom(zoom: number): void;
      addListener(eventName: string, handler: Function): void;
    }

    class Marker {
      constructor(opts?: MarkerOptions);
      setPosition(latLng: LatLng | LatLngLiteral): void;
    }

    class DirectionsService {
      route(request: DirectionsRequest, callback: (result: DirectionsResult, status: DirectionsStatus) => void): void;
    }

    class DirectionsRenderer {
      constructor(opts?: DirectionsRendererOptions);
      setMap(map: Map | null): void;
      setDirections(directions: DirectionsResult): void;
    }

    class Geocoder {
      geocode(request: GeocoderRequest, callback: (results: GeocoderResult[], status: GeocoderStatus) => void): void;
    }

    interface MapOptions {
      center?: LatLng | LatLngLiteral;
      zoom?: number;
      styles?: MapTypeStyle[];
      mapTypeControl?: boolean;
      streetViewControl?: boolean;
      fullscreenControl?: boolean;
      zoomControl?: boolean;
    }

    interface MarkerOptions {
      position?: LatLng | LatLngLiteral;
      map?: Map;
      title?: string;
      draggable?: boolean;
    }

    interface DirectionsRendererOptions {
      draggable?: boolean;
      suppressMarkers?: boolean;
    }

    interface LatLng {
      lat(): number;
      lng(): number;
    }

    interface LatLngLiteral {
      lat: number;
      lng: number;
    }

    interface MapMouseEvent {
      latLng?: LatLng;
    }

    interface GeocoderRequest {
      location?: LatLng | LatLngLiteral;
    }

    interface GeocoderResult {
      formatted_address: string;
    }

    type GeocoderStatus = 'OK' | 'ZERO_RESULTS' | 'OVER_QUERY_LIMIT' | 'REQUEST_DENIED' | 'INVALID_REQUEST' | 'UNKNOWN_ERROR';

    interface DirectionsRequest {
      origin: LatLng | LatLngLiteral;
      destination: LatLng | LatLngLiteral;
      travelMode: TravelMode;
    }

    interface DirectionsResult {
      routes: DirectionsRoute[];
    }

    interface DirectionsRoute {
      // Add properties as needed
    }

    type DirectionsStatus = 'OK' | 'NOT_FOUND' | 'ZERO_RESULTS' | 'MAX_WAYPOINTS_EXCEEDED' | 'INVALID_REQUEST' | 'OVER_QUERY_LIMIT' | 'REQUEST_DENIED' | 'UNKNOWN_ERROR';

    enum TravelMode {
      DRIVING = 'DRIVING',
      WALKING = 'WALKING',
      TRANSIT = 'TRANSIT',
      BICYCLING = 'BICYCLING'
    }

    interface MapTypeStyle {
      featureType?: string;
      elementType?: string;
      stylers?: any[];
    }
  }
}

interface GoogleMapsComponentProps {
  onLocationSelect?: (location: { lat: number; lng: number; address: string }) => void;
  initialLocation?: { lat: number; lng: number };
  height?: string;
  showDirections?: boolean;
  showLocationSaving?: boolean;
}

export default function GoogleMapsComponent({
  onLocationSelect,
  initialLocation,
  height = "400px",
  showDirections = true,
  showLocationSaving = true
}: GoogleMapsComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<google.maps.Map | null>(null);
  const markerInstance = useRef<google.maps.Marker | null>(null);
  const directionsService = useRef<google.maps.DirectionsService | null>(null);
  const directionsRenderer = useRef<google.maps.DirectionsRenderer | null>(null);
  const geocoder = useRef<google.maps.Geocoder | null>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [directionsMode, setDirectionsMode] = useState<'driving' | 'walking' | 'transit' | 'bicycling'>('driving');
  const [isGettingDirections, setIsGettingDirections] = useState(false);
  const [locationName, setLocationName] = useState('');

  // Load Google Maps script
  useEffect(() => {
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

    loadGoogleMaps();
  }, []);

  // Initialize map when Google Maps is loaded
  useEffect(() => {
    if (!isLoaded || !mapRef.current) return;

    const center = initialLocation || GOOGLE_MAPS_CONFIG.defaultCenter;
    
    mapInstance.current = new google.maps.Map(mapRef.current, {
      center,
      zoom: GOOGLE_MAPS_CONFIG.defaultZoom,
      styles: GOOGLE_MAPS_CONFIG.mapStyles,
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: true,
      zoomControl: true,
    });

    directionsService.current = new google.maps.DirectionsService();
    directionsRenderer.current = new google.maps.DirectionsRenderer({
      draggable: true,
      suppressMarkers: false,
    });
    directionsRenderer.current.setMap(mapInstance.current);

    geocoder.current = new google.maps.Geocoder();

    // Add click listener for location selection
    mapInstance.current.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        const lat = event.latLng.lat();
        const lng = event.latLng.lng();
        
        // Reverse geocode to get address
        geocoder.current?.geocode(
          { location: { lat, lng } },
          (results, status) => {
            if (status === 'OK' && results && results[0]) {
              const address = results[0].formatted_address;
              const location = { lat, lng, address };
              
              setSelectedLocation(location);
              onLocationSelect?.(location);
              
              // Update marker
              if (markerInstance.current) {
                markerInstance.current.setPosition({ lat, lng });
              } else {
                markerInstance.current = new google.maps.Marker({
                  position: { lat, lng },
                  map: mapInstance.current,
                  title: 'Selected Location',
                  draggable: true,
                });
              }
            }
          }
        );
      }
    });

    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setCurrentLocation(userLocation);
          
          // Center map on user location if no initial location provided
          if (!initialLocation) {
            mapInstance.current?.setCenter(userLocation);
            mapInstance.current?.setZoom(15);
          }
        },
        (error) => {
          console.warn('Error getting user location:', error);
        }
      );
    }

    // Load saved locations
    loadSavedLocations();
  }, [isLoaded, initialLocation, onLocationSelect]);

  // Load saved locations from localStorage
  const loadSavedLocations = useCallback(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('savedLocations');
      if (saved) {
        try {
          setSavedLocations(JSON.parse(saved));
        } catch (error) {
          console.error('Error loading saved locations:', error);
        }
      }
    }
  }, []);

  // Save location to localStorage
  const saveLocation = useCallback(() => {
    if (!selectedLocation || !locationName.trim()) return;

    const newLocation: SavedLocation = {
      id: Date.now().toString(),
      name: locationName.trim(),
      address: selectedLocation.address,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      createdAt: new Date().toISOString(),
    };

    const updatedLocations = [...savedLocations, newLocation];
    setSavedLocations(updatedLocations);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('savedLocations', JSON.stringify(updatedLocations));
    }

    setLocationName('');
    alert('Location saved successfully!');
  }, [selectedLocation, locationName, savedLocations]);

  // Get directions to selected location
  const getDirections = useCallback(() => {
    if (!selectedLocation || !currentLocation || !directionsService.current || !directionsRenderer.current) {
      alert('Please select a location and ensure your current location is available');
      return;
    }

    setIsGettingDirections(true);

    const request: google.maps.DirectionsRequest = {
      origin: currentLocation,
      destination: { lat: selectedLocation.lat, lng: selectedLocation.lng },
      travelMode: directionsMode === 'driving' ? google.maps.TravelMode.DRIVING :
                  directionsMode === 'walking' ? google.maps.TravelMode.WALKING :
                  directionsMode === 'transit' ? google.maps.TravelMode.TRANSIT :
                  google.maps.TravelMode.BICYCLING,
    };

    directionsService.current.route(request, (result, status) => {
      setIsGettingDirections(false);
      
      if (status === 'OK' && result) {
        directionsRenderer.current?.setDirections(result);
      } else {
        alert('Directions request failed: ' + status);
      }
    });
  }, [selectedLocation, currentLocation, directionsMode]);

  // Clear directions
  const clearDirections = useCallback(() => {
    directionsRenderer.current?.setDirections({ routes: [] });
  }, []);

  // Center map on saved location
  const centerOnSavedLocation = useCallback((location: SavedLocation) => {
    if (mapInstance.current) {
      const position = { lat: location.lat, lng: location.lng };
      mapInstance.current.setCenter(position);
      mapInstance.current.setZoom(15);
      
      // Update selected location
      setSelectedLocation({
        lat: location.lat,
        lng: location.lng,
        address: location.address,
      });
      
      // Update marker
      if (markerInstance.current) {
        markerInstance.current.setPosition(position);
      } else {
        markerInstance.current = new google.maps.Marker({
          position,
          map: mapInstance.current,
          title: location.name,
          draggable: true,
        });
      }
    }
  }, []);

  // Delete saved location
  const deleteSavedLocation = useCallback((locationId: string) => {
    const updatedLocations = savedLocations.filter(loc => loc.id !== locationId);
    setSavedLocations(updatedLocations);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('savedLocations', JSON.stringify(updatedLocations));
    }
  }, [savedLocations]);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536] mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Google Maps...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Map Container */}
      <div 
        ref={mapRef} 
        className="w-full rounded-lg shadow-lg border border-gray-200"
        style={{ height }}
      />

      {/* Controls */}
      <div className="mt-4 space-y-4">
        {/* Selected Location Info */}
        {selectedLocation && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">Selected Location</h3>
            <p className="text-sm text-blue-700 mb-2">
              <strong>Address:</strong> {selectedLocation.address}
            </p>
            <p className="text-sm text-blue-700">
              <strong>Coordinates:</strong> {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
            </p>
          </div>
        )}

        {/* Directions Controls */}
        {showDirections && currentLocation && selectedLocation && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Get Directions</h3>
            <div className="flex flex-wrap gap-2 mb-3">
              <select
                value={directionsMode}
                onChange={(e) => setDirectionsMode(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
              >
                <option value="driving">Driving</option>
                <option value="walking">Walking</option>
                <option value="transit">Transit</option>
                <option value="bicycling">Bicycling</option>
              </select>
              <button
                onClick={getDirections}
                disabled={isGettingDirections}
                className="px-4 py-2 bg-[#f09536] text-white rounded-md text-sm font-medium hover:bg-[#f09536]/80 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGettingDirections ? 'Getting Directions...' : 'Get Directions'}
              </button>
              <button
                onClick={clearDirections}
                className="px-4 py-2 bg-gray-500 text-white rounded-md text-sm font-medium hover:bg-gray-600"
              >
                Clear Directions
              </button>
            </div>
          </div>
        )}

        {/* Save Location Controls */}
        {showLocationSaving && selectedLocation && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="font-semibold text-green-900 mb-3">Save Location</h3>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Enter location name..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
              />
              <button
                onClick={saveLocation}
                disabled={!locationName.trim()}
                className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Location
              </button>
            </div>
          </div>
        )}

        {/* Saved Locations */}
        {savedLocations.length > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Saved Locations</h3>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {savedLocations.map((location) => (
                <div key={location.id} className="flex items-center justify-between bg-white border border-gray-200 rounded-md p-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{location.name}</p>
                    <p className="text-sm text-gray-500 truncate">{location.address}</p>
                  </div>
                  <div className="flex gap-2 ml-2">
                    <button
                      onClick={() => centerOnSavedLocation(location)}
                      className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      View
                    </button>
                    <button
                      onClick={() => deleteSavedLocation(location.id)}
                      className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}




