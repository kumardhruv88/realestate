/**
 * Builds the semantic-search index: one 768-dim vector per catalogue listing.
 * Run after changing listings: `npm run embeddings` (reads GEMINI_API_KEY from .env.local).
 */
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { CATALOGUE } from '../app/lib/voice/catalogue';
import { propertyDocument } from '../app/lib/voice/semantic-docs';

const env = fs.existsSync('.env.local') ? fs.readFileSync('.env.local', 'utf8') : '';
const key = process.env.GEMINI_API_KEY || env.match(/^GEMINI_API_KEY=(.*)$/m)?.[1]?.trim();
if (!key) throw new Error('GEMINI_API_KEY not set');

const unit = (v: number[]) => {
  const m = Math.sqrt(v.reduce((n, x) => n + x * x, 0)) || 1;
  return v.map((x) => Number((x / m).toFixed(6)));
};

async function main() {
  const docs = CATALOGUE.map((p) => ({ id: p.id, document: propertyDocument(p) }));
  const ai = new GoogleGenAI({ apiKey: key });
  const vectors: number[][] = [];
  // The batch endpoint takes at most 100 texts.
  for (let i = 0; i < docs.length; i += 90) {
    // Free tier: each text counts as one request, 100 per minute.
    if (i) await new Promise((r) => setTimeout(r, 65_000));
    const call = () => ai.models.embedContent({
      model: 'gemini-embedding-001',
      contents: docs.slice(i, i + 90).map((d) => d.document),
      config: { taskType: 'RETRIEVAL_DOCUMENT', outputDimensionality: 768 },
    });
    let res;
    for (let tries = 0; ; tries++) {
      try {
        res = await call();
        break;
      } catch (err) {
        if (tries >= 4 || !/429|RESOURCE_EXHAUSTED/.test(String(err))) throw err;
        console.log('Rate limited — waiting 65 s…');
        await new Promise((r) => setTimeout(r, 65_000));
      }
    }
    vectors.push(...res.embeddings!.map((e) => unit(e.values!)));
  }
  const projects = docs.map((d, i) => ({ ...d, vector: vectors[i] }));
  const out = path.join('app', 'lib', 'server', 'catalogue-embeddings.json');
  fs.writeFileSync(out, JSON.stringify({ model: 'gemini-embedding-001', builtAt: new Date().toISOString(), projects }));
  console.log(`Wrote ${projects.length} vectors to ${out}`);
}

void main();
