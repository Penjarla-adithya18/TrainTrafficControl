// Background service to sync live train data
// Runs periodically to fetch real-world train positions via Indian Rail APIs

import cron from 'node-cron';
import railwayAPI from './railway-api';
import prisma from '../lib/prisma';

export class TrainTrackingService {
  private isRunning = false;
  private trackedTrains: string[] = [];
  private updateInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Load tracked trains from environment or database
    this.trackedTrains = process.env.TRACKED_TRAINS?.split(',') || [
      '12951', '12952', // Mumbai Rajdhani
      '12301', '12302', // Howrah Rajdhani  
      '12009', '12010', // Shatabdi Express
      '12841', '12842', // Coromandel Express
      '11301', '11302', // Udyan Express
      '12621', '12622', // Tamil Nadu Express
      '16031', '16032', // Andaman Express
      '12715', '12716', // Pinakini Express
      '12759', '12760'  // Charminar Express
    ];
  }

  /**
   * Start the tracking service
   */
  start(): void {
    if (this.isRunning) {
      console.log('Train tracking service is already running');
      return;
    }

    console.log(`🚂 Starting train tracking service for ${this.trackedTrains.length} trains`);
    this.isRunning = true;

    // Initial sync
    this.syncAllTrains();

    // Schedule periodic updates every 5 minutes
    this.updateInterval = setInterval(() => {
      this.syncAllTrains();
    }, 5 * 60 * 1000);

    // Schedule daily route sync at 2 AM
    cron.schedule('0 2 * * *', () => {
      console.log('🔄 Running daily route sync...');
      this.syncAllRoutes();
    });

    console.log('✅ Train tracking service started');
  }

  /**
   * Stop the tracking service
   */
  stop(): void {
    if (!this.isRunning) return;

    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }

    this.isRunning = false;
    console.log('🛑 Train tracking service stopped');
  }

  /**
   * Add train to tracking list
   */
  addTrain(trainNumber: string): void {
    if (!this.trackedTrains.includes(trainNumber)) {
      this.trackedTrains.push(trainNumber);
      console.log(`➕ Added train ${trainNumber} to tracking`);
      
      // Immediately sync this train
      this.syncTrainLiveStatus(trainNumber);
    }
  }

  /**
   * Remove train from tracking
   */
  removeTrain(trainNumber: string): void {
    const index = this.trackedTrains.indexOf(trainNumber);
    if (index > -1) {
      this.trackedTrains.splice(index, 1);
      console.log(`➖ Removed train ${trainNumber} from tracking`);
    }
  }

  /**
   * Get list of tracked trains
   */
  getTrackedTrains(): string[] {
    return [...this.trackedTrains];
  }

  /**
   * Sync all tracked trains
   */
  private async syncAllTrains(): Promise<void> {
    console.log(`🔄 Syncing ${this.trackedTrains.length} tracked trains...`);
    
    const promises = this.trackedTrains.map(trainNumber => 
      this.syncTrainLiveStatus(trainNumber).catch(error => {
        console.error(`❌ Failed to sync train ${trainNumber}:`, error.message);
      })
    );

    await Promise.allSettled(promises);
    console.log('✅ Train sync completed');
  }

  /**
   * Sync live status for a specific train
   */
  private async syncTrainLiveStatus(trainNumber: string): Promise<void> {
    try {
      const success = await railwayAPI.updateLiveStatusInDatabase(trainNumber);
      if (success) {
        console.log(`✅ Updated live status for train ${trainNumber}`);
      } else {
        console.warn(`⚠️ No live data available for train ${trainNumber}`);
      }
    } catch (error: any) {
      console.error(`❌ Error syncing train ${trainNumber}:`, error.message);
    }
  }

  /**
   * Sync route information for all tracked trains
   */
  private async syncAllRoutes(): Promise<void> {
    console.log('🛤️ Syncing route information for tracked trains...');
    
    const promises = this.trackedTrains.map(trainNumber =>
      railwayAPI.syncTrainRouteToDatabase(trainNumber).catch(error => {
        console.error(`❌ Failed to sync route for train ${trainNumber}:`, error.message);
      })
    );

    await Promise.allSettled(promises);
    console.log('✅ Route sync completed');
  }

  /**
   * Get tracking statistics
   */
  async getTrackingStats(): Promise<{
    totalTracked: number;
    activeToday: number;
    lastUpdate: Date | null;
    avgDelay: number;
  }> {
    try {
      // Use today's date at midnight (safe Date object)
      const todayDate = new Date();
      todayDate.setHours(0, 0, 0, 0);

      // Resolve train_ids for trackedTrains
      const trains = await prisma.trains.findMany({ where: { train_number: { in: this.trackedTrains } }, select: { train_id: true } });
      const trainIds = trains.map(t => t.train_id);

      if (trainIds.length === 0) {
        return {
          totalTracked: this.trackedTrains.length,
          activeToday: 0,
          lastUpdate: null,
          avgDelay: 0
        };
      }

      const activeTrains = await prisma.train_tracking.count({
        where: {
          train_id: { in: trainIds },
          schedule_date: todayDate
        }
      });

      const lastUpdate = await prisma.train_tracking.findFirst({
        where: { train_id: { in: trainIds } },
        orderBy: { last_updated: 'desc' },
        select: { last_updated: true }
      });

      const avgDelayResult = await prisma.train_tracking.aggregate({
        where: {
          train_id: { in: trainIds },
          schedule_date: todayDate
        },
        _avg: { delay_minutes: true }
      });

      return {
        totalTracked: this.trackedTrains.length,
        activeToday: activeTrains,
        lastUpdate: lastUpdate?.last_updated || null,
        avgDelay: (avgDelayResult._avg.delay_minutes ?? 0) as number
      };
    } catch (error) {
      console.error('Error getting tracking stats:', error);
      return {
        totalTracked: this.trackedTrains.length,
        activeToday: 0,
        lastUpdate: null,
        avgDelay: 0
      };
    }
  }

  /**
   * Manual sync trigger (for API endpoint)
   */
  async manualSync(trainNumber?: string): Promise<{ success: boolean; message: string }> {
    try {
      if (trainNumber) {
        await this.syncTrainLiveStatus(trainNumber);
        return { success: true, message: `Train ${trainNumber} synced successfully` };
      } else {
        await this.syncAllTrains();
        return { success: true, message: 'All tracked trains synced successfully' };
      }
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  }

  /**
   * Clean old tracking data (older than 7 days)
   */
  async cleanOldData(): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 7);

      const deleted = await prisma.train_tracking.deleteMany({
        where: {
          schedule_date: { lt: cutoffDate }
        }
      });

      console.log(`🧹 Cleaned ${deleted.count} old tracking records`);
    } catch (error) {
      console.error('Error cleaning old data:', error);
    }
  }
}

// Singleton instance
export const trainTrackingService = new TrainTrackingService();
export default trainTrackingService;