'use client';

import React, { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [reminderInput, setReminderInput] = useState('90, 60, 30, 7, 0, -1');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [holdHours, setHoldHours] = useState('48');
  const [supportEmail, setSupportEmail] = useState('support@hoardspace.in');
  const [supportPhone, setSupportPhone] = useState('+91 22 4890 1200');

  useEffect(() => {
    apiRequest<{
      reminderDays: number[];
      timezone: string;
      reservationHoldHours: number;
      supportEmail: string;
      supportPhone: string;
    }>('/notifications/settings')
      .then((s) => {
        setReminderInput(s.reminderDays.join(', '));
        setTimezone(s.timezone);
        setHoldHours(String(s.reservationHoldHours));
        setSupportEmail(s.supportEmail);
        setSupportPhone(s.supportPhone);
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const reminderDays = reminderInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n));
    try {
      await apiRequest('/notifications/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          reminderDays,
          timezone,
          reservationHoldHours: Number(holdHours),
          supportEmail,
          supportPhone,
        }),
      });
      showToast('Platform settings saved', 'success');
    } catch (err) {
      showToast('Save failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <DashboardShell
      role="ADMIN"
      title="Platform Settings & Reminder Intervals"
      subtitle="Configure automated contract expiry trigger intervals, timezone, and hold windows"
    >
      <Card className="max-w-2xl p-6">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700">
              Contract Expiry Reminder Days (comma-separated, -1 = after expiry)
            </label>
            <input
              required
              value={reminderInput}
              onChange={(e) => setReminderInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="font-semibold text-slate-700">Scheduler Timezone</label>
              <input
                required
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700">Reservation Hold Duration (Hours)</label>
              <input
                type="number"
                required
                value={holdHours}
                onChange={(e) => setHoldHours(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="font-semibold text-slate-700">Platform Support Email</label>
              <input
                type="email"
                required
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700">Support Phone</label>
              <input
                required
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button type="submit" className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            Save Configuration
          </button>
        </form>
      </Card>
    </DashboardShell>
  );
}
