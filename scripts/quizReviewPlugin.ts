import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const FILE = path.resolve(process.cwd(), 'src/data/quiz/reviews.json');
const DECISIONS = new Set(['approved', 'flagged']);

/**
 * Dev server only: lets review.html save approvals and flags to src/data/quiz/reviews.json.
 * Not part of the built site, and only answers requests from this computer.
 */
export function quizReviewPlugin(): Plugin {
  return {
    name: 'quiz-review',
    apply: 'serve',
    // Saving a decision should not reload the review page
    config: () => ({ server: { watch: { ignored: ['**/src/data/quiz/reviews.json'] } } }),
    configureServer(server) {
      server.middlewares.use('/__quiz-review', (req, res) => {
        const addr = req.socket.remoteAddress ?? '';
        if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(addr)) {
          res.statusCode = 403;
          res.end('Local only');
          return;
        }
        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          res.end(fs.readFileSync(FILE, 'utf8'));
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
          try {
            const { id, review } = JSON.parse(body) as { id: string; review: unknown };
            if (typeof id !== 'string' || !id) throw new Error('Missing question id');
            const all = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Record<string, unknown>;
            if (review === null) {
              delete all[id];
            } else {
              const r = review as Record<string, unknown>;
              if (!DECISIONS.has(r.decision as string)) throw new Error('Bad decision');
              for (const k of ['note', 'at', 'fingerprint']) if (typeof r[k] !== 'string') throw new Error(`Bad ${k}`);
              all[id] = { decision: r.decision, note: r.note, at: r.at, fingerprint: r.fingerprint };
            }
            const sorted = Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]));
            fs.writeFileSync(FILE, JSON.stringify(sorted, null, 2) + '\n');
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(sorted));
          } catch (e) {
            res.statusCode = 400;
            res.end(String((e as Error).message));
          }
        });
      });
    },
  };
}
