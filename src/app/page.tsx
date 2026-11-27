'use client';

import React, { useEffect, useState } from 'react';
import { DailyTideSummary } from '@/types/tide';
import { fetchMarineTideForecast } from '@/lib/tideApi';
import WeeklyStrip from '@/components/WeeklyStrip';
import HourlyChart from '@/components/HourlyChart';
import ImportModal from '@/components/ImportModal';
import { Waves, Upload, RotateCcw, Loader2 } from 'lucide-react';

const STORAGE_KEY = 'pantau_rob_custom_days_v1';

export default function HomePage() {
  const [days, setDays] = useState<DailyTideSummary[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [isImportOpen, setIsImportOpen] = useState<boolean>(false);
  const [isCustomData, setIsCustomData] = useState<boolean>(false);

  const loadApiData = async () => {
    setLoading(true);
    setError('');
    try {
      const apiDays = await fetchMarineTideForecast();
      setDays(apiDays);
      setIsCustomData(false);
      setWeekOffset(0);
      if (apiDays.length > 0) {
        setSelectedDate(apiDays[0].date);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: DailyTideSummary[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDays(parsed);
          setSelectedDate(parsed[0].date);
          setIsCustomData(true);
          setLoading(false);
          return;
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    loadApiData();
  }, []);

  const handleWeekOffsetChange = (newOffset: number) => {
    setWeekOffset(newOffset);
    const firstDayInNewWeek = days[newOffset * 7];
    if (firstDayInNewWeek) {
      setSelectedDate(firstDayInNewWeek.date);
    }
  };

  const handleImportSuccess = (importedDays: DailyTideSummary[]) => {
    setDays(importedDays);
    setWeekOffset(0);
    setSelectedDate(importedDays[0].date);
    setIsCustomData(true);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(importedDays));
  };

  const handleResetToApi = () => {
    localStorage.removeItem(STORAGE_KEY);
    loadApiData();
  };

  const activeDay = days.find((d) => d.date === selectedDate) || days[0];

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 pb-12">
      {/* Top Navbar */}
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl">
              <Waves className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                PantauRob • Semarang & Demak
              </h1>
              <p className="text-xs text-slate-400">
                Monitoring Pasang Surut, Potensi Rob & Aktivitas Ikan Harian / Bulanan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isCustomData && (
              <button
                type="button"
                onClick={handleResetToApi}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Kembali ke Data Otomatis
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Tabel 30 Hari
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <div className="max-w-6xl mx-auto px-4 mt-6 space-y-5">
        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
            <p className="text-sm font-medium">
              Memuat data pasang surut pelabuhan Semarang...
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5 text-sm">
            <p className="font-bold">Gagal memuat data otomatis:</p>
            <p className="mt-1">{error}</p>
            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="mt-3 px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg"
            >
              Gunakan Import Tabel 30 Hari
            </button>
          </div>
        ) : (
          <>
            <WeeklyStrip
              days={days}
              selectedDate={activeDay?.date || ''}
              onSelectDate={setSelectedDate}
              weekOffset={weekOffset}
              onChangeWeekOffset={handleWeekOffsetChange}
            />

            {activeDay && <HourlyChart day={activeDay} />}
          </>
        )}
      </div>

      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportSuccess={handleImportSuccess}
      />
    </main>
  );
}