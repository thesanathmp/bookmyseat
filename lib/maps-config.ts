// Google Maps configuration
export const GOOGLE_MAPS_CONFIG = {
  // You'll need to replace this with your actual Google Maps API key
  // Get it from: https://console.cloud.google.com/google/maps-apis
  apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'your_google_maps_api_key_here',
  
  // Default map options
  defaultCenter: {
    lat: 28.6139, // New Delhi coordinates as default
    lng: 77.2090
  },
  
  defaultZoom: 10,
  
  // Map styles
  mapStyles: [
    {
      featureType: "poi",
      elementType: "labels",
      stylers: [{ visibility: "off" }]
    }
  ]
};

// Location interface
export interface SavedLocation {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  createdAt: string;
}

// Directions interface
export interface DirectionsResult {
  routes: any[]; // google.maps.DirectionsRoute[]
  request: any; // google.maps.DirectionsRequest
}
