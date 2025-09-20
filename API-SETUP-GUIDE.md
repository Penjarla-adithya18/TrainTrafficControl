# Railway API Setup Guide

This guide explains how to obtain and configure the Railway API key for the Railways AI System.

## Step 1: Get an API Key from RailwayAPI.com

1. Visit [RailwayAPI.com](https://railwayapi.com/) and create an account.
2. After logging in, navigate to the "API Keys" or "Developer" section.
3. Generate a new API key for your application.
4. Make note of your API key (usually a string like `abcd1234-efgh-5678-ijkl-9012mnop3456`).

> Note: The RailwayAPI.com might have different API plans with varying rate limits. The free tier should be sufficient for testing.

## Step 2: Configure the API Key in the Backend

1. Open your backend `.env` file located at `d:\promotion\railways-ai-system\backend\.env`.
2. Find the Railway API configuration section (at the bottom of the file).
3. Replace the placeholder value with your actual API key:

```
# Railway API Configuration
RAILWAY_API_BASE_URL=https://api.railwayapi.com/v2
RAILWAY_API_KEY=your-railway-api-key-here  # Replace this with your actual API key
```

4. Save the file.

## Step 3: Verify API Key Integration

1. Start your backend server.
2. Test the API integration by opening:
   - http://localhost:3001/api/live-trains (should show list of tracked trains)
   - http://localhost:3001/api/trains/12951/status (should show status of train number 12951)

## Alternative API Options

If you don't have access to RailwayAPI.com, the system can also use:

1. **NTES API**: The National Train Enquiry System API (requires government access)
2. **eRail.in API**: Another popular Indian Railways API provider
3. **Mock Mode**: The system will use mock data if no API key is provided (set `ENABLE_MOCK_DATA=true` in `.env`)

## Troubleshooting

- If you receive a 401 Unauthorized error, check that your API key is correctly set in the `.env` file.
- If you receive a 403 Forbidden error, your API key might have rate limit restrictions or insufficient permissions.
- Check the backend logs for detailed error messages related to the API calls.

## Code Integration

The API key is used in the `railway-api.ts` service:

```typescript
constructor() {
  // Use Railway API (railwayapi.com) or similar service
  this.baseUrl = process.env.RAILWAY_API_BASE_URL || 'https://railwayapi.com/api/v2';
  this.apiKey = process.env.RAILWAY_API_KEY; // Get from railwayapi.com
}
```

This service is then used throughout the application to fetch train data.