"use client";

import { useState, useEffect } from "react";
import { getUserCoordinates } from "../lib/geo";
import { getCityFromCoordinates } from "../lib/maps-config";

interface LocationSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCity: string;
  onCitySelect: (city: string) => void;
  onAutoDetect?: (coords: { lat: number; lng: number }) => void;
}

// Popular Indian cities
const POPULAR_CITIES = [
  "Mumbai",
  "Delhi-NCR",
  "Bengaluru",
  "Hyderabad",
  "Ahmedabad",
  "Chandigarh",
  "Pune",
  "Chennai",
  "Kolkata",
  "Kochi",
  "Jaipur",
  "Lucknow",
];

// All Indian cities for search
const ALL_CITIES = [
  "Mumbai", "Delhi-NCR", "Bengaluru", "Hyderabad", "Ahmedabad", "Chandigarh",
  "Pune", "Chennai", "Kolkata", "Kochi", "Jaipur", "Lucknow", "Surat",
  "Nagpur", "Indore", "Thane", "Bhopal", "Visakhapatnam", "Pimpri-Chinchwad",
  "Patna", "Vadodara", "Ghaziabad", "Ludhiana", "Agra", "Nashik", "Faridabad",
  "Meerut", "Rajkot", "Varanasi", "Srinagar", "Aurangabad", "Dhanbad",
  "Amritsar", "Navi Mumbai", "Allahabad", "Ranchi", "Howrah", "Coimbatore",
  "Jabalpur", "Gwalior", "Vijayawada", "Jodhpur", "Madurai", "Raipur",
  "Kota", "Guwahati", "Bhubaneswar", "Dehradun", "Mysore", "Kundapura"
];

export default function LocationSelectorModal({
  isOpen,
  onClose,
  selectedCity,
  onCitySelect,
  onAutoDetect,
}: LocationSelectorModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionStatus, setDetectionStatus] = useState<string>("");
  const [showLocationDeniedModal, setShowLocationDeniedModal] = useState(false);

  // Close modal on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  const handleAutoDetect = async () => {
    setIsDetecting(true);
    setDetectionStatus("Getting your location...");
    
    try {
      // Step 1: Get coordinates from browser
      const coords = await getUserCoordinates({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      });
      
      if (!coords) {
        console.log("Location permission denied or unavailable");
        setShowLocationDeniedModal(true);
        setIsDetecting(false);
        setDetectionStatus("");
        return;
      }
      
      // Step 2: Use Google Maps Geocoding to get the actual city name
      setDetectionStatus("Finding your city...");
      const cityName = await getCityFromCoordinates(coords.lat, coords.lng);
      
      if (cityName) {
        // Successfully got the city name
        onCitySelect(cityName);
        
        // Also pass coordinates if handler is provided
        if (onAutoDetect) {
          onAutoDetect(coords);
        }
        
        onClose();
      } else {
        // Fallback: pass coordinates for nearest city calculation
        if (onAutoDetect) {
          onAutoDetect(coords);
          onClose();
        } else {
          alert("Could not determine city name from your location. Please select manually.");
        }
      }
    } catch (error) {
      console.error("Error detecting location:", error);
      console.log("Setting showLocationDeniedModal to true");
      setShowLocationDeniedModal(true);
    } finally {
      setIsDetecting(false);
      setDetectionStatus("");
    }
  };

  const handleCityClick = (city: string) => {
    onCitySelect(city);
    onClose();
  };

  const filteredCities = ALL_CITIES.filter((city) =>
    city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen && !showLocationDeniedModal) return null;

  return (
    <>
      {/* Location Denied Modal - Higher z-index to appear on top */}
      {showLocationDeniedModal && (
        <div 
          className="fixed inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
          style={{ zIndex: 9999 }}
          onClick={() => setShowLocationDeniedModal(false)}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold text-gray-900 text-center mb-4">
              Oops!
            </h2>
            <p className="text-gray-600 text-center mb-6">
              Location access denied. Please allow location access and try again.
            </p>
            <button
              onClick={() => setShowLocationDeniedModal(false)}
              className="w-full py-3 bg-[#f09536] text-white font-semibold rounded-xl transition-all duration-300 shadow-lg"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Main Location Selector Modal */}
      {isOpen && (
      <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl mx-4 mt-12 bg-white rounded-2xl shadow-2xl max-h-[85vh] overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 z-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Select Your City</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              aria-label="Close"
            >
              <svg
                className="w-6 h-6 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for your city"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] focus:border-transparent outline-none text-gray-900 placeholder-gray-400"
              autoFocus
            />
            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>

          {/* Auto Detect Location */}
          <button
            onClick={handleAutoDetect}
            disabled={isDetecting}
            className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 text-[#f09536] hover:bg-orange-50 border border-[#f09536] rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDetecting ? (
              <>
                <div className="w-5 h-5 border-2 border-[#f09536] border-t-transparent rounded-full animate-spin"></div>
                <span>{detectionStatus || "Detecting your location..."}</span>
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <span>Detect my location</span>
              </>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(85vh-200px)] px-6 py-6">
          {!searchQuery ? (
            <>
              {/* Popular Cities */}
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                  Popular Cities
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-2">
                  {POPULAR_CITIES.map((city) => (
                    <button
                      key={city}
                      onClick={() => handleCityClick(city)}
                      className={`text-left text-sm py-1 px-2 rounded hover:bg-orange-50 transition-colors ${
                        selectedCity === city
                          ? "text-[#f09536] font-semibold"
                          : "text-gray-700 hover:text-[#f09536]"
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              {/* View All Cities Link */}
              <div className="mt-6 text-center">
                <button
                  onClick={() => setSearchQuery(" ")}
                  className="text-[#f09536] hover:text-[#d07820] font-semibold text-sm transition-colors"
                >
                  View All Cities
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Search Results */}
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                  {filteredCities.length > 0
                    ? `${filteredCities.length} ${filteredCities.length === 1 ? "City" : "Cities"} Found`
                    : "No cities found"}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-2">
                  {filteredCities.map((city) => (
                    <button
                      key={city}
                      onClick={() => handleCityClick(city)}
                      className={`text-left text-sm py-1 px-2 rounded hover:bg-orange-50 transition-colors ${
                        selectedCity === city
                          ? "text-[#f09536] font-semibold"
                          : "text-gray-700 hover:text-[#f09536]"
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      </div>
      )}
    </>
  );
}

