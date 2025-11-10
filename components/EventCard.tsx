"use client";

import Image from "next/image";
import Link from "next/link";

export type EventItem = {
	 id: string;
	 name: string;
	 dateISO: string;
	 venue: string;
	 city: string;
	 district?: string; // Original district from event data
	 bannerUrl: string;
	 verticalImage?: string;
	 priceFrom: number;
	 distanceKm?: number;
	 isPriority?: boolean;
	 priorityId?: number | null;
	 // Metadata fields for filtering
	 bookingtype?: string;
	 eventtype?: string;
	 eventcategory?: string;
};

type Props = {
	 event: EventItem;
	 onSelect?: (eventId: string) => void;
};

export default function EventCard({ event, onSelect }: Props) {
	 const date = new Date(event.dateISO);
	 const dateFormatted = date.toLocaleDateString(undefined, {
		 weekday: "short",
		 month: "short",
		 day: "numeric",
	 });

	 function activate(e?: React.SyntheticEvent) {
		 if (e) {
			 e.preventDefault();
			 e.stopPropagation();
		 }
		 onSelect?.(event.id);
	 }

	 return (
		 <button
			 type="button"
			 onClickCapture={activate}
			 onKeyDown={(e) => {
				 if (e.key === "Enter" || e.key === " ") activate(e);
			 }}
			 className="text-left bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden w-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#f09536] cursor-pointer transform hover:-translate-y-1 border border-gray-100"
		>
				 <div className="relative w-full overflow-hidden">
					{/* eslint-disable-next-line @next/next/no-img-element */}
				 <img
					 src={event.verticalImage || event.bannerUrl}
					 alt={event.name}
					 className="w-full h-auto transition-transform duration-300 hover:scale-105"
					 style={{ aspectRatio: 'auto' }}
				 />
				 <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
				 {typeof event.distanceKm === "number" && (
					 <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium text-gray-700">
						 {event.distanceKm.toFixed(1)} km
					 </div>
				 )}
			 </div>
			 <div className="p-5">
				 <h3 className="text-lg font-bold text-gray-900 line-clamp-2 mb-2 leading-tight">{event.name}</h3>
				 <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
					 <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
					 </svg>
					 <span className="font-medium">{dateFormatted}</span>
				 </div>
				 <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
					 <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
						 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
					 </svg>
					 <span className="line-clamp-1">{event.venue}, {event.city}</span>
				 </div>
				 <div className="flex items-center justify-between pt-3 border-t border-gray-100">
					 <div className="text-gray-800">
						 <span className="text-sm text-gray-500">From</span>{" "}
						 <span className="text-xl font-bold text-[#f09536]">₹{event.priceFrom}</span>
					 </div>
					 <div className="flex items-center text-sm text-[#f09536] font-medium">
						 <span>Book Now</span>
						 <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
						 </svg>
					 </div>
				 </div>
			 </div>
		 </button>
	 );
}


