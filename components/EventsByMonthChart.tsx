"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

type MonthlyDatum = { month: string; events: number };

export default function EventsByMonthChart({ data }: { data: MonthlyDatum[] }) {
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	if (!mounted) {
		return (
			<div className="w-full h-80 flex items-center justify-center">
				<div className="text-gray-500">Loading chart...</div>
			</div>
		);
	}

	return (
		<div className="w-full h-80 flex justify-center">
			<div className="w-full max-w-3xl">
				<ResponsiveContainer width="100%" height="100%">
					<BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
						<CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
						<XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={{ stroke: "#e5e7eb" }} tickLine={{ stroke: "#e5e7eb" }} />
						<YAxis tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={{ stroke: "#e5e7eb" }} tickLine={{ stroke: "#e5e7eb" }} />
						<Tooltip cursor={{ fill: "#f3f4f6" }} />
						<Bar dataKey="events" fill="#f09536" radius={[6, 6, 0, 0]} />
					</BarChart>
				</ResponsiveContainer>
			</div>
		</div>
	);
}


