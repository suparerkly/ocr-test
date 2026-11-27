/**
 * ข้อมูลจำลองทั้งหมดของแอป — ไม่มีการเรียกระบบจริงใดๆ
 * แก้ไขไฟล์นี้เพื่อเปลี่ยนบุคคลตัวอย่าง ข้อความ หรือเส้นทาง
 */
import { cidCheck, fmtCid } from './format';
import { IdInfo, MockPerson, PathKind, Route, Scenario } from './models';

const cid = (base: string) => fmtCid(base + cidCheck(base));

export const MOCK_PEOPLE: MockPerson[] = [
  {
    title: 'นางสาว',
    fname: 'สมใจ',
    lname: 'ใจดี',
    enName: 'Miss Somjai · Last name Jaidee',
    cid: cid('110370012345'),
    dob: '1995-03-14',
    issue: '2023-05-02',
    expiry: '2031-03-13',
    laser: 'JT1-2345678-90',
    addr: '99/1 หมู่ 4 ต.บางพูด อ.ปากเกร็ด จ.นนทบุรี 11120',
    confidence: { title: 99.1, fname: 98.4, lname: 97.9, cid: 99.6, dob: 96.2, issue: 94.8, expiry: 95.0, laser: 88.6 },
    book: { bank: 'ธนาคารโนวา', branch: 'สาขาปากเกร็ด', type: 'ออมทรัพย์', acct: '123-4-56789-0' },
    bookName: 'น.ส. สมใจ ใจดี',
  },
  {
    title: 'นาย',
    fname: 'ธนากร',
    lname: 'มั่นคง',
    enName: 'Mr. Thanakorn · Last name Mankong',
    cid: cid('310120045678'),
    dob: '1988-11-02',
    issue: '2022-01-15',
    expiry: '2030-11-01',
    laser: 'ME2-1034567-81',
    addr: '45/12 ถ.พหลโยธิน แขวงสามเสนใน เขตพญาไท กรุงเทพฯ 10400',
    confidence: { title: 99.4, fname: 91.2, lname: 97.1, cid: 99.2, dob: 97.8, issue: 95.5, expiry: 96.1, laser: 94.3 },
    book: { bank: 'ธนาคารโนวา', branch: 'สาขาอารีย์', type: 'ออมทรัพย์', acct: '456-7-01234-5' },
    bookName: 'นาย ธนากร มั่นคง',
  },
  {
    title: 'นาง',
    fname: 'วิไลวรรณ',
    lname: 'ศรีสุข',
    enName: 'Mrs. Wilaiwan · Last name Srisuk',
    cid: cid('550990067891'),
    dob: '1979-06-25',
    issue: '2024-02-20',
    expiry: '2032-06-24',
    laser: 'AB3-9876543-21',
    addr: '12 หมู่ 7 ต.ช้างเผือก อ.เมือง จ.เชียงใหม่ 50300',
    confidence: { title: 98.7, fname: 96.9, lname: 95.4, cid: 99.0, dob: 90.4, issue: 93.6, expiry: 94.2, laser: 92.8 },
    book: { bank: 'ธนาคารโนวา', branch: 'สาขาเชียงใหม่', type: 'กระแสรายวัน', acct: '789-0-11223-4' },
    bookName: 'นาง วิไลวรรณ ศรีสุข',
  },
];

export const personInfo = (p: MockPerson): IdInfo => ({
  title: p.title,
  fname: p.fname,
  lname: p.lname,
  cid: p.cid,
  dob: p.dob,
  issue: p.issue,
  expiry: p.expiry,
  laser: p.laser,
});

export const emptyInfo = (): IdInfo => ({
  title: '',
  fname: '',
  lname: '',
  cid: '',
  dob: '',
  issue: '',
  expiry: '',
  laser: '',
});

export const RETURN_URL = 'https://open.novabank.example/apply/personal-info';
export const EKYC_URL = 'https://ekyc.novabank.example';
export const PASS_THRESHOLD = 80;
export const LOW_CONFIDENCE = 93;
export const TITLES = ['นาย', 'นาง', 'นางสาว'];

export const PATHS: Record<PathKind, Route[]> = {
  ocr: ['method', 'ocr', 'info', 'review', 'face', 'bank', 'done'],
  manual: ['method', 'info', 'review', 'card', 'face', 'bank', 'done'],
};

export const ROUTE_LABEL: Record<Route, string> = {
  method: 'เลือกวิธี',
  ocr: 'ถ่ายบัตร (OCR)',
  info: 'กรอก / แก้ไขข้อมูล',
  review: 'ตรวจสอบ & ยืนยัน',
  card: 'ถ่ายรูปบัตร',
  face: 'สแกนใบหน้า',
  bank: 'สมุดบัญชี',
  done: 'สำเร็จ & redirect กลับ',
  back: 'ระบบต้นทาง',
};

export const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: 'ok', label: 'สำเร็จทุกขั้น' },
  { value: 'ocr_fail', label: 'ภาพบัตรไม่ชัด' },
  { value: 'dopa_fail', label: 'DOPA ข้อมูลไม่ตรง' },
  { value: 'live_fail', label: 'Liveness ไม่ผ่าน' },
  { value: 'face_fail', label: 'ใบหน้าไม่ตรงบัตร' },
  { value: 'book_fail', label: 'อ่านสมุดบัญชีไม่ได้' },
];

export const METHODS: {
  id: PathKind;
  title: string;
  icon: 'cam' | 'pen';
  desc: string;
  chips: string[];
  route: string;
}[] = [
  {
    id: 'ocr',
    title: 'ถ่ายรูปบัตรประชาชน (OCR)',
    icon: 'cam',
    desc: 'ระบบอ่านข้อมูลจากบัตรและกรอกให้อัตโนมัติ คุณตรวจและแก้ไขได้ก่อนยืนยัน',
    chips: ['แนะนำ', 'เร็วที่สุด'],
    route: 'ถ่ายบัตร → ตรวจ/แก้ไขข้อมูล → ยืนยัน → สแกนใบหน้า',
  },
  {
    id: 'manual',
    title: 'กรอกข้อมูลเอง',
    icon: 'pen',
    desc: 'พิมพ์ข้อมูลตามบัตรด้วยตัวเอง แล้วถ่ายรูปบัตรเพื่อเทียบกับข้อมูลที่กรอก',
    chips: ['ใช้เมื่อกล้องอ่านบัตรไม่ได้'],
    route: 'กรอกข้อมูล → ยืนยัน → ถ่ายรูปบัตร → สแกนใบหน้า',
  },
];

export const CHECKS = {
  ocr: ['ตรวจพบบัตรครบ 4 มุม', 'ภาพคมชัด ไม่เบลอ', 'ไม่มีแสงสะท้อนบนข้อมูล', 'อ่านข้อความด้วย OCR', 'ตรวจเลขบัตรด้วย checksum'],
  dopa: ['ส่งข้อมูลไปยังบริการ DOPA', 'ตรวจเลขประจำตัวและเลขหลังบัตร', 'ตรวจชื่อ-นามสกุลและวันเกิด', 'ตรวจสถานะบัตร (ยังใช้งานได้)'],
  card: ['ตรวจพบบัตรครบ 4 มุม', 'ภาพคมชัด ไม่เบลอ', 'ไม่มีแสงสะท้อนบนข้อมูล', 'เทียบข้อมูลบนบัตรกับที่กรอก'],
  book: ['ตรวจพบหน้าสมุดบัญชี', 'ภาพคมชัด อ่านตัวเลขได้', 'อ่านชื่อธนาคารและเลขที่บัญชี', 'เทียบชื่อบัญชีกับชื่อบนบัตร'],
};

export const LIVE_ACTIONS: { text: string; pose: '' | 'turn-l' | 'turn-r' | 'blink' }[] = [
  { text: 'มองตรงที่กล้อง', pose: '' },
  { text: 'หันหน้าไปทางซ้ายช้าๆ', pose: 'turn-l' },
  { text: 'หันหน้าไปทางขวาช้าๆ', pose: 'turn-r' },
  { text: 'กะพริบตา 2 ครั้ง', pose: 'blink' },
];
