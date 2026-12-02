import React, { useEffect, useState, useCallback } from 'react';
import {
  MagnifyingGlass,
  ArrowSquareOut,
  CheckCircle,
  Flask,
  Prohibit,
  WarningCircle,
  ListBullets,
  X,
} from '@phosphor-icons/react';
import { Glass } from '../components/glass/Glass';
import type { JobApplicationLogItem, JobApplicationsResponse } from '../types/easyApply';

const STATUS_BADGES: Record<
  JobApplicationLogItem['status'],
  { label: string; className: string }
> = {
  APPLIED: { label: 'Applied', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  DRY_RUN: { label: 'Dry Run', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  SKIPPED: { label: 'Skipped', className: 'bg-stone-100 text-stone-700 border-stone-200' },
  EXTERNAL: { label: 'External', className: 'bg-sky-100 text-sky-800 border-sky-200' },
  FAILED: { label: 'Failed', className: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const EasyApplyHistory: React.FC = () => {
  const [data, setData] = useState<JobApplicationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<JobApplicationLogItem | null>(null);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '25',
      });
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/easy-apply/applications?${params.toString()}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const summary = data?.summary;
  const parsedQuestions: Array<{ label: string; fieldType: string; answer: string; source: string }> =
    selectedItem?.questionsAnsweredJson
      ? (() => {
          try {
            return JSON.parse(selectedItem.questionsAnsweredJson);
          } catch {
            return [];
          }
        })()
      : [];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Glass className="p-4">
          <div className="flex items-center justify-between text-xs text-[#735E50]">
            <span>Applied Today</span>
            <CheckCircle size={18} className="text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-[#2A1A0F] mt-1">
            {summary?.appliedToday ?? 0}{' '}
            <span className="text-xs font-normal text-[#735E50]">/ {summary?.dailyLimit ?? 25}</span>
          </div>
        </Glass>

        <Glass className="p-4">
          <div className="flex items-center justify-between text-xs text-[#735E50]">
            <span>Total Applied</span>
            <CheckCircle size={18} className="text-[#FF6B1A]" />
          </div>
          <div className="text-2xl font-bold text-[#2A1A0F] mt-1">{summary?.totalApplied ?? 0}</div>
        </Glass>

        <Glass className="p-4">
          <div className="flex items-center justify-between text-xs text-[#735E50]">
            <span>Dry Runs</span>
            <Flask size={18} className="text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-[#2A1A0F] mt-1">{summary?.totalDryRun ?? 0}</div>
        </Glass>

        <Glass className="p-4">
          <div className="flex items-center justify-between text-xs text-[#735E50]">
            <span>Skipped / Failed</span>
            <Prohibit size={18} className="text-stone-500" />
          </div>
          <div className="text-2xl font-bold text-[#2A1A0F] mt-1">
            {(summary?.totalSkipped ?? 0) + (summary?.totalExternal ?? 0)}{' '}
            <span className="text-xs font-normal text-rose-600">
              / {summary?.totalFailed ?? 0} failed
            </span>
          </div>
        </Glass>
      </div>

      {/* Filters */}
      <Glass className="p-4 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'APPLIED', 'DRY_RUN', 'SKIPPED', 'EXTERNAL', 'FAILED'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-[#2A1A0F] text-white'
                  : 'bg-white/80 text-[#735E50] hover:bg-white border border-[rgba(42,26,15,0.08)]'
              }`}
            >
              {st === 'ALL' ? 'All' : STATUS_BADGES[st as JobApplicationLogItem['status']]?.label || st}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <MagnifyingGlass size={16} className="absolute left-3 top-2.5 text-[#735E50]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search role, company, location..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/90 border border-[rgba(42,26,15,0.12)] text-sm text-[#2A1A0F]"
          />
        </div>
      </Glass>

      {/* Applications Table */}
      <Glass className="p-5">
        {loading ? (
          <div className="py-10 text-center text-sm text-[#735E50]">Loading job applications...</div>
        ) : !data?.items?.length ? (
          <div className="py-10 text-center text-sm text-[#735E50]">
            No LinkedIn Easy Apply records yet. Open the Chrome Extension &rarr; <strong>Easy Apply</strong> tab on LinkedIn Jobs to run your first batch.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[rgba(42,26,15,0.08)] text-xs text-[#735E50]">
                  <th className="py-2.5 pr-4">Role & Company</th>
                  <th className="py-2.5 pr-4">Location</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Resume / Reason</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(42,26,15,0.06)]">
                {data.items.map((item) => {
                  const badge = STATUS_BADGES[item.status] || STATUS_BADGES.SKIPPED;
                  return (
                    <tr key={item.id} className="hover:bg-white/40">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-[#2A1A0F]">{item.title}</div>
                        <div className="text-xs text-[#735E50]">{item.company}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#735E50]">
                        <div>{item.workLocation}</div>
                        {item.workStyle !== 'Unknown' && (
                          <span className="text-[11px] text-[#FF6B1A]">{item.workStyle}</span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#735E50] max-w-xs truncate">
                        {item.reason || item.resumeUsed || '—'}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#735E50] whitespace-nowrap">
                        {new Date(item.appliedAt).toLocaleString()}
                      </td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        {item.questionsAnsweredJson && (
                          <button
                            onClick={() => setSelectedItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[rgba(42,26,15,0.12)] text-xs font-medium text-[#2A1A0F] hover:bg-stone-50 cursor-pointer"
                          >
                            <ListBullets size={14} /> Q&A
                          </button>
                        )}
                        <a
                          href={item.jobUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2A1A0F] text-white text-xs font-medium hover:opacity-90"
                        >
                          Job <ArrowSquareOut size={13} />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-[rgba(42,26,15,0.08)] text-xs text-[#735E50]">
            <span>
              Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} jobs)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg bg-white border border-[rgba(42,26,15,0.12)] disabled:opacity-50 cursor-pointer"
              >
                Prev
              </button>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg bg-white border border-[rgba(42,26,15,0.12)] disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Glass>

      {/* Questions Answered Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <Glass className="w-full max-w-xl p-6 space-y-4 bg-white">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-[#2A1A0F]">{selectedItem.title}</h3>
                <p className="text-xs text-[#735E50]">
                  {selectedItem.company} · Resume: {selectedItem.resumeUsed || 'Default'}
                </p>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {parsedQuestions.length === 0 ? (
              <div className="text-sm text-[#735E50] flex items-center gap-2">
                <WarningCircle size={18} /> No form questions recorded for this application.
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-[rgba(42,26,15,0.08)]">
                {parsedQuestions.map((q, idx) => (
                  <div key={idx} className="py-2.5 text-sm">
                    <div className="font-medium text-[#2A1A0F]">{q.label}</div>
                    <div className="flex items-center justify-between text-xs mt-1">
                      <span className="text-emerald-700 font-semibold">{q.answer}</span>
                      <span className="text-[#735E50] font-mono">
                        {q.fieldType} · {q.source}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Glass>
        </div>
      )}
    </div>
  );
};
