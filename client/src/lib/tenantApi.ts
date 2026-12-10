import { useCallback, useEffect, useState } from 'react';

const TOKEN_KEY = 'pryce_auth_token';

export async function tenantFetch<T = any>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<{ ok: boolean; data: T & { success?: boolean; message?: string } }> {
  const token = localStorage.getItem(TOKEN_KEY);
  try {
    const res = await fetch(`/api/tenant${path}`, {
      method: init.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.success !== false, data };
  } catch {
    return { ok: false, data: { message: 'Network error. Please try again.' } as any };
  }
}

export interface TenantRecordRow {
  id: string;
  kind: string;
  data: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export function useTenantRecords(kind: string) {
  const [records, setRecords] = useState<TenantRecordRow[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const r = await tenantFetch<{ records: TenantRecordRow[] }>(`/records/${kind}`);
    if (r.ok) setRecords(r.data.records || []);
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    setLoading(true);
    reload();
  }, [reload]);

  return { records, loading, reload };
}
