# Railways AI System - Setup Guide

This guide will help you set up and fix issues in the Railways AI System with train tracking features.

## Prerequisites

- Node.js (v14+ recommended)
- PostgreSQL database
- PowerShell or Command Prompt

## Backend Setup

1. Navigate to the backend directory:
   ```
   cd D:\promotion\railways-ai-system\backend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Configure the `.env` file:
   - Make sure you have the correct database configuration
   - Add your Railway API key (see API-SETUP-GUIDE.md for details)

4. Run the database migrations:
   ```
   npx prisma migrate dev
   ```

5. Start the backend server:
   ```
   npm run dev
   ```

## Frontend Setup

1. Navigate to the frontend directory:
   ```
   cd D:\promotion\railways-ai-system\frontend
   ```

2. Fix dependency issues by running the provided script:
   ```powershell
   .\fix-dependencies.ps1
   ```
   
   This script will:
   - Clean up node_modules
   - Reinstall dependencies with the correct React version (18.x)
   - Verify that react-leaflet is compatible with your React version

3. Start the frontend development server:
   ```
   npm start
   ```

## Common Issues & Fixes

### React Version Conflict

If you see an error about react-leaflet requiring React 18 but your project has React 19, use the provided script to fix it or manually:

1. Edit `package.json` to use React 18.x
2. Delete the `node_modules` folder
3. Run `npm install`

### Railway API Key Configuration

See the detailed guide in `API-SETUP-GUIDE.md` for:
- How to obtain an API key
- Where to configure it in the backend
- How to verify it's working

### Leaflet Map Issues

If you encounter issues with the map component:
1. Make sure you've installed required dependencies: `leaflet` and `react-leaflet`
2. Ensure CSS for leaflet is imported: `import 'leaflet/dist/leaflet.css'`
3. Verify the marker icons are properly configured

## Testing the Train Tracking System

1. Start both backend and frontend servers
2. Navigate to the map view in the application
3. Search for a train number (e.g., 12951)
4. You should see the train's position and status on the map

## Support

If you encounter any issues not covered by this guide, please check:
- Backend logs for API errors
- Frontend console for JavaScript errors
- Database connection status