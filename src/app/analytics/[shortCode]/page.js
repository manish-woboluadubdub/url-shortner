'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';

export default function Analytics({ params: paramsPromise }) {
  const params = use(paramsPromise);
  const { shortCode } = params;

  const [urlDoc, setUrlDoc] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notification, setNotification] = useState('');

  useEffect(() => {
    fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shortCode]);

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/analytics?shortCode=${shortCode}`);
      if (!res.ok) throw new Error('Failed to load analytics details');
      const data = await res.json();
      setUrlDoc(data.url);
      setAnalytics(data.analytics);
    } catch (err) {
      console.error(err);
      showToast('Error loading analytics.');
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (message) => {
    setNotification(message);
    setTimeout(() => {
      setNotification('');
    }, 3000);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!');
  };

  const getOrigin = () => {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return '';
  };

  // Helper to structure 7-day data
  const getTimelineData = () => {
    if (!analytics || !analytics.clicksOverTime) return [];

    // Generate dates for the last 7 days
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      days.push({
        dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        clicks: 0
      });
    }

    // Merge actual click logs
    analytics.clicksOverTime.forEach((item) => {
      const match = days.find((day) => day.dateStr === item._id);
      if (match) {
        match.clicks = item.clicks;
      }
    });

    return days;
  };

  if (isLoading) {
    return (
      <div className="container" style={{ textAlign: 'center', paddingTop: '6rem', color: 'var(--text-muted)' }}>
        <p>Loading analytics data...</p>
      </div>
    );
  }

  if (!urlDoc || !analytics) {
    return (
      <div className="container" style={{ textAlign: 'center', paddingTop: '6rem' }}>
        <h2>Analytics Not Found</h2>
        <p style={{ margin: '1rem 0', color: 'var(--text-muted)' }}>We couldn't retrieve statistics for this short code.</p>
        <Link href="/" className="btn btn-primary">Return to Dashboard</Link>
      </div>
    );
  }

  const timelineData = getTimelineData();
  const maxClicks = Math.max(...timelineData.map((d) => d.clicks), 1);
  const shortUrl = `${getOrigin()}/${urlDoc.shortCode}`;

  // Helper to format timestamps
  const formatTime = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="container">
      {/* Back button and title */}
      <div className="back-bar">
        <Link href="/" className="btn btn-secondary icon-text-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Back to Dashboard
        </Link>
      </div>

      <header className="analytics-header glass" style={{ padding: '2rem' }}>
        <div className="analytics-title-group">
          <div>
            <h1 style={{ fontSize: '2rem', fontFamily: 'var(--font-heading)' }} className="gradient-text">
              {urlDoc.title || 'Link Analytics'}
            </h1>
            <span className="analytics-subtitle">{urlDoc.originalUrl}</span>
          </div>
          <div>
            <span className="badge badge-clicks" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
              {urlDoc.clicks || 0} Total Clicks
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Short Link:</span>
          <a href={shortUrl} target="_blank" rel="noreferrer" className="short-url-cell" style={{ fontSize: '1.1rem' }}>
            {shortUrl}
          </a>
          <button 
            onClick={() => copyToClipboard(shortUrl)} 
            className="btn btn-secondary btn-icon"
            style={{ width: '32px', height: '32px' }}
            title="Copy link"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>
        </div>
      </header>

      {/* Main timeline chart */}
      <section className="charts-grid charts-grid-main" style={{ marginBottom: '1.5rem' }}>
        <div className="chart-card glass">
          <div className="chart-title">
            <span>Activity Timeline</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Last 7 Days</span>
          </div>
          
          <div className="timeline-chart-container">
            {timelineData.map((day, idx) => {
              const heightPct = (day.clicks / maxClicks) * 100;
              return (
                <div key={idx} className="timeline-bar-wrapper">
                  <div className="timeline-bar-tooltip">
                    {day.clicks} click{day.clicks !== 1 ? 's' : ''} on {day.dateStr}
                  </div>
                  <div 
                    className="timeline-bar" 
                    style={{ height: `${Math.max(heightPct, 3)}%` }}
                  />
                  <span className="timeline-label">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Device breakdown */}
        <div className="chart-card glass">
          <div className="chart-title">Device Breakdown</div>
          <div className="breakdown-list">
            {analytics.devices.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>
                No device logs yet
              </div>
            ) : (
              analytics.devices.map((device, idx) => {
                const total = analytics.devices.reduce((sum, d) => sum + d.count, 0);
                const percent = total > 0 ? (device.count / total) * 100 : 0;
                return (
                  <div key={idx} className="breakdown-item">
                    <div className="breakdown-header">
                      <span className="breakdown-name">{device._id}</span>
                      <span className="breakdown-count">{device.count} ({Math.round(percent)}%)</span>
                    </div>
                    <div className="breakdown-progress-bg">
                      <div className="breakdown-progress-fill device" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Browser and Referrer section */}
      <section className="charts-grid charts-grid-main" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* Browser Stats */}
        <div className="chart-card glass">
          <div className="chart-title">Top Browsers</div>
          <div className="breakdown-list">
            {analytics.browsers.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>
                No browser logs yet
              </div>
            ) : (
              analytics.browsers.map((browser, idx) => {
                const total = analytics.browsers.reduce((sum, b) => sum + b.count, 0);
                const percent = total > 0 ? (browser.count / total) * 100 : 0;
                return (
                  <div key={idx} className="breakdown-item">
                    <div className="breakdown-header">
                      <span className="breakdown-name">{browser._id}</span>
                      <span className="breakdown-count">{browser.count} ({Math.round(percent)}%)</span>
                    </div>
                    <div className="breakdown-progress-bg">
                      <div className="breakdown-progress-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Referrers */}
        <div className="chart-card glass">
          <div className="chart-title">Referrer Sources</div>
          <div className="breakdown-list">
            {analytics.referrers.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>
                No referrer logs yet
              </div>
            ) : (
              analytics.referrers.map((referrer, idx) => {
                const total = analytics.referrers.reduce((sum, r) => sum + r.count, 0);
                const percent = total > 0 ? (referrer.count / total) * 100 : 0;
                return (
                  <div key={idx} className="breakdown-item">
                    <div className="breakdown-header">
                      <span className="breakdown-name">{referrer._id}</span>
                      <span className="breakdown-count">{referrer.count} ({Math.round(percent)}%)</span>
                    </div>
                    <div className="breakdown-progress-bg">
                      <div className="breakdown-progress-fill referrer" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Recent clicks list */}
      <section className="table-card glass" style={{ marginTop: '1.5rem' }}>
        <h2 className="table-title" style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Recent Activity Logs</h2>
        {analytics.recentClicks.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem 0' }}>
            No clicks recorded yet. Try sharing the link!
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Device</th>
                  <th>Browser</th>
                  <th>Referrer</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {analytics.recentClicks.map((click, idx) => (
                  <tr key={idx}>
                    <td style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>
                      {formatTime(click.timestamp)}
                    </td>
                    <td>
                      <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-main)' }}>
                        {click.device}
                      </span>
                    </td>
                    <td>{click.browser}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{click.referrer}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {click.ip === '::1' || click.ip === '127.0.0.1' ? 'Localhost' : click.ip}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Notification Toast */}
      {notification && (
        <div className="notification">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
          <span>{notification}</span>
        </div>
      )}
    </div>
  );
}
