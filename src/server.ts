import express, { Request, Response } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import path from 'node:path';
import {
  generateAliceKeys,
  generateBobKeys,
  encrypt,
  decrypt,
  MSG_HEADS,
  MSG_TAILS,
} from './rsa';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Serve static UI
const publicDir = path.join(process.cwd(), 'public');
app.use(express.static(publicDir));

// Initialize Alice once (mirrors original single-run behavior)
const alice = generateAliceKeys();
const cHeads = encrypt(MSG_HEADS, alice.e, alice.n);
const cTails = encrypt(MSG_TAILS, alice.e, alice.n);

// Store the latest coin toss result so Alice can see it
let latestResult: {
  prediction: string;
  packet: string;
  original_choice: string;
  winner: string;
} | null = null;

// Randomize packet ordering so Bob cannot infer labels
// (moved to per-request randomization inside the Bob route)

// API routes
app.get('/api/get-n', (_req: Request, res: Response) => {
  res.json({ n: alice.n });
});

app.get('/api/alice', (_req: Request, res: Response) => {
  res.json({
    n: alice.n,
    eA: alice.e,
    // Alice can see explicit labels
    c_heads: cHeads,
    c_tails: cTails,
  });
});

// POST /api/bob: body { packet: 'A'|'B', prediction: 'heads'|'tails' }
// Bob picks an unlabeled packet (A/B) and predicts outcome
app.post('/api/bob', (req: Request, res: Response) => {
  const { packet, prediction } = (req.body ?? {}) as { packet?: string; prediction?: string };
  const packetUpper = (packet ?? '').toUpperCase();
  const isValidPacket = packetUpper === 'A' || packetUpper === 'B';
  const isValidPrediction = ['heads', 'tails'].includes(prediction ?? '');
  if (!isValidPacket || !isValidPrediction) {
    return res.status(400).json({ error: "packet must be 'A' or 'B' and prediction must be 'heads' or 'tails'" });
  }

  const pickIndex = packetUpper === 'A' ? 0 : 1;

  const bob = generateBobKeys();
  // Randomize packet ordering per request so A/B aren't fixed
  const packets = Math.random() < 0.5 ? [cHeads, cTails] : [cTails, cHeads];
  const pickedCipher = packets[pickIndex];

  const doublyEncrypted = encrypt(pickedCipher, bob.e, bob.n);
  const halfDecrypted = decrypt(doublyEncrypted, alice.d, alice.n);
  const originalMessage = decrypt(halfDecrypted, bob.d, bob.n);
  const originalChoice = originalMessage === MSG_HEADS ? 'heads' : originalMessage === MSG_TAILS ? 'tails' : 'unknown';

  const winner = prediction === originalChoice ? 'BOB' : 'ALICE';

  // Store the result so Alice can see it
  // After validation, we know prediction is a valid string
  latestResult = {
    prediction: prediction!,
    packet: packetUpper,
    original_choice: originalChoice,
    winner,
  };

  res.json({
    n: alice.n,
    prediction,
    packet: packetUpper,
    picked_cipher: pickedCipher,
    doubly_encrypted: doublyEncrypted,
    half_decrypted: halfDecrypted,
    original_message: originalMessage,
    original_choice: originalChoice,
    winner,
    bob_keys: { n: bob.n, e: bob.e, d: bob.d },
    alice_public: { e: alice.e },
  });
});

// GET /api/result: Alice can check the latest coin toss result
app.get('/api/result', (_req: Request, res: Response) => {
  if (latestResult === null) {
    return res.json({ message: 'No coin toss has been performed yet' });
  }
  res.json(latestResult);
});

// Page routes
app.get('/alice', (_req: Request, res: Response) => {
  res.sendFile(path.join(publicDir, 'alice.html'));
});

app.get('/bob', (_req: Request, res: Response) => {
  res.sendFile(path.join(publicDir, 'bob.html'));
});

app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});
