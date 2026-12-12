'use client';

import React, { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { apiRequest } from '@/lib/api';
import { formatDateIST } from '@/lib/utils';

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor?: { fullName: string; role: string } | null;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    apiRequest<AuditRow[]>('/analytics/audit-logs')
      .then(setLogs)
      .catch(() => setLogs([]));
  }, []);

  return (
    <DashboardShell role="ADMIN" title="Security Audit Logs" subtitle="Immutable log of state-changing actions">
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 tabular-nums">{formatDateIST(l.createdAt)}</td>
                  <td className="px-4 py-3">{l.actor ? `${l.actor.fullName} (${l.actor.role})` : 'System'}</td>
                  <td className="px-4 py-3"><Badge tone="info">{l.action}</Badge></td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{l.entityType} · {l.entityId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </DashboardShell>
  );
}
