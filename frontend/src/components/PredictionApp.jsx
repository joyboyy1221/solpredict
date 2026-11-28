import { useState, useEffect, useCallback, useRef } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  createPoolOnChain,
  joinPoolOnChain,
  getBalance,
  explorerUrl,
  generatePoolId,
} from '../utils/solana';
import {
  unlock,
  hoverBlip,
  clickSound,
  coinChime,
  poolCreatedSound,
  errorBuzz,
  isMuted,
  toggleMute,
} from '../utils/soundEngine';
import {
  PixelLightning,
  PixelChain,
  PixelTrophy,
  PixelSolCoin,
  PixelSpeaker,
  PixelCrest,
  PixelSword,
} from './PixelSprites';
import { ParticleCanvas } from './ParticleCanvas';
import { CrashGame } from './CrashGame';

// Seed pools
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
    question: 'Will Ethereum flip Solana in daily DEX volume?',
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
    question: 'Will an AI agent manage a $1M+ portfolio by 2027?',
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
  const bgRef = useRef(null);

  const [balance, setBalance] = useState(0);
  const [pools, setPools] = useState(() => {
    const saved = localStorage.getItem('solpredict_pools');
    return saved ? JSON.parse(saved) : SEED_POOLS;
  });
  const [txToast, setTxToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('crash');
  const [muted, setMuted] = useState(isMuted());
  const [coinBursts, setCoinBursts] = useState([]);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  // Form state
  const [formQuestion, setFormQuestion] = useState('');
  const [formCategory, setFormCategory] = useState('crypto');
  const [formStake, setFormStake] = useState('0.01');
  const [formDeadline, setFormDeadline] = useState('');

  // Unlock audio on first click
  useEffect(() => {
    const handler = () => {
      unlock();
      setAudioUnlocked(true);
      document.removeEventListener('click', handler);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  // Mouse parallax on background
  useEffect(() => {
    const handler = (e) => {
      if (!bgRef.current) return;
      const x = (e.clientX / window.innerWidth - 0.5) * 15;
      const y = (e.clientY / window.innerHeight - 0.5) * 10;
      bgRef.current.style.transform = `translate(${-x}px, ${-y}px) scale(1.05)`;
    };
    window.addEventListener('mousemove', handler);
    return () => window.removeEventListener('mousemove', handler);
  }, []);

  // Save pools
  useEffect(() => {
    localStorage.setItem('solpredict_pools', JSON.stringify(pools));
  }, [pools]);

  // Fetch balance
  useEffect(() => {
    if (!connected || !publicKey) return;
    coinChime(); // wallet connected sound
    getBalance(connection, publicKey).then(setBalance).catch(console.error);
    const id = setInterval(() => {
      getBalance(connection, publicKey).then(setBalance).catch(console.error);
    }, 15000);
    return () => clearInterval(id);
  }, [connected, publicKey, connection]);

  const showToast = useCallback((sig, msg) => {
    setTxToast({ sig, msg });
    setTimeout(() => setTxToast(null), 8000);
  }, []);

  // Trigger coin burst at position
  const triggerCoinBurst = useCallback((amount) => {
    const id = Date.now();
    const x = window.innerWidth / 2 - 50 + Math.random() * 100;
    const y = window.innerHeight / 2;
    setCoinBursts((prev) => [...prev, { id, x, y, amount }]);
    setTimeout(() => {
      setCoinBursts((prev) => prev.filter((b) => b.id !== id));
    }, 900);
  }, []);

  // Sound helpers
  const onHover = () => { if (audioUnlocked) hoverBlip(); };
  const onClick = () => { if (audioUnlocked) clickSound(); };

  // Toggle mute
  const handleMute = () => {
    const newMuted = toggleMute();
    setMuted(newMuted);
  };

  // Create pool
  const handleCreatePool = async (e) => {
    e.preventDefault();
    if (!connected || !formQuestion.trim()) return;
    clickSound();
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
      showToast(sig, 'Quest created!');
      poolCreatedSound();
      triggerCoinBurst(stakeAmount);

      const newBal = await getBalance(connection, publicKey);
      setBalance(newBal);
    } catch (err) {
      console.error(err);
      errorBuzz();
      alert(err.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  // Join pool
  const handleJoinPool = async (pool, choice) => {
    if (!connected) return;
    clickSound();
    setLoading(true);
    try {
      const sig = await joinPoolOnChain(connection, wallet, pool.id, choice, pool.stakeAmount);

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

      showToast(sig, `Voted ${choice.toUpperCase()}!`);
      coinChime();
      triggerCoinBurst(pool.stakeAmount);

      const newBal = await getBalance(connection, publicKey);
      setBalance(newBal);
    } catch (err) {
      console.error(err);
      errorBuzz();
      alert(err.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  // Helpers
  const totalPools = pools.length;
  const totalStaked = pools.reduce((sum, p) => sum + p.totalStaked, 0);
  const totalParticipants = pools.reduce((sum, p) => sum + p.participants, 0);

  const timeRemaining = (deadline) => {
    if (!deadline) return 'No limit';
    const diff = new Date(deadline) - new Date();
    if (diff <= 0) return 'Ended';
    const days = Math.floor(diff / 86400000);
    return days > 0 ? `${days}d` : `${Math.floor(diff / 3600000)}h`;
  };

  const yesPct = (pool) => {
    const total = pool.yesCount + pool.noCount;
    return total === 0 ? 50 : Math.round((pool.yesCount / total) * 100);
  };

  // ═══════════ LANDING ═══════════
  if (!connected) {
    return (
      <>
        <div className="arena-bg" ref={bgRef} />
        <ParticleCanvas />
        <div className="arcade-frame">
          <header className="game-hud">
            <div className="hud-left">
              <PixelCrest size={32} />
              <span className="hud-title">SolPredict</span>
            </div>
            <div className="hud-right">
              <WalletMultiButton />
            </div>
          </header>

          <div className="landing">
            <PixelCrest size={64} />
            <h1 className="landing-title" style={{ marginTop: '20px' }}>
              Predict the Future.
              <br />
              <span className="gold">Earn SOL.</span>
            </h1>
            <p className="landing-subtitle">
              On-chain prediction pools powered by Solana.
              <br />
              Stake SOL on outcomes. Win when you're right.
            </p>
            <WalletMultiButton />

            <div className="features-grid">
              <div className="feature-card" onMouseEnter={onHover}>
                <PixelLightning size={28} />
                <h4>Lightning Fast</h4>
                <p>Built on Solana. Sub-second finality, near-zero fees.</p>
              </div>
              <div className="feature-card" onMouseEnter={onHover}>
                <PixelChain size={28} />
                <h4>Fully On-Chain</h4>
                <p>Every pool and vote is a verifiable Solana transaction.</p>
              </div>
              <div className="feature-card" onMouseEnter={onHover}>
                <PixelTrophy size={28} />
                <h4>Earn Rewards</h4>
                <p>Correct predictions earn you the pool's total stake.</p>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ═══════════ CONNECTED ═══════════
  return (
    <>
      <div className="arena-bg" ref={bgRef} />
      <ParticleCanvas />

      <div className="arcade-frame">
        {/* Game HUD */}
        <header className="game-hud">
          <div className="hud-left">
            <PixelCrest size={28} />
            <span className="hud-title">SolPredict</span>
          </div>
          <div className="hud-center">
            <div className="hud-balance">
              <PixelSolCoin size={18} spinning />
              {balance.toFixed(3)} SOL
            </div>
            <button className="hud-mute" onClick={handleMute} title="Toggle sound">
              <PixelSpeaker size={20} muted={muted} />
            </button>
          </div>
          <div className="hud-right">
            <WalletMultiButton />
          </div>
        </header>

        {/* Stats */}
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-label">Balance</div>
            <div className="stat-value emerald">{balance.toFixed(3)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Quests</div>
            <div className="stat-value gold">{totalPools}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Staked</div>
            <div className="stat-value">{totalStaked.toFixed(2)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Players</div>
            <div className="stat-value">{totalParticipants}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tab-bar">
          <button
            className={`tab-btn ${activeTab === 'crash' ? 'active' : ''}`}
            onClick={() => { setActiveTab('crash'); onClick(); }}
            onMouseEnter={onHover}
          >
            <PixelLightning size={14} color={activeTab === 'crash' ? '#ffcc00' : '#ffcc00'} />
            Crash
          </button>
          <button
            className={`tab-btn ${activeTab === 'pools' ? 'active' : ''}`}
            onClick={() => { setActiveTab('pools'); onClick(); }}
            onMouseEnter={onHover}
          >
            <PixelSword size={14} color={activeTab === 'pools' ? '#ffcc00' : '#f4f1ea'} />
            Quests
          </button>
          <button
            className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => { setActiveTab('create'); onClick(); }}
            onMouseEnter={onHover}
          >
            <PixelLightning size={14} color={activeTab === 'create' ? '#ffcc00' : '#f4f1ea'} />
            Create
          </button>
          <button
            className={`tab-btn ${activeTab === 'my' ? 'active' : ''}`}
            onClick={() => { setActiveTab('my'); onClick(); }}
            onMouseEnter={onHover}
          >
            <PixelCrest size={14} />
            My Quests
          </button>
        </div>

        {/* Crash Game */}
        {activeTab === 'crash' && <CrashGame />}

        {/* Active Pools */}
        {activeTab === 'pools' && (
          <div className="pools-grid">
            {pools.map((pool) => (
              <div key={pool.id} className="quest-card" onMouseEnter={onHover}>
                <div className="quest-category">
                  <PixelSword size={12} color="#ffcc00" />
                  {pool.category}
                </div>
                <div className="quest-title">{pool.question}</div>

                {/* Health Bar */}
                <div className="health-bar-container">
                  <div className="health-bar-labels">
                    <span className="health-label yes">YES {yesPct(pool)}%</span>
                    <span className="health-label no">{100 - yesPct(pool)}% NO</span>
                  </div>
                  <div className="health-bar">
                    <div className="health-fill" style={{ width: `${yesPct(pool)}%` }} />
                  </div>
                  <div className="health-bar-buttons">
                    <button
                      className="vote-btn yes"
                      onClick={() => handleJoinPool(pool, 'yes')}
                      disabled={loading}
                      onMouseEnter={onHover}
                    >
                      YES
                    </button>
                    <button
                      className="vote-btn no"
                      onClick={() => handleJoinPool(pool, 'no')}
                      disabled={loading}
                      onMouseEnter={onHover}
                    >
                      NO
                    </button>
                  </div>
                </div>

                <div className="quest-meta">
                  <div className="quest-stake">
                    <PixelSolCoin size={16} />
                    {pool.totalStaked.toFixed(2)} SOL
                  </div>
                  <div className="quest-timer">{timeRemaining(pool.deadline)}</div>
                </div>
                <div className="quest-participants">
                  {pool.participants} players
                  {pool.txSignature && (
                    <a
                      href={explorerUrl(pool.txSignature)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--emerald)', marginLeft: 'auto', fontSize: '10px', fontFamily: "'Press Start 2P'" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      TX ↗
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Pool */}
        {activeTab === 'create' && (
          <div className="create-section">
            <h3>
              <PixelLightning size={20} />
              New Quest
            </h3>
            <form onSubmit={handleCreatePool}>
              <div className="form-group">
                <label>Prediction Question</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Will SOL hit $300 by Q1 2027?"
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
                        {cat.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Stake (SOL)</label>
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
              <button
                className="arcade-btn emerald"
                type="submit"
                disabled={loading || !formQuestion}
                onMouseEnter={onHover}
                style={{ width: '100%', fontSize: '11px', padding: '14px' }}
              >
                {loading ? 'Confirming...' : 'Create Quest — Stake SOL'}
              </button>
            </form>
          </div>
        )}

        {/* My Pools */}
        {activeTab === 'my' && (
          <>
            {pools.filter((p) => p.creator === publicKey?.toBase58()).length === 0 ? (
              <div className="empty-state">
                <PixelTrophy size={48} />
                <p>No quests created yet.</p>
                <button
                  className="arcade-btn"
                  style={{ marginTop: '16px' }}
                  onClick={() => { setActiveTab('create'); onClick(); }}
                >
                  Create First Quest
                </button>
              </div>
            ) : (
              <div className="pools-grid">
                {pools
                  .filter((p) => p.creator === publicKey?.toBase58())
                  .map((pool) => (
                    <div key={pool.id} className="quest-card">
                      <div className="quest-category">
                        <PixelCrest size={12} />
                        {pool.category}
                      </div>
                      <div className="quest-title">{pool.question}</div>
                      <div className="quest-meta">
                        <div className="quest-stake">
                          <PixelSolCoin size={16} />
                          {pool.totalStaked.toFixed(2)} SOL
                        </div>
                        <span style={{ fontFamily: "'Press Start 2P'", fontSize: '8px', color: 'var(--cream-dim)' }}>
                          {pool.participants} players
                        </span>
                      </div>
                      {pool.txSignature && (
                        <a
                          href={explorerUrl(pool.txSignature)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--emerald)', fontSize: '10px', fontFamily: "'Press Start 2P'", marginTop: '8px', display: 'inline-block' }}
                        >
                          View on Explorer ↗
                        </a>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </>
        )}

        {/* Coin Burst Animations */}
        {coinBursts.map((burst) => (
          <div
            key={burst.id}
            className="coin-burst"
            style={{ left: burst.x, top: burst.y }}
          >
            <PixelSolCoin size={24} />
            <div className="coin-score">+{burst.amount} SOL</div>
          </div>
        ))}

        {/* Toast */}
        {txToast && (
          <div className="tx-toast">
            <PixelSolCoin size={18} />
            <span className="msg">{txToast.msg}</span>
            <a href={explorerUrl(txToast.sig)} target="_blank" rel="noopener noreferrer">
              Explorer ↗
            </a>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="loading-overlay">
            <div className="loading-box">
              <PixelSolCoin size={36} spinning />
              <p>Confirming...</p>
              <div className="load-bar" />
              <p className="sub">Waiting for Solana block</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
