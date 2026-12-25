# DeadBolt DevKit

Open-source, independently written developer utilities for planning SOL-based vault test budgets and inspecting public finalized Devnet transaction receipts.

## Getting started

Node.js 22 or later. No installed third-party dependencies, wallets, API keys or environment secrets are required.

```sh
node --test
```

```js
import { planCreation, planRecovery, inspectDevnetReceipt } from './src/index.mjs';

const upfront = planCreation({
  deposit: '50000000',
  annualFee: '150000000',
  rent: '983650',
  verificationTransfers: ['100000', '100000'],
  networkFees: ['5000', '5000'],
});
console.log(upfront); // 201193650 lamports, illustrative

console.log(planRecovery('50000000', 50));
// { fee: '250000', destination: '49750000' }

// Supply an actual public Devnet transaction signature to:
// await inspectDevnetReceipt(signature);
```

Use decimal integer strings (1 SOL = 1,000,000,000 lamports); amounts and basis points are provided by callers. Example numbers are illustrative, not a quote, protocol configuration, or promise. Get current account rent and network fees from the network, and confirm the applicable protocol rules independently. Transaction inspection only reports RPC status and the fee; it does not verify which program was executed, validate recovery destinations, authorize a transaction, or constitute a security audit. The public RPC may rate-limit or omit history; “not-found” is not evidence of a failed transaction.

The toolkit never signs transactions, handles keys, accesses mainnet, changes contract parameters or transfers assets. Do not enter credentials or private keys.

## Licence and scope

The original source code and documentation **in this repository** are available under the [MIT License](LICENSE), copyright 2026 João Costa. You may use, modify, distribute and commercially reuse this toolkit under its terms.

This licence does not extend to any separate DeadBolt repository, application, on-chain vault engine, Vault Factory, partner administration, commercial integration materials or confidential information. It does not grant rights to DeadBolt's trademarks or branding. No third-party source or existing DeadBolt implementation has been copied into this toolkit. Other repositories and third-party materials retain their own applicable rights and terms.

This is a developer tool, not the DeadBolt vault engine, production SDK, audited software, or a release authorization.
