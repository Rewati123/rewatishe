// app/api/tracking/scheduler/route.js
import { NextResponse } from 'next/server';
import { getTrackingScheduler } from '@/lib/services/server/tracking-scheduler';

/**
 * GET - Get scheduler status
 */
export async function GET(request) {
  try {
    const scheduler = getTrackingScheduler();
    const status = scheduler.getStatus();

    return NextResponse.json({
      success: true,
      data: status,
      metadata: { 
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Failed to get scheduler status:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get scheduler status',
        details: error.message,
        metadata: { timestamp: new Date().toISOString() }
      },
      { status: 500 }
    );
  }
}

/**
 * POST - Control scheduler operations
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { action, interval } = body;

    const scheduler = getTrackingScheduler();

    switch (action) {
      case 'start':
        scheduler.start();
        return NextResponse.json({
          success: true,
          data: { 
            message: 'Scheduler started',
            status: scheduler.getStatus()
          },
          metadata: { timestamp: new Date().toISOString() }
        });

      case 'stop':
        scheduler.stop();
        return NextResponse.json({
          success: true,
          data: { 
            message: 'Scheduler stopped',
            status: scheduler.getStatus()
          },
          metadata: { timestamp: new Date().toISOString() }
        });

      case 'restart':
        scheduler.stop();
        setTimeout(() => scheduler.start(), 1000);
        return NextResponse.json({
          success: true,
          data: { 
            message: 'Scheduler restarted',
            status: scheduler.getStatus()
          },
          metadata: { timestamp: new Date().toISOString() }
        });

      case 'trigger':
        const result = await scheduler.triggerManualSync();
        return NextResponse.json({
          success: true,
          data: { 
            message: 'Manual sync triggered',
            syncResult: result,
            status: scheduler.getStatus()
          },
          metadata: { timestamp: new Date().toISOString() }
        });

      case 'update_interval':
        if (!interval || interval < 1) {
          return NextResponse.json(
            {
              success: false,
              error: 'Invalid interval. Must be at least 1 minute.',
              metadata: { timestamp: new Date().toISOString() }
            },
            { status: 400 }
          );
        }
        
        scheduler.updateInterval(interval);
        return NextResponse.json({
          success: true,
          data: { 
            message: `Interval updated to ${interval} minutes`,
            status: scheduler.getStatus()
          },
          metadata: { timestamp: new Date().toISOString() }
        });

      case 'stats':
        scheduler.logStats();
        return NextResponse.json({
          success: true,
          data: { 
            message: 'Stats logged to console',
            status: scheduler.getStatus()
          },
          metadata: { timestamp: new Date().toISOString() }
        });

      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid action. Supported actions: start, stop, restart, trigger, update_interval, stats',
            metadata: { timestamp: new Date().toISOString() }
          },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('❌ Scheduler operation failed:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Scheduler operation failed',
        details: error.message,
        metadata: { timestamp: new Date().toISOString() }
      },
      { status: 500 }
    );
  }
}
