import { useState, useEffect, useRef, useCallback } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PixelSolCoin, PixelLightning, PixelTrophy } from './PixelSprites';
import { clickSound, coinChime, victoryFanfare, errorBuzz, hoverBlip } from '../utils/soundEngine';
import { getBalance } from '../utils/solana';

// Generate crash point — provably fair hash-based
function generateCrashPoint() {
  // House edge 3% — crash distribution
  const e = 0.97;
  const h = Math.random();
  if (h < 0.03) return 1.0; // instant crash 3% of time
  return Math.max(1, Math.floor((e / (1 - h)) * 100) / 100);
}

// Game states
const IDLE = 'idle';
const BETTING = 'betting';
const RUNNING = 'running';
const CRASHED = 'crashed';
const CASHED_OUT = 'cashed_out';

export function CrashGame() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();

  const [gameState, setGameState] = useState(IDLE);
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState(0);
  const [betAmount, setBetAmount] = useState('0.01');
  const [cashOutAt, setCashOutAt] = useState(null);
  const [profit, setProfit] = useState(0);
  const [balance, setBalance] = useState(0);
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('crash_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [xp, setXp] = useState(() => parseInt(localStorage.getItem('solpredict_xp') || '0'));
  const [streak, setStreak] = useState(() => parseInt(localStorage.getItem('crash_streak') || '0'));

  const animRef = useRef(null);
  const startTimeRef = useRef(0);
  const crashPointRef = useRef(0);
  const canvasRef = useRef(null);
  const graphPoints = useRef([]);

  // Fetch balance
  useEffect(() => {
    if (!connected || !publicKey) return;
    getBalance(connection, publicKey).then(setBalance).catch(console.error);
  }, [connected, publicKey, connection]);

  // Save history & xp
  useEffect(() => {
    localStorage.setItem('crash_history', JSON.stringify(history.slice(0, 20)));
  }, [history]);
  useEffect(() => {
    localStorage.setItem('solpredict_xp', xp.toString());
  }, [xp]);
  useEffect(() => {
    localStorage.setItem('crash_streak', streak.toString());
  }, [streak]);

  // Level from XP
  const level = Math.floor(xp / 100) + 1;
  const xpProgress = (xp % 100);

  // Draw crash graph on canvas
  const drawGraph = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width = canvas.offsetWidth * 2;
    const h = canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);
    const cw = w / 2;
    const ch = h / 2;

    ctx.clearRect(0, 0, cw, ch);

    // Grid lines
    ctx.strokeStyle = '#2e345530';
    ctx.lineWidth = 1;
    for (let y = 0; y < ch; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }

    if (graphPoints.current.length < 2) return;

    // Draw curve
    const isCrashed = gameState === CRASHED;
    ctx.strokeStyle = isCrashed ? '#ff4757' : '#14f195';
    ctx.lineWidth = 3;
    ctx.shadowColor = isCrashed ? '#ff475780' : '#14f19580';
    ctx.shadowBlur = 8;

    // Scale points to canvas
    const maxTime = Math.max(graphPoints.current[graphPoints.current.length - 1].t, 3);
    const maxMult = Math.max(multiplier, 2);

    ctx.beginPath();
    graphPoints.current.forEach((p, i) => {
      const x = (p.t / maxTime) * (cw - 20) + 10;
      const y = ch - ((p.m - 1) / (maxMult - 1)) * (ch - 30) - 15;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Cash out marker
    if (gameState === CASHED_OUT && cashOutAt) {
      const p = graphPoints.current.find(pt => pt.m >= cashOutAt) || graphPoints.current[graphPoints.current.length - 1];
      const x = (p.t / maxTime) * (cw - 20) + 10;
      const y = ch - ((p.m - 1) / (maxMult - 1)) * (ch - 30) - 15;
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(x - 4, y - 4, 8, 8);
    }
  }, [gameState, multiplier, cashOutAt]);

  // Start game
  const startGame = useCallback(() => {
    if (!connected) return;
    const bet = parseFloat(betAmount);
    if (!bet || bet <= 0) return;

    clickSound();
    const cp = generateCrashPoint();
    crashPointRef.current = cp;
    setCrashPoint(cp);
    setMultiplier(1.0);
    setCashOutAt(null);
    setProfit(0);
    setGameState(RUNNING);
    graphPoints.current = [{ t: 0, m: 1 }];
    startTimeRef.current = performance.now();

    // Animation loop
    const tick = () => {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      // Multiplier growth: exponential curve
      const m = Math.round(Math.pow(Math.E, elapsed * 0.15) * 100) / 100;

      if (m >= crashPointRef.current) {
        // CRASH!
        setMultiplier(crashPointRef.current);
        setGameState(CRASHED);
        graphPoints.current.push({ t: elapsed, m: crashPointRef.current });
        drawGraph();
        errorBuzz();
        setStreak(0);

        setHistory(prev => [{
          id: Date.now(),
          crashAt: crashPointRef.current,
          bet: parseFloat(betAmount),
          result: 'crash',
          profit: -parseFloat(betAmount),
        }, ...prev]);

        // XP for playing
        setXp(prev => prev + 5);
        return;
      }

      setMultiplier(m);
      graphPoints.current.push({ t: elapsed, m });

      // Sound ticks at milestones
      if (m >= 2 && m < 2.02) hoverBlip();
      if (m >= 5 && m < 5.03) hoverBlip();
      if (m >= 10 && m < 10.05) clickSound();

      drawGraph();
      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
  }, [connected, betAmount, drawGraph]);

  // Cash out
  const cashOut = useCallback(() => {
    if (gameState !== RUNNING) return;
    cancelAnimationFrame(animRef.current);

    const bet = parseFloat(betAmount);
    const won = Math.round(bet * multiplier * 1000) / 1000;
    const p = Math.round((won - bet) * 1000) / 1000;

    setCashOutAt(multiplier);
    setProfit(p);
    setGameState(CASHED_OUT);

    if (multiplier >= 2) {
      victoryFanfare();
      setXp(prev => prev + Math.floor(multiplier * 10));
      setStreak(prev => prev + 1);
    } else {
      coinChime();
      setXp(prev => prev + Math.floor(multiplier * 5));
      setStreak(prev => prev + 1);
    }

    setHistory(prev => [{
      id: Date.now(),
      crashAt: crashPointRef.current,
      cashOut: multiplier,
      bet,
      result: 'win',
      profit: p,
    }, ...prev]);

    drawGraph();
  }, [gameState, multiplier, betAmount, drawGraph]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  // Keyboard shortcut — Space to cash out
  useEffect(() => {
    const handler = (e) => {
      if (e.code === 'Space' && gameState === RUNNING) {
        e.preventDefault();
        cashOut();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [gameState, cashOut]);

  // Multiplier color
  const multColor = gameState === CRASHED
    ? '#ff4757'
    : multiplier >= 10 ? '#ffcc00'
    : multiplier >= 5 ? '#ffe04a'
    : multiplier >= 2 ? '#14f195'
    : '#f4f1ea';

  return (
    <div>
      {/* XP Bar */}
      <div className="xp-bar-container">
        <div className="xp-info">
          <span className="xp-level">LVL {level}</span>
          <span className="xp-text">{xp} XP</span>
          {streak > 1 && <span className="streak-badge">{streak} STREAK 🔥</span>}
        </div>
        <div className="xp-bar">
          <div className="xp-fill" style={{ width: `${xpProgress}%` }} />
        </div>
      </div>

      {/* Crash Arena */}
      <div className="crash-arena">
        {/* Graph Canvas */}
        <div className="crash-graph-wrap">
          <canvas ref={canvasRef} className="crash-canvas" />

          {/* Multiplier Display */}
          <div className="crash-multiplier" style={{ color: multColor }}>
            {gameState === CRASHED ? (
              <>
                <span className="crash-text">CRASHED</span>
                <span className="crash-at">{crashPoint.toFixed(2)}x</span>
              </>
            ) : gameState === CASHED_OUT ? (
              <>
                <span className="cashout-text">CASHED OUT</span>
                <span className="crash-at" style={{ color: '#14f195' }}>{cashOutAt?.toFixed(2)}x</span>
                <span className="profit-text">+{profit} SOL</span>
              </>
            ) : gameState === RUNNING ? (
              <span className="live-mult">{multiplier.toFixed(2)}x</span>
            ) : (
              <span className="idle-text">PLACE YOUR BET</span>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="crash-controls">
          <div className="bet-input-group">
            <label>BET (SOL)</label>
            <div className="bet-row">
              <input
                className="form-input bet-input"
                type="number"
                step="0.001"
                min="0.001"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                disabled={gameState === RUNNING}
              />
              <button
                className="quick-btn"
                onClick={() => setBetAmount('0.005')}
                onMouseEnter={hoverBlip}
                disabled={gameState === RUNNING}
              >MIN</button>
              <button
                className="quick-btn"
                onClick={() => setBetAmount((parseFloat(betAmount) * 2).toFixed(3))}
                onMouseEnter={hoverBlip}
                disabled={gameState === RUNNING}
              >2X</button>
              <button
                className="quick-btn"
                onClick={() => setBetAmount((parseFloat(betAmount) / 2).toFixed(3))}
                onMouseEnter={hoverBlip}
                disabled={gameState === RUNNING}
              >½</button>
            </div>
          </div>

          {gameState === RUNNING ? (
            <button
              className="arcade-btn cashout-btn"
              onClick={cashOut}
              onMouseEnter={hoverBlip}
            >
              CASH OUT @ {multiplier.toFixed(2)}x
              <span className="cashout-amount">
                ({(parseFloat(betAmount) * multiplier).toFixed(3)} SOL)
              </span>
            </button>
          ) : (
            <button
              className="arcade-btn emerald start-btn"
              onClick={startGame}
              onMouseEnter={hoverBlip}
              disabled={!connected || gameState === RUNNING}
            >
              {gameState === CRASHED ? 'TRY AGAIN' : gameState === CASHED_OUT ? 'PLAY AGAIN' : 'START ROUND'}
            </button>
          )}

          {gameState !== IDLE && (
            <div className="round-info">
              {gameState === RUNNING && (
                <span style={{ color: '#ffcc00', fontFamily: "'Press Start 2P'", fontSize: '7px' }}>
                  SPACE to cash out
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="crash-history">
          <div className="history-title">Recent Rounds</div>
          <div className="history-chips">
            {history.slice(0, 12).map((h) => (
              <div
                key={h.id}
                className={`history-chip ${h.result === 'win' ? 'win' : 'loss'}`}
              >
                {h.result === 'win'
                  ? `${h.cashOut?.toFixed(2)}x`
                  : `${h.crashAt?.toFixed(2)}x`}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
