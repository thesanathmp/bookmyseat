# BookMySeat - Event Management & Ticket Booking System

A comprehensive event management and ticket booking system built with Next.js, MongoDB, and Prisma. BookMySeat allows organisers to create auditoriums, manage events, sell tickets, and track entry through QR code scanning.

## 🚀 Features

### For Organisers
- **Visual Seat Editor**: Create custom auditorium layouts with flexible seating arrangements
- **Event Management**: Create and manage events with custom pricing categories
- **Ticket Booking**: Sell tickets with real-time seat availability
- **Gatekeeper Management**: Create and manage gatekeeper accounts for event entry
- **Booking Analytics**: View booking statistics and export data
- **WhatsApp Integration**: Send ticket confirmations directly to customers

### For Gatekeepers
- **QR Code Scanning**: Scan tickets for event entry
- **Booking Management**: View and search all bookings for assigned events
- **Entry Tracking**: Track entry status and scan history
- **Real-time Updates**: Automatic data refresh for latest information

### For Owners
- **System Overview**: Monitor system-wide statistics and performance
- **User Management**: Manage organiser accounts and permissions
- **Data Export**: Export system data for analysis

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Backend**: Next.js API Routes
- **Database**: MongoDB with Prisma ORM
- **Styling**: Tailwind CSS
- **Authentication**: JWT tokens
- **QR Code**: QR code generation and scanning
- **File Export**: Excel/CSV export functionality

## 📋 Prerequisites

- Node.js 18+ 
- MongoDB database
- npm or yarn package manager

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd bookmyseat
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
Create a `.env.local` file in the root directory:

```env
# Database
DATABASE_URL="mongodb://localhost:27017/bookmyseat"

# Application URLs
NEXT_PUBLIC_BASE_URL="http://localhost:3001"
APP_BASE_URL="http://localhost:3001"

# Authentication
JWT_SECRET="your-secret-key-here"

# Twilio (Optional - for SMS)
TWILIO_ACCOUNT_SID="your-twilio-sid"
TWILIO_AUTH_TOKEN="your-twilio-token"
TWILIO_PHONE_NUMBER="your-twilio-number"
```

### 4. Database Setup
```bash
# Generate Prisma client
npx prisma generate


#make changes to db
npm prisma db push

#Fresh Start
npx prisma db push --force-reset


```

### 5. Start Development Server
```bash
npm run dev
```

The application will be available at `http://localhost:3001`

## 📖 User Guide

For detailed usage instructions, see the [BookMySeat User Guide](BOOKMYSEAT_GUIDE.md).

### Quick Access URLs
- **Home**: `http://localhost:3001`
- **Organiser Login**: `http://localhost:3001/organiser/login`
- **Gatekeeper Login**: `http://localhost:3001/gatekeeper/login`
- **Owner Login**: `http://localhost:3001/owner/login`

### Default Credentials
- **Organiser**: `organiser@example.com` / `admin123`

## 🏗️ Project Structure

```
bookmyseat/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auditoriums/   # Auditorium management
│   │   ├── bookings/      # Booking operations
│   │   ├── events/        # Event management
│   │   ├── gatekeeper/    # Gatekeeper operations
│   │   ├── organiser/     # Organiser management
│   │   └── owner/         # Owner dashboard
│   ├── gatekeeper/        # Gatekeeper pages
│   ├── organiser/         # Organiser pages
│   ├── owner/             # Owner pages
│   └── ticket/            # Ticket display
├── components/            # Reusable React components
├── lib/                   # Utility libraries
├── prisma/               # Database schema
├── scripts/              # Database scripts
└── public/               # Static assets
```

## 🔧 Available Scripts

```bash
# Development
npm run dev          # Start development server on port 3001
npm run build        # Build for production
npm run start        # Start production server

# Database
npm run init-db      # Initialize database with default data
npm run prisma:generate  # Generate Prisma client
npm run db:studio    # Open Prisma Studio
npx prisma db push --force-reset   #Fresh start, cleanup the database

```

## 🎯 Key Features Explained

### Visual Seat Editor
- Drag-and-drop interface for creating auditorium layouts
- Support for multiple seating sections and alignments
- Price category management
- Real-time preview of seating arrangements

### Booking System
- Real-time seat availability updates
- Multiple payment tracking (partial/full payments)
- Automatic booking confirmation via WhatsApp
- QR code generation for each ticket

### Gatekeeper Operations
- QR code scanning with multiple format support
- Entry tracking for group bookings
- Real-time booking status updates
- Export functionality for scan data

## 🔒 Security Features

- JWT-based authentication
- Role-based access control (Organiser, Gatekeeper, Owner)
- Event-specific gatekeeper access
- Secure password handling

## 📱 Mobile Responsive

The application is fully responsive and works on:
- Desktop computers
- Tablets
- Mobile phones
- QR code scanning on mobile devices

## 🚀 Deployment

### Environment Variables for Production
```env
DATABASE_URL="your-production-mongodb-url"
NEXT_PUBLIC_BASE_URL="https://your-domain.com"
APP_BASE_URL="https://your-domain.com"
JWT_SECRET="your-production-secret-key"
```

### Build and Deploy
```bash
npm run build
npm run start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
1. Check the [User Guide](BOOKMYSEAT_GUIDE.md)
2. Review the troubleshooting section
3. Contact the system administrator

## 🔄 Recent Updates

- ✅ Auto-refresh functionality for booking data
- ✅ Enhanced QR code scanning with multiple format support
- ✅ Improved gatekeeper dashboard with real-time updates
- ✅ Better error handling and data validation
- ✅ Mobile-optimized interface
- ✅ Excel export functionality for bookings and scans

---

**BookMySeat** - Simplifying event management and ticket booking for modern venues.