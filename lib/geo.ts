export type Coordinates = { lat: number; lng: number };

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
	 const R = 6371; // km
	 const dLat = toRad(b.lat - a.lat);
	 const dLng = toRad(b.lng - a.lng);
	 const lat1 = toRad(a.lat);
	 const lat2 = toRad(b.lat);

	 const sinDLat = Math.sin(dLat / 2);
	 const sinDLng = Math.sin(dLng / 2);
	 const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
	 const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
	 return R * c;
}

function toRad(value: number): number {
	 return (value * Math.PI) / 180;
}

export async function getUserCoordinates(options?: PositionOptions): Promise<Coordinates | null> {
	 if (typeof window === "undefined" || !("geolocation" in navigator)) return null;
	 return new Promise((resolve) => {
		 navigator.geolocation.getCurrentPosition(
			 (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
			 () => resolve(null),
			 options
		 );
	 });
}


