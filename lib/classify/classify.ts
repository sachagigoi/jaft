import Anthropic from '@anthropic-ai/sdk';
import { getVercelOidcToken } from '@vercel/oidc';
import { modelConfig } from './model-config';
import { SYSTEM_PROMPT, userPrompt } from './prompt';

/** Appelle le modèle et renvoie l'entrée de l'outil « ranger » (ou ce que le modèle a produit). */
export type CallModel = (system: string, user: string) => Promise<unknown>;

export type Classification = { category: [string, string]; tags: string[] };

export type ClassifiableItem = { title?: string; description?: string; author?: string; source: string; mediaType: string; sharedText?: string };

/** Le modèle a répondu, mais pas dans le format attendu : seule erreur qui consomme une tentative. */
export class InvalidClassificationError extends Error {
  constructor(message = 'Réponse de classification invalide') {
    super(message);
    this.name = 'InvalidClassificationError';
  }
}

function parse(raw: unknown): Classification {
  let v: unknown = raw;
  if (typeof raw === 'string') {
    try { v = JSON.parse(raw); } catch { throw new InvalidClassificationError('JSON invalide'); }
  }
  const cat = (v as any)?.category;
  if (!Array.isArray(cat) || cat.length !== 2 || !cat.every((s) => typeof s === 'string' && s.trim())) {
    throw new InvalidClassificationError();
  }
  const tags = Array.isArray((v as any).tags) ? (v as any).tags.filter((t: unknown) => typeof t === 'string').slice(0, 5) : [];
  return { category: [cat[0].trim(), cat[1].trim()], tags };
}

export async function classifyItem(item: ClassifiableItem, existing: string[], callModel: CallModel = anthropicCall): Promise<Classification> {
  return parse(await callModel(SYSTEM_PROMPT, userPrompt(item, existing)));
}

export const anthropicCall: CallModel = async (system, user) => {
  const cfg = modelConfig(process.env);
  const client = cfg.via === 'gateway'
    ? new Anthropic({ apiKey: cfg.apiKey ?? (await getVercelOidcToken()), baseURL: cfg.baseURL })
    : new Anthropic();
  const res = await client.messages.create({
    model: cfg.model,
    max_tokens: 300,
    system,
    tools: [{
      name: 'ranger',
      description: 'Range le contenu dans une catégorie à deux niveaux.',
      input_schema: {
        type: 'object',
        properties: {
          category: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2, description: '[thème, sous-thème]' },
          tags: { type: 'array', items: { type: 'string' }, maxItems: 5 },
        },
        required: ['category'],
      },
    }],
    tool_choice: { type: 'tool', name: 'ranger' },
    messages: [{ role: 'user', content: user }],
  });
  const block = res.content.find((b) => b.type === 'tool_use');
  if (!block || block.type !== 'tool_use') throw new Error('Pas de réponse outil');
  return block.input;
};
