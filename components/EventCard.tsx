"use client";

import Image from "next/image";
import Link from "next/link";

export type EventItem = {
	 id: string;
	 name: string;
	 dateISO: string;
	 venue: string;
	 city: string;
	 bannerUrl: string;
	 priceFrom: number;
	 distanceKm?: number;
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
			 className="text-left bg-white rounded-xl shadow hover:shadow-lg transition-shadow overflow-hidden w-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#f09536] cursor-pointer"
		>
			 <div className="relative w-full h-44">
				 {/* eslint-disable-next-line @next/next/no-img-element */}
				 <img
					 src={event.bannerUrl}
					 alt={event.name}
					 className="w-full h-full object-cover"
				 />
			 </div>
			 <div className="p-4">
				 <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">{event.name}</h3>
				 <div className="mt-2 text-sm text-gray-600 flex items-center gap-2">
					 <span>{dateFormatted}</span>
					 <span>•</span>
					 <span className="line-clamp-1">{event.venue}, {event.city}</span>
				 </div>
				 <div className="mt-3 flex items-center justify-between">
					 <div className="text-gray-800">
						 <span className="text-sm">From</span>{" "}
						 <span className="font-semibold">₹{event.priceFrom}</span>
					 </div>
					 {typeof event.distanceKm === "number" && (
						 <span className="text-sm text-gray-500">{event.distanceKm.toFixed(1)} km</span>
					 )}
				 </div>
			 </div>
		 </button>
	 );
}


