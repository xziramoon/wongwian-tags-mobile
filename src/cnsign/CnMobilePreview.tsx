import { useMemo } from 'react';
import type { QueueItem } from '../types';
import { useQueueStore } from '../store/queueStore';
import { ScaleToFit } from '../flip/FlipMobilePreview';
import { CnSignTag } from './CnSignTag';
import { CnTentCard } from './CnTentTag';
import { CN_SHEET, CN_TENT, cnScale, clampTentScale, tentGrid } from './config';
import { fromQueueItem } from './data';
import { cnA4Size } from './config';
import { useCnSettings, useCnStore } from './store';

/* พรีวิวป้ายจีน A4 บนมือถือ: ทั้งแผ่น ย่อให้พอดีความกว้างจอ (วาดเป็น มม. จริงแล้ว scale) */
export default function CnMobilePreview({ item, view }: { item: QueueItem; view?: 'a4' | 'tent' }) {
  const eff = useCnSettings();
  const rawSize = useCnStore((s) => cnA4Size(s.settings));
  const settings = useMemo(() => (view ? { ...eff, size: view === 'tent' ? ('tent' as const) : rawSize } : eff), [eff, rawSize, view]); // view = ล็อกให้พรีวิวแสดงเฉพาะป้ายจีน A4 หรือเต็นท์ ไม่ตามสวิตช์
  const config = useQueueStore((s) => s.config);
  const d = useMemo(() => fromQueueItem(item, settings, config), [item, settings, config]);
  if (settings.size === 'tent') {
    return (
      <div className="flip-prev cn-mprev">
        <ScaleToFit wMm={CN_TENT.w * clampTentScale(settings.tentScale)} hMm={CN_TENT.cardH * clampTentScale(settings.tentScale)}>
          <CnTentCard data={d} settings={settings} />
        </ScaleToFit>
        <span className="flip-prev-cap">
          ป้ายเต็นท์ชั้นล่าง · สูงพับแล้ว ≤ 4 ซม. · พับครึ่งที่เส้นประ × {d.qty} ใบ ({tentGrid(settings.tentScale).perSheet} ใบ/แผ่น A4)
        </span>
      </div>
    );
  }
  const portrait = d.orient === 'portrait';
  const k = cnScale(settings.size);
  const w = (portrait ? CN_SHEET.short : CN_SHEET.long) * k;
  const h = (portrait ? CN_SHEET.long : CN_SHEET.short) * k;
  return (
    <div className="flip-prev cn-mprev" data-orient={d.orient}>
      <ScaleToFit wMm={w} hMm={h}>
        <div className={k === 1 ? undefined : 'cn-half'} style={k === 1 ? undefined : { zoom: k }}>
          <CnSignTag data={d} settings={settings} />
        </div>
      </ScaleToFit>
      <span className="flip-prev-cap">
        ป้ายจีน {settings.size === 'half' ? 'ครึ่ง A4' : 'A4'} · {d.style === 'strip' ? 'แถบตั้ง' : 'แผ่นป้ายบน'} · {portrait ? 'แนวตั้ง' : 'แนวนอน'} × {d.qty} แผ่น
      </span>
    </div>
  );
}
