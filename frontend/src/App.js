import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = process.env.REACT_APP_API_URL || '';

const PRIORITY_CONFIG = {
  P0: { label: 'Critical', color: '#FF2D55', bg: '#FF2D5518', icon: '🔴' },
  P1: { label: 'High', color: '#FF9500', bg: '#FF950018', icon: '🟠' },
  P2: { label: 'Medium', color: '#FFD60A', bg: '#FFD60A18', icon: '🟡' },
  P3: { label: 'Low', color: '#34C759', bg: '#34C75918', icon: '🟢' },
};

const CATEGORY_ICONS = {
  Billing: '💳',
  Technical: '⚙️',
  Account: '👤',
  'Feature Request': '✨',
  Security: '🔒',
  Other: '📋',
};

// ─── API ───────────────────────────────────────────────────────────
async function apiAnalyze(message) {
  const res = await fetch(`${API_BASE}/tickets/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.details?.[0]?.message || data.error || 'Failed to analyze ticket');
  return data.data;
}

async function apiFetchTickets(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/tickets${qs ? '?' + qs : ''}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch tickets');
  return data.data;
}

async function apiFetchStats() {
  const res = await fetch(`${API_BASE}/tickets/stats`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch stats');
  return data.data;
}

// ─── Helpers ───────────────────────────────────────────────────────
function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function ConfidenceBar({ value }) {
  const pct = Math.round(value * 100);
  const color = pct >= 70 ? '#34C759' : pct >= 40 ? '#FFD60A' : '#FF9500';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{
        flex: 1, height: 6, background: '#1a1a2e', borderRadius: 3, overflow: 'hidden'
      }}>
        <div style={{
          width: `${pct}%`, height: '100%', background: color,
          borderRadius: 3, transition: 'width 0.8s ease'
        }} />
      </div>
      <span style={{ color, fontFamily: 'Space Mono', fontSize: 12, minWidth: 36 }}>{pct}%</span>
    </div>
  );
}

function Badge({ text, color = '#6c7ae0', bg }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 10px', borderRadius: 20,
      background: bg || color + '22',
      border: `1px solid ${color}44`,
      color, fontSize: 12, fontWeight: 600,
      fontFamily: 'Space Mono', whiteSpace: 'nowrap'
    }}>
      {text}
    </span>
  );
}

// ─── Result Panel ──────────────────────────────────────────────────
function ResultPanel({ ticket }) {
  const prio = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.P3;
  const catIcon = CATEGORY_ICONS[ticket.category] || '📋';

  return (
    <div style={{
      background: 'linear-gradient(135deg, #0d0d1a 0%, #111128 100%)',
      border: '1px solid #2a2a4a',
      borderRadius: 16, padding: 28,
      animation: 'slideIn 0.4s ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: '#00ff88', boxShadow: '0 0 8px #00ff88'
        }} />
        <span style={{ color: '#00ff88', fontFamily: 'Space Mono', fontSize: 12, letterSpacing: 2 }}>
          ANALYSIS COMPLETE
        </span>
        {ticket.customRuleApplied && (
          <Badge text={`⚡ ${ticket.customRuleApplied.toUpperCase()} RULE`} color="#ff6b35" />
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div style={{ background: '#0a0a1a', borderRadius: 12, padding: 16 }}>
          <div style={{ color: '#555580', fontSize: 11, fontFamily: 'Space Mono', letterSpacing: 1, marginBottom: 6 }}>
            CATEGORY
          </div>
          <div style={{ fontSize: 24, marginBottom: 4 }}>{catIcon}</div>
          <div style={{ color: '#e0e0ff', fontSize: 16, fontWeight: 700, fontFamily: 'Syne' }}>
            {ticket.category}
          </div>
        </div>

        <div style={{
          background: prio.bg, border: `1px solid ${prio.color}33`,
          borderRadius: 12, padding: 16
        }}>
          <div style={{ color: '#555580', fontSize: 11, fontFamily: 'Space Mono', letterSpacing: 1, marginBottom: 6 }}>
            PRIORITY
          </div>
          <div style={{ fontSize: 24, marginBottom: 4 }}>{prio.icon}</div>
          <div style={{ color: prio.color, fontSize: 16, fontWeight: 700, fontFamily: 'Syne' }}>
            {ticket.priority} — {prio.label}
          </div>
        </div>

        <div style={{ background: '#0a0a1a', borderRadius: 12, padding: 16 }}>
          <div style={{ color: '#555580', fontSize: 11, fontFamily: 'Space Mono', letterSpacing: 1, marginBottom: 8 }}>
            URGENCY
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            color: ticket.urgency ? '#FF2D55' : '#34C759',
            fontFamily: 'Space Mono', fontSize: 14, fontWeight: 700
          }}>
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: ticket.urgency ? '#FF2D55' : '#34C759',
              animation: ticket.urgency ? 'pulse 1s infinite' : 'none'
            }} />
            {ticket.urgency ? 'URGENT' : 'NORMAL'}
          </div>
        </div>

        <div style={{ background: '#0a0a1a', borderRadius: 12, padding: 16 }}>
          <div style={{ color: '#555580', fontSize: 11, fontFamily: 'Space Mono', letterSpacing: 1, marginBottom: 8 }}>
            CONFIDENCE
          </div>
          <ConfidenceBar value={ticket.confidence} />
        </div>
      </div>

      {ticket.keywords?.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ color: '#555580', fontSize: 11, fontFamily: 'Space Mono', letterSpacing: 1, marginBottom: 8 }}>
            DETECTED KEYWORDS
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {ticket.keywords.map(kw => (
              <Badge key={kw} text={kw} color="#6c7ae0" />
            ))}
          </div>
        </div>
      )}

      {ticket.signals?.urgencyKeywords?.length > 0 && (
        <div>
          <div style={{ color: '#555580', fontSize: 11, fontFamily: 'Space Mono', letterSpacing: 1, marginBottom: 8 }}>
            URGENCY SIGNALS
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {ticket.signals.urgencyKeywords.map(kw => (
              <Badge key={kw} text={kw} color="#FF2D55" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Ticket Row ────────────────────────────────────────────────────
function TicketRow({ ticket }) {
  const prio = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.P3;
  const catIcon = CATEGORY_ICONS[ticket.category] || '📋';

  return (
    <div style={{
      background: '#0d0d1a', border: '1px solid #1e1e38',
      borderRadius: 12, padding: '14px 18px',
      display: 'grid',
      gridTemplateColumns: '1fr auto',
      gap: 12, alignItems: 'start',
      transition: 'border-color 0.2s',
    }}
      onMouseEnter={e => e.currentTarget.style.borderColor = '#3a3a6a'}
      onMouseLeave={e => e.currentTarget.style.borderColor = '#1e1e38'}
    >
      <div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
          <Badge text={`${catIcon} ${ticket.category}`} color="#6c7ae0" />
          <Badge text={`${prio.icon} ${ticket.priority}`} color={prio.color} bg={prio.bg} />
          {ticket.urgency && <Badge text="⚡ URGENT" color="#FF2D55" />}
          {ticket.custom_rule_applied && (
            <Badge text={`★ ${ticket.custom_rule_applied}`} color="#ff6b35" />
          )}
        </div>
        <div style={{
          color: '#9090b0', fontSize: 13, lineHeight: 1.5,
          overflow: 'hidden', display: '-webkit-box',
          WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          fontFamily: 'Syne'
        }}>
          {ticket.message}
        </div>
        {ticket.keywords?.length > 0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
            {ticket.keywords.slice(0, 4).map(kw => (
              <span key={kw} style={{
                color: '#555580', fontSize: 11, fontFamily: 'Space Mono',
                background: '#181830', padding: '1px 6px', borderRadius: 4
              }}>
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>
      <div style={{ textAlign: 'right', minWidth: 100 }}>
        <ConfidenceBar value={ticket.confidence} />
        <div style={{ color: '#444466', fontSize: 11, fontFamily: 'Space Mono', marginTop: 6 }}>
          {formatDate(ticket.created_at || ticket.createdAt)}
        </div>
      </div>
    </div>
  );
}

// ─── Stats Bar ─────────────────────────────────────────────────────
function StatsBar({ stats }) {
  if (!stats) return null;
  return (
    <div style={{
      display: 'flex', gap: 12, flexWrap: 'wrap',
      padding: '12px 0', borderBottom: '1px solid #1e1e38', marginBottom: 20
    }}>
      <div style={{ fontFamily: 'Space Mono', fontSize: 12, color: '#555580' }}>
        <span style={{ color: '#00ff88', fontWeight: 700, fontSize: 18 }}>{stats.total}</span>
        {' '}TOTAL
      </div>
      {stats.byPriority?.map(({ priority, count }) => {
        const p = PRIORITY_CONFIG[priority] || {};
        return (
          <div key={priority} style={{ fontFamily: 'Space Mono', fontSize: 12, color: '#555580' }}>
            <span style={{ color: p.color, fontWeight: 700 }}>{count}</span>
            {' '}{priority}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main App ──────────────────────────────────────────────────────
export default function App() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const fetchTickets = useCallback(async () => {
    setTicketsLoading(true);
    try {
      const params = {};
      if (filterCategory) params.category = filterCategory;
      if (filterPriority) params.priority = filterPriority;
      const data = await apiFetchTickets(params);
      setTickets(data);
    } catch (e) {
      console.error(e);
    } finally {
      setTicketsLoading(false);
    }
  }, [filterCategory, filterPriority]);

  const fetchStats = useCallback(async () => {
    try {
      const data = await apiFetchStats();
      setStats(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
    fetchStats();
  }, [fetchTickets, fetchStats]);

  const handleSubmit = async () => {
    if (!message.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const ticket = await apiAnalyze(message);
      setResult(ticket);
      setMessage('');
      setTimeout(() => {
        fetchTickets();
        fetchStats();
      }, 300);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit();
  };

  const selectStyle = {
    background: '#0d0d1a', border: '1px solid #2a2a4a',
    color: '#9090b0', borderRadius: 8, padding: '6px 10px',
    fontSize: 12, fontFamily: 'Space Mono', cursor: 'pointer',
    outline: 'none'
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top left, #0f0f2e 0%, #080812 60%)',
      color: '#e0e0ff',
      fontFamily: 'Syne, sans-serif',
    }}>
      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; } 
        ::-webkit-scrollbar-track { background: #080812; }
        ::-webkit-scrollbar-thumb { background: #2a2a4a; border-radius: 3px; }
        textarea:focus { outline: none; }
        button:active { transform: scale(0.97); }
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: '1px solid #1a1a3a',
        padding: '18px 32px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        backdropFilter: 'blur(10px)',
        position: 'sticky', top: 0, zIndex: 10,
        background: 'rgba(8,8,18,0.85)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, #6c7ae0, #00ff88)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18
          }}>🎫</div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.5 }}>TriageAI</div>
            <div style={{ fontSize: 11, color: '#555580', fontFamily: 'Space Mono', letterSpacing: 1 }}>
              SUPPORT TICKET INTELLIGENCE
            </div>
          </div>
        </div>
        <div style={{ fontFamily: 'Space Mono', fontSize: 11, color: '#33334a', letterSpacing: 1 }}>
          LOCAL NLP · NO EXTERNAL APIs
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>

        {/* Left: Submit + Result */}
        <div>
          <h2 style={{ fontSize: 14, fontFamily: 'Space Mono', color: '#555580', letterSpacing: 2, marginBottom: 16 }}>
            SUBMIT TICKET
          </h2>

          <div style={{
            background: 'linear-gradient(135deg, #0d0d1a 0%, #111128 100%)',
            border: '1px solid #2a2a4a',
            borderRadius: 16, padding: 24, marginBottom: 24
          }}>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Describe your issue in detail...&#10;&#10;e.g. 'I was overcharged on my last invoice and need an urgent refund.'"
              style={{
                width: '100%', minHeight: 160,
                background: '#080812', border: '1px solid #2a2a4a',
                borderRadius: 12, padding: 16, color: '#d0d0f0',
                fontFamily: 'Syne', fontSize: 14, lineHeight: 1.6,
                resize: 'vertical', transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = '#6c7ae0'}
              onBlur={e => e.target.style.borderColor = '#2a2a4a'}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
              <span style={{ color: '#33334a', fontFamily: 'Space Mono', fontSize: 11 }}>
                ⌘/Ctrl+Enter to submit
              </span>
              <button
                onClick={handleSubmit}
                disabled={loading || !message.trim()}
                style={{
                  background: loading ? '#1a1a3a' : 'linear-gradient(135deg, #6c7ae0, #4c5ae0)',
                  border: 'none', borderRadius: 10, padding: '10px 24px',
                  color: '#fff', fontFamily: 'Syne', fontSize: 14, fontWeight: 700,
                  cursor: loading || !message.trim() ? 'not-allowed' : 'pointer',
                  opacity: !message.trim() ? 0.4 : 1,
                  transition: 'all 0.2s',
                  display: 'flex', alignItems: 'center', gap: 8
                }}
              >
                {loading ? (
                  <>
                    <span style={{
                      width: 14, height: 14, borderRadius: '50%',
                      border: '2px solid #ffffff40', borderTopColor: '#fff',
                      display: 'inline-block', animation: 'spin 0.8s linear infinite'
                    }} />
                    Analyzing...
                  </>
                ) : '→ Analyze Ticket'}
              </button>
            </div>

            {error && (
              <div style={{
                marginTop: 12, padding: '10px 14px',
                background: '#FF2D5515', border: '1px solid #FF2D5533',
                borderRadius: 8, color: '#FF2D55', fontSize: 13, fontFamily: 'Space Mono'
              }}>
                ⚠ {error}
              </div>
            )}
          </div>

          {result && <ResultPanel ticket={result} />}

          {!result && (
            <div style={{
              textAlign: 'center', padding: '40px 20px',
              color: '#2a2a4a', fontFamily: 'Space Mono', fontSize: 13
            }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
              Submit a ticket to see AI analysis
            </div>
          )}
        </div>

        {/* Right: Ticket History */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 14, fontFamily: 'Space Mono', color: '#555580', letterSpacing: 2 }}>
              TICKET HISTORY
            </h2>
            <button
              onClick={fetchTickets}
              style={{
                background: 'transparent', border: '1px solid #2a2a4a',
                color: '#555580', borderRadius: 8, padding: '4px 12px',
                fontSize: 11, fontFamily: 'Space Mono', cursor: 'pointer'
              }}
            >
              ↻ Refresh
            </button>
          </div>

          <StatsBar stats={stats} />

          {/* Filters */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={selectStyle}>
              <option value="">All Categories</option>
              {Object.keys(CATEGORY_ICONS).map(c => (
                <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>
              ))}
            </select>
            <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} style={selectStyle}>
              <option value="">All Priorities</option>
              {Object.keys(PRIORITY_CONFIG).map(p => (
                <option key={p} value={p}>{PRIORITY_CONFIG[p].icon} {p}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '70vh', overflowY: 'auto' }}>
            {ticketsLoading ? (
              <div style={{ textAlign: 'center', color: '#33334a', padding: 40, fontFamily: 'Space Mono', fontSize: 13 }}>
                Loading tickets...
              </div>
            ) : tickets.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#2a2a4a', padding: 40, fontFamily: 'Space Mono', fontSize: 13 }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
                No tickets yet. Submit one!
              </div>
            ) : (
              tickets.map(ticket => <TicketRow key={ticket.id} ticket={ticket} />)
            )}
          </div>
        </div>

      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          div[style*="gridTemplateColumns: '1fr 1fr'"] { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
