import type { QueueItem } from '../types';
import CnMobilePreview from './CnMobilePreview';
import { CN_INK_LEVELS, CN_ORIENTS, CN_REDS, CN_A4_SIZES, CN_STYLES, CN_TENT_SCALE, clampTentScale, tentGrid, DEFAULT_CN_SETTINGS } from './config';
import { useUIStore } from '../store/uiStore';
import { CN_COLOR_TESTS } from './config';
import { sendCnColorTests } from './cnSend';
import { useCnStore } from './store';

const SAMPLE: QueueItem = {
  Barcode: '8850144000013',
  ProductName: 'น้ำปลาทิพรส สูตรต้นตำรับ',
  NameFontSize: 0,
  TagMode: 'cnsign',
  DualStyle: 'A',
  OldPrice: '',
  Price: '35',
  Price2: '399',
  PriceOffsetX: 0,
  Size: '700 มล.',
  Unit: 'ขวด',
  Unit1: '',
  Unit2: 'ยกลัง',
  PackType: '12 ขวด',
  Ribbon: '',
  Mfg: '',
  Exp: '',
  Image: '',
  PrintQty: 1,
  PriceDiff: null,
  OosEta: '',
  OosReason: 'temp',
  Loc: '',
  Printed: '',
  Veg: '',
  HamperLabel: '',
  HamperNote: '',
  HamperGreet: '',
  HamperGreetCN: '',
};

const TEXTS: { key: 'shopCn' | 'shopTh' | 'corner' | 'unit'; label: string }[] = [
  { key: 'shopCn', label: 'ตราจีน' },
  { key: 'shopTh', label: 'ชื่อร้านไทย' },
  { key: 'corner', label: 'คำมุม' },
  { key: 'unit', label: 'หน่วยราคา' },
];

/* ตั้งค่าป้ายจีน A4 ในหน้าตั้งค่าของมือถือ: สไตล์/แนวตั้งต้น ข้อความ สีแดง ขาว-ดำ + พรีวิวสด */
export default function CnSettingsFold() {
  const raw = useCnStore((s) => s.settings);
  const update = useCnStore((s) => s.updateSetting);
  const reset = useCnStore((s) => s.resetSettings);
  const tent = raw.tentOn; // เต็นท์เป็นชุดตั้งค่าแยก — เปิดแล้วป้ายจีนเต็ม/ครึ่ง A4 ยังอยู่ แต่ตอนพิมพ์จะพิมพ์เป็นเต็นท์แทน
  const a4Size = raw.size === 'tent' ? 'full' : raw.size;
  const isDefault = JSON.stringify(raw) === JSON.stringify(DEFAULT_CN_SETTINGS);

  return (
    <>
    <details className="fold" open>
      <summary>
        ป้ายจีน A4<span className="fold-arrow">▾</span>
      </summary>
      <div className="fold-body">
        <CnMobilePreview item={SAMPLE} view="a4" />

        <div className="cfg-full">
          <span className="cfg-lbl">สไตล์ตั้งต้น (เปลี่ยนรายใบได้ตอนเลือกแบบป้าย)</span>
          <div className="flip-kind-row">
            {CN_STYLES.map((t) => (
              <button key={t.value} type="button" className={`mode-btn${raw.style === t.value ? ' active' : ''}`} aria-pressed={raw.style === t.value} onClick={() => update('style', t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="cfg-full">
          <span className="cfg-lbl">แนวกระดาษตั้งต้น</span>
          <div className="flip-kind-row">
            {CN_ORIENTS.map((t) => (
              <button key={t.value} type="button" className={`mode-btn${raw.orient === t.value ? ' active' : ''}`} aria-pressed={raw.orient === t.value} onClick={() => update('orient', t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cfg-full">
          <span className="cfg-lbl">ขนาดกระดาษป้ายจีน</span>
          <div className="flip-kind-row">
            {CN_A4_SIZES.map((t) => (
              <button key={t.value} type="button" className={`mode-btn${a4Size === t.value ? ' active' : ''}`} aria-pressed={a4Size === t.value} onClick={() => update('size', t.value)}>
                {t.label}
              </button>
            ))}
          </div>
          <span className="fold-hint">ครึ่ง A4 = ย่อป้าย 2 ใบ/แผ่น แล้วตัดครึ่ง (ป้ายเต็นท์ตั้งค่าแยกอยู่ด้านล่าง)</span>
        </div>


        {TEXTS.map(({ key, label }) => (
          <div key={key}>
            <span className="cfg-lbl">{label}</span>
            <input className="field-input" value={raw[key]} onChange={(e) => update(key, e.target.value)} />
          </div>
        ))}

        <div className="cfg-full">
          <span className="cfg-lbl">ความเข้มสี (ปริ้นออกมาซีดให้เพิ่ม)</span>
          <div className="flip-kind-row">
            {CN_INK_LEVELS.map((t) => (
              <button key={t.value} type="button" className={`mode-btn${raw.ink === t.value ? ' active' : ''}`} aria-pressed={raw.ink === t.value} onClick={() => update('ink', t.value)}>
                {t.label}
              </button>
            ))}
          </div>
          <span className="fold-hint">แดงเข้มขึ้น ตัวเลขราคาหนาขึ้น ตัวเทา/เส้นบางเข้มขึ้น</span>
        </div>

        <div>
          <span className="cfg-lbl">สีแดง</span>
          <div className="flip-red">
            <select
              className="field-input"
              value={CN_REDS.some((r) => r.value.toLowerCase() === raw.red.toLowerCase()) ? raw.red : ''}
              onChange={(e) => e.target.value && update('red', e.target.value)}
            >
              {CN_REDS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label} {r.value}
                </option>
              ))}
              <option value="">กำหนดเอง</option>
            </select>
            <input type="color" value={raw.red} onChange={(e) => update('red', e.target.value)} aria-label="เลือกสีแดงเอง" />
          </div>
        </div>

        <div className="cb-wrap">
          <input type="checkbox" id="cn-mono" checked={raw.mono} onChange={(e) => update('mono', e.target.checked)} />
          <label htmlFor="cn-mono">โหมดขาวดำ (แดงเป็นดำ) — หรือเปิด "ปริ้นขาว-ดำ" ด้านบนของตั้งค่า</label>
        </div>

        <button
          type="button"
          className="dz-btn"
          onClick={() => {
            const toast = useUIStore.getState().showToast;
            sendCnColorTests().then(
              () => toast(`ส่งใบทดสอบสี ${CN_COLOR_TESTS.length} แผ่นไปเครื่องปริ้นแล้ว`, 'success'),
              () => toast('ส่งไม่สำเร็จ กรุณาลองใหม่', 'error'),
            );
          }}
        >
          ปริ้นใบทดสอบสี ({CN_COLOR_TESTS.length} แผ่น)
        </button>
        <span className="fold-hint">ปริ้นป้ายตัวอย่างหลายความเข้ม ใบละแบบ ท้ายป้ายบอกชื่อแบบ — เลือกแบบที่สีสวยบนเครื่องปริ้นแล้วตั้งตาม</span>

        <button type="button" className="dz-btn" onClick={reset} disabled={isDefault}>
          คืนค่าเริ่มต้น
        </button>
      </div>
    </details>
      <details className="fold" open>
        <summary>
          ป้ายเต็นท์ชั้นล่าง<span className="fold-arrow">▾</span>
        </summary>
        <div className="fold-body">
          <CnMobilePreview item={SAMPLE} view="tent" />
          <div className="cb-wrap">
            <input type="checkbox" id="cn-tent-on" checked={tent} onChange={(e) => update('tentOn', e.target.checked)} />
            <label htmlFor="cn-tent-on">พิมพ์ป้ายจีนเป็นเต็นท์ชั้นล่าง (ป้ายเล็ก 10×4.2 ซม. ราคาปลีก+ราคายกลังเด่น พับตั้งบนชั้น มีฐานกับแถบกาว)</label>
          </div>
        <div className="cfg-full">
          <span className="cfg-lbl">ขนาดป้ายเต็นท์ {Math.round(clampTentScale(raw.tentScale) * 100)}%</span>
          <input type="range" min={Math.round(CN_TENT_SCALE.min * 100)} max={Math.round(CN_TENT_SCALE.max * 100)} step={Math.round(CN_TENT_SCALE.step * 100)} value={Math.round(clampTentScale(raw.tentScale) * 100)} onChange={(e) => update('tentScale', Number(e.target.value) / 100)} style={{ width: '100%' }} />
          <div className="flip-kind-row">
            {[100, 120, 140, 200].map((p) => (
              <button key={p} type="button" className={`mode-btn${Math.round(clampTentScale(raw.tentScale) * 100) === p ? ' active' : ''}`} onClick={() => update('tentScale', p / 100)}>
                {p}%{p === 100 ? ' เล็ก' : p === 140 ? ' ใหญ่' : p === 200 ? ' เท่า A4' : ''}
              </button>
            ))}
          </div>
          <span className="fold-hint">
            {tentGrid(raw.tentScale).perSheet} ใบ/แผ่น A4 ({tentGrid(raw.tentScale).cols} × {tentGrid(raw.tentScale).rows}) · สูงพับตั้งประมาณ {tentGrid(raw.tentScale).foldedCm.toFixed(1)} ซม.
            {tentGrid(raw.tentScale).foldedCm > 4 ? ' (เกิน 4 ซม.)' : ''}
          </span>
        </div>
          <span className="fold-hint">ใช้ตราจีน หน่วยราคา และสีจากชุดตั้งค่าป้ายจีน A4 ด้านบน · ปิดสวิตช์ = พิมพ์ป้ายจีน A4 ตามปกติ</span>
        </div>
      </details>
    </>
  );
}
