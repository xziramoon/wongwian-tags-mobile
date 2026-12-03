import type { QueueItem } from '../types';
import { CN_ORIENTS, CN_STYLES, clampTentScale, tentGrid } from './config';
import { useCnStore } from './store';

/* ปุ่มขนาดเต็นท์ 100–200% — แสดงเฉพาะตอนเลือกเต็นท์ (ใช้ใต้ช่องชื่อในหน้าแก้ไข + ในตัวเลือกป้ายจีน) */
export function CnTentScaleRow() {
  const base = useCnStore((s) => s.settings);
  const upd = useCnStore((s) => s.updateSetting);
  if (!(base.tentOn || base.size === 'tent')) return null;
  const pct = Math.round(clampTentScale(base.tentScale) * 100);
  return (
    <div>
      <span className="q-lbl">ขนาดเต็นท์ {pct}%</span>
      <div className="flip-kind-row">
        {[100, 120, 140, 200].map((p) => (
          <button key={p} type="button" className={`mode-btn${pct === p ? ' active' : ''}`} aria-pressed={pct === p} onClick={() => upd('tentScale', p / 100)}>
            {p}%{p === 200 ? ' เท่า A4' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ตัวเลือกของป้ายจีน A4 ต่อใบ: สไตล์ + แนวกระดาษ เป็นปุ่มใหญ่ — ว่าง = ใช้ค่าตั้งต้นจากตั้งค่า "ป้ายจีน A4" */
export default function CnMobileOptions({ item, onSet }: { item: QueueItem; onSet: (field: 'CnStyle' | 'CnOrient', value: string) => void }) {
  const base = useCnStore((s) => s.settings);
  const style = item.CnStyle ?? base.style;
  const orient = item.CnOrient ?? base.orient;
  const tent = base.tentOn || base.size === 'tent';
  const upd = useCnStore((s) => s.updateSetting);
  const g = tentGrid(base.tentScale);
  const chooser = (
    <div>
      <span className="q-lbl">พิมพ์เป็น</span>
      <div className="flip-kind-row">
        <button type="button" className={`mode-btn${!tent ? ' active' : ''}`} aria-pressed={!tent} onClick={() => { upd('tentOn', false); if (base.size === 'tent') upd('size', 'full'); }}>
          ป้ายจีน A4
        </button>
        <button type="button" className={`mode-btn${tent ? ' active' : ''}`} aria-pressed={tent} onClick={() => upd('tentOn', true)}>
          เต็นท์ชั้นล่าง
        </button>
      </div>
    </div>
  );
  if (tent)
    return (
      <div className="flip-ov" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignSelf: 'stretch' }}>
        {chooser}
        <span className="fold-hint">เต็นท์ชั้นล่าง: ราคาปลีก + ราคายกลังบนป้ายเดียว มีฐานกับแถบกาว · {g.perSheet} ใบ/แผ่น A4 · สูงพับตั้งประมาณ {g.foldedCm.toFixed(1)} ซม.{g.foldedCm > 4 ? ' (เกิน 4 ซม.)' : ''} · ปรับละเอียดที่ตั้งค่า "ป้ายเต็นท์ชั้นล่าง"</span>
      </div>
    );
  return (
    <div className="flip-ov" style={{ display: 'flex', flexDirection: 'column', gap: 8, alignSelf: 'stretch' }}>
      {chooser}
      <div>
        <span className="q-lbl">สไตล์ป้ายจีน</span>
        <div className="flip-kind-row">
          {CN_STYLES.map((s) => (
            <button key={s.value} type="button" className={`mode-btn${style === s.value ? ' active' : ''}`} aria-pressed={style === s.value} onClick={() => onSet('CnStyle', s.value)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="q-lbl">แนวกระดาษ A4</span>
        <div className="flip-kind-row">
          {CN_ORIENTS.map((o) => (
            <button key={o.value} type="button" className={`mode-btn${orient === o.value ? ' active' : ''}`} aria-pressed={orient === o.value} onClick={() => onSet('CnOrient', o.value)}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <span className="fold-hint">ขนาดป้าย (เต็ม/ครึ่ง A4) ตั้งที่ตั้งค่า "ป้ายจีน A4" · เต็ม = 1 ใบ/แผ่น, ครึ่ง = 2 ใบ/แผ่น · กดปริ้นแล้วส่งไปเครื่องปริ้นปลายทาง</span>
    </div>
  );
}
