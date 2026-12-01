'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  LabelList,
  Cell,
} from 'recharts';
import { DailyTideSummary, HourlyTidePoint } from '@/types/tide';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Fish,
  Waves,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Flame,
  MoveHorizontal,
} from 'lucide-react';

interface HourlyChartProps {
  day: DailyTideSummary;
}

export default function HourlyChart({ day }: HourlyChartProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [selectedHour, setSelectedHour] = useState<number>(1);
  const chartScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const checkScreen = () => setIsMobile(window.innerWidth < 640);
    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);

  // Default pilih jam saat ini (jika hari ini) atau jam pasang tertinggi
  useEffect(() => {
    const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const todayStr = nowWib.toISOString().split('T')[0];
    if (day.date === todayStr) {
      const currentH = nowWib.getUTCHours() === 0 ? 24 : nowWib.getUTCHours();
      setSelectedHour(currentH);
    } else {
      const peakHourNum = parseInt(day.maxHour.split(':')[0], 10) || 1;
      setSelectedHour(peakHourNum);
    }
  }, [day]);

  // Otomatis geser scroll grafik di HP agar jam terpilih berada di tengah layar
  useEffect(() => {
    const container = chartScrollRef.current;
    if (!container || window.innerWidth >= 640) return;

    const totalWidth = container.scrollWidth;
    const viewportWidth = container.clientWidth;
    const targetCenter = ((selectedHour - 0.5) / 24) * totalWidth;
    const nextScrollLeft = Math.max(0, targetCenter - viewportWidth / 2);

    container.scrollTo({
      left: nextScrollLeft,
      behavior: 'smooth',
    });
  }, [selectedHour, day]);

  const activePoint: HourlyTidePoint =
    day.hourly.find((h) => h.hour === selectedHour) || day.hourly[0];

  const mslDiff = Math.round((activePoint.height - 0.6) * 10) / 10;

  const statusBadge = {
    ROB: {
      bg: 'bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-500/10',
      text: 'WASPADA ROB (≥ 1.0)',
      icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
    },
    SIAGA: {
      bg: 'bg-amber-50 text-amber-800 border-amber-200 ring-1 ring-amber-500/10',
      text: 'SIAGA PASANG (0.85–0.99)',
      icon: <Info className="w-3.5 h-3.5 shrink-0" />,
    },
    AMAN: {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-500/10',
      text: 'AMAN (< 0.85)',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
  }[day.status];

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-sky-950 text-white px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-sky-300">
              <Waves className="w-3.5 h-3.5" />
              <span>Acuan Maritim Tanjung Emas • Semarang & Demak</span>
            </div>
            <h2 className="text-base sm:text-xl font-bold tracking-tight text-white mt-1">
              {day.dayName}, {day.formattedDate}
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border self-start md:self-auto ${statusBadge.bg}`}
          >
            {statusBadge.icon}
            {statusBadge.text}
          </span>
        </div>
      </div>

      <div className="p-3.5 sm:p-6 space-y-5">
        {/* 4 Kartu Metrik Utama */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          <div className="bg-slate-50/80 rounded-xl p-3 sm:p-3.5 border border-slate-200/80">
            <div className="flex items-center justify-between text-slate-500 text-[11px] sm:text-xs font-medium">
              <span>Pasang Tertinggi</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-500" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
                {day.maxHeight}
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-slate-500">
                ({day.maxHour} WIB)
              </span>
            </div>
          </div>

          <div className="bg-slate-50/80 rounded-xl p-3 sm:p-3.5 border border-slate-200/80">
            <div className="flex items-center justify-between text-slate-500 text-[11px] sm:text-xs font-medium">
              <span>Surut Terendah</span>
              <ArrowDownRight className="w-3.5 h-3.5 text-sky-600" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
                {day.minHeight}
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-slate-500">
                ({day.minHour} WIB)
              </span>
            </div>
          </div>

          <div className="bg-slate-50/80 rounded-xl p-3 sm:p-3.5 border border-slate-200/80">
            <div className="flex items-center justify-between text-slate-500 text-[11px] sm:text-xs font-medium">
              <span>Garis Tengah MSL</span>
              <span className="w-2.5 h-0.5 bg-rose-500 rounded-full" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-extrabold text-rose-600 tabular-nums">
                0.6
              </span>
              <span className="text-[11px] sm:text-xs text-slate-500">Datum BMKG</span>
            </div>
          </div>

          <div className="bg-gradient-to-br from-cyan-50 to-sky-50 rounded-xl p-3 sm:p-3.5 border border-cyan-200/80">
            <div className="flex items-center gap-1.5 text-cyan-800 text-[11px] sm:text-xs font-semibold">
              <Fish className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
              <span>Kondisi Mancing</span>
            </div>
            <p className="mt-1 text-xs sm:text-sm font-bold text-slate-900 leading-snug">
              {day.fishSummary}
            </p>
          </div>
        </div>

        {/* Section Grafik Pasang Surut 24 Jam */}
        <div className="bg-slate-50/60 border border-slate-200/90 rounded-2xl p-3 sm:p-4">
          {/* Header Grafik + Legenda + Detail Jam Terpilih */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-600 inline-block" />
                Normal
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
                Rob (≥ 1)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                <span className="w-4 h-0.5 bg-rose-600 inline-block" />
                MSL 0.6
              </span>
            </div>

            {/* Pill Inspeksi Jam Aktif */}
            <div className="flex items-center justify-between sm:justify-end gap-2 bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs">
              <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                <Clock className="w-3.5 h-3.5" />
                {activePoint.label} WIB
              </span>
              <span className="text-slate-500">|</span>
              <span className="font-extrabold tabular-nums">
                Level {activePoint.height}
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  mslDiff > 0
                    ? 'bg-rose-500/20 text-rose-300'
                    : mslDiff < 0
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {mslDiff > 0 ? `+${mslDiff}` : mslDiff === 0 ? 'MSL' : mslDiff}
              </span>
            </div>
          </div>

          {/* Container Chart: Horizontal Scroll Rapi di HP agar Angka Tidak Numpuk */}
          <div
            ref={chartScrollRef}
            className="w-full overflow-x-auto bg-white rounded-xl border border-slate-200/80 pt-2 pb-1"
          >
            <div className="min-w-[720px] sm:min-w-full h-[285px] sm:h-[340px] px-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={day.hourly}
                  margin={{
                    top: 22,
                    right: 12,
                    left: -14,
                    bottom: 14,
                  }}
                  barCategoryGap="22%"
                  onClick={(state) => {
                    if (state && state.activeLabel !== undefined) {
                      const clickedHour = Number(state.activeLabel);
                      if (!isNaN(clickedHour)) {
                        setSelectedHour(clickedHour);
                      }
                    }
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="hour"
                    interval={0}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickMargin={6}
                    tick={(props) => {
                      const { x, y, payload } = props;
                      const val = Number(payload.value);
                      const isSelected = val === selectedHour;
                      return (
                        <text
                          x={x}
                          y={Number(y) + 8}
                          textAnchor="middle"
                          fill={isSelected ? '#0284c7' : '#475569'}
                          fontSize={11}
                          fontWeight={isSelected ? 800 : 500}
                          className="tabular-nums select-none"
                        >
                          {val}
                        </text>
                      );
                    }}
                    label={{
                      value: 'Jam (WIB)',
                      position: 'insideBottom',
                      offset: -9,
                      fill: '#475569',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                  <YAxis
                    domain={[0, 1.4]}
                    ticks={[0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4]}
                    tickFormatter={(val) => val.toFixed(1)}
                    tickLine={false}
                    axisLine={false}
                    tick={{
                      fontSize: 11,
                      fill: '#64748b',
                      fontWeight: 500,
                    }}
                    label={{
                      value: 'Skala MSL',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 24,
                      fill: '#475569',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(14, 165, 233, 0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0].payload as HourlyTidePoint;
                      return (
                        <div className="bg-slate-900 text-white rounded-xl p-3 shadow-xl border border-slate-700 text-xs space-y-1.5">
                          <div className="flex items-center justify-between gap-4 border-b border-slate-700 pb-1">
                            <span className="font-bold text-sky-300">
                              Jam {item.label} WIB
                            </span>
                            <span className="font-extrabold text-sm tabular-nums">
                              {item.height}
                            </span>
                          </div>
                          <p className="text-slate-300">
                            Status Air:{' '}
                            <span className="font-semibold text-white">
                              {item.isRob
                                ? 'Potensi Rob (≥ 1.0)'
                                : item.height > 0.6
                                ? 'Di atas MSL (Pasang)'
                                : item.height < 0.6
                                ? 'Di bawah MSL (Surut)'
                                : 'Tepat di Garis MSL'}
                            </span>
                          </p>
                          <p
                            className={`font-semibold ${
                              item.fishActivity === 'SANGAT AKTIF'
                                ? 'text-emerald-400'
                                : item.fishActivity === 'AKTIF'
                                ? 'text-cyan-300'
                                : 'text-slate-400'
                            }`}
                          >
                            🐟 {item.fishActivity}: {item.fishNote}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine
                    y={0.6}
                    stroke="#e11d48"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                  <Bar
                    dataKey="height"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={22}
                    className="cursor-pointer"
                    onClick={(data) => {
                      const payload = data?.payload as HourlyTidePoint | undefined;
                      if (payload?.hour) {
                        setSelectedHour(payload.hour);
                      }
                    }}
                  >
                    {day.hourly.map((entry) => {
                      const isSelected = entry.hour === selectedHour;
                      let fillColor = '#0284c7';
                      if (entry.isRob) {
                        fillColor = isSelected ? '#be123c' : '#f43f5e';
                      } else if (isSelected) {
                        fillColor = '#0369a1';
                      }
                      return (
                        <Cell
                          key={`cell-${entry.hour}`}
                          fill={fillColor}
                          stroke={isSelected ? '#0f172a' : 'none'}
                          strokeWidth={isSelected ? 1.5 : 0}
                        />
                      );
                    })}
                    <LabelList
                      dataKey="height"
                      position="top"
                      content={(props) => {
                        const { x = 0, y = 0, width = 0, value, index = 0 } = props;
                        const point = day.hourly[Number(index)];
                        const isSelected = point?.hour === selectedHour;
                        const cx = Number(x) + Number(width) / 2;
                        const cy = Number(y) - 5;
                        return (
                          <text
                            x={cx}
                            y={cy}
                            fill={
                              isSelected
                                ? '#0f172a'
                                : point?.isRob
                                ? '#be123c'
                                : '#334155'
                            }
                            textAnchor="middle"
                            fontSize={10.5}
                            fontWeight={isSelected || point?.isRob ? 800 : 600}
                            className="tabular-nums select-none"
                          >
                            {value}
                          </text>
                        );
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-slate-500">
            <span>
              Ketuk batang grafik atau kotak jam di bawah untuk detail kondisi air.
            </span>
            {isMobile && (
              <span className="inline-flex items-center gap-1 font-semibold text-sky-700 shrink-0">
                <MoveHorizontal className="w-3.5 h-3.5" />
                Geser grafik
              </span>
            )}
          </div>
        </div>

        {/* Panel Radar Aktivitas Ikan & Jam Potensial Mancing */}
        <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="p-2 bg-cyan-600 text-white rounded-xl shadow-2xs shrink-0">
                <Fish className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Radar Aktivitas Ikan & Jam Potensial Mancing
                </h3>
                <p className="text-xs text-slate-500">
                  Pergerakan arus pasang & surut di sekitar garis MSL 0.6
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {day.bestFishingWindows.length > 0 ? (
                day.bestFishingWindows.map((win, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold"
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    {win}
                  </span>
                ))
              ) : (
                <span className="px-2.5 py-1 bg-slate-200/80 text-slate-700 rounded-lg text-xs font-medium">
                  Arus landai sepanjang hari
                </span>
              )}
            </div>
          </div>

          {/* Grid Interaktif 24 Jam */}
          <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-24 gap-1.5">
            {day.hourly.map((pt) => {
              const isSelected = pt.hour === selectedHour;
              const cellStyle =
                pt.fishActivity === 'SANGAT AKTIF'
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                  : pt.fishActivity === 'AKTIF'
                  ? 'bg-sky-100 text-sky-900 border border-sky-200 hover:bg-sky-200'
                  : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100';

              return (
                <button
                  key={pt.hour}
                  type="button"
                  onClick={() => setSelectedHour(pt.hour)}
                  title={`Jam ${pt.label} WIB | Level: ${pt.height} | ${pt.fishActivity}`}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer tabular-nums ${cellStyle} ${
                    isSelected ? 'ring-2 ring-slate-900 scale-105 shadow-xs' : ''
                  }`}
                >
                  <span>{String(pt.hour).padStart(2, '0')}</span>
                  <span className="text-[8px] leading-none mt-0.5">
                    {pt.fishActivity === 'SANGAT AKTIF'
                      ? '▲▲'
                      : pt.fishActivity === 'AKTIF'
                      ? '▲'
                      : '•'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Keterangan Aktivitas Jam Terpilih + Legenda */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-[11px] text-slate-600">
            <div className="font-medium text-slate-800">
              Jam <span className="font-bold">{activePoint.label} WIB</span>:{' '}
              <span className="text-slate-600">{activePoint.fishNote}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                Sangat Aktif
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-200 border border-sky-300 inline-block" />
                Aktif
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-white border border-slate-300 inline-block" />
                Pasif
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}