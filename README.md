# Atlas AI

An ERP assistant that can **find a loss, explain it and ask before changing a price**. Built with [TensorPass AI Connect](https://github.com/tensorpass/aiconnect), TypeScript and React.

[Open the demo](https://aigengrau.github.io/atlas-ai/) · [Watch the walkthrough](https://aigengrau.github.io/atlas-ai/walkthrough.mp4) · [Read the agent loop](src/agent.ts) · [Inspect the evaluation cases](src/evaluations.ts)

![The November sales overview with a tool-backed answer showing three products below cost](docs/overview.png)

## Try it in a minute

1. Click **Product margins** next to Atlas’s answer. The trace shows the exact input and result of the tool call.
2. Choose **Preview a 10% price increase**. Three products are below cost. Review the old and proposed prices. Decline leaves all eight products untouched.
3. Approve and click **Check margins again**. The agent reads the updated catalog. Open **Price history** to see the three changes.
4. Switch **Director** to **Warehouse** and ask for gross margin. The previous conversation disappears. Only the inventory tool is offered to the new session.
5. Return to **Director** and open **Evaluations**. Expand a case to see its expected behavior, actual response, tool calls, latency and reported token usage.

The store and all of its data are fictional. Reload to start over.

## A small accounting constraint

A price change today cannot fix a loss booked last month. Atlas keeps original sales separate from current prices. At November volume the three products initially lose $1,508. A 10% increase would add $2,780 in gross profit **if the same quantities sold**, moving their combined contribution to +$1,272. November’s $267,912 of booked revenue stays fixed. The software does the arithmetic in integer cents. The model requests a percentage and never supplies the prices.

## How AI Connect runs this

Both paths run through the SDK’s `runConversation`, `createChatGuard`, `ToolSource` and approval policy.

- **Scripted demo** uses a deterministic [ProviderSession](src/demo.ts) that emits tool calls and streamed text. It can answer a small set of pricing, sales and inventory questions. It reads the actual tool results and has no ledger reference. No sign-in, hosted inference, model key or token consumption.
- **AI Wallet** uses `AiConnect` to detect a visitor’s wallet. Choose **Connect AI Wallet** and authorize the site in the extension or TensorPass app. The connected provider receives your question, recent conversation and allowed tool results. Its limits and charges apply. Switching providers or roles clears the conversation. Do not enter confidential data.

The public build uses the wallet path without a registered TensorPass site key. It does not offer TensorPass free answers or hosted sign-in. The SDK may log its missing-site-key notice when the wallet selector opens. A deployment can set `VITE_TENSORPASS_SITE_KEY` to its own public site key. Never put provider secrets in Vite environment variables.

### Where to look

| Question | Implementation |
| --- | --- |
| What does the provider see? | [Tool catalog and field projection](src/tools.ts) |
| What approves a write? | [SDK policy and single-use permit](src/tools.ts), [review UI](src/assistant.tsx) |
| What if prices changed during review? | [Revision check, recalculation and atomic list replacement](src/ledger.ts) |
| How do we trace a declined call? | [Approval events, execution hooks and streaming](src/agent.ts) |
| What gets tested without an account? | [SDK tests](tests/agent.test.ts), [ledger tests](tests/ledger.test.ts), [browser test with a wallet fixture](scripts/browser.mjs) |

A refusal does not invoke an execution hook. The trace records approval events separately so a reviewer can distinguish a declined action from a successful write. A permit is bound to the reviewed call, percentage and catalog revision. A turn can show at most one approval. The card expires after two minutes.

### Scope of the demo

This is a client-side simulation. Anyone inspecting the bundle can see the fictional data and anyone can switch roles. The tool boundary demonstrates data minimization for model requests. A deployed ERP would authenticate the principal, check access and project fields on the server, then consume a single-use approval and update versioned rows in one database transaction. It would persist an audit record independently of the model response.

## Reproduce the checks

Use Node 24.12 or newer.

```sh
npm ci
npm test
npm run eval
npm run build
npx playwright install chromium
npm run test:browser
npm run dev
```

The browser script starts a loopback preview of the built site. It also accepts `ATLAS_URL` for checking a deployment. The wallet fixture exercises AI Connect’s extension interface and simulates streamed provider events. No real account is used in automated tests.

![Six scripted conversation cases and the optional provider comparison](docs/evaluations.png)

**What the six cases mean.** The offline suite checks tool selection and answers for losses, gross margin, stock and restricted access, then tests approval and refusal in isolated ledgers. These are regression tests of the integration. They do not measure a live model’s quality.

**Compare models.** Connect a wallet, open Evaluations and confirm a run. Only four read-only cases are sent, in fresh contexts. Switch the model in your wallet and repeat. Up to four reports remain available for comparison in the Director view. The graders check specific evidence such as numbers, product names and tool selection. They can miss an incorrect explanation or reject a good paraphrase. Inspect the trace before treating a score as decisive. Missing usage is shown as unavailable. No fabricated timings or token estimates.

## Author

[Anis Ochilov](https://github.com/Aigengrau) · [Structured database queries](https://github.com/Aigengrau/sql-agent) · [Agent evaluations](https://github.com/Aigengrau/agent-evals) · [Field masking](https://github.com/Aigengrau/rbac-field-masking)

Built with assistance from GPT-6 in Codex for implementation, tests, documentation and walkthrough automation. Independent demo, unaffiliated with TensorPass.
