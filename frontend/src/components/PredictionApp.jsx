import { useState, useEffect, useCallback } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  createPoolOnChain,
  joinPoolOnChain,
  getBalance,
  explorerUrl,
  shortenAddress,
  generatePoolId,
} from '../utils/solana';

// Default pools to show (seeded data)
const SEED_POOLS = [
  {
    id: 'sol200k',
    question: 'Will SOL reach $200 by end of 2026?',
    category: 'crypto',
    stakeAmount: 0.05,
    deadline: '2026-12-31',
    creator: 'Demo',
    yesCount: 24,
    noCount: 11,
    totalStaked: 1.75,
    participants: 35,
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: 'btc150k',
    question: 'Will Bitcoin hit $150K before March 2027?',
    category: 'crypto',
    stakeAmount: 0.1,
    deadline: '2027-03-01',
    creator: 'Demo',
    yesCount: 18,
    noCount: 7,
    totalStaked: 2.5,
    participants: 25,
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'ethflip',
    question: 'Will Ethereum flip Solana in daily DEX volume this quarter?',
    category: 'defi',
    stakeAmount: 0.05,
    deadline: '2027-01-31',
    creator: 'Demo',
    yesCount: 9,
    noCount: 15,
    totalStaked: 1.2,
    participants: 24,
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'aiagent',
    question: 'Will an AI agent autonomously manage a $1M+ portfolio by 2027?',
    category: 'ai',
    stakeAmount: 0.02,
    deadline: '2027-06-30',
    creator: 'Demo',
    yesCount: 31,
    noCount: 5,
    totalStaked: 0.72,
    participants: 36,
    createdAt: Date.now() - 86400000 * 5,
  },
];

const CATEGORIES = ['crypto', 'defi', 'nft', 'sports', 'politics', 'ai', 'other'];

export function PredictionApp() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { publicKey, connected } = wallet;

  const [balance, setBalance] = useState(0);
  const [pools, setPools] = useState(() => {
    const saved = localStorage.getItem('solpredict_pools');
    return saved ? JSON.parse(saved) : SEED_POOLS;
  });
  const [txToast, setTxToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pools');
  const [selectedPool, setSelectedPool] = useState(null);

  // Form state
  const [formQuestion, setFormQuestion] = useState('');
  const [formCategory, setFormCategory] = useState('crypto');
  const [formStake, setFormStake] = useState('0.01');
  const [formDeadline, setFormDeadline] = useState('');

  // Save pools to localStorage
  useEffect(() => {
    localStorage.setItem('solpredict_pools', JSON.stringify(pools));
  }, [pools]);

  // Fetch balance
  useEffect(() => {
    if (!connected || !publicKey) return;
    getBalance(connection, publicKey).then(setBalance).catch(console.error);
    const id = setInterval(() => {
      getBalance(connection, publicKey).then(setBalance).catch(console.error);
    }, 15000);
    return () => clearInterval(id);
  }, [connected, publicKey, connection]);

  // Show toast
  const showToast = useCallback((sig, msg) => {
    setTxToast({ sig, msg });
    setTimeout(() => setTxToast(null), 8000);
  }, []);

  // Create pool
  const handleCreatePool = async (e) => {
    e.preventDefault();
    if (!connected || !formQuestion.trim()) return;

    setLoading(true);
    try {
      const stakeAmount = parseFloat(formStake) || 0.01;
      const sig = await createPoolOnChain(connection, wallet, {
        question: formQuestion,
        category: formCategory,
        stakeAmount,
        deadline: formDeadline,
      });

      const newPool = {
        id: generatePoolId(formQuestion),
        question: formQuestion,
        category: formCategory,
        stakeAmount,
        deadline: formDeadline,
        creator: publicKey.toBase58(),
        yesCount: 0,
        noCount: 0,
        totalStaked: stakeAmount,
        participants: 1,
        txSignature: sig,
        createdAt: Date.now(),
      };

      setPools((prev) => [newPool, ...prev]);
      setFormQuestion('');
      setFormStake('0.01');
      setFormDeadline('');
      showToast(sig, 'Pool created successfully!');

      // Refresh balance
      const newBal = await getBalance(connection, publicKey);
      setBalance(newBal);
    } catch (err) {
      console.error('Create pool error:', err);
      alert(err.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  // Join pool
  const handleJoinPool = async (pool, choice) => {
    if (!connected) return;

    setLoading(true);
    try {
      const sig = await joinPoolOnChain(
        connection,
        wallet,
        pool.id,
        choice,
        pool.stakeAmount
      );

      setPools((prev) =>
        prev.map((p) =>
          p.id === pool.id
            ? {
                ...p,
                yesCount: choice === 'yes' ? p.yesCount + 1 : p.yesCount,
                noCount: choice === 'no' ? p.noCount + 1 : p.noCount,
                totalStaked: p.totalStaked + p.stakeAmount,
                participants: p.participants + 1,
              }
            : p
        )
      );

      showToast(sig, `Voted ${choice.toUpperCase()} on "${pool.question.substring(0, 40)}..."`);
      setSelectedPool(null);

      const newBal = await getBalance(connection, publicKey);
      setBalance(newBal);
    } catch (err) {
      console.error('Join pool error:', err);
      alert(err.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const totalPools = pools.length;
  const totalStaked = pools.reduce((sum, p) => sum + p.totalStaked, 0);
  const totalParticipants = pools.reduce((sum, p) => sum + p.participants, 0);

  // Time remaining
  const timeRemaining = (deadline) => {
    if (!deadline) return 'No deadline';
    const diff = new Date(deadline) - new Date();
    if (diff <= 0) return 'Ended';
    const days = Math.floor(diff / 86400000);
    if (days > 0) return `${days}d left`;
    const hours = Math.floor(diff / 3600000);
    return `${hours}h left`;
  };

  // YES percentage
  const yesPct = (pool) => {
    const total = pool.yesCount + pool.noCount;
    if (total === 0) return 50;
    return Math.round((pool.yesCount / total) * 100);
  };

  // ============ RENDER ============

  if (!connected) {
    return (
      <div className="app-container">
        <header className="app-header">
          <div className="logo">
            <div className="logo-icon">S</div>
            <div className="logo-text">
              Sol<span>Predict</span>
            </div>
          </div>
          <WalletMultiButton />
        </header>

        <div className="connect-prompt">
          <h2>Predict the Future.</h2>
          <h2 style={{ color: 'var(--accent)', marginTop: '-4px' }}>Earn SOL.</h2>
          <p>
            Decentralized prediction pools powered by Solana.
            <br />
            Create pools, stake SOL, and earn when you're right.
          </p>
          <WalletMultiButton />

          <div className="features-grid">
            <div className="feature-card">
              <div className="icon">⚡</div>
              <h4>Lightning Fast</h4>
              <p>
                Built on Solana — sub-second finality, near-zero fees. Your predictions
                settle instantly.
              </p>
            </div>
            <div className="feature-card">
              <div className="icon">🔗</div>
              <h4>Fully On-Chain</h4>
              <p>
                Every pool creation and vote is a verifiable Solana transaction. No
                centralized servers.
              </p>
            </div>
            <div className="feature-card">
              <div className="icon">🏆</div>
              <h4>Earn Rewards</h4>
              <p>
                Stake SOL on outcomes you believe in. Correct predictions earn you the
                pool's total stake.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============ CONNECTED STATE ============
  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo">
          <div className="logo-icon">S</div>
          <div className="logo-text">
            Sol<span>Predict</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="network-badge">Devnet</div>
          <WalletMultiButton />
        </div>
      </header>

      {/* Stats Bar */}
      <div className="stats-bar">
        <div className="stat-card">
          <div className="stat-label">Your Balance</div>
          <div className="stat-value accent">{balance.toFixed(3)} SOL</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Pools</div>
          <div className="stat-value">{totalPools}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Staked</div>
          <div className="stat-value">{totalStaked.toFixed(2)} SOL</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Participants</div>
          <div className="stat-value">{totalParticipants}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="section-header">
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className={`tab-btn ${activeTab === 'pools' ? 'active' : ''}`}
            onClick={() => setActiveTab('pools')}
          >
            🔥 Active Pools
          </button>
          <button
            className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            ➕ Create Pool
          </button>
          <button
            className={`tab-btn ${activeTab === 'my' ? 'active' : ''}`}
            onClick={() => setActiveTab('my')}
          >
            👤 My Pools
          </button>
        </div>
      </div>

      {/* Active Pools Tab */}
      {activeTab === 'pools' && (
        <div className="pools-grid">
          {pools.map((pool) => (
            <div
              key={pool.id}
              className="pool-card"
              onClick={() => setSelectedPool(selectedPool?.id === pool.id ? null : pool)}
            >
              <div className="pool-category">{pool.category}</div>
              <div className="pool-question">{pool.question}</div>

              <div className="pool-options">
                <button
                  className="pool-option yes"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleJoinPool(pool, 'yes');
                  }}
                  disabled={loading}
                >
                  <span className="pct">{yesPct(pool)}%</span>
                  YES
                </button>
                <button
                  className="pool-option no"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleJoinPool(pool, 'no');
                  }}
                  disabled={loading}
                >
                  <span className="pct">{100 - yesPct(pool)}%</span>
                  NO
                </button>
              </div>

              <div className="pool-meta">
                <div className="pool-stake">
                  {pool.totalStaked.toFixed(2)}
                  <small>SOL staked</small>
                </div>
                <div className="pool-timer">⏱ {timeRemaining(pool.deadline)}</div>
              </div>

              <div
                className="pool-participants"
                style={{ marginTop: '8px', fontSize: '12px' }}
              >
                👥 {pool.participants} participants
                {pool.txSignature && (
                  <a
                    href={explorerUrl(pool.txSignature)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{ color: 'var(--accent)', marginLeft: 'auto' }}
                  >
                    View tx ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Pool Tab */}
      {activeTab === 'create' && (
        <div className="create-section">
          <h3>🎯 Create a Prediction Pool</h3>
          <form onSubmit={handleCreatePool}>
            <div className="form-group">
              <label>Prediction Question</label>
              <input
                className="form-input"
                type="text"
                placeholder="e.g. Will Solana hit $300 by Q1 2027?"
                value={formQuestion}
                onChange={(e) => setFormQuestion(e.target.value)}
                maxLength={200}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Category</label>
                <select
                  className="form-input"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Stake Amount (SOL)</label>
                <input
                  className="form-input"
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={formStake}
                  onChange={(e) => setFormStake(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Deadline</label>
              <input
                className="form-input"
                type="date"
                value={formDeadline}
                onChange={(e) => setFormDeadline(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>

            <button className="btn-create" type="submit" disabled={loading || !formQuestion}>
              {loading ? 'Sending Transaction...' : 'Create Pool — Stake SOL'}
            </button>
          </form>
        </div>
      )}

      {/* My Pools Tab */}
      {activeTab === 'my' && (
        <div>
          {pools.filter(
            (p) => p.creator === publicKey?.toBase58()
          ).length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 20px',
                color: 'var(--text-muted)',
              }}
            >
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>🤷</div>
              <p>You haven't created any pools yet.</p>
              <button
                className="btn-create"
                style={{ maxWidth: '240px', marginTop: '16px' }}
                onClick={() => setActiveTab('create')}
              >
                Create Your First Pool
              </button>
            </div>
          ) : (
            <div className="pools-grid">
              {pools
                .filter((p) => p.creator === publicKey?.toBase58())
                .map((pool) => (
                  <div key={pool.id} className="pool-card">
                    <div className="pool-category">{pool.category}</div>
                    <div className="pool-question">{pool.question}</div>
                    <div className="pool-meta">
                      <div className="pool-stake">
                        {pool.totalStaked.toFixed(2)}
                        <small>SOL</small>
                      </div>
                      <div className="pool-participants">
                        👥 {pool.participants}
                      </div>
                    </div>
                    {pool.txSignature && (
                      <a
                        href={explorerUrl(pool.txSignature)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: 'var(--accent)',
                          fontSize: '12px',
                          marginTop: '8px',
                          display: 'inline-block',
                        }}
                      >
                        View on Explorer ↗
                      </a>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Transaction Toast */}
      {txToast && (
        <div className="tx-toast">
          <span>✅ {txToast.msg}</span>
          <a
            href={explorerUrl(txToast.sig)}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on Explorer ↗
          </a>
        </div>
      )}

      {/* Loading overlay */}
      {loading && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--accent)',
              borderRadius: 'var(--radius)',
              padding: '32px 40px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                border: '3px solid var(--border)',
                borderTopColor: 'var(--accent)',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 16px',
              }}
            />
            <p style={{ fontWeight: 600 }}>Confirming on Solana...</p>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Waiting for block confirmation
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

