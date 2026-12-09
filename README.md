# Skyline Airways ✈️

A modern airline flight booking web application built with **Next.js, React, TypeScript, and Tailwind CSS**. Skyline Airways provides an interactive flight booking experience with flight search, seat selection, passenger details, booking management, check-in, and more.

## Features

- **Flight Search:** Search and explore available flights.
- **Flight Booking:** Select flights and enter passenger information.
- **Seat Selection:** Interactive seat selection experience.
- **Booking Management:** View and manage booking information.
- **Booking Reference:** Generate and retrieve bookings using a PNR.
- **Check-in:** Access the check-in flow.
- **User Authentication:** Login, registration, and session-related functionality.
- **Admin Area:** Administrative functionality.
- **Support:** Customer support functionality.
- **Interactive UI:** Modern layouts, responsive components, and visual elements.

## Tech Stack

**Frontend**
- Next.js 15
- React 19
- TypeScript
- Tailwind CSS 4

**3D & Visuals**
- Three.js
- React Three Fiber
- React Three Drei

**Backend & Data**
- Next.js API Routes
- Node.js
- PostgreSQL (`pg`)
- JSON-based local data storage

**Additional Libraries**
- QR Code generation
- TypeScript types for React, Node.js, PostgreSQL, and Three.js

## Project Structure

```text
skyline-airways/
├── app/                 # Application pages and API routes
├── components/          # Reusable UI components
├── db/
│   └── migrations/      # Database migration files
├── lib/
│   └── server/          # Server-side database utilities
├── public/              # Static assets
├── scripts/             # Project scripts
├── .env.example         # Environment variable template
├── .gitignore
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/skyline-airways.git
```

### 2. Open the Project

```bash
cd skyline-airways
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root and add the required configuration:

```env
DATABASE_URL=
EMAIL_FROM=
RESEND_API_KEY=
```

Use your own database connection string and email provider credentials where required. Never commit your actual `.env` file or expose private API keys.

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Notes

The project includes:

- A PostgreSQL connection pool helper in `lib/server/pg.ts`.
- A SQL migration for the `seat_bookings` table in `db/migrations/001_seat_bookings.sql`.
- A local JSON-based data storage implementation in `lib/server/db.ts`.

The seat booking migration creates a unique constraint for each seat within a flight to prevent duplicate seat bookings.

Run the migration against your configured PostgreSQL database before using the PostgreSQL seat-booking functionality.

**Production note:** Local JSON file storage is intended for local/demo use. For a production deployment on serverless hosting, use a persistent database rather than relying on local filesystem storage.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run the configured lint command |

## Deployment

The application can be deployed using platforms such as [Vercel](https://vercel.com/).

Before deploying:

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables.
4. Connect a persistent database for production data.
5. Deploy the application.

## Project

**Skyline Airways** — An airline booking web application focused on delivering a modern and interactive flight reservation experience.

---

*Developed with Next.js, React, TypeScript, and modern web technologies.*