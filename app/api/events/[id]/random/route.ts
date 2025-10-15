import { getAllAvailableSeats } from "@/lib/mongodb-direct";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
    try {
        const { id } = params;
        const body = await req.json();
        
        const { category, seatCount } = body;
        
        // If no category provided, return all available categories
        if (!category) {
            const availableSeatsData = await getAllAvailableSeats(id);
            return NextResponse.json({
                success: true,
                data: availableSeatsData
            });
        }
        
        // Validate required parameters for seat selection
        if (!seatCount || seatCount <= 0) {
            return NextResponse.json(
                { error: "SeatCount is required" },
                { status: 400 }
            );
        }

        // Get all available seats for the event
        const availableSeatsData = await getAllAvailableSeats(id);
        
        // Check if the requested category exists
        if (!availableSeatsData.availableSeats[category]) {
            return NextResponse.json(
                { error: `Category '${category}' not found` },
                { status: 404 }
            );
        }

        const categoryData = availableSeatsData.availableSeats[category];
        
        // Check if enough seats are available
        if (categoryData.availableCount < seatCount) {
            return NextResponse.json(
                { 
                    error: `Only ${categoryData.availableCount} seats available in category '${category}', requested ${seatCount}`,
                    availableCount: categoryData.availableCount
                },
                { status: 409 }
            );
        }

        // Randomly select seats from the category
        const availableSeats = [...categoryData.seats];
        const selectedSeats = [];
        
        for (let i = 0; i < seatCount; i++) {
            const randomIndex = Math.floor(Math.random() * availableSeats.length);
            const selectedSeat = availableSeats.splice(randomIndex, 1)[0];
            selectedSeats.push(selectedSeat);
        }

        // Calculate total price
        const totalPrice = seatCount * categoryData.price;

        return NextResponse.json({
            success: true,
            data: {
                selectedSeats,
                category,
                seatCount,
                pricePerSeat: categoryData.price,
                totalPrice,
                remainingSeats: availableSeats.length
            }
        });

    } catch (error) {
        console.error("Error in random seat selection:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}