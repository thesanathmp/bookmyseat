# BookMySeat - Complete User Guide

## Table of Contents
1. [Creating Auditoriums with Visual Seat Editor](#creating-auditoriums-with-visual-seat-editor)
2. [Creating Events](#creating-events)
3. [Making Bookings](#making-bookings)
4. [Managing Gatekeepers](#managing-gatekeepers)
5. [Gatekeeper Operations](#gatekeeper-operations)
6. [Owner Dashboard](#owner-dashboard)
7. [Troubleshooting](#troubleshooting)

---

## Creating Auditoriums with Visual Seat Editor

The Visual Seat Editor is a powerful tool for creating custom auditorium layouts with flexible seating arrangements and pricing.

### Accessing the Visual Editor

1. **Login as Organiser**: Use your organiser credentials to log in
2. **Navigate to Visual Editor**: Go to `/organiser/visual-editor`
3. **Start Creating**: The editor loads with 3 default rows (A, B, C)

### Step-by-Step Auditorium Creation

#### 1. **Set Up Price Categories**
- **Add Categories**: In the "Price Categories" section, enter category name and price
- **Example**: 
  - Category: "Premium" - Price: ₹500
  - Category: "Standard" - Price: ₹300
  - Category: "Economy" - Price: ₹150
- **Remove Categories**: Click the ❌ button next to any category to remove it

#### 2. **Configure Rows**
- **Add Rows**: Click "Add Row" to create new seating rows
- **Row Settings**:
  - **Label**: Automatically assigned (A, B, C, D, etc.)
  - **Seat Count**: Set total number of seats in the row
  - **Category**: Assign a price category to the entire row
  - **Price**: Automatically set based on selected category

#### 3. **Advanced Section Configuration**
- **Add Sections**: Click "Add Section" within each row
- **Section Settings**:
  - **Seat Count**: Number of seats in each section
  - **Alignment**: Left, Center, or Right alignment
- **Multiple Sections**: Create complex layouts like:
  - Section 1: 5 seats (Left)
  - Section 2: 10 seats (Center) 
  - Section 3: 5 seats (Right)

#### 4. **Seat Management**
- **Enable/Disable Seats**: Click individual seat numbers to toggle availability
- **Visual Indicators**:
  - 🟢 **Green**: Available seats
  - 🔴 **Red**: Disabled/blocked seats
- **Bulk Operations**: Use category preferences to show/hide entire row categories

#### 5. **Layout Alignment**
- **Main Section Alignment**: Choose how sections align across the auditorium
  - **Left Align**: All sections align to the left
  - **Center Align**: All sections center-aligned (default)
  - **Right Align**: All sections align to the right

#### 6. **Category Preferences**
- **Filter Categories**: Use the preference dropdown to show only specific categories
- **All Categories**: Show all seat categories
- **Selected Categories**: Show only chosen categories (others appear grayed out)

#### 7. **Preview Your Layout**
- **Live Preview**: Click "Preview" to see how your auditorium will look
- **Stage View**: Preview includes a stage representation at the top
- **Category Grouping**: Seats are grouped by price category with clear labels

#### 8. **Import/Export**
- **Import JSON**: Click "Import JSON" to load existing layouts
- **Export**: Use browser dev tools to copy the layout data
- **Supported Formats**: 
  - Single auditorium: `{ rows: [...], priceCategories: [...] }`
  - Multiple auditoriums: `[{ rows: [...], name: "..." }, ...]`

#### 9. **Create the Auditorium**
- **Enter Name**: Provide a descriptive name for your auditorium
- **Click "Create Venue"**: This saves your layout to the database
- **Success**: You'll see a confirmation message

### Pro Tips for Auditorium Creation

1. **Start Simple**: Begin with basic rows, then add sections
2. **Use Categories**: Group similar-priced seats together
3. **Test Preview**: Always preview before creating
4. **Save Incrementally**: Create multiple versions for different events
5. **Consider Accessibility**: Leave aisles and accessible seating areas

---

## Creating Events

Events connect your auditoriums with specific dates and times for bookings.

### Accessing Event Creation

1. **Navigate to Events**: Go to `/organiser/events`
2. **Click "Create Event"**: Or go directly to `/organiser/create-event`

### Step-by-Step Event Creation

#### 1. **Event Details**
- **Event Name**: Choose a descriptive name
  - ✅ Good: "Annual Music Concert 2024"
  - ❌ Bad: "Event 1"
- **Date & Time**: Select the event date and time
  - Use the datetime picker for accuracy
  - Consider timezone implications

#### 2. **Auditorium Selection**
- **Choose Auditorium**: Select from your created auditoriums
- **Verify Layout**: Ensure the auditorium has the right capacity
- **Check Pricing**: Confirm price categories are set up correctly

#### 3. **Create Event**
- **Review Details**: Double-check all information
- **Click "Create Event"**: Confirm creation
- **Success**: You'll be redirected to the events list

### Event Management Tips

1. **Plan Ahead**: Create events well in advance
2. **Descriptive Names**: Use clear, searchable event names
3. **Auditorium Preparation**: Ensure auditoriums are ready before creating events
4. **Multiple Events**: You can create multiple events for the same auditorium

---

## Making Bookings

The booking system allows you to sell tickets and manage customer reservations.

### Accessing the Booking System

1. **Navigate to Make Booking**: Go to `/organiser/make-booking`
2. **Select Event**: Choose the event you want to create bookings for

### Step-by-Step Booking Process

#### 1. **Event Selection**
- **Choose Event**: Select from the dropdown list
- **Event Information**: The system shows event name and date
- **Auditorium Loading**: Seat map loads automatically

#### 2. **Seat Selection**
- **Interactive Seat Map**: Click seats to select them
- **Visual Indicators**:
  - 🟢 **Green**: Available seats
  - 🔴 **Red**: Booked seats
  - 🟡 **Yellow**: Selected seats
  - ⚫ **Gray**: Disabled/blocked seats
- **Multiple Selection**: Click multiple seats for group bookings
- **Price Display**: See total price update as you select seats

#### 3. **Customer Information**
- **Customer Name**: Enter the customer's full name
- **Phone Number**: 10-digit Indian mobile number
  - **Validation**: Must start with 6, 7, 8, or 9
  - **Format**: Automatically formatted
- **Amount Paid**: Enter the amount customer has paid
  - **Validation**: Must be a positive number (overpayment allowed)
  - **Remaining**: Automatically calculated (can be negative for overpayment)

#### 4. **Booking Confirmation**
- **Review Details**: Check all information before submitting
- **Create Booking**: Click "Create Booking" button
- **Success Modal**: Shows booking confirmation with options

#### 5. **Post-Booking Actions**
- **Share via WhatsApp**: Send ticket details to customer
- **View Ticket**: Open the digital ticket
- **Create Another**: Start a new booking
- **Cancel Booking**: Remove the booking (frees up seats)

### Advanced Booking Features

#### **Category Statistics**
- **View Stats**: Click "View Category Stats" to see:
  - Total seats per category
  - Booked seats
  - Available seats
  - Revenue potential

#### **All Bookings View**
- **View All Bookings**: Click "View All Bookings" to see:
  - Complete booking list
  - Customer details
  - Payment status
  - Export to CSV

#### **Booking Management**
- **Real-time Updates**: Seat availability updates immediately after booking creation
- **Payment Tracking**: Track partial and full payments
- **Customer Communication**: Direct WhatsApp integration

### Booking Best Practices

1. **Verify Seats**: Always confirm seat selection before booking
2. **Check Pricing**: Ensure price categories are correctly set
3. **Customer Details**: Get accurate contact information
4. **Payment Tracking**: Record actual payments received
5. **Follow Up**: Use WhatsApp to send ticket confirmations

---

## Managing Gatekeepers

Gatekeepers are staff members who scan tickets and manage event entry. As an organiser, you can create and manage gatekeepers for your events.

### Accessing Gatekeeper Management

1. **Navigate to Gatekeepers**: Go to `/organiser/gatekeepers`
2. **Select Event**: Choose the event you want to manage gatekeepers for
3. **View Existing**: See all gatekeepers assigned to the selected event

### Creating New Gatekeepers

#### 1. **Select Event**
- **Choose Event**: Select the event from the dropdown list
- **Event Assignment**: Gatekeepers are assigned to specific events
- **Access Control**: Each gatekeeper can only access their assigned event

#### 2. **Create Gatekeeper**
- **Click "Create Gatekeeper"**: Opens the creation form
- **Username**: Enter a unique username for the gatekeeper
- **Password**: Set a secure password
- **Event Assignment**: Automatically assigned to the selected event

#### 3. **Gatekeeper Credentials**
- **Login Details**: Provide these credentials to your gatekeeper staff
- **Event Access**: They can only access the assigned event
- **Security**: Each gatekeeper has their own login credentials

### Managing Existing Gatekeepers

#### **View Gatekeeper List**
- **Username**: Gatekeeper's login username
- **Event**: Assigned event name
- **Status**: Active/Inactive status
- **Created Date**: When the gatekeeper was created

#### **Update Status**
- **Activate/Deactivate**: Toggle gatekeeper access
- **Immediate Effect**: Changes take effect immediately
- **Security**: Deactivated gatekeepers cannot log in

### Gatekeeper Management Best Practices

1. **Unique Usernames**: Use descriptive usernames (e.g., "gatekeeper-main-entrance")
2. **Secure Passwords**: Use strong passwords for security
3. **Event-Specific**: Assign gatekeepers to specific events only
4. **Regular Updates**: Review and update gatekeeper access regularly
5. **Training**: Ensure gatekeepers know how to use the scanning system

---

## Gatekeeper Operations

Gatekeepers use the system to scan tickets and manage event entry. This section covers the gatekeeper workflow.

### Gatekeeper Login

1. **Access Login**: Go to `/gatekeeper/login`
2. **Enter Credentials**: Use username and password provided by organiser
3. **Event Assignment**: Automatically redirected to assigned event dashboard

### Gatekeeper Dashboard

#### **Event Information**
- **Event Name**: Current event details
- **Venue**: Auditorium information
- **Date & Time**: Event schedule
- **Quick Actions**: Access to scanning and booking views

#### **Available Actions**
- **Scan Tickets**: QR code scanning for entry
- **View Bookings**: Complete booking list for the event
- **View Scanned IDs**: Track entry status and scan history

### Scanning Tickets

#### 1. **Access Scanner**
- **Click "Scan Tickets"**: Opens QR code scanner
- **Camera Access**: Allow camera permissions when prompted
- **Event Context**: Scanner automatically knows the current event

#### 2. **QR Code Scanning**
- **Multiple Formats**: Supports various QR code formats:
  - Direct booking ID (e.g., "BK123456")
  - Ticket URLs (e.g., "/ticket/BK123456")
  - JSON booking data
- **Automatic Processing**: System extracts booking ID automatically

#### 3. **Entry Processing**
- **Booking Validation**: Verifies booking exists for the event
- **Seat Information**: Shows customer name, seats, and booking details
- **Entry Count**: Tracks how many people have entered
- **Status Display**: Shows entry status (Not Entered, Partially Entered, Fully Entered)

#### 4. **Entry Recording**
- **Record Entry**: Click to record each person's entry
- **Multiple Entries**: Handle group bookings with multiple people
- **Real-time Updates**: Entry status updates immediately

### Viewing Bookings

#### **Booking List**
- **Complete List**: All bookings for the current event
- **Search Function**: Search by booking ID, name, or phone
- **Real-time Data**: Automatically refreshes when page becomes visible
- **Booking Details**: Customer information, seats, payment status

#### **Booking Information**
- **Booking ID**: Unique identifier
- **Customer Name**: Ticket holder's name
- **Phone Number**: Contact information
- **Seats**: Assigned seat numbers
- **Payment Status**: Paid/Pending status
- **Total Amount**: Booking value

### Viewing Scanned IDs

#### **Scan History**
- **Entry Tracking**: Complete history of all scans
- **Booking Status**: Shows entry status for each booking
- **Timeline**: Chronological order of all scan events
- **Export Options**: Download scan data as Excel file

#### **Entry Status Types**
- **Not Entered**: No scans recorded yet
- **Partially Entered**: Some people from the booking have entered
- **Fully Entered**: All people from the booking have entered

### Gatekeeper Best Practices

1. **Verify Bookings**: Always confirm booking details before allowing entry
2. **Handle Groups**: Count people carefully for group bookings
3. **Record Accurately**: Ensure each entry is properly recorded
4. **Check Status**: Verify entry status before allowing re-entry
5. **Report Issues**: Contact organiser for any booking problems

---

## Owner Dashboard

The Owner Dashboard provides system-wide oversight and management capabilities.

### Accessing Owner Dashboard

1. **Owner Login**: Go to `/owner/login`
2. **Enter Credentials**: Use owner-level credentials
3. **Dashboard Access**: Redirected to owner dashboard

### Owner Features

#### **System Overview**
- **Summary Statistics**: System-wide booking and revenue data
- **Organiser Management**: Manage organiser accounts and permissions
- **Audit Logs**: Track system activities and changes
- **Quick Actions**: Access to system management functions

#### **Management Capabilities**
- **Organiser Accounts**: Create, activate, and manage organiser accounts
- **System Settings**: Configure system-wide settings
- **Data Export**: Export system data for analysis
- **User Management**: Manage all user accounts and permissions

### Owner Best Practices

1. **Regular Monitoring**: Check system statistics regularly
2. **Account Management**: Review organiser accounts periodically
3. **Security**: Maintain secure owner credentials
4. **Backup**: Ensure regular data backups
5. **Support**: Provide support to organisers when needed

---

## Troubleshooting

### Common Issues and Solutions

#### **Visual Editor Issues**

**Problem**: Seats not showing correctly
- **Solution**: Check if sections are properly configured
- **Check**: Ensure seat counts add up correctly

**Problem**: Price categories not working
- **Solution**: Verify categories are created before assigning to rows
- **Check**: Ensure price values are numeric

**Problem**: Import not working
- **Solution**: Check JSON format matches expected structure
- **Check**: Ensure all required fields are present

#### **Event Creation Issues**

**Problem**: No auditoriums available
- **Solution**: Create auditoriums first using the Visual Editor
- **Check**: Ensure auditoriums are properly saved

**Problem**: Date/time issues
- **Solution**: Use the datetime picker, avoid manual entry
- **Check**: Ensure date is in the future

#### **Booking Issues**

**Problem**: Seats showing as unavailable
- **Solution**: Check if seats are disabled in auditorium setup
- **Check**: Verify no existing bookings for those seats

**Problem**: Price calculation errors
- **Solution**: Ensure seat groups or price categories are set up
- **Check**: Verify pricing is configured in auditorium

**Problem**: Phone number validation errors
- **Solution**: Use 10-digit Indian mobile numbers
- **Check**: Number must start with 6, 7, 8, or 9

**Problem**: Payment amount errors
- **Solution**: Ensure amount paid is a positive number (overpayment is allowed)
- **Check**: Use numeric values only

### Getting Help

1. **Check Console**: Use browser dev tools to see error messages
2. **Verify Setup**: Ensure database and authentication are working
3. **Test Steps**: Try creating a simple auditorium first
4. **Contact Support**: Reach out to system administrator for technical issues

### System Requirements

- **Browser**: Modern browser with JavaScript enabled
- **Internet**: Stable internet connection
- **Database**: MongoDB properly configured
- **Authentication**: Valid organiser login credentials

---

## Quick Reference

### Keyboard Shortcuts
- **Ctrl+S**: Save current work (where applicable)
- **Escape**: Close modals and dropdowns
- **Tab**: Navigate between form fields

### Important URLs
- **Visual Editor**: `/organiser/visual-editor`
- **Create Event**: `/organiser/create-event`
- **Make Booking**: `/organiser/make-booking`
- **Events List**: `/organiser/events`
- **Gatekeeper Management**: `/organiser/gatekeepers`
- **Gatekeeper Login**: `/gatekeeper/login`
- **Owner Login**: `/owner/login`

### Default Credentials
- **Email**: `organiser@example.com`
- **Password**: `admin123`

---

*This guide covers the complete workflow for using BookMySeat. For technical support or feature requests, contact your system administrator.*
