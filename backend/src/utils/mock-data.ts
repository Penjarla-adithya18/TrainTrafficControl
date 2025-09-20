import { PrismaClient, Prisma } from '@prisma/client';

// Type definitions to match Prisma schema
type StationData = {
  station_code: string;
  station_name: string;
  latitude: number;
  longitude: number;
  zone: string;
  state: string;
  division: string;
};

type TrainRouteData = {
  train_number: string;
  train_name: string;
  from_station: string;
  to_station: string;
  departure_time: string;
  arrival_time: string;
  distance: string;
  travel_time: string;
  running_days: string[];
};

type LiveTrainStatusData = {
  train_number: string;
  running_date: string;
  current_station_code: string;
  current_latitude: number;
  current_longitude: number;
  delay_minutes: number;
  status: string;
  last_location_update: string;
};

const prisma = new PrismaClient();

// Type-safe helper function to calculate position
function calculatePosition(from: { latitude: Prisma.Decimal | null, longitude: Prisma.Decimal | null } | null, 
                         to: { latitude: Prisma.Decimal | null, longitude: Prisma.Decimal | null } | null, 
                         progress: number): { lat: number; long: number } | null {
  if (!from?.latitude || !from?.longitude || !to?.latitude || !to?.longitude) return null;
  
  const fromLat = Number(from.latitude);
  const fromLong = Number(from.longitude);
  const toLat = Number(to.latitude);
  const toLong = Number(to.longitude);
  
  const lat = fromLat + (toLat - fromLat) * progress;
  const long = fromLong + (toLong - fromLong) * progress;
  
  return { lat, long };
}

interface MockStation {
  station_code: string;
  station_name: string;
  latitude: number;
  longitude: number;
  zone: string;
  state: string;
  division: string;
  elevation_meters?: number;
  is_junction?: boolean;
  is_terminal?: boolean;
  platform_count?: number;
}

interface MockTrain {
  train_number: string;
  train_name: string;
  from_station: string;
  to_station: string;
  departure_time: string;
  arrival_time: string;
  train_type_id?: string;
}

const mockStations: MockStation[] = [
  {
    station_code: "NDLS",
    station_name: "New Delhi",
    latitude: 28.6419,
    longitude: 77.2192,
    zone: "NR",
    state: "Delhi",
    division: "Delhi"
  },
  {
    station_code: "MMCT",
    station_name: "Mumbai Central",
    latitude: 18.9398,
    longitude: 72.8196,
    zone: "WR",
    state: "Maharashtra",
    division: "Mumbai"
  },
  {
    station_code: "MAS",
    station_name: "Chennai Central",
    latitude: 13.0827,
    longitude: 80.2707,
    zone: "SR",
    state: "Tamil Nadu",
    division: "Chennai"
  },
  {
    station_code: "HWH",
    station_name: "Howrah Junction",
    latitude: 22.5857,
    longitude: 88.3425,
    zone: "ER",
    state: "West Bengal",
    division: "Howrah"
  }
];

const mockTrains: MockTrain[] = [
  {
    train_number: "12951",
    train_name: "Mumbai Rajdhani",
    from_station: "NDLS",
    to_station: "MMCT",
    departure_time: "16:25",
    arrival_time: "08:15"
  },
  {
    train_number: "12269",
    train_name: "Chennai Duronto",
    from_station: "NDLS",
    to_station: "MAS",
    departure_time: "15:55",
    arrival_time: "20:15"
  },
  {
    train_number: "12301",
    train_name: "Howrah Rajdhani",
    from_station: "NDLS",
    to_station: "HWH",
    departure_time: "16:50",
    arrival_time: "09:55"
  }
];

export async function initializeMockData() {
  try {
    // Initialize stations
    for (const station of mockStations) {
      const stationData = {
        ...station,
        elevation_meters: 0,
        is_junction: false,
        is_terminal: false,
        platform_count: 4
      };

      await prisma.stations.upsert({
        where: { station_code: station.station_code },
        update: stationData,
        create: stationData
      });
    }

    // Create a default train type if it doesn't exist
    const defaultTrainType = await prisma.train_types.upsert({
      where: { type_code: 'EXP' },
      update: {},
      create: {
        type_code: 'EXP',
        type_name: 'Express',
        category: 'express',
        max_speed_kmh: 120,
        typical_coaches: 12,
        typical_capacity: 1000
      }
    });

    // Initialize trains and tracking
    for (const train of mockTrains) {
      const fromStation = await prisma.stations.findUnique({
        where: { station_code: train.from_station }
      });
      
      const toStation = await prisma.stations.findUnique({
        where: { station_code: train.to_station }
      });

      if (!fromStation || !toStation) continue;

      // Create mock live status
      // Create train
      const trainData = await prisma.trains.upsert({
        where: { train_number: train.train_number },
        update: {
          train_name: train.train_name,
          train_type_id: defaultTrainType.type_id,
          origin_station_id: fromStation.station_id,
          destination_station_id: toStation.station_id
        },
        create: {
          train_number: train.train_number,
          train_name: train.train_name,
          train_type_id: defaultTrainType.type_id,
          origin_station_id: fromStation.station_id,
          destination_station_id: toStation.station_id
        }
      });

      // Create train tracking
      const trackingId = `tracking_${trainData.train_id}`;
      await prisma.train_tracking.upsert({
        where: { tracking_id: trackingId },
        update: {
          train_id: trainData.train_id,
          schedule_date: new Date(),
          current_station_id: fromStation.station_id,
          current_status: 'on_time',
          scheduled_departure: new Date(),
          delay_minutes: Math.floor(Math.random() * 30),
          speed_kmh: 60,
          latitude: fromStation.latitude,
          longitude: fromStation.longitude,
          last_updated: new Date()
        },
        create: {
          tracking_id: trackingId,
          train_id: trainData.train_id,
          schedule_date: new Date(),
          current_station_id: fromStation.station_id,
          current_status: 'on_time',
          scheduled_departure: new Date(),
          delay_minutes: Math.floor(Math.random() * 30),
          speed_kmh: 60,
          latitude: fromStation.latitude,
          longitude: fromStation.longitude,
          last_updated: new Date()
        }
      });
    }

    console.log('✅ Mock data initialized successfully');
  } catch (error) {
    console.error('Error initializing mock data:', error);
    throw error;
  }
}

export async function updateMockTrainPositions() {
  try {
    const trainTrackings = await prisma.train_tracking.findMany({
      include: {
        trains: {
          include: {
            stations_trains_origin_station_idTostations: true,
            stations_trains_destination_station_idTostations: true
          }
        }
      }
    });
    
    for (const tracking of trainTrackings) {
      const train = tracking.trains;
      if (!train) continue;

      const fromStation = train.stations_trains_origin_station_idTostations;
      const toStation = train.stations_trains_destination_station_idTostations;

      if (!fromStation || !toStation) continue;

      // Calculate position along route
      const progress = (Date.now() % (1000 * 60 * 60 * 16)) / (1000 * 60 * 60 * 16); // 16-hour cycle
      const position = calculatePosition(fromStation, toStation, progress);
      
      if (position) {
        // Update train position
        await prisma.train_tracking.update({
          where: { tracking_id: tracking.tracking_id },
          data: {
            latitude: position.lat,
            longitude: position.long,
            delay_minutes: Math.floor(Math.random() * 30),
            last_updated: new Date(),
            speed_kmh: 60
          }
        });
      }
    }
  } catch (error) {
    console.error('Error updating mock train positions:', error);
  }
}

export const getMockTrainsByZone = async (zone?: string) => {
  const whereClause = zone && zone !== 'ALL' 
    ? {
        current_station_id: {
          in: (await prisma.stations.findMany({
            where: { zone },
            select: { station_id: true }
          })).map(s => s.station_id)
        }
      }
    : {};

  return prisma.train_tracking.findMany({
    where: whereClause,
    include: {
      trains: {
        include: {
          stations_trains_origin_station_idTostations: true,
          stations_trains_destination_station_idTostations: true
        }
      },
      stations: {
        select: { station_name: true, latitude: true, longitude: true, zone: true }
      }
    }
  });
};