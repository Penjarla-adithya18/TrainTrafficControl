# Train Map and Real-World Tracking Setup

This guide helps you set up the train map visualization with real-world Indian Railway API integration.

## Quick Setup

### 1. Install Dependencies

**Backend:**
```bash
cd backend
npm install node-cron@^3.0.2
```

**Frontend:**
```bash
cd frontend
npm install leaflet@^1.9.4 react-leaflet@^4.2.1 @types/leaflet@^1.9.0
```

### 2. Database Setup

Run the new schema:
```bash
# Copy the database/routes-schema.sql to your PostgreSQL
psql -U postgres -d railways_ai_db -f database/routes-schema.sql
```

This adds:
- `stations` table with geospatial coordinates
- `train_routes` and `route_stations` for route information
- `live_train_status` for real-time tracking data
- `train_schedules` for planned vs actual timing

### 3. Environment Configuration

Add to `backend/.env`:
```env
# Railway API Configuration (get free API key from railwayapi.com)
RAILWAY_API_BASE_URL=https://railwayapi.com/api/v2
RAILWAY_API_KEY=your_api_key_here

# Tracked trains (comma-separated train numbers)
TRACKED_TRAINS=12951,12952,12301,12302,12009,12010,12841,12842

# Frontend URL for CORS
FRONTEND_URL=http://localhost:3000
```

### 4. Railway API Setup

1. Sign up at [RailwayAPI.com](https://railwayapi.com/) for free API access
2. Get your API key from the dashboard
3. Add it to the `RAILWAY_API_KEY` environment variable

Alternative APIs:
- NTES API (if accessible)
- eRail.in scraping
- Mock data for development (already included)

### 5. Start Services

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
cd frontend
npm start
```

## Features

### Map View (`/map`)
- Interactive map showing live train positions
- Train markers with delay status (green = on time, red = delayed)
- Station popups with train information
- Zone filtering (NR, WR, SR, etc.)
- Real-time updates every 60 seconds

### API Endpoints

- `GET /api/trains/:trainNumber/route` - Train route information
- `GET /api/trains/:trainNumber/live` - Live train status
- `GET /api/live-trains?zone=NR&limit=50` - All live trains
- `GET /api/stations/search?q=delhi` - Search stations
- `POST /api/trains/:trainNumber/sync` - Sync route to database
- `GET /api/tracking/stats` - Tracking service statistics

### Background Services

The backend automatically:
- Tracks predefined trains every 5 minutes
- Syncs route data daily at 2 AM
- Cleans old data (>7 days) automatically
- Provides fallback mock data for development

## Usage

1. Open `/map` in the frontend
2. Search for specific trains (e.g., "12951")
3. View live positions and route information
4. Filter by railway zones
5. Click train markers for detailed status

## Development Notes

- The system uses mock data when API is unavailable
- PostGIS extension is used for geospatial queries
- Leaflet provides the map interface
- Real-time updates via REST API (WebSocket integration possible)

## Production Setup

For production:
1. Set up Redis for caching API responses
2. Configure proper API rate limiting
3. Add authentication for admin endpoints
4. Set up monitoring for the tracking service
5. Consider WebSocket for real-time updates

## Troubleshooting

**Map not loading:**
- Check console for Leaflet CSS/JS errors
- Verify backend API is accessible
- Check CORS configuration

**No train data:**
- Verify Railway API key is valid
- Check database connection
- Review backend logs for API errors

**Positioning inaccurate:**
- Train positions are estimated between stations
- Real GPS tracking requires advanced APIs
- Consider interpolation algorithms for smoother movement