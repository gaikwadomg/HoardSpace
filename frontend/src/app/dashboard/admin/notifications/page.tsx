'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Play } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { formatDateIST } from '@/lib/utils';

interface EmailLogRow {
  id: string;
  emailType: string;
  recipientEmail: string;
  recipientRole: string;
  subject: string;
  triggerDate: string;
  deliveryStatus: string;
  failureReason?: string | null;
  retryCount: number;
  contract?: { contractNumber: string; clientCompanyName: string } | null;
}

export default function AdminNotificationsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<EmailLogRow[]>([]);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<EmailLogRow[]>('/notifications/emails');
      setLogs(data);
    } catch {
      setLogs([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRunSweep = async () => {
    setRunning(true);
    try {
      const res = await apiRequest<{ emailsSent: number; duplicatesSkipped: number; failures: number }>(
        '/notifications/run-expiry-check',
        { method: 'POST' }
      );
      showToast(
        'Daily expiry sweep completed',
        'success',
        `Sent: ${res.emailsSent}, Skipped duplicates: ${res.duplicatesSkipped}, Failures: ${res.failures}`
      );
      load();
    } catch (err) {
      showToast('Sweep failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setRunning(false);
    }
  };

  const handleRetry = async (id: string) => {
    try {
      await apiRequest(`/notifications/emails/${id}/retry`, { method: 'POST' });
      showToast('Retry executed', 'success');
      load();
    } catch (err) {
      showToast('Retry failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell
      role="ADMIN"
      title="Automated Email Notifications"
      subtitle="Monitor BullMQ contract expiry dispatches, delivery logs, and retry failed emails"
      actions={
        <button
          type="button"
          disabled={running}
          onClick={handleRunSweep}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" /> {running ? 'Running Check...' : 'Run Expiry Check Now'}
        </button>
      }
    >
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Email Type</th>
                <th className="px-4 py-3.5">Recipient</th>
                <th className="px-4 py-3.5">Contract</th>
                <th className="px-4 py-3.5">Trigger Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Failure / Retries</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-4 font-mono font-semibold text-slate-900">{l.emailType}</td>
                  <td className="px-4 py-4">
                    <div className="font-semibold text-slate-800">{l.recipientEmail}</div>
                    <div className="text-[11px] text-slate-400">{l.recipientRole}</div>
                  </td>
                  <td className="px-4 py-4">{l.contract?.contractNumber || '—'}</td>
                  <td className="px-4 py-4 tabular-nums">{formatDateIST(l.triggerDate)}</td>
                  <td className="px-4 py-4">
                    <Badge tone={getStatusTone(l.deliveryStatus)}>{l.deliveryStatus}</Badge>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-red-600">{l.failureReason || '—'}</div>
                    <div className="text-[11px] text-slate-400">Retries: {l.retryCount}</div>
                  </td>
                  <td className="px-4 py-4 text-right">
                    {l.deliveryStatus === 'FAILED' && (
                      <button
                        type="button"
                        onClick={() => handleRetry(l.id)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <RefreshCw className="h-3 w-3" /> Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No email logs recorded yet. Click &ldquo;Run Expiry Check Now&rdquo; to evaluate active contracts.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </DashboardShell>
  );
}
