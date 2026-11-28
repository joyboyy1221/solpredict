import {
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';

// Memo program for attaching pool data on-chain
const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');

// Escrow wallet (devnet only) — holds pool funds
// In production this would be a PDA owned by a Solana program
const ESCROW_WALLET = new PublicKey('GiGLJMR4sCpWfJqJUP6b6KiMcDz3H7Fpcbc4ynkiDNEW');

/**
 * Create a prediction pool on-chain
 * Sends the creator's stake to escrow + memo with pool data
 */
export async function createPoolOnChain(connection, wallet, poolData) {
  const { question, category, stakeAmount, deadline } = poolData;

  const lamports = Math.round(stakeAmount * LAMPORTS_PER_SOL);

  // Transfer stake to escrow
  const transferIx = SystemProgram.transfer({
    fromPubkey: wallet.publicKey,
    toPubkey: ESCROW_WALLET,
    lamports,
  });

  // Attach pool metadata as memo (on-chain proof)
  const memoData = JSON.stringify({
    action: 'create_pool',
    question: question.substring(0, 200),
    category,
    stake: stakeAmount,
    deadline,
    creator: wallet.publicKey.toBase58(),
    ts: Date.now(),
  });

  const memoIx = new TransactionInstruction({
    keys: [],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(memoData),
  });

  const tx = new Transaction().add(transferIx, memoIx);

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.lastValidBlockHeight = lastValidBlockHeight;
  tx.feePayer = wallet.publicKey;

  const signature = await wallet.sendTransaction(tx, connection);

  // Wait for confirmation
  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  });

  return signature;
}

/**
 * Join a prediction pool — stake SOL and pick YES or NO
 */
export async function joinPoolOnChain(connection, wallet, poolId, choice, stakeAmount) {
  const lamports = Math.round(stakeAmount * LAMPORTS_PER_SOL);

  const transferIx = SystemProgram.transfer({
    fromPubkey: wallet.publicKey,
    toPubkey: ESCROW_WALLET,
    lamports,
  });

  const memoData = JSON.stringify({
    action: 'join_pool',
    poolId,
    choice, // 'yes' or 'no'
    stake: stakeAmount,
    participant: wallet.publicKey.toBase58(),
    ts: Date.now(),
  });

  const memoIx = new TransactionInstruction({
    keys: [],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(memoData),
  });

  const tx = new Transaction().add(transferIx, memoIx);

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.lastValidBlockHeight = lastValidBlockHeight;
  tx.feePayer = wallet.publicKey;

  const signature = await wallet.sendTransaction(tx, connection);

  await connection.confirmTransaction({
    signature,
    blockhash,
    lastValidBlockHeight,
  });

  return signature;
}

/**
 * Get SOL balance for connected wallet
 */
export async function getBalance(connection, publicKey) {
  const balance = await connection.getBalance(publicKey);
  return balance / LAMPORTS_PER_SOL;
}

/**
 * Get recent transactions for a public key
 */
export async function getRecentTxs(connection, publicKey, limit = 5) {
  const signatures = await connection.getSignaturesForAddress(publicKey, { limit });
  return signatures;
}

/**
 * Solana Explorer link
 */
export function explorerUrl(signature, cluster = 'devnet') {
  return `https://explorer.solana.com/tx/${signature}?cluster=${cluster}`;
}

/**
 * Shorten a public key or signature for display
 */
export function shortenAddress(addr, chars = 4) {
  if (!addr) return '';
  const str = typeof addr === 'string' ? addr : addr.toBase58();
  return `${str.slice(0, chars)}...${str.slice(-chars)}`;
}

/**
 * Generate a unique pool ID from question + timestamp
 */
export function generatePoolId(question) {
  const hash = Array.from(question + Date.now().toString())
    .reduce((acc, char) => ((acc << 5) - acc + char.charCodeAt(0)) | 0, 0);
  return Math.abs(hash).toString(36) + Date.now().toString(36);
}

