'use client';

import React from 'react';
import { DailyTideSummary } from '@/types/tide';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';

interface WeeklyStripProps {
  days: DailyTideSummary[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  weekOffset: number;
  onChangeWeekOffset: (newOffset: number) => void;
}

export default function WeeklyStrip({
  days,
  selectedDate,
  onSelectDate,
  weekOffset,
  onChangeWeekOffset,
}: WeeklyStripProps) {
  const startIndex = weekOffset * 7;
  const visibleDays = days.slice(startIndex, startIndex + 7);
  const canGoPrev = weekOffset > 0;
  const canGoNext = startIndex + 7 < days.length;

  const robCountInWeek = visibleDays.filter((d) => d.status === 'ROB').length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
      {/* Baris Kontrol Navigasi Mingguan */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-blue-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Jadwal Mingguan (Minggu ke-{weekOffset + 1})
            </h3>
            <p className="text-xs text-slate-500">
              {robCountInWeek > 0
                ? `Terdeteksi ${robCountInWeek} hari berpotensi rob (≥ 1.0) di minggu ini`
                : 'Tidak ada puncak pasang ≥ 1.0 di minggu ini'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => onChangeWeekOffset(weekOffset - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-4 h-4" />
            -1 Minggu
          </button>

          {weekOffset !== 0 && (
            <button
              type="button"
              onClick={() => onChangeWeekOffset(0)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
            >
              Minggu Ini
            </button>
          )}

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => onChangeWeekOffset(weekOffset + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            +1 Minggu
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid Kartu 7 Hari */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {visibleDays.map((day) => {
          const isSelected = day.date === selectedDate;
          const shortDate = day.date.slice(5); // MM-DD

          const badgeColor =
            day.status === 'ROB'
              ? 'bg-red-600 text-white'
              : day.status === 'SIAGA'
              ? 'bg-amber-500 text-white'
              : 'bg-emerald-600 text-white';

          return (
            <button
              key={day.date}
              type="button"
              onClick={() => onSelectDate(day.date)}
              className={`text-left p-3 rounded-xl border transition-all ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-slate-800">{day.dayName}</span>
                <span className="text-[11px] font-medium text-slate-400">{shortDate}</span>
              </div>

              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-lg font-extrabold text-slate-900">
                  {day.maxHeight}
                </span>
                <span className="text-[11px] text-slate-500">{day.maxHour}</span>
              </div>

              <p className="text-[10px] text-cyan-700 font-medium truncate mt-1">
                🐟 {day.bestFishingWindows[0] || 'Arus landai'}
              </p>

              <div className="mt-1.5">
                <span
                  className={`inline-block w-full text-center text-[10px] font-bold py-0.5 rounded ${badgeColor}`}
                >
                  {day.status}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}