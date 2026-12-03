import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/database', () => ({ database: { find: () => undefined, search: () => [], onChange: () => () => {} } }));

import type { QueueItem } from '../types';
import { CN_COLOR_TESTS, CN_INK_PARAMS, CN_PRICE_CAP, CN_PRICE_PAD, CN_TENT, tentFontMm, DEFAULT_CN_SETTINGS, boostRed, cnRed, cnVariant, nameSizeFor } from './config';
import { priceFit, type InkMetrics } from './priceFit';
import { cnPageCount, colorTestSample, fromQueueItem, queueToCnData, splitByOrient } from './data';

const item = (over: Partial<QueueItem> = {}): QueueItem =>
  ({
    Barcode: '8850144000013',
    ProductName: 'น้ำปลาทิพรส 700 มล.',
    Unit: 'ขวด',
    Unit2: '',
    PackType: '',
    Price: '35',
    Price2: '',
    Size: '',
    TagMode: 'cnsign',
    PrintQty: 1,
    ...over,
  }) as QueueItem;

describe('ป้ายจีน A4 · รหัสแบบ', () => {
  it('จับคู่สไตล์ × แนวกระดาษเป็น 4 แบบ', () => {
    expect(cnVariant('strip', 'portrait')).toBe('sp');
    expect(cnVariant('strip', 'landscape')).toBe('sl');
    expect(cnVariant('plaque', 'portrait')).toBe('pp');
    expect(cnVariant('plaque', 'landscape')).toBe('pl');
  });
});

describe('ป้ายจีน A4 · ขนาดชื่อตามจำนวนตัวอักษร (ตารางในสเปก)', () => {
  const name = (n: number) => 'ก'.repeat(n);
  it.each([
    ['sp', 12, 21], ['sp', 13, 18], ['sp', 20, 18], ['sp', 21, 15.3], ['sp', 30, 15.3], ['sp', 31, 12.7],
    ['sl', 16, 20], ['sl', 17, 17], ['sl', 24, 17], ['sl', 34, 14.3], ['sl', 35, 12.2],
    ['pl', 10, 19], ['pl', 18, 16.4], ['pl', 28, 13.8], ['pl', 29, 11.6],
    ['pp', 14, 22], ['pp', 22, 19], ['pp', 32, 16.4], ['pp', 33, 13.8],
  ] as const)('%s ชื่อ %i ตัว = %f มม.', (v, n, size) => {
    expect(nameSizeFor(v, name(n))).toBe(size);
  });
});

describe('ป้ายจีน A4 · ช่องราคา (ขยายให้ใหญ่สุดตามขอบหมึกจริง)', () => {
  // ตัวเลขสมมติ "35": หมึกกว้าง 1.164em สูง 0.86em
  const m: InkMetrics = { adv: 1.228, abl: -0.03, abr: 1.194, asc: 0.8, desc: 0.06, fa: 1.16, fd: 0.29 };
  const px = (css: string) => {
    const n = [...css.matchAll(/calc\(\(100(cqw|cqh) - ([\d.]+)mm\) \/ ([\d.]+)\)/g)];
    return Object.fromEntries(n.map((x) => [x[1], { pad: Number(x[2]), div: Number(x[3]) }]));
  };
  it('ขนาดตัวเลข = min(กว้าง, สูง, เพดาน) จากช่องที่เหลือจริง (cqw/cqh) ไม่ใช่ค่าตายตัว', () => {
    const f = priceFit('sp', m, 1);
    expect(f.fontSize).toMatch(/^min\(calc\(\(100cqw - /);
    expect(f.fontSize).toContain('100cqh');
    expect(f.fontSize.endsWith(`${CN_PRICE_CAP}mm)`)).toBe(true);
  });
  it('เผื่อมุมเอียง -4° จากขอบหมึกจริง: กว้าง/สูงหลังเอียงมากกว่าหมึกเดิมนิดหน่อย', () => {
    const { cqw, cqh } = px(priceFit('sp', m, 1).fontSize);
    expect(cqw.div).toBeGreaterThan(1.164); // 1.164cos4 + 0.86sin4 ≈ 1.221
    expect(cqw.div).toBeLessThan(1.3);
    expect(cqh.div).toBeGreaterThan(0.86); // 1.164sin4 + 0.86cos4 ≈ 0.939
    expect(cqh.div).toBeLessThan(1);
  });
  it('บาทใต้ตัวเลข: หักความสูงบาท+ระยะห่างจากช่อง · บาทข้างตัวเลข (sl): หักความกว้างบาทแทน', () => {
    const under = px(priceFit('sp', m, 1).fontSize);
    expect(under.cqh.pad).toBeCloseTo(2 * CN_PRICE_PAD.y + 16.4 + 1.6, 3);
    expect(under.cqw.pad).toBeCloseTo(2 * CN_PRICE_PAD.x, 3);
    const beside = px(priceFit('sl', m, 1.72).fontSize); // "บาท" กว้าง 1.72em ที่ 19 มม.
    expect(beside.cqw.pad).toBeCloseTo(2 * CN_PRICE_PAD.x + 1.72 * 19 + 6.4, 3);
    expect(beside.cqh.pad).toBeCloseTo(2 * CN_PRICE_PAD.y, 3);
  });
  it('กล่องสูงเท่าตัวเลขที่เอียงแล้ว และเอียง -4° พร้อมขยับให้หมึกอยู่กลางกล่อง', () => {
    const f = priceFit('pl', m, 1);
    expect(f.lineHeight).toBeGreaterThan(0.86);
    expect(f.transform).toMatch(/^rotate\(-4deg\) translate\(/);
  });
});

describe('ป้ายจีน A4 · ข้อมูลจากคิว', () => {
  const cfg = { branchLabel: '' };
  it('ราคาปลีกใส่จุลภาค · ไม่มีราคายกลัง = ซ่อนบรรทัดยกลัง (packPrice ว่าง)', () => {
    const d = fromQueueItem(item({ Price: '1250' }), DEFAULT_CN_SETTINGS, cfg);
    expect(d).toMatchObject({ price: '1,250', packPrice: '', branch: 'สาขาวงเวียน', barcode: '8850144000013' });
    expect(fromQueueItem(item({ Price2: '0' }), DEFAULT_CN_SETTINGS, cfg).packPrice).toBe('');
  });
  it('ยกลัง: ใช้ Unit2 (ว่าง = "ยกลัง") + PackType', () => {
    expect(fromQueueItem(item({ Price2: '399' }), DEFAULT_CN_SETTINGS, cfg)).toMatchObject({ packLabel: 'ยกลัง', packPrice: '399' });
    expect(fromQueueItem(item({ Price2: '399', Unit2: 'ลัง', PackType: '12 ขวด' }), DEFAULT_CN_SETTINGS, cfg).packLabel).toBe('ลัง 12 ขวด');
  });
  it('ขนาด: Size ว่าง → ดึงจากชื่อ', () => {
    expect(fromQueueItem(item({ ProductName: 'น้ำปลาทิพรส 700 มล.' }), DEFAULT_CN_SETTINGS, cfg).size).toContain('700');
    expect(fromQueueItem(item({ Size: '5 กก.' }), DEFAULT_CN_SETTINGS, cfg).size).toBe('5 กก.');
  });
  it('สไตล์/แนวต่อใบ ว่าง = ใช้ค่าตั้งต้นจาก settings', () => {
    const s = { ...DEFAULT_CN_SETTINGS, style: 'plaque' as const, orient: 'landscape' as const };
    expect(fromQueueItem(item(), s, cfg)).toMatchObject({ style: 'plaque', orient: 'landscape' });
    expect(fromQueueItem(item({ CnStyle: 'strip', CnOrient: 'portrait' }), s, cfg)).toMatchObject({ style: 'strip', orient: 'portrait' });
  });
  it('เลือกเฉพาะป้ายจีน · แยกงานตามแนวกระดาษ · นับแผ่นตาม PrintQty', () => {
    const list = queueToCnData(
      [item({ PrintQty: 2 }), item({ TagMode: 'standard' }), item({ CnOrient: 'landscape', PrintQty: 3 })],
      DEFAULT_CN_SETTINGS,
      cfg,
    );
    expect(list).toHaveLength(2);
    const g = splitByOrient(list);
    expect(g.portrait).toHaveLength(1);
    expect(g.landscape).toHaveLength(1);
    expect(cnPageCount(list)).toBe(5);
  });
});

describe('ป้ายจีน A4 · ความเข้มสี (เครื่องพิมพ์สีซีด)', () => {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  };
  it('normal = สีเดิม · rich/max เข้มขึ้นตามลำดับ และยังเป็นสีแดง', () => {
    expect(boostRed('#C0141C', 'normal')).toBe('#C0141C');
    const rich = boostRed('#C0141C', 'rich');
    const max = boostRed('#C0141C', 'max');
    expect(lum(rich)).toBeLessThan(lum('#C0141C'));
    expect(lum(max)).toBeLessThan(lum(rich));
    [rich, max].forEach((c) => {
      const n = parseInt(c.slice(1), 16);
      expect(n >> 16).toBeGreaterThan(((n >> 8) & 255) * 3); // แดงเด่นชัด ไม่เพี้ยนเป็นสีอื่น
    });
  });
  it('สีที่อ่านไม่ได้คืนค่าเดิม · #rgb ย่อใช้ได้ · ดำ/ขาวไม่เพี้ยน', () => {
    expect(boostRed('red-ish', 'max')).toBe('red-ish');
    expect(boostRed('#f00', 'rich')).toMatch(/^#[0-9A-F]{6}$/);
    expect(boostRed('#000000', 'max')).toBe('#000000');
  });
  it('ค่าตั้งต้น = เข้ม · ขาว-ดำไม่ใช้ boost · ขอบหนาเพิ่มตามระดับ', () => {
    expect(DEFAULT_CN_SETTINGS.ink).toBe('rich');
    expect(cnRed({ ...DEFAULT_CN_SETTINGS, mono: true, ink: 'max' })).toBe('#111111');
    expect(cnRed({ ...DEFAULT_CN_SETTINGS, ink: 'rich' })).toBe(boostRed(DEFAULT_CN_SETTINGS.red, 'rich'));
    expect(CN_INK_PARAMS.normal.stroke).toBe(0);
    expect(CN_INK_PARAMS.max.stroke).toBeGreaterThan(CN_INK_PARAMS.rich.stroke);
  });
});

describe('ป้ายจีน A4 · ขาว-ดำ', () => {
  it('mono = สีแดงเป็นดำ', () => {
    expect(cnRed({ ...DEFAULT_CN_SETTINGS, mono: true })).toBe('#111111');
    expect(cnRed({ ...DEFAULT_CN_SETTINGS, mono: false, ink: 'normal' })).toBe(DEFAULT_CN_SETTINGS.red);
  });
});

describe('ป้ายจีน A4 · ใบทดสอบสี', () => {
  it('มีหลายแบบ ครอบคลุมทั้งสามระดับความเข้มและแดงสด ไม่ซ้ำกัน', () => {
    expect(CN_COLOR_TESTS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(CN_COLOR_TESTS.map((t) => t.label)).size).toBe(CN_COLOR_TESTS.length);
    expect(CN_COLOR_TESTS.map((t) => t.ink)).toEqual(expect.arrayContaining(['normal', 'rich', 'max']));
    expect(CN_COLOR_TESTS.some((t) => t.red)).toBe(true);
  });
  it('ป้ายตัวอย่างเป็นแนวตั้งใบเดียว ท้ายป้ายบอกชื่อแบบที่ทดสอบ', () => {
    const d = colorTestSample('เข้มมาก');
    expect(d).toMatchObject({ orient: 'portrait', qty: 1, price: '35' });
    expect(d.branch).toContain('เข้มมาก');
  });
});

describe('ป้ายเต็นท์ชั้นล่าง · ขนาดตัวเลข', () => {
  it('ตัวเลขสั้นได้เพดาน ตัวเลขยาวหดให้พอดีช่อง', () => {
    expect(tentFontMm('52', CN_TENT.pieceAvail, CN_TENT.pieceCap)).toBe(CN_TENT.pieceCap);
    const long = tentFontMm('12,500', CN_TENT.packAvail, CN_TENT.packCap);
    expect(long).toBeLessThan(CN_TENT.packCap);
    expect(long * (5 * 0.64 + 0.3 + 0.1)).toBeLessThanOrEqual(CN_TENT.packAvail + 0.001);
  });
});

describe('cnNameScale (ขนาดชื่อป้ายเต็นท์)', () => {
  it('เท่าค่าอัตโนมัติ = 1, ปรับสไลเดอร์ = สเกลตาม, ไม่มีค่า = 1', async () => {
    const { cnNameScale } = await import('./data');
    const base = { ProductName: 'แป้งขนมบัวลอย', TagMode: 'cnsign' } as const;
    expect(cnNameScale({ ...base, NameFontSize: 12 })).toBe(1);
    expect(cnNameScale({ ...base, NameFontSize: 18 })).toBe(1.5);
    expect(cnNameScale({ ...base, NameFontSize: 0 })).toBe(1);
  });
});
