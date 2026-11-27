import { IdInfo, InfoErrors } from './models';
import { ALLOWED_RETURN_DOMAINS } from './config';

export const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '');

export const rid = (n: number) =>
  Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[(Math.random() * 32) | 0]).join('');

export const makeRef = (prefix: string) => `${prefix}-${rid(8).toUpperCase()}`;

/** หลักตรวจสอบของเลขประจำตัวประชาชน (หลักที่ 13) */
export const cidCheck = (base: string) => {
  let s = 0;
  for (let i = 0; i < 12; i++) s += +base[i] * (13 - i);
  return (11 - (s % 11)) % 10;
};

export const cidOk = (v: string) => {
  const s = digits(v);
  return s.length === 13 && cidCheck(s) === +s[12];
};

export const fmtCid = (v: string) => {
  const s = digits(v).slice(0, 13);
  return [s.slice(0, 1), s.slice(1, 5), s.slice(5, 10), s.slice(10, 12), s.slice(12)]
    .filter(Boolean)
    .join('-');
};

export const maskCid = (v: string) => {
  const s = fmtCid(v);
  return s.slice(0, 6) + s.slice(6, -1).replace(/\d/g, 'x') + s.slice(-1);
};

export const fmtLaser = (v: string) => {
  const s = String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const a = (s.match(/^[A-Z]{0,2}/) || [''])[0];
  const d = s.slice(a.length).replace(/\D/g, '').slice(0, 10);
  const f = a + d;
  return [f.slice(0, 3), f.slice(3, 10), f.slice(10, 12)].filter(Boolean).join('-');
};

export const laserOk = (v: string) => /^[A-Z]{2}\d{10}$/.test(String(v || '').replace(/-/g, ''));

export const maskLaser = (v: string) => (v ? `${v.slice(0, 3)}-xxxxxxx-${v.slice(-2)}` : '');

export const fmtAcct = (v: string) => {
  const s = digits(v).slice(0, 10);
  return [s.slice(0, 3), s.slice(3, 4), s.slice(4, 9), s.slice(9)].filter(Boolean).join('-');
};

export const maskAcct = (v: string) => fmtAcct(v).replace(/^(\d{3})-(\d)-(\d)/, 'xxx-x-x');

const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

/** 1995-03-14 → 14 มี.ค. 2538 */
export const thDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '';
  return `${d} ${MON[m - 1]} ${y + 543}`;
};

export const today = () => new Date().toISOString().slice(0, 10);

export const nowTime = () =>
  new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export const fullName = (i: Pick<IdInfo, 'title' | 'fname' | 'lname'>) =>
  `${i.title} ${i.fname} ${i.lname}`.trim();

export function infoErrors(i: IdInfo): InfoErrors {
  const e: InfoErrors = {};
  const t = today();
  if (!i.title) e.title = 'เลือกคำนำหน้า';
  if (!i.fname.trim()) e.fname = 'กรอกชื่อ';
  if (!i.lname.trim()) e.lname = 'กรอกนามสกุล';
  if (!digits(i.cid)) e.cid = 'กรอกเลขประจำตัวประชาชน 13 หลัก';
  else if (!cidOk(i.cid)) e.cid = 'เลขบัตรไม่ถูกต้อง (ตรวจ checksum ไม่ผ่าน)';
  if (!i.dob) e.dob = 'ระบุวันเกิด';
  else if (i.dob >= t) e.dob = 'วันเกิดต้องเป็นวันในอดีต';
  if (!i.issue) e.issue = 'ระบุวันออกบัตร';
  else if (i.issue > t) e.issue = 'วันออกบัตรต้องไม่เกินวันนี้';
  else if (i.dob && i.issue <= i.dob) e.issue = 'วันออกบัตรต้องหลังวันเกิด';
  if (!i.expiry) e.expiry = 'ระบุวันบัตรหมดอายุ';
  else if (i.expiry < t) e.expiry = 'บัตรหมดอายุแล้ว กรุณาใช้บัตรที่ยังไม่หมดอายุ';
  else if (i.issue && i.expiry <= i.issue) e.expiry = 'วันหมดอายุต้องหลังวันออกบัตร';
  if (!laserOk(i.laser)) e.laser = 'อักษรอังกฤษ 2 ตัว ตามด้วยตัวเลข 10 หลัก';
  return e;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/**
 * ตรวจ URL สำหรับ redirect กลับ: รับ return_url เต็ม หรือ domain อย่างเดียว
 * อนุญาตเฉพาะ https (หรือ http บน localhost) และโดเมนใน ALLOWED_RETURN_DOMAINS
 * คืน null ถ้าไม่ผ่าน
 */
export function safeReturnUrl(returnUrl: string | null, domain: string | null): string | null {
  let raw = returnUrl?.trim() || '';
  if (!raw && domain?.trim()) {
    const d = domain.trim();
    raw = /^https?:\/\//i.test(d) ? d : `https://${d}`;
  }
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const local = LOCAL_HOSTS.includes(u.hostname);
  if (!(u.protocol === 'https:' || (u.protocol === 'http:' && local))) return null;
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  const allowed =
    !ALLOWED_RETURN_DOMAINS.length ||
    local ||
    ALLOWED_RETURN_DOMAINS.some((p) =>
      p.startsWith('*.') ? host.endsWith(p.slice(1).toLowerCase()) : host === p.toLowerCase(),
    );
  return allowed ? u.toString() : null;
}
