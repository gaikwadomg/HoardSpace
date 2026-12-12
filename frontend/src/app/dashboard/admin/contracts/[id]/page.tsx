'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, History, FileText } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusTone } from '@/components/ui/Badge';
import { apiRequest } from '@/lib/api';
import { formatDateIST, formatINR } from '@/lib/utils';

interface ContractDetail {
  id: string;
  contractNumber: string;
  clientCompanyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  startDate: string;
  endDate: string;
  monthlyRentalAmount: number;
  totalContractValue: number;
  securityDeposit: number;
  contractStatus: string;
  paymentStatus: string;
  notes?: string | null;
  hoarding: { hoardingCode: string; title: string; city: string; locality: string };
  previousContract?: { id: string; contractNumber: string; startDate: string; endDate: string; contractStatus: string } | null;
  renewedContracts?: { id: string; contractNumber: string; startDate: string; endDate: string; contractStatus: string }[];
  renewalsAsOld?: { id: string; renewalStatus: string; notes?: string | null; initiatedAt: string }[];
  expiry: { label: string; bucket: string; yearsRemaining: number; monthsRemaining: number; daysRemaining: number };
}

export default function AdminContractDetailPage() {
  const params = useParams<{ id: string }>();
  const [contract, setContract] = useState<ContractDetail | null>(null);

  useEffect(() => {
    apiRequest<ContractDetail>(`/contracts/${String(params.id)}`)
      .then(setContract)
      .catch(() => setContract(null));
  }, [params.id]);

  return (
    <DashboardShell role="ADMIN" title="Contract Detail & Renewal History">
      <Link href="/dashboard/admin/contracts" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Contracts
      </Link>

      {!contract ? (
        <Card className="p-8 text-center text-xs text-slate-500">Loading contract history...</Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  <h2 className="font-mono text-xl font-bold text-slate-900">{contract.contractNumber}</h2>
                </div>
                <p className="mt-1 text-sm text-slate-600">{contract.clientCompanyName} · {contract.contactPerson}</p>
              </div>
              <div className="flex gap-2">
                <Badge tone={getStatusTone(contract.contractStatus)}>{contract.contractStatus}</Badge>
                <Badge tone={getStatusTone(contract.expiry.bucket)}>{contract.expiry.label}</Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
              <div><span className="text-slate-400">Hoarding</span><p className="font-semibold">{contract.hoarding.hoardingCode} — {contract.hoarding.title}</p></div>
              <div><span className="text-slate-400">Term</span><p className="font-semibold tabular-nums">{formatDateIST(contract.startDate)} → {formatDateIST(contract.endDate)}</p></div>
              <div><span className="text-slate-400">Total Value</span><p className="font-bold tabular-nums">{formatINR(contract.totalContractValue)}</p></div>
              <div><span className="text-slate-400">Monthly Rent</span><p className="font-semibold tabular-nums">{formatINR(contract.monthlyRentalAmount)}</p></div>
              <div><span className="text-slate-400">Security Deposit</span><p className="font-semibold tabular-nums">{formatINR(contract.securityDeposit)}</p></div>
              <div><span className="text-slate-400">Payment Status</span><p><Badge tone={getStatusTone(contract.paymentStatus)}>{contract.paymentStatus}</Badge></p></div>
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Immutable Renewal Chain</h3>
            </div>
            {contract.previousContract && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <span className="text-[10px] font-bold uppercase text-slate-400">Previous Contract</span>
                <Link href={`/dashboard/admin/contracts/${contract.previousContract.id}`} className="mt-1 block font-mono font-bold text-blue-600 hover:underline">
                  {contract.previousContract.contractNumber}
                </Link>
                <p className="text-slate-500">{formatDateIST(contract.previousContract.startDate)} → {formatDateIST(contract.previousContract.endDate)}</p>
              </div>
            )}
            {contract.renewedContracts && contract.renewedContracts.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Successor Renewals</span>
                {contract.renewedContracts.map((rc) => (
                  <Link key={rc.id} href={`/dashboard/admin/contracts/${rc.id}`} className="block rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs">
                    <span className="font-mono font-bold text-emerald-800">{rc.contractNumber}</span>
                    <p className="text-emerald-700">{formatDateIST(rc.startDate)} → {formatDateIST(rc.endDate)}</p>
                  </Link>
                ))}
              </div>
            )}
            {!contract.previousContract && (!contract.renewedContracts || contract.renewedContracts.length === 0) && (
              <p className="text-xs text-slate-500">Original contract term (no linked renewals yet).</p>
            )}
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
