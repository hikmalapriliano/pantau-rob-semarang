import { NextResponse } from 'next/server';
import { parseSmartTideText } from '@/lib/tideParser';

async function fetchAndParseUrl(url: string) {
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
    },
    next: { revalidate: 3600 },
  });

  if (!res.ok) return [];

  const html = await res.text();

  // Ubah tag HTML menjadi teks baris per baris tanpa memotong bagian tabel multi-hari
  const plainText = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(tr|h[1-6]|li|p|div)>/gi, '\n')
    .replace(/<\/(td|th)>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ');

  return parseSmartTideText(plainText, true);
}

export async function GET() {
  try {
    // Coba ambil jadwal 30 hari terlebih dahulu, jika kosong ambil halaman latest (multi-hari)
    let parsed = await fetchAndParseUrl(
      'https://www.tide-forecast.com/locations/Semarang/tides/30-day'
    );

    if (parsed.length <= 1) {
      const latestParsed = await fetchAndParseUrl(
        'https://www.tide-forecast.com/locations/Semarang/tides/latest'
      );
      if (latestParsed.length > parsed.length) {
        parsed = latestParsed;
      }
    }

    if (parsed.length === 0) {
      return NextResponse.json(
        {
          error:
            'Tabel pasang surut tidak terbaca otomatis. Gunakan tombol Import Tabel 30 Hari.',
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ days: parsed });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal terhubung ke server data pasang surut.',
      },
      { status: 500 }
    );
  }
}