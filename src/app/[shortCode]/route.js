import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Url from '@/models/Url';
import Click from '@/models/Click';

function parseUserAgent(uaString) {
  let browser = 'Other';
  let device = 'Desktop';

  if (!uaString) return { browser, device };

  if (/mobile/i.test(uaString)) {
    device = 'Mobile';
  } else if (/tablet|ipad|playbook|silk/i.test(uaString)) {
    device = 'Tablet';
  }

  if (/chrome|crios/i.test(uaString) && !/edge|edg/i.test(uaString) && !/opr|opera/i.test(uaString)) {
    browser = 'Chrome';
  } else if (/safari/i.test(uaString) && !/chrome|crios/i.test(uaString) && !/edge|edg/i.test(uaString)) {
    browser = 'Safari';
  } else if (/firefox|fxios/i.test(uaString)) {
    browser = 'Firefox';
  } else if (/edge|edg/i.test(uaString)) {
    browser = 'Edge';
  } else if (/opr|opera/i.test(uaString)) {
    browser = 'Opera';
  }

  return { browser, device };
}

function parseReferrer(referrerHeader) {
  if (!referrerHeader) return 'Direct';
  try {
    const url = new URL(referrerHeader);
    let host = url.hostname.replace('www.', '');
    if (host.includes('google')) return 'Google';
    if (host.includes('facebook') || host.includes('fb')) return 'Facebook';
    if (host.includes('twitter') || host.includes('t.co')) return 'Twitter';
    if (host.includes('linkedin')) return 'LinkedIn';
    if (host.includes('github')) return 'GitHub';
    return host;
  } catch (e) {
    return 'Other';
  }
}

export async function GET(request, context) {
  // In Next.js 15+, context.params is a Promise and must be awaited
  const params = await context.params;
  const shortCode = params.shortCode;

  // Safeguard for reserved paths or static files
  const reserved = ['favicon.ico', 'api', '_next', 'analytics', 'static'];
  if (reserved.includes(shortCode) || shortCode.includes('.')) {
    return new Response(null, { status: 404 });
  }

  try {
    await connectDB();

    // Find the original URL
    const urlDoc = await Url.findOne({ shortCode });

    if (!urlDoc) {
      // If code not found, redirect to home page with error parameter
      return NextResponse.redirect(new URL('/?error=notfound', request.url));
    }

    // Extract headers for analytics
    const headersList = request.headers;
    const userAgentHeader = headersList.get('user-agent') || '';
    const referrerHeader = headersList.get('referer') || '';
    const xForwardedFor = headersList.get('x-forwarded-for') || '';
    const ip = xForwardedFor ? xForwardedFor.split(',')[0].trim() : 'Unknown';

    const { browser, device } = parseUserAgent(userAgentHeader);
    const referrer = parseReferrer(referrerHeader);

    // Save click analytics and increment click count
    await Promise.all([
      Click.create({
        shortCode,
        browser,
        device,
        referrer,
        ip,
      }),
      Url.updateOne({ shortCode }, { $inc: { clicks: 1 } })
    ]);

    // Redirect to original URL
    return NextResponse.redirect(urlDoc.originalUrl);
  } catch (error) {
    console.error('Redirect error:', error);
    return NextResponse.redirect(new URL('/', request.url));
  }
}
