import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Url from '@/models/Url';
import QRCode from 'qrcode';

async function getPageTitle(url) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (!res.ok) return null;
    const text = await res.text();
    const match = text.match(/<title[^>]*>([^<]+)<\/title>/i);
    return match ? match[1].trim() : null;
  } catch (error) {
    return null;
  }
}

function generateShortCode(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function POST(request) {
  try {
    await connectDB();
    const { originalUrl, customCode } = await request.json();

    if (!originalUrl) {
      return NextResponse.json({ error: 'Original URL is required' }, { status: 400 });
    }

    // Validate URL structure
    let formattedUrl = originalUrl.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    try {
      new URL(formattedUrl);
    } catch (e) {
      return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
    }

    let shortCode = customCode ? customCode.trim() : '';

    if (shortCode) {
      // Validate custom code
      if (!/^[a-zA-Z0-9_-]{3,15}$/.test(shortCode)) {
        return NextResponse.json({ 
          error: 'Custom code must be alphanumeric (3-15 chars, hyphens/underscores allowed)' 
        }, { status: 400 });
      }

      // Check availability
      const existing = await Url.findOne({ shortCode });
      if (existing) {
        return NextResponse.json({ error: 'Custom code is already taken' }, { status: 400 });
      }
    } else {
      // Generate a unique code
      let isUnique = false;
      let attempts = 0;
      while (!isUnique && attempts < 10) {
        shortCode = generateShortCode();
        const existing = await Url.findOne({ shortCode });
        if (!existing) {
          isUnique = true;
        }
        attempts++;
      }
      if (!isUnique) {
        return NextResponse.json({ error: 'Failed to generate a unique short link. Please try again.' }, { status: 500 });
      }
    }

    // Fetch page title
    let title = await getPageTitle(formattedUrl);
    if (!title) {
      try {
        title = new URL(formattedUrl).hostname;
      } catch (e) {
        title = 'Untitled Link';
      }
    }

    // Construct full short URL for QR code
    const origin = request.nextUrl.origin;
    const shortUrl = `${origin}/${shortCode}`;

    // Generate QR code (data URI)
    let qrCode = '';
    try {
      qrCode = await QRCode.toDataURL(shortUrl, {
        margin: 2,
        width: 300,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      });
    } catch (qrErr) {
      console.error('QR code generation failed:', qrErr);
    }

    // Save to Database
    const newUrl = await Url.create({
      originalUrl: formattedUrl,
      shortCode,
      title,
      qrCode,
    });

    return NextResponse.json(newUrl, { status: 201 });
  } catch (error) {
    console.error('Shorten error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
