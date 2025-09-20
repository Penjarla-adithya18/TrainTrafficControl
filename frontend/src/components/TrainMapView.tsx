import React, { useState, useEffect, useCallback } from 'react';
import type { ChangeEvent, KeyboardEvent, ReactElement } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Chip,
  Stack,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Train,
  Search,
  Refresh,
  LocationOn,
  Schedule,
  Speed
} from '@mui/icons-material';

// Import Leaflet CSS first
import 'leaflet/dist/leaflet.css';

// Then import Leaflet and React-Leaflet components
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  iconRetinaUrl: iconRetina,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface LiveTrainPosition {
  id: string;
  train_number: string;
  running_date: string;
  current_station_code: string;
  current_latitude: number;
  current_longitude: number;
  delay_minutes: number;
  status: string;
  last_location_update: string;
  stations_live_train_status_current_station_codeTostation?: {
    station_name: string;
    latitude: number;
    longitude: number;
    zone: string;
  };
}

interface TrainRoute {
  train_number: string;
  train_name: string;
  from_station: string;
  to_station: string;
  from_station_name: string;
  to_station_name: string;
  departure_time: string;
  arrival_time: string;
  distance: string;
  travel_time: string;
}

interface LiveTrainStatus {
  train_number: string;
  train_name: string;
  running_date: string;
  current_station: string;
  current_station_name: string;
  delay: string;
  last_update_time: string;
}

const TrainMapView: React.FC = () => {
  const [liveTrains, setLiveTrains] = useState<LiveTrainPosition[]>([]);
  const [selectedTrain, setSelectedTrain] = useState<string>('');
  const [trainRoute, setTrainRoute] = useState<TrainRoute | null>(null);
  const [liveStatus, setLiveStatus] = useState<LiveTrainStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTrain, setSearchTrain] = useState('');
  const [selectedZone, setSelectedZone] = useState<string>('ALL');
  const [mapCenter, setMapCenter] = useState<[number, number]>([20.5937, 78.9629]); // Center of India
  const [mapZoom, setMapZoom] = useState(5);

  const zones = ['ALL', 'NR', 'WR', 'SR', 'ER', 'CR', 'SCR', 'SWR', 'NCR', 'ECR'];

  // Custom train icon
  const trainSvgString = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
      <path fill="#2196F3" d="M12,2C8,2 5,5 5,9L5,18C5,19.1 5.9,20 7,20L8.5,20L7.5,21L8.5,22L10.5,20L13.5,20L15.5,22L16.5,21L15.5,20L17,20C18.1,20 19,19.1 19,18L19,9C19,5 16,2 12,2M7.5,17A1.5,1.5 0 0,1 6,15.5A1.5,1.5 0 0,1 7.5,14A1.5,1.5 0 0,1 9,15.5A1.5,1.5 0 0,1 7.5,17M16.5,17A1.5,1.5 0 0,1 15,15.5A1.5,1.5 0 0,1 16.5,14A1.5,1.5 0 0,1 18,15.5A1.5,1.5 0 0,1 16.5,17M7,11L7,8L17,8L17,11L7,11Z"/>
    </svg>
  `;
  const trainIconUrl = 'data:image/svg+xml;base64,' + window.btoa(unescape(encodeURIComponent(trainSvgString)));
  
  const trainIcon = new L.Icon({
    iconUrl: trainIconUrl,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  });

  // Delayed train icon (red color)
  const delayedTrainSvgString = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
      <path fill="#FF5722" d="M12,2C8,2 5,5 5,9L5,18C5,19.1 5.9,20 7,20L8.5,20L7.5,21L8.5,22L10.5,20L13.5,20L15.5,22L16.5,21L15.5,20L17,20C18.1,20 19,19.1 19,18L19,9C19,5 16,2 12,2M7.5,17A1.5,1.5 0 0,1 6,15.5A1.5,1.5 0 0,1 7.5,14A1.5,1.5 0 0,1 9,15.5A1.5,1.5 0 0,1 7.5,17M16.5,17A1.5,1.5 0 0,1 15,15.5A1.5,1.5 0 0,1 16.5,14A1.5,1.5 0 0,1 18,15.5A1.5,1.5 0 0,1 16.5,17M7,11L7,8L17,8L17,11L7,11Z"/>
    </svg>
  `;
  const delayedTrainIconUrl = 'data:image/svg+xml;base64,' + window.btoa(unescape(encodeURIComponent(delayedTrainSvgString)));
  
  const delayedTrainIcon = new L.Icon({
    iconUrl: delayedTrainIconUrl,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32]
  });

  // Fetch live trains data
  const fetchLiveTrains = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams();
      if (selectedZone !== 'ALL') params.append('zone', selectedZone);
      params.append('limit', '100');

      const response = await fetch(`/api/live-trains?${params.toString()}`);
      const data = await response.json();
      
      if (data.success) {
        setLiveTrains(data.data);
      } else {
        setError(data.error || 'Failed to fetch live trains');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  }, [selectedZone]);

  // Search for specific train
  const searchTrainData = async () => {
    if (!searchTrain.trim()) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch route data
      const routeResponse = await fetch(`/api/trains/${searchTrain}/route`);
      const routeData = await routeResponse.json();
      
      if (routeData.success) {
        setTrainRoute(routeData.data);
      }

      // Fetch live status
      const liveResponse = await fetch(`/api/trains/${searchTrain}/live`);
      const liveData = await liveResponse.json();
      
      if (liveData.success) {
        setLiveStatus(liveData.data);
      }

      setSelectedTrain(searchTrain);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch train data');
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh live data
  useEffect(() => {
    fetchLiveTrains();
    const interval = setInterval(fetchLiveTrains, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [fetchLiveTrains]);

  const getTrainIcon = (train: LiveTrainPosition) => {
    return train.delay_minutes > 15 ? delayedTrainIcon : trainIcon;
  };

  const getDelayColor = (delayMinutes: number) => {
    if (delayMinutes === 0) return 'success';
    if (delayMinutes <= 15) return 'warning';
    return 'error';
  };

  const formatLastUpdate = (timestamp: string) => {
    const now = new Date();
    const update = new Date(timestamp);
    const diffMinutes = Math.floor((now.getTime() - update.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    return `${diffHours}h ${diffMinutes % 60}m ago`;
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header Controls */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center">
            <Typography variant="h5" component="h1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Train color="primary" />
              Live Train Tracking
            </Typography>
            
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', flexGrow: 1 }}>
              <TextField
                size="small"
                label="Train Number"
                value={searchTrain}
                onChange={(e) => setSearchTrain(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchTrainData()}
                placeholder="e.g., 12951"
                sx={{ minWidth: 150 }}
              />
              
              <Button
                variant="contained"
                onClick={searchTrainData}
                startIcon={<Search />}
                disabled={loading || !searchTrain.trim()}
              >
                Search
              </Button>

              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Zone</InputLabel>
                <Select
                  value={selectedZone}
                  label="Zone"
                  onChange={(e) => setSelectedZone(e.target.value)}
                >
                  {zones.map(zone => (
                    <MenuItem key={zone} value={zone}>{zone}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Tooltip title="Refresh live data">
                <IconButton onClick={fetchLiveTrains} disabled={loading}>
                  <Refresh />
                </IconButton>
              </Tooltip>

              <Chip 
                icon={<Train />}
                label={`${liveTrains.length} Live Trains`}
                color="primary"
                variant="outlined"
              />
            </Box>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Map and Train Info */}
      <Box sx={{ display: 'flex', flexGrow: 1, gap: 2, minHeight: 0 }}>
        {/* Map */}
        <Card sx={{ flex: 1, minHeight: 0 }}>
          <CardContent sx={{ height: '100%', p: 0 }}>
            <MapContainer
              center={mapCenter}
              zoom={mapZoom}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {/* Live train markers */}
              {liveTrains.map((train) => (
                train.current_latitude && train.current_longitude && (
                  <Marker
                    key={`${train.train_number}-${train.running_date}`}
                    position={[train.current_latitude, train.current_longitude]}
                    icon={getTrainIcon(train)}
                  >
                    <Popup>
                      <Box sx={{ minWidth: 200 }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          Train {train.train_number}
                        </Typography>
                        <Typography variant="body2">
                          Current: {train.stations_live_train_status_current_station_codeTostation?.station_name || train.current_station_code}
                        </Typography>
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          <Chip
                            size="small"
                            label={train.delay_minutes === 0 ? 'On Time' : `+${train.delay_minutes}m`}
                            color={getDelayColor(train.delay_minutes)}
                          />
                          <Chip
                            size="small"
                            label={train.status}
                            variant="outlined"
                          />
                        </Stack>
                        <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                          Updated: {formatLastUpdate(train.last_location_update)}
                        </Typography>
                      </Box>
                    </Popup>
                  </Marker>
                )
              ))}
            </MapContainer>
          </CardContent>
        </Card>

        {/* Train Details Sidebar */}
        {(trainRoute || liveStatus) && (
          <Card sx={{ width: 350, minHeight: 0, overflow: 'auto' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Train {selectedTrain}
              </Typography>

              {trainRoute && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" color="primary" gutterBottom>
                    Route Information
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>{trainRoute.train_name}</strong>
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    {trainRoute.from_station_name} → {trainRoute.to_station_name}
                  </Typography>
                  <Stack direction="row" spacing={2} sx={{ mb: 1 }}>
                    <Chip size="small" icon={<Schedule />} label={`${trainRoute.departure_time} - ${trainRoute.arrival_time}`} />
                    <Chip size="small" icon={<Speed />} label={`${trainRoute.distance} km`} />
                  </Stack>
                  <Typography variant="caption">
                    Journey Time: {trainRoute.travel_time}
                  </Typography>
                </Box>
              )}

              {liveStatus && (
                <Box>
                  <Typography variant="subtitle2" color="primary" gutterBottom>
                    Live Status
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <LocationOn sx={{ fontSize: 16, verticalAlign: 'middle', mr: 0.5 }} />
                    Current: {liveStatus.current_station_name}
                  </Typography>
                  <Chip
                    size="small"
                    label={liveStatus.delay}
                    color={liveStatus.delay.toLowerCase().includes('right time') ? 'success' : 'warning'}
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="caption" display="block">
                    Last Update: {new Date(liveStatus.last_update_time).toLocaleString()}
                  </Typography>
                </Box>
              )}

              {loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                  <CircularProgress size={24} />
                </Box>
              )}
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
};

export default TrainMapView;