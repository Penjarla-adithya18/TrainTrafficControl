// API routes for train tracking
import { Router } from 'express';
import railwayAPI from '../services/railway-api';
import trainTrackingService from '../services/train-tracking';

const router = Router();

// Get all live trains (optionally filtered by zone)
router.get('/live-trains', async (req, res) => {
  try {
    const { zone } = req.query;
    const data = await railwayAPI.getTrainsByZone(zone as string);
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Get train route details
router.get('/trains/:trainNumber/route', async (req, res) => {
  try {
    const route = await railwayAPI.getTrainRoute(req.params.trainNumber);
    if (route) {
      res.json({ success: true, data: route });
    } else {
      res.status(404).json({ success: false, error: 'Train route not found' });
    }
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Get live status of a specific train
router.get('/trains/:trainNumber/live', async (req, res) => {
  try {
    const status = await railwayAPI.getLiveTrainStatus(req.params.trainNumber);
    if (status) {
      res.json({ success: true, data: status });
    } else {
      res.status(404).json({ success: false, error: 'Train status not found' });
    }
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Search stations
router.get('/stations/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ success: false, error: 'Search query required' });
    }
    const stations = await railwayAPI.searchStations(q as string);
    return res.json({ success: true, data: stations });
  } catch (e: any) {
    return res.status(500).json({ success: false, error: e.message });
  }
});

// Get tracking service stats
router.get('/tracking/stats', async (req, res) => {
  try {
    const stats = await trainTrackingService.getTrackingStats();
    res.json({ success: true, data: stats });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

export default router;