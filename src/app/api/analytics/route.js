import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Url from '@/models/Url';
import Click from '@/models/Click';

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const shortCode = searchParams.get('shortCode');

    if (shortCode) {
      // Fetch details for a specific URL
      const urlDoc = await Url.findOne({ shortCode });
      if (!urlDoc) {
        return NextResponse.json({ error: 'URL not found' }, { status: 404 });
      }

      // Fetch click analytics for the last 7 days (including today)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      // Set to start of day in local/UTC timezone to capture the entire day
      sevenDaysAgo.setHours(0, 0, 0, 0);

      const clicksOverTime = await Click.aggregate([
        { 
          $match: { 
            shortCode,
            timestamp: { $gte: sevenDaysAgo }
          } 
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
            clicks: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]);

      // Browser stats
      const browsers = await Click.aggregate([
        { $match: { shortCode } },
        {
          $group: {
            _id: '$browser',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]);

      // Device stats
      const devices = await Click.aggregate([
        { $match: { shortCode } },
        {
          $group: {
            _id: '$device',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]);

      // Referrer stats
      const referrers = await Click.aggregate([
        { $match: { shortCode } },
        {
          $group: {
            _id: '$referrer',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]);

      // Recent click log (last 10 clicks)
      const recentClicks = await Click.find({ shortCode })
        .sort({ timestamp: -1 })
        .limit(10);

      return NextResponse.json({
        url: urlDoc,
        analytics: {
          clicksOverTime,
          browsers,
          devices,
          referrers,
          recentClicks
        }
      });
    } else {
      // Fetch general list of URLs and aggregate summary stats
      const urls = await Url.find().sort({ createdAt: -1 });
      
      const totalUrls = urls.length;
      const totalClicks = urls.reduce((sum, url) => sum + (url.clicks || 0), 0);

      // Aggregate browsers across all URLs
      const topBrowsers = await Click.aggregate([
        {
          $group: {
            _id: '$browser',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ]);

      // Aggregate referrers across all URLs
      const topReferrers = await Click.aggregate([
        {
          $group: {
            _id: '$referrer',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ]);

      return NextResponse.json({
        urls,
        stats: {
          totalUrls,
          totalClicks,
          topBrowsers,
          topReferrers
        }
      });
    }
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
