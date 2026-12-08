import { describe, it, expect } from 'vitest';
import { modelConfig } from '@/lib/classify/model-config';

describe('modelConfig', () => {
  it('sans clé Anthropic : passe par Vercel AI Gateway avec le jeton OIDC du déploiement', () => {
    expect(modelConfig({})).toEqual({ via: 'gateway', baseURL: 'https://ai-gateway.vercel.sh', model: 'anthropic/claude-haiku-5.5' });
  });
  it('avec ANTHROPIC_API_KEY : appel direct à Anthropic', () => {
    expect(modelConfig({ ANTHROPIC_API_KEY: 'sk-x' })).toEqual({ via: 'anthropic', model: 'claude-haiku-5-5' });
  });
  it('CLAUDE_MODEL surcharge le modèle', () => {
    expect(modelConfig({ CLAUDE_MODEL: 'google/gemini-2.5-flash-lite' }).model).toBe('google/gemini-2.5-flash-lite');
  });

  it('avec une clé Anthropic, convertit un identifiant au format AI Gateway', () => {
    expect(modelConfig({ ANTHROPIC_API_KEY: 'sk-x', CLAUDE_MODEL: 'anthropic/claude-haiku-5.5' })).toEqual({ via: 'anthropic', model: 'claude-haiku-5-5' });
  });

  it('avec AI_GATEWAY_API_KEY : passe par AI Gateway avec cette clé plutôt que le jeton OIDC', () => {
    expect(modelConfig({ AI_GATEWAY_API_KEY: 'vck_x' })).toEqual({ via: 'gateway', baseURL: 'https://ai-gateway.vercel.sh', model: 'anthropic/claude-haiku-5.5', apiKey: 'vck_x' });
  });
});
