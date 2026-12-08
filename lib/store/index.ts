import { createServiceSupabase } from '@/lib/supabase/server';
import { SupabaseStore } from './supabase';

let store: SupabaseStore | null = null;

/** Store serveur (clé service) : les routes vérifient l'utilisateur avec requireUser avant d'y accéder. */
export function getStore(): SupabaseStore {
  store ??= new SupabaseStore(createServiceSupabase());
  return store;
}
