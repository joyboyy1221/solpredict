# SolPredict ⚡

> Decentralized prediction pools on Solana — stake SOL, predict outcomes, earn rewards.

![SolPredict](https://img.shields.io/badge/Solana-Devnet-00e5a0?style=for-the-badge)
![Built with](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge)

## 🎯 What is SolPredict?

SolPredict is a decentralized prediction market built on Solana. Users create binary outcome pools (YES/NO), stake SOL on their predictions, and earn rewards when they're right. Every pool creation and vote is a **real on-chain Solana transaction**.

## 🧩 Problem

Existing prediction markets are centralized — users trust a company to hold funds, resolve outcomes, and distribute payouts. This creates counterparty risk and censorship.

## 💡 Solution

SolPredict brings predictions fully on-chain:
- **Trustless pools** — SOL transfers are verified on Solana Explorer
- **Transparent** — Pool metadata stored via Memo program on-chain
- **Instant settlement** — Solana's sub-second finality
- **Near-zero fees** — Fraction of a cent per transaction

## 🔗 How It Uses Solana

| Feature | Solana Integration |
|---------|-------------------|
| Wallet Auth | Phantom & Solflare via `@solana/wallet-adapter` |
| Pool Creation | `SystemProgram.transfer` + `Memo Program` for on-chain data |
| Voting/Staking | SOL transfer to escrow with memo proof |
| Verification | Every tx viewable on Solana Explorer |
| Network | Solana Devnet (testnet SOL) |

## 🏗 Architecture

```
┌──────────────────────────────────────────────┐
│                   Frontend                    │
│          React + Vite + Wallet Adapter        │
├──────────────────────────────────────────────┤
│              Solana Web3.js                   │
│    SystemProgram.transfer + Memo Program      │
├──────────────────────────────────────────────┤
│            Solana Devnet                      │
│     On-chain transactions & verification      │
└──────────────────────────────────────────────┘
```

## 🚀 Getting Started

```bash
# Clone the repo
git clone https://github.com/joyboyy1221/solpredict.git
cd solpredict/frontend

# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## 📋 Requirements

- Node.js 18+
- Phantom or Solflare wallet (browser extension)
- Solana Devnet SOL (free from [faucet](https://faucet.solana.com))

## 🛠 Tech Stack

- **Frontend**: React 19, Vite 8
- **Blockchain**: Solana Web3.js, Wallet Adapter
- **Styling**: Custom CSS (no frameworks)
- **Network**: Solana Devnet

## 📸 Screenshots

### Landing Page
*Connect your Solana wallet to get started*

### Dashboard
*View active pools, stats, and your balance*

### Create Pool
*Create predictions with custom stake amounts and deadlines*

## 🗺 Roadmap

- [ ] Anchor program for trustless escrow (PDAs)
- [ ] Pool resolution by creator with proof
- [ ] SPL token support (USDC pools)
- [ ] Oracle integration for auto-resolution
- [ ] Leaderboard & reputation system
- [ ] Mobile-responsive PWA
- [ ] Mainnet deployment

## 👤 Author

**HAIDER ali** — Built for Dev3pack Hackathon 2026

## 📄 License

MIT

