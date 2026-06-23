'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [urls, setUrls] = useState([]);
  const [stats, setStats] = useState({ totalUrls: 0, totalClicks: 0, topBrowsers: [], topReferrers: [] });
  const [originalUrl, setOriginalUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Loading & error states
  const [isShortening, setIsShortening] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [notification, setNotification] = useState('');

  // Modals & previews
  const [activeQrUrl, setActiveQrUrl] = useState(null);
  const [activeQrTitle, setActiveQrTitle] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoadingData(true);
      const res = await fetch('/api/analytics');
      if (!res.ok) throw new Error('Failed to load dashboard data');
      const data = await res.json();
      setUrls(data.urls || []);
      setStats(data.stats || { totalUrls: 0, totalClicks: 0, topBrowsers: [], topReferrers: [] });
    } catch (err) {
      console.error(err);
      showToast('Error loading links. Please refresh.');
    } finally {
      setIsLoadingData(false);
    }
  };

  const showToast = (message) => {
    setNotification(message);
    setTimeout(() => {
      setNotification('');
    }, 3000);
  };

  const handleShorten = async (e) => {
    e.preventDefault();
    if (!originalUrl) return;

    setIsShortening(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originalUrl, customCode: customCode || undefined })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      setOriginalUrl('');
      setCustomCode('');
      setShowAdvanced(false);
      showToast('Short URL created successfully!');
      
      // Reload listing & stats
      await fetchData();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsShortening(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!');
  };

  const downloadQrCode = (qrDataUrl, filename) => {
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `qr-${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('QR Code downloaded!');
  };

  // Filter listings
  const filteredUrls = urls.filter(url => 
    (url.title && url.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (url.originalUrl && url.originalUrl.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (url.shortCode && url.shortCode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getOrigin = () => {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return '';
  };

  return (
    <div className="container">
      {/* Header */}
      <header className="header glass">
        <Link href="/" className="logo">
          <span className="logo-icon">T</span>
          <span>Trimly</span>
        </Link>
        <div className="header-meta">
          <span className="badge badge-clicks">v1.0 Stable</span>
        </div>
      </header>

      {/* Stats Summary */}
      <section className="stats-grid">
        <div className="stat-card glass">
          <div className="stat-header">
            <span className="stat-label">Total Clicks</span>
            <div className="stat-icon clicks">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
          </div>
          <span className="stat-value">{stats.totalClicks}</span>
        </div>

        <div className="stat-card glass">
          <div className="stat-header">
            <span className="stat-label">Links Shortened</span>
            <div className="stat-icon links">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            </div>
          </div>
          <span className="stat-value">{stats.totalUrls}</span>
        </div>

        <div className="stat-card glass">
          <div className="stat-header">
            <span className="stat-label">Top Referrer</span>
            <div className="stat-icon clicks" style={{ color: 'var(--accent)', background: 'var(--accent-glow)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
          </div>
          <span className="stat-value" style={{ fontSize: '1.25rem', marginTop: '0.5rem', fontWeight: 600 }}>
            {stats.topReferrers?.[0]?._id || 'None'}
          </span>
        </div>

        <div className="stat-card glass">
          <div className="stat-header">
            <span className="stat-label">Top Browser</span>
            <div className="stat-icon links" style={{ color: 'var(--secondary)', background: 'var(--secondary-glow)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>
            </div>
          </div>
          <span className="stat-value" style={{ fontSize: '1.25rem', marginTop: '0.5rem', fontWeight: 600 }}>
            {stats.topBrowsers?.[0]?._id || 'None'}
          </span>
        </div>
      </section>

      {/* Main Action Input */}
      <section className="form-card glass">
        <h2 className="form-title">Shorten Your Destination URL</h2>
        <form onSubmit={handleShorten}>
          <div className="form-grid">
            <div className="input-group">
              <label className="input-label">Destination Link</label>
              <input 
                type="text" 
                placeholder="https://example.com/very/long/path/to/resource" 
                value={originalUrl}
                onChange={(e) => setOriginalUrl(e.target.value)}
                className="form-input"
                required
              />
            </div>
            
            <div className="input-group" style={{ display: showAdvanced ? 'flex' : 'none' }}>
              <label className="input-label">Custom Alias (Optional)</label>
              <input 
                type="text" 
                placeholder="promo2026" 
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                className="form-input"
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignSelf: 'end', width: '100%' }}>
              <button 
                type="button" 
                onClick={() => setShowAdvanced(!showAdvanced)} 
                className="btn btn-secondary"
                title="Advanced settings"
              >
                {showAdvanced ? 'Hide Alias' : 'Custom Alias'}
              </button>
              
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={isShortening}
                style={{ flexGrow: 1 }}
              >
                {isShortening ? 'Shortening...' : 'Generate'}
              </button>
            </div>
          </div>
        </form>

        {errorMsg && (
          <div style={{ color: 'var(--danger)', marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center', fontWeight: '500' }}>
            {errorMsg}
          </div>
        )}
      </section>

      {/* URL list table */}
      <section className="table-card glass">
        <div className="table-header">
          <h2 className="table-title">Your Shortened Links</h2>
          <input 
            type="text" 
            placeholder="Search URLs..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input search-input"
          />
        </div>

        {isLoadingData ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Loading links...
          </div>
        ) : filteredUrls.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔗</div>
            <h3>No shortened links found</h3>
            <p style={{ marginTop: '0.5rem' }}>Paste a link in the box above to shorten it and view statistics.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Destination & Title</th>
                  <th>Short URL</th>
                  <th>Clicks</th>
                  <th>QR Code</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUrls.map((url) => {
                  const shortUrl = `${getOrigin()}/${url.shortCode}`;
                  return (
                    <tr key={url._id}>
                      <td>
                        <div className="link-title" title={url.title}>{url.title}</div>
                        <div className="link-original" title={url.originalUrl}>{url.originalUrl}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <a href={shortUrl} target="_blank" rel="noreferrer" className="short-url-cell">
                            {url.shortCode}
                          </a>
                          <button 
                            onClick={() => copyToClipboard(shortUrl)} 
                            className="btn btn-secondary btn-icon"
                            style={{ width: '28px', height: '28px' }}
                            title="Copy link"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-clicks">{url.clicks || 0} clicks</span>
                      </td>
                      <td>
                        {url.qrCode ? (
                          <button 
                            onClick={() => {
                              setActiveQrUrl(url.qrCode);
                              setActiveQrTitle(url.shortCode);
                            }}
                            className="btn btn-secondary icon-text-btn"
                            style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', fontSize: '0.8rem' }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                            View QR
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Unavailable</span>
                        )}
                      </td>
                      <td>
                        <div className="actions-cell">
                          <Link href={`/analytics/${url.shortCode}`} className="btn btn-secondary icon-text-btn" style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', fontSize: '0.8rem' }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
                            Analytics
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* QR Code Modal */}
      {activeQrUrl && (
        <div className="modal-overlay" onClick={() => setActiveQrUrl(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setActiveQrUrl(null)}>×</button>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem' }}>
              QR Code: /{activeQrTitle}
            </h3>
            
            <div className="qr-image-container">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={activeQrUrl} alt={`QR Code for ${activeQrTitle}`} />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button 
                onClick={() => downloadQrCode(activeQrUrl, activeQrTitle)}
                className="btn btn-primary"
              >
                Download PNG
              </button>
              <button 
                onClick={() => copyToClipboard(`${getOrigin()}/${activeQrTitle}`)}
                className="btn btn-secondary"
              >
                Copy Link
              </button>
            </div>
          </div>
        </div>
      )}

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
