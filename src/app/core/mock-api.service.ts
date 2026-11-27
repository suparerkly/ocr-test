import { Injectable } from '@angular/core';
import { fullName, makeRef, maskAcct, maskCid, maskLaser } from './format';
import {
  BookEdit,
  CallbackPayload,
  CardDiff,
  Confidence,
  DopaResult,
  IdInfo,
  KycState,
  MockPerson,
  ReturnStatus,
  Scenario,
} from './models';
import { personInfo } from './mock-data';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const latency = () => wait(200 + Math.random() * 300);

/** failAt = ลำดับรายการตรวจที่ล้มเหลว (-1 = ผ่านทุกข้อ) */
export interface OcrResponse {
  failAt: number;
  data?: IdInfo;
  confidence?: Confidence;
  average?: number;
}

/**
 * Backend จำลอง: แทน OCR engine, DOPA, liveness, face match และ OCR สมุดบัญชี
 * ผลลัพธ์ขึ้นกับ scenario ที่เลือกในแผงด้านขวา
 */
@Injectable({ providedIn: 'root' })
export class MockApiService {
  async ocrIdCard(person: MockPerson, sc: Scenario): Promise<OcrResponse> {
    await latency();
    if (sc === 'ocr_fail') return { failAt: 2 };
    const c = person.confidence;
    const vals = Object.values(c);
    const average = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
    return { failAt: -1, data: personInfo(person), confidence: c, average };
  }

  async verifyDopa(_info: IdInfo, sc: Scenario): Promise<{ failAt: number; result: DopaResult }> {
    await latency();
    if (sc === 'dopa_fail') return { failAt: 1, result: { status: 'failed', ref: makeRef('DOPA') } };
    return { failAt: -1, result: { status: 'success', ref: makeRef('DOPA'), card_status: 'active' } };
  }

  async inspectCardPhoto(
    info: IdInfo,
    person: MockPerson,
    sc: Scenario,
    isSample: boolean,
  ): Promise<{ failAt: number; diff: CardDiff[] }> {
    await latency();
    if (sc === 'ocr_fail') return { failAt: 2, diff: [] };
    const diff = isSample ? cardDiff(info, person) : [];
    return { failAt: -1, diff };
  }

  /** failAtAction = ท่าที่ตรวจไม่พบการเคลื่อนไหว (-1 = ผ่าน) */
  async liveness(sc: Scenario): Promise<{ failAtAction: number; score: number }> {
    await latency();
    return sc === 'live_fail' ? { failAtAction: 2, score: 31.4 } : { failAtAction: -1, score: 98.2 };
  }

  async faceMatch(sc: Scenario): Promise<{ liveness: number; face_match: number; ref: string }> {
    await latency();
    return sc === 'face_fail'
      ? { liveness: 97.5, face_match: 41.7, ref: makeRef('EKYC') }
      : { liveness: 98.2, face_match: 96.4, ref: makeRef('EKYC') };
  }

  async ocrBankbook(
    info: IdInfo,
    person: MockPerson,
    sc: Scenario,
    isSample: boolean,
  ): Promise<{ failAt: number; book?: BookEdit }> {
    await latency();
    if (sc === 'book_fail') return { failAt: 1 };
    const name = isSample ? person.bookName : fullName(info);
    const match = isSample
      ? info.fname.trim() === person.fname && info.lname.trim() === person.lname
      : true;
    return { failAt: -1, book: { ...person.book, name, name_match: match } };
  }

  /** ผลที่บริการ eKYC ส่งกลับให้ระบบต้นทาง (server-to-server) */
  buildCallback(st: KycState, status: ReturnStatus): CallbackPayload {
    const s = st.session!;
    const i = st.info;
    const k = st.kyc;
    const b = st.book;
    const p: CallbackPayload = {
      session_id: s.id,
      state: s.state,
      status,
      completed_at: new Date().toISOString(),
    };
    if (st.path) p.input_mode = st.path;
    if (status === 'success')
      p.id_card = {
        title: i.title,
        first_name: i.fname,
        last_name: i.lname,
        id_number: maskCid(i.cid),
        date_of_birth: i.dob,
        issue_date: i.issue,
        expiry_date: i.expiry,
        laser_id: maskLaser(i.laser),
      };
    if (st.dopa) p.dopa = { status: st.dopa.status, ref: st.dopa.ref };
    if (k)
      p.face = { status: k.status, ref: k.ref, liveness_score: k.liveness, face_match_score: k.face_match };
    if (b)
      p.bankbook = b.captured
        ? { captured: true, bank: b.bank, branch: b.branch, account_no: maskAcct(b.acct), name_match: b.name_match }
        : { captured: false };
    // เรียงคีย์ให้ completed_at อยู่ท้ายสุด
    const { completed_at, ...rest } = p;
    return { ...rest, completed_at };
  }
}

export function cardDiff(info: IdInfo, person: MockPerson): CardDiff[] {
  const keys: [keyof IdInfo & keyof MockPerson, string][] = [
    ['fname', 'ชื่อ'],
    ['lname', 'นามสกุล'],
    ['cid', 'เลขประจำตัวประชาชน'],
  ];
  return keys
    .filter(([k]) => String(info[k]).trim() !== person[k])
    .map(([k, label]) => ({ label, mine: info[k], card: person[k] }));
}
