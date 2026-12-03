import type { CSSProperties } from 'react';
import { CN_INK_PARAMS, CN_TENT, clampTentScale, cnRed, tentFontMm, type CnSignSettings } from './config';
import type { CnSignData } from './data';

const mm = (n: number) => `${n.toFixed(2)}mm`;

/* ป้ายเต็นท์ชั้นล่าง (สูง ≤ 4 ซม. เมื่อพับตั้ง) — หน้าป้าย 100 × 42 มม.: ราคาปลีกซ้าย · ราคายกลังขวา · ชื่อเล็กในแถบดำ
 * โครงและชื่อ class ตรงกับตัวรับ public/TAG_PRINTER.html (cnTentFaceHTML) · สไตล์อยู่ใน styles/tag-cnsign.css */
export function CnTentFace({ data: d, settings: s, flip }: { data: CnSignData; settings: CnSignSettings; flip?: boolean }) {
  const pack = !!d.packPrice;
  const pf = tentFontMm(d.price, pack ? CN_TENT.pieceAvail : CN_TENT.soloAvail, pack ? CN_TENT.pieceCap : CN_TENT.soloCap);
  const kf = pack ? tentFontMm(d.packPrice, CN_TENT.packAvail, CN_TENT.packCap) : 0;
  const ink = s.ink ?? 'normal';
  const cls = `cn-tent ${s.mono ? 'cn-mono' : `cn-ink-${ink}`}${flip ? ' cn-tent-flip' : ''}`;
  const style = { '--cn-red': cnRed(s), '--cn-stroke': `${CN_INK_PARAMS[ink].stroke}mm` } as CSSProperties;
  return (
    <div className={cls} style={style}>
      <div className="cn-tent-hd">
        <span className="cn-tent-pl">{s.shopCn}</span>
        <span className="cn-tent-nm" style={d.nameScale && d.nameScale !== 1 ? { fontSize: mm(3.8 * d.nameScale) } : undefined}>{d.name}</span>
        {d.size && <span className="cn-tent-sz">{d.size}</span>}
        <span className="cn-tent-sp" />
        <span className="cn-tent-bc">{d.barcode}</span>
      </div>
      <div className="cn-tent-body">
        <div className={`cn-tent-c cn-tent-c1${pack ? '' : ' solo'}`}>
          <span className="cn-tent-lab">{(d.unit || '').trim() || 'ปลีก'}</span>
          <div className="cn-tent-r">
            <span className="cn-tent-n" style={{ fontSize: mm(pf) }}>{d.price}</span>
            <span className="cn-tent-u">{s.unit}</span>
          </div>
        </div>
        {pack && (
          <div className="cn-tent-c cn-tent-c2">
            <span className="cn-tent-lab">{d.packLabel}</span>
            <div className="cn-tent-r">
              <span className="cn-tent-n" style={{ fontSize: mm(kf) }}>{d.packPrice}</span>
              <span className="cn-tent-u cn-tent-u2">บ.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* แผ่นคลี่ 100 × 121 มม.: หน้าบนกลับหัว + หน้าล่างตั้งปกติ: เส้นประ = ยอดเต็นท์ (แถบดำของสองหน้าชนกันตรงยอด) พับให้ด้านพิมพ์อยู่ข้างนอก */
export function CnTentCard({ data, settings }: { data: CnSignData; settings: CnSignSettings }) {
  const k = clampTentScale(settings.tentScale);
  return (
    <div className="cn-tent-card" style={k === 1 ? undefined : { zoom: k }}>
      <CnTentFace data={data} settings={settings} flip />
      <div className="cn-tent-fold" />
      <CnTentFace data={data} settings={settings} />
      <div className="cn-tent-fold" />
      <div className="cn-tent-base">ฐาน — ไม่ใช่ป้าย พับเข้าด้านใน</div>
      <div className="cn-tent-fold" />
      <div className="cn-tent-tab">แถบกาว</div>
    </div>
  );
}
