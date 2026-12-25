// Independent test utilities. No wallet connection, signing, deployment or fund movement.
const U64_MAX = 18_446_744_073_709_551_615n;
const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function lamports(value, label) {
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]*)$/.test(value) || value.length > 20) {
    throw new TypeError(label + ' must be a decimal integer string');
  }
  const number = BigInt(value);
  if (number > U64_MAX) throw new RangeError(label + ' exceeds u64');
  return number;
}

// All inputs are explicitly supplied in lamports; this is a planning estimate, not a fee quote.
export function planCreation({ deposit, annualFee, rent, verificationTransfers = [], networkFees = [] }) {
  if (!Array.isArray(verificationTransfers) || !Array.isArray(networkFees)) throw new TypeError('Expected fee arrays');
  const parts = [lamports(deposit, 'deposit'), lamports(annualFee, 'annualFee'), lamports(rent, 'rent'),
    ...verificationTransfers.map((x) => lamports(x, 'verificationTransfer')),
    ...networkFees.map((x) => lamports(x, 'networkFee'))];
  const total = parts.reduce((a, b) => a + b, 0n);
  if (total > U64_MAX) throw new RangeError('total exceeds u64');
  return total.toString();
}

// Arithmetic only: callers must establish which amount is eligible for a fee (exclude account rent).
export function planRecovery(principal, basisPoints) {
  const amount = lamports(principal, 'principal');
  if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10000) throw new RangeError('Invalid basis points');
  const fee = amount * BigInt(basisPoints) / 10000n;
  return { fee: fee.toString(), destination: (amount - fee).toString() };
}

function isSignature(value) {
  if (typeof value !== 'string' || value.length < 64 || value.length > 88) return false;
  let n = 0n;
  for (const c of value) {
    const i = BASE58.indexOf(c);
    if (i === -1) return false;
    n = n * 58n + BigInt(i);
  }
  const significant = n === 0n ? 0 : Math.ceil(n.toString(16).length / 2);
  const leading = value.match(/^1*/)[0].length;
  return significant + leading === 64;
}

// Fetch one public, finalized Devnet receipt. No user-controlled RPC URL or credentials.
export async function inspectDevnetReceipt(signature, fetchImpl = globalThis.fetch) {
  if (!isSignature(signature)) throw new TypeError('Expected a base58-encoded 64-byte transaction signature');
  const response = await fetchImpl('https://api.devnet.solana.com', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction',
      params: [signature, { commitment: 'finalized', encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }] }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Devnet RPC HTTP ' + response.status);
  const body = await response.json();
  if (body.error) throw new Error('Devnet RPC rejected the request');
  if (body.result === null) return { status: 'not-found', signature };
  const tx = body.result;
  if (!tx?.meta || !Number.isSafeInteger(tx.slot) || !Number.isSafeInteger(tx.meta.fee) || tx.meta.fee < 0) throw new Error('Invalid or incomplete RPC receipt');
  return {
    status: tx.meta.err === null ? 'finalized-success' : 'finalized-failed',
    signature,
    slot: tx.slot,
    networkFeeLamports: String(tx.meta.fee),
  };
}
