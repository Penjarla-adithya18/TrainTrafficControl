// Indian Railway API Service - Mock Implementation
import prisma from '../lib/prisma';
import { initializeMockData, updateMockTrainPositions, getMockTrainsByZone } from '../utils/mock-data';
import axios, { AxiosResponse } from 'axios';

interface TrainApiResponse {
  train_number: string;
  train_name: string;
  from_station: string;
  to_station: string;
  from_station_name: string;
  to_station_name: string;
  departure_time: string;
  arrival_time: string;
  travel_time: string;
  distance: string;
  running_days: string[];
  classes: string[];
}

interface LiveTrainStatus {
  train_number: string;
  train_name: string;
  running_date: string;
  current_station: string | null;
  current_station_name: string;
  delay: string; // "Right Time" or "Late by XX hrs YY mins"
  last_update_time: string;
  next_stations?: Array<{
    station_code: string;
    station_name: string;
    scheduled_arrival: string;
    scheduled_departure: string;
    actual_arrival?: string;
    actual_departure?: string;
    delay_minutes?: number;
  }>;
}

interface StationInfo {
  station_code: string;
  station_name: string;
  latitude?: number | undefined;
  longitude?: number | undefined;
  zone?: string;
  state?: string;
}

export class IndianRailwayAPI {
  private baseUrl: string;
  private apiKey: string | undefined;
  private fallbackEnabled: boolean;

  constructor() {
    // Use Railway API (railwayapi.com) or similar service
    this.baseUrl = process.env.RAILWAY_API_BASE_URL || 'https://railwayapi.com/api/v2';
    this.apiKey = process.env.RAILWAY_API_KEY; // Get from railwayapi.com
    this.fallbackEnabled = !this.apiKey || process.env.ENABLE_MOCK_DATA === 'true';

    // Initialize mock data if fallback is enabled
    if (this.fallbackEnabled) {
      this.initializeData();
    }
  }

  private async initializeData() {
    await initializeMockData();
    // Start periodic updates
    setInterval(updateMockTrainPositions, 5000);
  }

  async getTrainsByZone(zone?: string) {
    return getMockTrainsByZone(zone);
  }

  private convertDbRouteToApiResponse(dbRoute: any): TrainApiResponse {
    return {
      train_number: dbRoute.train_number,
      train_name: dbRoute.train_name,
      from_station: dbRoute.source_station_code,
      to_station: dbRoute.destination_station_code,
      from_station_name: '', // Would need to join with stations table
      to_station_name: '', // Would need to join with stations table
      departure_time: '', // Stored in schedule table
      arrival_time: '', // Stored in schedule table
      travel_time: dbRoute.duration_minutes ? `${Math.floor(dbRoute.duration_minutes / 60)}h ${dbRoute.duration_minutes % 60}m` : '',
      distance: dbRoute.distance_km?.toString() || '',
      running_days: [], // Would need to join with schedule table
      classes: [] // Would need to join with train_classes table
    };
  }

  async getTrainRoute(trainNumber: string): Promise<TrainApiResponse | null> {
    try {
      if (!this.fallbackEnabled) {
        const url = `${this.baseUrl}/train/${trainNumber}/apikey/${this.apiKey}/`;
        const response: AxiosResponse<{ train: TrainApiResponse }> = await axios.get(url, {
          timeout: 15000
        });
        return response.data?.train || null;
      } else {
        // Check database first (trains table)
        const dbRoute = await prisma.trains.findUnique({
          where: { train_number: trainNumber }
        });

        if (dbRoute) {
          return this.convertDbRouteToApiResponse(dbRoute);
        }

        return this.getMockTrainRoute(trainNumber);
      }
    } catch (error) {
      console.error(`Error fetching route for train ${trainNumber}:`, error);
      return this.fallbackEnabled ? this.getMockTrainRoute(trainNumber) : null;
    }
  }

  /**
   * Get live train running status
   */
  async getLiveTrainStatus(trainNumber: string, runningDate?: string): Promise<LiveTrainStatus | null> {
    try {
      if (!this.fallbackEnabled) {
        const dateParam = runningDate || this.formatDateForAPI(new Date());
        const url = `${this.baseUrl}/live/train/${trainNumber}/date/${dateParam}/apikey/${this.apiKey}/`;
        
        const response: AxiosResponse<{ train: LiveTrainStatus }> = await axios.get(url, {
          timeout: 15000,
          headers: {
            'User-Agent': 'Railways-AI-System/1.0'
          }
        });

        if (response.data && response.data.train) {
          return response.data.train;
        }
        return null;
      } else {
        // Use trains -> train_tracking tables
        const train = await prisma.trains.findUnique({ where: { train_number: trainNumber } });
        if (!train) return this.getMockLiveStatus(trainNumber);

        const where: any = { train_id: train.train_id };
        if (runningDate) where.schedule_date = new Date(runningDate);

        const status = await prisma.train_tracking.findFirst({
          where,
          include: { stations: true, trains: true }
        });

        if (status) {
          return {
            train_number: train.train_number,
            train_name: train.train_name,
            running_date: this.formatDateForAPI(status.schedule_date || new Date()),
            current_station: status.stations?.station_code || '',
            current_station_name: status.stations?.station_name || status.stations?.station_code || '',
            delay: (status.delay_minutes || 0) > 0 ? `Late by ${Math.floor((status.delay_minutes || 0) / 60)} hrs ${(status.delay_minutes || 0) % 60} mins` : 'Right Time',
            last_update_time: (status.last_updated || new Date()).toISOString()
          };
        }

        return this.getMockLiveStatus(trainNumber);
      }
    } catch (error) {
      console.error(`Error fetching live status for train ${trainNumber}:`, error);
      return this.fallbackEnabled ? this.getMockLiveStatus(trainNumber) : null;
    }
  }

  /**
   * Search stations by name or code
   */
  async searchStations(query: string): Promise<StationInfo[]> {
    try {
      if (!this.fallbackEnabled) {
        const url = `${this.baseUrl}/search/station/${encodeURIComponent(query)}/apikey/${this.apiKey}/`;
        const response: AxiosResponse<{ stations: StationInfo[] }> = await axios.get(url, {
          timeout: 8000
        });
        return response.data?.stations || [];
      } else {
        // Use database search first
        const dbStations = await prisma.stations.findMany({
          where: {
            OR: [
              { station_code: { contains: query.toUpperCase() } },
              { station_name: { contains: query, mode: 'insensitive' } }
            ]
          }
        });

        if (dbStations.length > 0) {
          return dbStations.map(s => ({
            station_code: s.station_code,
            station_name: s.station_name,
            latitude: s.latitude ? Number(s.latitude) : undefined,
            longitude: s.longitude ? Number(s.longitude) : undefined,
            zone: s.zone,
            state: s.state
          }));
        }

        return this.getMockStations(query);
      }
    } catch (error) {
      console.error(`Error searching stations for "${query}":`, error);
      return this.fallbackEnabled ? this.getMockStations(query) : [];
    }
  }

  /**
   * Sync train route data to database
   */
  async syncTrainRouteToDatabase(trainNumber: string): Promise<boolean> {
    try {
      const routeData = await this.getTrainRoute(trainNumber);
      if (!routeData) return false;

      // Check if route exists
      const existingRoute = await prisma.trains.findFirst({
        where: { train_number: trainNumber }
      });

      if (existingRoute) {
        console.log(`Route for train ${trainNumber} already exists, skipping.`);
        return true;
      }

      // Insert route
      const newRoute = await prisma.trains.create({
        data: {
          train_number: routeData.train_number,
          train_name: routeData.train_name,
          origin_station_id: routeData.from_station, // best-effort mapping
          destination_station_id: routeData.to_station,
          train_type_id: undefined as any,
          is_active: true
        }
      });

      console.log(`Synced route for train ${trainNumber} to database.`);
      return true;
    } catch (error) {
      console.error(`Error syncing train ${trainNumber} to database:`, error);
      return false;
    }
  }

  /**
   * Update live train status in database
   */
  async updateLiveStatusInDatabase(trainNumber: string, runningDate?: string): Promise<boolean> {
    try {
      const liveStatus = await this.getLiveTrainStatus(trainNumber, runningDate);
      if (!liveStatus) return false;

      const dateObj = runningDate ? new Date(runningDate) : new Date();
      const delayMinutes = this.parseDelayMinutes(liveStatus.delay);

      // Estimate coordinates (this is simplified - in production, use station coordinates + interpolation)
      const station = liveStatus.current_station ? await prisma.stations.findFirst({
        where: { station_code: liveStatus.current_station }
      }) : null;

      // Find the train first
      const train = await prisma.trains.findUnique({ where: { train_number: trainNumber } });
      if (!train) return false;

      // Determine scheduled_departure first (required by prisma schema)
      const scheduledDeparture = this.parseScheduledDepartureFromLive(liveStatus, dateObj);

      const trackData = {
          train_id: train.train_id,
          schedule_date: dateObj,
          current_station_id: station?.station_id || null,
          scheduled_departure: scheduledDeparture,
          last_updated: new Date(),
          latitude: station?.latitude ? Number(station.latitude) : null,
          longitude: station?.longitude ? Number(station.longitude) : null,
          delay_minutes: delayMinutes,
          current_status: this.normalizeTrainStatusEnum(liveStatus.delay)
      };
      // Upsert into train_tracking by unique composite (train_id, schedule_date)
      const existingTrack = await prisma.train_tracking.findFirst({ where: { train_id: trackData.train_id, schedule_date: dateObj } });
      if (existingTrack) {
        await prisma.train_tracking.update({ 
          where: { tracking_id: existingTrack.tracking_id }, 
          data: {
            train_id: trackData.train_id,
            schedule_date: trackData.schedule_date,
            current_station_id: trackData.current_station_id,
            scheduled_departure: trackData.scheduled_departure,
            last_updated: trackData.last_updated,
            latitude: trackData.latitude,
            longitude: trackData.longitude,
            delay_minutes: trackData.delay_minutes,
            current_status: trackData.current_status
          }
        });
      } else {
        await prisma.train_tracking.create({ 
          data: {
            train_id: trackData.train_id,
            schedule_date: trackData.schedule_date,
            current_station_id: trackData.current_station_id,
            scheduled_departure: trackData.scheduled_departure,
            last_updated: trackData.last_updated,
            latitude: trackData.latitude,
            longitude: trackData.longitude,
            delay_minutes: trackData.delay_minutes,
            current_status: trackData.current_status
          }
        });
      }

      console.log(`Updated live status for train ${trainNumber} on ${dateObj.toDateString()}.`);
      return true;
    } catch (error) {
      console.error(`Error updating live status for train ${trainNumber}:`, error);
      return false;
    }
  }

  private parseScheduledDepartureFromLive(liveStatus: LiveTrainStatus, scheduleDate: Date): Date {
    try {
      // Prefer explicit scheduled_departure from next_stations if available
      const sd = liveStatus.next_stations?.[0]?.scheduled_departure;
      if (sd && typeof sd === 'string') {
        const parsed = Date.parse(sd);
        if (!isNaN(parsed)) return new Date(parsed);

        // If the API returns time-only like "16:55", combine with scheduleDate
        const timeMatch = sd.match(/(\d{1,2}):(\d{2})/);
        if (timeMatch) {
          const hours = parseInt(timeMatch[1] ?? '0', 10);
          const minutes = parseInt(timeMatch[2] ?? '0', 10);
          const d = new Date(scheduleDate);
          d.setHours(hours);
          d.setMinutes(minutes);
          d.setSeconds(0);
          d.setMilliseconds(0);
          return d;
        }
      }

      // Fallback: try last_update_time
      if (liveStatus.last_update_time) {
        const parsedLast = Date.parse(liveStatus.last_update_time);
        if (!isNaN(parsedLast)) return new Date(parsedLast);
      }

      // Final fallback: use scheduleDate at start of day
      const fallback = new Date(scheduleDate);
      fallback.setHours(0, 0, 0, 0);
      return fallback;
    } catch (e) {
      const fallback = new Date(scheduleDate);
      fallback.setHours(0, 0, 0, 0);
      return fallback;
    }
  }

  // Helper methods
  private formatDateForAPI(date: Date): string {
    // Format: DD-MM-YYYY
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  private parseTravelTime(travelTime: string): number | null {
    // Parse "1h 25m" or "25m" format
    const match = travelTime.match(/(?:(\d+)h\s*)?(?:(\d+)m)?/);
    if (match) {
      const hours = parseInt(match[1] || '0');
      const minutes = parseInt(match[2] || '0');
      return hours * 60 + minutes;
    }
    return null;
  }

  private parseDelayMinutes(delay: string): number {
    if (delay.toLowerCase().includes('right time') || delay.toLowerCase().includes('on time')) {
      return 0;
    }
    
    const match = delay.match(/(\d+)\s*hrs?\s*(\d+)\s*mins?|(\d+)\s*mins?/i);
    if (match) {
      if (match[3]) {
        return parseInt(match[3]); // Just minutes
      } else {
        return (parseInt(match[1] || '0') * 60) + parseInt(match[2] || '0');
      }
    }
    return 0;
  }

  private classifyTrainType(trainName: string): string {
    const name = trainName.toLowerCase();
    if (name.includes('rajdhani') || name.includes('shatabdi') || name.includes('duronto')) return 'Express';
    if (name.includes('passenger') || name.includes('local')) return 'Passenger';
    if (name.includes('goods') || name.includes('freight')) return 'Freight';
    if (name.includes('express')) return 'Express';
    return 'Passenger';
  }

  private determineFrequency(runningDays: string[]): string {
    if (runningDays.length === 7) return 'Daily';
    if (runningDays.length >= 5) return 'Regular';
    return 'Weekly';
  }

  private normalizeTrainStatus(delay: string): string {
    if (delay.toLowerCase().includes('right time') || delay.toLowerCase().includes('on time')) {
      return 'on_time';
    }
    return 'delayed';
  }

  // Use correct enum values for train_status
  private normalizeTrainStatusEnum(delay: string): 'on_time' | 'delayed' | 'cancelled' | 'diverted' {
    if (delay.toLowerCase().includes('right time') || delay.toLowerCase().includes('on time')) {
      return 'on_time';
    }
    // You can add more logic for cancelled/diverted if needed
    return 'delayed';
  }

  // Mock/fallback data for development
  private getMockTrainRoute(trainNumber: string): TrainApiResponse {
    return {
      train_number: trainNumber,
      train_name: `Mock Train ${trainNumber}`,
      from_station: 'NDLS',
      to_station: 'CSTM',
      from_station_name: 'New Delhi',
      to_station_name: 'Mumbai CST',
      departure_time: '16:55',
      arrival_time: '08:55',
      travel_time: '16h 00m',
      distance: '1384',
      running_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      classes: ['1A', '2A', '3A']
    };
  }

  private getMockLiveStatus(trainNumber: string): LiveTrainStatus {
    const delay = Math.random() > 0.7 ? 'Late by 0 hrs 15 mins' : 'Right Time';
    return {
      train_number: trainNumber,
      train_name: `Mock Train ${trainNumber}`,
      running_date: this.formatDateForAPI(new Date()),
      current_station: 'PUNE',
      current_station_name: 'Pune Jn',
      delay: delay,
      last_update_time: new Date().toISOString()
    };
  }

  private getMockStations(query: string): StationInfo[] {
    const mockStations: StationInfo[] = [
      { station_code: 'NDLS', station_name: 'New Delhi', latitude: 28.6433, longitude: 77.2194, zone: 'NR', state: 'Delhi' },
      { station_code: 'CSTM', station_name: 'Mumbai CST', latitude: 18.9398, longitude: 72.8354, zone: 'CR', state: 'Maharashtra' },
      { station_code: 'PUNE', station_name: 'Pune Jn', latitude: 18.5204, longitude: 73.8567, zone: 'CR', state: 'Maharashtra' }
    ];
    
    return mockStations.filter(station => 
      station.station_name.toLowerCase().includes(query.toLowerCase()) ||
      station.station_code.toLowerCase().includes(query.toLowerCase())
    );
  }
}

export const railwayAPI = new IndianRailwayAPI();
export default railwayAPI;