import test from 'node:test';
import assert from 'node:assert/strict';
import { planCreation, planRecovery, inspectDevnetReceipt } from '../src/index.mjs';
test('creation planning includes every caller-supplied cost exactly', () => {
  assert.equal(planCreation({deposit:'50000000', annualFee:'150000000', rent:'983650',
    verificationTransfers:['100000','100000'], networkFees:['5000','5000']}), '201193650');
});
test('recovery calculation rounds down and keeps principal separate from rent', () => {
  assert.deepEqual(planRecovery('50000000',50), {fee:'250000',destination:'49750000'});
  assert.deepEqual(planRecovery('199',50), {fee:'0',destination:'199'});
});
test('rejects ambiguous or out-of-range numeric inputs', () => {
  assert.throws(() => planRecovery(1,50));
  assert.throws(() => planRecovery('1.0',50));
  assert.throws(() => planRecovery('18446744073709551616',50));
  assert.throws(() => planRecovery('100',10001));
});
test('receipt fetch is read-only, fixed Devnet, finalized and not an attestation', async () => {
  const signature = '1'.repeat(64); // synthetic 64-byte fixture, not a real transaction
  const result = await inspectDevnetReceipt(signature, async (url, request) => {
    assert.equal(url,'https://api.devnet.solana.com');
    const payload = JSON.parse(request.body);
    assert.equal(payload.method,'getTransaction');
    assert.equal(payload.params[1].commitment,'finalized');
    return {ok:true,json:async()=>({result:{slot:1,meta:{fee:5000,err:null}}})};
  });
  assert.deepEqual(result,{status:'finalized-success',signature,slot:1,networkFeeLamports:'5000'});
});
test('reports failed/not found and refuses malformed signatures', async () => {
  const signature = '1'.repeat(64);
  assert.equal((await inspectDevnetReceipt(signature, async()=>({ok:true,json:async()=>({result:null})}))).status,'not-found');
  assert.equal((await inspectDevnetReceipt(signature, async()=>({ok:true,json:async()=>({result:{slot:1,meta:{fee:5000,err:{InstructionError:[0,'Custom']}}}})}))).status,'finalized-failed');
  await assert.rejects(inspectDevnetReceipt('not-a-signature', async()=>assert.fail('No request expected')));
});
