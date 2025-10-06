"use client";

import { useEffect, useMemo, useState } from "react";
import EventCard, { type EventItem } from "../components/EventCard";
import { DUMMY_EVENTS } from "../lib/dummy-events";
import { CITY_COORDS } from "../lib/dummy-events";
import { getUserCoordinates, haversineDistanceKm } from "../lib/geo";
import { useRouter } from "next/navigation";

type SortMode = "distance" | "date";

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<string>("");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"pending" | "ok" | "unavailable">("pending");
  const [sortMode, setSortMode] = useState<SortMode>("distance");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const coords = await getUserCoordinates({ enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 });
      if (cancelled) return;
      if (coords) {
        setUserCoords(coords);
        setGeoStatus("ok");
      } else {
        setGeoStatus("unavailable");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const baseEvents: EventItem[] = useMemo(() => {
    return DUMMY_EVENTS.map(e => ({
      id: e.id,
      name: e.name,
      dateISO: e.dateISO,
      venue: e.venue,
      city: e.city,
      bannerUrl: e.bannerUrl,
      priceFrom: e.priceFrom,
    }));
  }, []);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const selectedCityCoords = city && CITY_COORDS[city as keyof typeof CITY_COORDS] ? CITY_COORDS[city as keyof typeof CITY_COORDS] : null;
    const refCoords = selectedCityCoords || userCoords;

    const withDistance = baseEvents.map(e => {
      const eventDummy = DUMMY_EVENTS.find(d => d.id === e.id)!;
      const distanceKm = refCoords ? haversineDistanceKm(refCoords, eventDummy.coords) : undefined;
      return { ...e, distanceKm } as EventItem;
    });

    const filtered = withDistance.filter(e => {
      const matchesQuery = !q || e.name.toLowerCase().includes(q) || e.city.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q);
      const matchesCity = !city || e.city === city;
      return matchesQuery && matchesCity;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortMode === "date") {
        return new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime();
      }
      // distance first, undefined at end
      const da = typeof a.distanceKm === "number" ? a.distanceKm : Number.POSITIVE_INFINITY;
      const db = typeof b.distanceKm === "number" ? b.distanceKm : Number.POSITIVE_INFINITY;
      return da - db;
    });

    return sorted;
  }, [baseEvents, query, city, userCoords, sortMode]);

  function handleSelect(eventId: string) {
    // Determine logged-in status based on known tokens used across roles
    if (typeof window !== "undefined") {
      const owner = localStorage.getItem("ownerToken");
      const org = localStorage.getItem("orgToken");
      const gate = localStorage.getItem("gatekeeper_token");
      const isLoggedIn = Boolean(owner || org || gate);

      if (isLoggedIn) {
        router.push(`/organiser/make-booking?eventId=${encodeURIComponent(eventId)}`);
      } else {
        router.push(`/login?redirect=${encodeURIComponent(`/organiser/make-booking?eventId=${eventId}`)}`);
      }
    }
  }

  return (
    <div className="overflow-hidden flex items-center justify-center p-4 relative min-h-screen">
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-purple-400/20 to-blue-600/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-400/10 to-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-6xl relative z-10">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg border border-white/20 p-6 md:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#f09536]"></div>

          <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="hidden md:block h-6 w-px bg-gray-200" />
              <div className="text-sm text-gray-600 hidden md:block">
                {geoStatus === "pending" && <span>Detecting your location…</span>}
                {geoStatus === "unavailable" && <span>Location unavailable. Select a city.</span>}
                {geoStatus === "ok" && <span>Discover events near you</span>}
              </div>
            </div>

            <div className="flex-1" />

          <div className="flex items-center gap-3 mb-2 md:mb-0">
            <button
              type="button"
              onClick={() => router.push('/login')}
              className="px-4 py-2 bg-[#f09536] hover:bg-[#f09536]/80 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl"
            >
              Sign In
            </button>
          </div>

          <div className="flex flex-col md:flex-row gap-3 md:items-center w-full md:w-auto">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for events, artists, venues"
                className="w-full md:w-80 px-4 py-2 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none placeholder-gray-400 text-gray-900"
              />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-3 py-2 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none text-gray-900"
              >
                <option value="">All cities</option>
                {Object.keys(CITY_COORDS).map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="px-3 py-2 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none text-gray-900"
              >
                <option value="distance">Sort by distance</option>
                <option value="date">Sort by date</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSorted.map((e) => (
              <EventCard key={e.id} event={e} onSelect={handleSelect} />
            ))}
          </div>

          {filteredAndSorted.length === 0 && (
            <div className="mt-12 text-center text-gray-600">
              No events found. Try clearing filters or selecting another city.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}