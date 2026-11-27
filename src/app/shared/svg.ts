import { thDate } from '../core/format';
import { MockPerson } from '../core/models';

export const ICON = {
  id: '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect x="2" y="5" width="22" height="16" rx="3" fill="none" stroke="#fff" stroke-width="2"/><circle cx="9" cy="12" r="2.6" fill="#fff"/><path d="M5 18c.8-2.2 2.2-3 4-3s3.2.8 4 3" fill="#fff"/><path d="M15 11h6M15 15h4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
  cam: '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 9h4l2-3h8l2 3h4v13H4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="14" cy="15" r="4.2" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  pen: '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M6 22l1.2-5L18 6.2a2.4 2.4 0 0 1 3.4 0l.4.4a2.4 2.4 0 0 1 0 3.4L11 20.8z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M5 24h18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  ok: '<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M11 23l7 7 15-16" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bad: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M12 12l16 16M28 12L12 28" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>',
  book: '<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M8 8h22a4 4 0 0 1 4 4v24H12a4 4 0 0 1-4-4z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M14 16h14M14 22h10M14 28h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  card: '<svg width="64" height="40" viewBox="0 0 64 40" aria-hidden="true"><rect x="1" y="1" width="62" height="38" rx="5" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/><circle cx="48" cy="20" r="7" fill="rgba(255,255,255,.4)"/><path d="M8 12h24M8 20h18M8 28h22" stroke="rgba(255,255,255,.4)" stroke-width="3" stroke-linecap="round"/></svg>',
  lock: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="5" width="8" height="6" rx="1.5" fill="currentColor"/><path d="M4 5V3.6a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
};

export const ghostBook = ICON.book.replace(/currentColor/g, 'rgba(255,255,255,.55)');

let gid = 0;

export const portrait = (x: number, y: number, w: number, h: number) =>
  `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="6" fill="#d9e2ef"/><path d="M${w * 0.14} ${h} C${w * 0.18} ${h * 0.72} ${w * 0.34} ${h * 0.66} ${w / 2} ${h * 0.66} C${w * 0.66} ${h * 0.66} ${w * 0.82} ${h * 0.72} ${w * 0.86} ${h}Z" fill="#4a5a86"/><ellipse cx="${w / 2}" cy="${h * 0.42}" rx="${w * 0.24}" ry="${h * 0.22}" fill="#e2b18e"/><path d="M${w * 0.26} ${h * 0.4} C${w * 0.26} ${h * 0.16} ${w * 0.74} ${h * 0.16} ${w * 0.74} ${h * 0.4} C${w * 0.66} ${h * 0.27} ${w * 0.34} ${h * 0.27} ${w * 0.26} ${h * 0.4}Z" fill="#2b1d16"/></g>`;

export const portraitSvg = () => `<svg viewBox="0 0 108 134">${portrait(0, 0, 108, 134)}</svg>`;

export const cardSvg = (p: MockPerson) => {
  const g = 'cg' + ++gid;
  const addr = p.addr.replace(/\s\d{5}$/, '');
  return `<svg viewBox="0 0 428 270" role="img" aria-label="บัตรประชาชนตัวอย่าง">
<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e6ef"/><stop offset=".55" stop-color="#e3ecfb"/><stop offset="1" stop-color="#e6f4ea"/></linearGradient></defs>
<rect width="428" height="270" rx="16" fill="url(#${g})"/>
<g font-family="IBM Plex Sans Thai,sans-serif" fill="#1a2348">
<text x="20" y="34" font-size="16" font-weight="700">บัตรประจำตัวประชาชน</text><text x="20" y="51" font-size="10.5">Thai National ID Card · บัตรตัวอย่าง</text>
<text x="20" y="80" font-size="10" fill="#4b5470">เลขประจำตัวประชาชน</text><text x="20" y="101" font-size="20" font-weight="700" fill="#111">${p.cid.split('-').join(' ')}</text>
<text x="20" y="130" font-size="13.5" fill="#111">${p.title} ${p.fname} ${p.lname}</text>
<text x="20" y="147" font-size="11" fill="#333">Name ${p.enName}</text>
<text x="20" y="170" font-size="11.5" fill="#111">เกิดวันที่ ${thDate(p.dob)}</text>
<text x="20" y="196" font-size="10.5" fill="#333">ที่อยู่ ${addr}</text>
<text x="20" y="232" font-size="10" fill="#4b5470">วันออกบัตร ${thDate(p.issue)}</text><text x="20" y="248" font-size="10" fill="#4b5470">วันบัตรหมดอายุ ${thDate(p.expiry)}</text></g>
${portrait(298, 96, 108, 134)}
<text transform="rotate(-16 214 140)" x="214" y="156" text-anchor="middle" font-family="sans-serif" font-size="46" font-weight="700" fill="#c42727" opacity=".15">SPECIMEN</text></svg>`;
};

export const backCardSvg = (p: MockPerson) =>
  `<svg viewBox="0 0 300 190" role="img" aria-label="ตำแหน่งเลขหลังบัตร"><rect x="2" y="2" width="296" height="186" rx="14" fill="#e9eef7" stroke="#b9c3d6"/><rect x="18" y="20" width="150" height="10" rx="5" fill="#c9d2e3"/><rect x="18" y="40" width="110" height="10" rx="5" fill="#c9d2e3"/><rect x="200" y="20" width="80" height="80" rx="8" fill="#d6dded"/><rect x="14" y="128" width="190" height="40" rx="8" fill="none" stroke="#ff6a3d" stroke-width="3" stroke-dasharray="7 5"/><text x="26" y="155" font-family="IBM Plex Sans Thai,sans-serif" font-size="18" font-weight="700" fill="#1a2348" letter-spacing="1">${p.laser}</text><text x="212" y="152" font-family="IBM Plex Sans Thai,sans-serif" font-size="12" fill="#c2410c">เลขหลังบัตร</text></svg>`;

export const bookSvg = (p: MockPerson) =>
  `<svg viewBox="0 0 340 272" role="img" aria-label="หน้าสมุดบัญชีตัวอย่าง"><rect width="340" height="272" rx="10" fill="#fbfaf6"/><rect width="340" height="54" rx="10" fill="#1f4bd8"/><rect y="40" width="340" height="14" fill="#1f4bd8"/>
<g font-family="IBM Plex Sans Thai,sans-serif"><text x="18" y="33" font-size="17" font-weight="700" fill="#fff">${p.book.bank} · ตัวอย่าง</text>
<text x="18" y="86" font-size="11" fill="#6b7080">ชื่อบัญชี</text><text x="18" y="106" font-size="16" font-weight="600" fill="#111">${p.bookName}</text>
<text x="18" y="136" font-size="11" fill="#6b7080">เลขที่บัญชี</text><text x="18" y="160" font-size="22" font-weight="700" fill="#111" letter-spacing="1">${p.book.acct}</text>
<text x="18" y="192" font-size="11" fill="#6b7080">ประเภทบัญชี</text><text x="18" y="210" font-size="14" fill="#111">${p.book.type}</text>
<text x="190" y="192" font-size="11" fill="#6b7080">สาขา</text><text x="190" y="210" font-size="14" fill="#111">${p.book.branch}</text></g>
<path d="M18 236h304M18 252h220" stroke="#e3e0d6" stroke-width="2"/>
<text transform="rotate(-14 170 150)" x="170" y="170" text-anchor="middle" font-family="sans-serif" font-size="44" font-weight="700" fill="#c42727" opacity=".13">SPECIMEN</text></svg>`;
