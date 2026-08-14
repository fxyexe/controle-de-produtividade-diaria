import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';

const { appId, token, functionsVersion } = appParams;

//Create a client with authentication required
// serverUrl fixo em '' (origem da plataforma) — nunca derivado de parâmetros de URL.
export const base44 = createClient({
  appId,
  serverUrl: '',
  token,
  functionsVersion,
  requiresAuth: false
});