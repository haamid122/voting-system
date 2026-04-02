import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getCandidates, getResults } from '../api';

export default function Home() {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cRes, rRes] = await Promise.all([
          getCandidates(),
          getResults(1),
        ]);
        setCandidates(cRes.data.candidates || []);
        setStats(rRes.data.results || null);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="page" style={{ paddingTop: 70 }}>
      {/* ── HERO ─────────────────────────────────────────── */}
      <section className="hero">
        <div className="container">
          <p style={{ fontSize: '0.85rem', letterSpacing: 2, textTransform: 'uppercase', opacity: 0.6, marginBottom: 12 }}>
            General Election 2025
          </p>
          <h1 className="hero-title">Your Vote, Your Voice 🗳️</h1>
          <p className="hero-subtitle">
            Participate in the most secure digital voting platform. Cast your vote and make your voice count.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            {user ? (
              <Link to="/vote" className="btn btn-accent btn-lg">
                Cast Your Vote →
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-accent btn-lg">Get Started →</Link>
                <Link to="/login" className="btn btn-outline btn-lg" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
                  Login
                </Link>
              </>
            )}
            <Link to="/results" className="btn btn-outline btn-lg" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
              View Results
            </Link>
          </div>
        </div>
      </section>

      {/* ── STATS BAR ────────────────────────────────────── */}
      {stats && (
        <section style={{ background: '#fff', borderBottom: '1px solid var(--border)', padding: '20px 0' }}>
          <div className="container">
            <div className="grid grid-4" style={{ gap: 0 }}>
              {[
                { label: 'Total Voters', value: stats.total_voters, icon: '👥', color: '#dbeafe' },
                { label: 'Votes Cast', value: stats.total_votes, icon: '🗳️', color: '#d1fae5' },
                { label: 'Candidates', value: candidates.length, icon: '🏛️', color: '#fef3c7' },
                { label: 'Voter Turnout', value: `${stats.turnout_percentage}%`, icon: '📊', color: '#ede9fe' },
              ].map((s) => (
                <div key={s.label} style={{ textAlign: 'center', padding: '16px', borderRight: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '1.6rem', marginBottom: 4 }}>{s.icon}</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--primary)' }}>{s.value}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CANDIDATES PREVIEW ───────────────────────────── */}
      <section style={{ padding: '60px 0' }}>
        <div className="container">
          <div className="page-header" style={{ textAlign: 'center' }}>
            <h2 className="page-title">Meet the Candidates</h2>
            <p className="page-subtitle">Learn about each candidate before casting your vote</p>
          </div>

          {loading ? (
            <div className="loading"><div className="spinner" /><span>Loading candidates…</span></div>
          ) : (
            <div className="grid grid-4">
              {candidates.map((c) => (
                <div key={c.id} className="candidate-card" style={{ cursor: 'default' }}>
                  <span className="candidate-emoji">{c.symbol_emoji}</span>
                  <div className="candidate-name">{c.name}</div>
                  <div className="candidate-party">{c.party}</div>
                  <div className="candidate-symbol">Symbol: {c.symbol}</div>
                  <p className="candidate-bio">{c.bio}</p>
                </div>
              ))}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 36 }}>
            <Link to="/vote" className="btn btn-primary btn-lg">
              {user ? '🗳️ Go to Voting Booth' : '🔐 Login to Vote'}
            </Link>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────── */}
      <section style={{ background: '#fff', padding: '60px 0', borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="page-header" style={{ textAlign: 'center' }}>
            <h2 className="page-title">How It Works</h2>
            <p className="page-subtitle">Simple, secure, and transparent</p>
          </div>
          <div className="grid grid-3">
            {[
              { step: '01', icon: '📝', title: 'Register', desc: 'Create your account with your National ID and personal details to verify your identity.' },
              { step: '02', icon: '🗳️', title: 'Cast Your Vote', desc: 'Choose your preferred candidate from the list. Your vote is encrypted and anonymous.' },
              { step: '03', icon: '📊', title: 'See Results', desc: 'Watch real-time results update as votes are counted transparently and securely.' },
            ].map((item) => (
              <div key={item.step} className="card" style={{ textAlign: 'center' }}>
                <div style={{
                  width: 60, height: 60, borderRadius: '50%',
                  background: 'var(--primary)', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.5rem', margin: '0 auto 16px',
                }}>
                  {item.icon}
                </div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: 2, color: 'var(--accent)', marginBottom: 8 }}>
                  STEP {item.step}
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 10 }}>{item.title}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────── */}
      <footer style={{ background: 'var(--primary)', color: 'rgba(255,255,255,0.6)', padding: '30px 0', textAlign: 'center' }}>
        <div className="container">
          <p style={{ marginBottom: 6 }}>🗳️ <strong style={{ color: '#fff' }}>VoteSecure</strong> — Secure Online Voting System</p>
          <p style={{ fontSize: '0.82rem' }}>© 2025 All Rights Reserved. Built with React + Node.js + MySQL</p>
        </div>
      </footer>
    </div>
  );
}
