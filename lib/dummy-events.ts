import type { Coordinates } from "./geo";

export type DummyEvent = {
	 id: string;
	 name: string;
	 dateISO: string;
	 venue: string;
	 city: string;
	 bannerUrl: string;
	 priceFrom: number;
	 coords: Coordinates;
};

// A small set of Indian cities with coordinates
export const CITY_COORDS: Record<string, Coordinates> = {
	 Mumbai: { lat: 19.076, lng: 72.8777 },
	 Delhi: { lat: 28.6139, lng: 77.209 },
	 Bengaluru: { lat: 12.9716, lng: 77.5946 },
	 Bangalore: { lat: 12.9716, lng: 77.5946 }, // Alias for Bengaluru
	 Hyderabad: { lat: 17.385, lng: 78.4867 },
	 Chennai: { lat: 13.0827, lng: 80.2707 },
	 Udupi: { lat: 13.3409, lng: 74.7421 },
	 "Uttara Kannada": { lat: 14.6937, lng: 74.4457 },
	 "Dakshina Kannada": { lat: 12.9141, lng: 74.8560 },
	 Shimoga: { lat: 13.9299, lng: 75.5681 },
	 Others: { lat: 12.9716, lng: 77.5946 }, // Default to Bangalore coordinates
};

export const DUMMY_EVENTS: DummyEvent[] = [
	 {
		 id: "evt-1",
		 name: "Bollywood Beats Live with DJ Arjun",
		 dateISO: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString(),
		 venue: "Jio World Garden",
		 city: "Mumbai",
		 bannerUrl: "/app-icon.png",
		 priceFrom: 499,
		 coords: CITY_COORDS["Mumbai"],
	 },
	 {
		 id: "evt-2",
		 name: "Stand-up Night: South Indian Specials",
		 dateISO: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
		 venue: "UB City Amphitheatre",
		 city: "Bengaluru",
		 bannerUrl: "/app-icon.png",
		 priceFrom: 299,
		 coords: CITY_COORDS["Bengaluru"],
	 },
	 {
		 id: "evt-3",
		 name: "AR Rahman Tribute Concert",
		 dateISO: new Date(Date.now() + 1000 * 60 * 60 * 24 * 12).toISOString(),
		 venue: "Nehru Indoor Stadium",
		 city: "Chennai",
		 bannerUrl: "/app-icon.png",
		 priceFrom: 799,
		 coords: CITY_COORDS["Chennai"],
	 },
	 {
		 id: "evt-4",
		 name: "Hyderabad Food & Music Festival",
		 dateISO: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString(),
		 venue: "People's Plaza, Necklace Road",
		 city: "Hyderabad",
		 bannerUrl: "/app-icon.png",
		 priceFrom: 199,
		 coords: CITY_COORDS["Hyderabad"],
	 },
	 {
		 id: "evt-5",
		 name: "India vs Australia T20 Fan Park",
		 dateISO: new Date(Date.now() + 1000 * 60 * 60 * 24 * 15).toISOString(),
		 venue: "Jawaharlal Nehru Stadium",
		 city: "Delhi",
		 bannerUrl: "/app-icon.png",
		 priceFrom: 99,
		 coords: CITY_COORDS["Delhi"],
	 },
];


