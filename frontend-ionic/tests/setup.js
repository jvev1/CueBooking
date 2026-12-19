import { vi, afterEach } from 'vitest';
import { enableAutoUnmount } from '@vue/test-utils';

// Ningún test unitario usa el Supabase real: se sustituye el cliente por uno vacío.
// Los tests que necesitan simular respuestas sustituyen directamente los servicios.
vi.mock('@backend/supabaseClient.js', () => ({ supabase: {} }));

// Los componentes montados se desmontan después de cada test
enableAutoUnmount(afterEach);
