'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';

interface CalendarEvent {
  id: string;
  contractId: string;
  contractNumber: string;
  title: string;
  date: string;
  type: 'START' | 'EXPIRY';
  bucket: string;
}

export function ExpiryCalendarPanel() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    apiRequest<CalendarEvent[]>('/contracts/calendar')
      .then(setEvents)
      .catch(() => setEvents([]));
  }, []);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const cells: Array<number | null> = [
    ...Array.from({ length: firstDayOfWeek }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">{monthLabel}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="bg-slate-50 px-2 py-2 text-center text-[11px] font-bold text-slate-500">
              {d}
            </div>
          ))}

          {cells.map((day, idx) => {
            const isoDate = day
              ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              : '';
            const dayEvents = day ? events.filter((e) => e.date === isoDate) : [];
            return (
              <div key={idx} className="min-h-[92px] bg-white p-2">
                {day && (
                  <>
                    <div className="text-xs font-semibold text-slate-700 tabular-nums">{day}</div>
                    <div className="mt-1 space-y-1">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            ev.type === 'EXPIRY'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                          title={ev.title}
                        >
                          {ev.type === 'EXPIRY' ? 'EXP ' : 'START '}
                          {ev.contractNumber}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-bold text-slate-900">All Upcoming Milestones</h3>
        <div className="mt-3 divide-y divide-slate-100">
          {events.slice(0, 15).map((ev) => (
            <div key={ev.id} className="flex items-center justify-between py-2.5 text-xs">
              <div>
                <span className="font-mono font-bold text-slate-900">{ev.date}</span>
                <span className="ml-3 text-slate-700">{ev.title}</span>
              </div>
              <Badge tone={ev.type === 'EXPIRY' ? getStatusTone(ev.bucket) : 'info'}>
                {ev.type}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
