export type ModelConfig =
  | { via: 'gateway'; baseURL: string; model: string }
  | { via: 'anthropic'; model: string };

/**
 * Sans clé Anthropic, les appels passent par Vercel AI Gateway, authentifiés par le jeton OIDC
 * du déploiement (aucune clé à créer, facturé sur le compte Vercel).
 */
export function modelConfig(env: Record<string, string | undefined>): ModelConfig {
  if (env.ANTHROPIC_API_KEY) return { via: 'anthropic', model: env.CLAUDE_MODEL ?? 'claude-haiku-5-5' };
  return { via: 'gateway', baseURL: 'https://ai-gateway.vercel.sh', model: env.CLAUDE_MODEL ?? 'anthropic/claude-haiku-5.5' };
}
