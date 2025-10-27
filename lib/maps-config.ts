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

// Geocoding utility function to get city from coordinates using Google Maps API
export async function getCityFromCoordinates(
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const apiKey = GOOGLE_MAPS_CONFIG.apiKey;
    
    // Use Google Maps Geocoding API
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}&result_type=locality|administrative_area_level_3`
    );
    
    if (!response.ok) {
      console.error('Geocoding API request failed:', response.statusText);
      return null;
    }
    
    const data = await response.json();
    
    if (data.status === 'OK' && data.results && data.results.length > 0) {
      // Try to find the city/locality from the address components
      for (const result of data.results) {
        const addressComponents = result.address_components;
        
        // Look for locality (city)
        const locality = addressComponents.find((component: any) =>
          component.types.includes('locality')
        );
        
        if (locality) {
          return locality.long_name;
        }
        
        // Fallback to administrative_area_level_2 (district)
        const district = addressComponents.find((component: any) =>
          component.types.includes('administrative_area_level_2')
        );
        
        if (district) {
          return district.long_name;
        }
        
        // Fallback to administrative_area_level_3 (sub-district)
        const subDistrict = addressComponents.find((component: any) =>
          component.types.includes('administrative_area_level_3')
        );
        
        if (subDistrict) {
          return subDistrict.long_name;
        }
      }
    }
    
    console.error('No city found in geocoding results:', data);
    return null;
  } catch (error) {
    console.error('Error fetching city from coordinates:', error);
    return null;
  }
}

// Get full address from coordinates
export async function getAddressFromCoordinates(
  lat: number,
  lng: number
): Promise<{ city: string | null; fullAddress: string | null }> {
  try {
    const apiKey = GOOGLE_MAPS_CONFIG.apiKey;
    
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
    );
    
    if (!response.ok) {
      return { city: null, fullAddress: null };
    }
    
    const data = await response.json();
    
    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const result = data.results[0];
      const addressComponents = result.address_components;
      
      // Get city
      const locality = addressComponents.find((component: any) =>
        component.types.includes('locality')
      );
      
      const city = locality?.long_name || null;
      const fullAddress = result.formatted_address || null;
      
      return { city, fullAddress };
    }
    
    return { city: null, fullAddress: null };
  } catch (error) {
    console.error('Error fetching address from coordinates:', error);
    return { city: null, fullAddress: null };
  }
}
