export type ModelConfig =
  | { via: 'gateway'; baseURL: string; model: string; apiKey?: string }
  | { via: 'anthropic'; model: string };

/**
 * Sans clé Anthropic, les appels passent par Vercel AI Gateway, authentifiés par le jeton OIDC
 * du déploiement (aucune clé à créer, facturé sur le compte Vercel).
 */
export function modelConfig(env: Record<string, string | undefined>): ModelConfig {
  if (env.ANTHROPIC_API_KEY) {
    // « anthropic/claude-haiku-5.5 » (format AI Gateway) → « claude-haiku-5-5 » (API Anthropic)
    const m = env.CLAUDE_MODEL?.startsWith('anthropic/') ? env.CLAUDE_MODEL.slice(10).replace(/\./g, '-') : env.CLAUDE_MODEL;
    return { via: 'anthropic', model: m ?? 'claude-haiku-5-5' };
  }
  return {
    via: 'gateway',
    baseURL: 'https://ai-gateway.vercel.sh',
    model: env.CLAUDE_MODEL ?? 'anthropic/claude-haiku-5.5',
    // clé AI Gateway si fournie, sinon jeton OIDC du déploiement
    ...(env.AI_GATEWAY_API_KEY ? { apiKey: env.AI_GATEWAY_API_KEY } : {}),
  };
}
