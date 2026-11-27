'use client';

import React, { useState } from 'react';
import { DailyTideSummary } from '@/types/tide';
import { parseSmartTideText } from '@/lib/tideParser';
import { X, Upload, FileSpreadsheet, ExternalLink } from 'lucide-react';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (parsedDays: DailyTideSummary[]) => void;
}

const SAMPLE_PLACEHOLDER = `Saturday 28 November 2026
High Tide 1:00 AM (0.40 m)
Low Tide 11:00 AM (-0.30 m)
High Tide 11:30 PM (0.40 m)

Sunday 29 November 2026
Low Tide 11:45 AM (-0.30 m)
High Tide 11:55 PM (0.45 m)`;

export default function ImportModal({
  isOpen,
  onClose,
  onImportSuccess,
}: ImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [autoCalibrate, setAutoCalibrate] = useState(true);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleProcess = () => {
    setError('');
    const parsed = parseSmartTideText(rawText, autoCalibrate);
    if (parsed.length === 0) {
      setError(
        'Data tanggal & tinggi pasang surut tidak ditemukan. Pastikan teks yang ditempel memuat tanggal (misal "28 November 2026" atau "2026-11-28"), jam, dan angka tinggi meter.'
      );
      return;
    }
    onImportSuccess(parsed);
    setRawText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">
              Import Jadwal Valid 30 Hari (Semarang / Demak)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-950 space-y-1.5">
            <p className="font-bold">Cara Paling Cepat & Valid (30 Hari Penuh):</p>
            <ol className="list-decimal list-inside space-y-1 text-blue-900">
              <li>
                Buka{' '}
                <a
                  href="https://www.tide-forecast.com/locations/Semarang/tides/latest"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold inline-flex items-center gap-0.5 text-blue-700"
                >
                  Tide-Forecast Semarang <ExternalLink className="w-3 h-3" />
                </a>{' '}
                lalu klik tab <strong>30 Day</strong>.
              </li>
              <li>
                Tekan <strong>Ctrl + A</strong> lalu <strong>Ctrl + C</strong> di halaman tersebut.
              </li>
              <li>
                Tempel (<strong>Ctrl + V</strong>) langsung di kotak bawah ini—sistem otomatis
                menyaring jadwal 30 harinya.
              </li>
            </ol>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={SAMPLE_PLACEHOLDER}
            className="w-full rounded-xl border border-slate-300 p-3 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoCalibrate}
              onChange={(e) => setAutoCalibrate(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>
              Kalibrasi otomatis ke skala <strong>BMKG Tanjung Emas (MSL = 0.6)</strong> jika
              data sumber memakai titik nol tengah
            </span>
          </label>

          {error && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setRawText(SAMPLE_PLACEHOLDER)}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Isi Contoh Format
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-lg"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleProcess}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              Proses Data Valid
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}