# Kongu Engineering College - Hostel Management System

A modern, responsive, and secure Hostel Management System designed for Kongu Engineering College. Built with React, Supabase, and Google OAuth.

## 🚀 Features

### For Students
- **Google OAuth Login**: Secure access restricted to `@kongu.edu` domains.
- **Room Allocation**: Real-time room and bed selection with interactive floor plans.
- **Leave Applications**: Digital submission of leave requests with parent/advisor details and signature uploads.
- **Feedback System**: Submit complaints, suggestions, or appreciation with urgency tracking.
- **Real-time Status**: Track the status of room bookings, leave requests, and feedback resolutions in a personal dashboard.
- **Mobile Responsive**: Fully optimized for smartphones and tablets.

### For Admin (`ariyak.23csd@kongu.edu`)
- **Interactive Dashboard**: Overview of all hostellers and pending requests.
- **Room Management**: Confirm or reject room allocation requests.
- **Leave Management**: Review and digitally sign leave applications.
- **Feedback Oversight**: Track and resolve student complaints and feedback.
- **Vacant Rooms**: Visual grid showing bed occupancy across all hostels.

## 🛠️ Tech Stack
- **Frontend**: React (Vite), CSS3 (Modern Glassmorphism & Navy Theme)
- **Backend/Auth**: Supabase (PostgreSQL, RLS Policies, Google OAuth)
- **Icons**: SVG & Icon Packs
- **Deployment**: Production-ready for platforms like Vercel or Netlify.

## ⚙️ Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- Supabase Project

### 2. Local Installation
```bash
# Clone the repository
git clone <your-repo-url>
cd Hostel_management

# Install dependencies
npm install

# Create a .env file in the root
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Start the dev server
npm run dev
```

### 3. Supabase Configuration
- Enable **Google Provider** in Auth settings (Domain restriction: `kongu.edu`).
- Create the following tables: `students`, `allocations`, `leave_applications`, `feedbacks`.
- Configure **Row Level Security (RLS)** using the policies provided in the database schema.
- Create storage buckets: `receipts`, `leave-signatures`.

## 🔒 Security
- **Domain Restriction**: Only `@kongu.edu` emails can authenticate.
- **Role-Based Access**: Granular protection for Admin vs Student routes.
- **Data Protection**: Supabase RLS ensures students can only see their own data while admins can manage the entire system.

## 🔗 Live Demo

[View Live Project](https://hostel-management-one-indol.vercel.app/login)
