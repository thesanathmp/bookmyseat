/**
 * LocationData type definition
 * 
 * This type represents the location data structure stored in the database
 * and used throughout the application.
 * 
 * Backend Storage:
 * - Stored in MongoDB Event collection as a nested object
 * - Structure: { formatted_address: string, lat: number, lng: number }
 * 
 * Usage:
 * - When creating/updating events, locationData is sent as JSON string in FormData
 * - When reading events, locationData is available as an object on the event
 */
export interface LocationData {
  formatted_address: string;
  lat: number;
  lng: number;
}

