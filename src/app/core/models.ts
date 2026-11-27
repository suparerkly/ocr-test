export type Route = 'method' | 'ocr' | 'info' | 'review' | 'card' | 'face' | 'bank' | 'done' | 'back';
export type PathKind = 'ocr' | 'manual';
export type Scenario = 'ok' | 'ocr_fail' | 'dopa_fail' | 'live_fail' | 'face_fail' | 'book_fail';
export type ReturnStatus = 'success' | 'cancelled' | 'failed';
export type LogKind = 'redirect' | 'event' | 'check';

export type InfoKey = 'title' | 'fname' | 'lname' | 'cid' | 'dob' | 'issue' | 'expiry' | 'laser';
export type IdInfo = Record<InfoKey, string>;
export type InfoErrors = Partial<Record<InfoKey, string>>;
export type Confidence = Record<InfoKey, number>;

export interface BankAccount {
  bank: string;
  branch: string;
  type: string;
  acct: string;
}

/** บุคคลจำลอง: ใช้สร้างภาพบัตร, ผล OCR, ภาพสมุดบัญชี */
export interface MockPerson {
  title: string;
  fname: string;
  lname: string;
  enName: string;
  cid: string;
  dob: string;
  issue: string;
  expiry: string;
  laser: string;
  addr: string;
  confidence: Confidence;
  book: BankAccount;
  bookName: string;
}

export interface Session {
  id: string;
  state: string;
}

export interface Partner {
  /** URL ที่จะ redirect กลับเมื่อจบ (ผ่านการตรวจแล้ว) */
  returnUrl: string;
  /** session / state ที่ระบบต้นทางส่งมา (ถ้ามี) — ส่งกลับตามเดิมเพื่อให้ต้นทางตรวจได้ */
  session: string | null;
  state: string | null;
}

export interface LogEntry {
  t: string;
  kind: LogKind;
  text: string;
  url?: string;
}

export interface DopaResult {
  status: 'success' | 'failed';
  ref: string;
  card_status?: string;
}

export interface KycResult {
  status: 'success' | 'failed';
  reason: 'liveness' | 'face' | null;
  liveness: number;
  face_match: number;
  ref: string;
}

export interface BookEdit extends BankAccount {
  name: string;
  name_match: boolean;
}

export type BookResult = { captured: false } | ({ captured: true; name_match: boolean } & BankAccount);

export type OcrStep = 'guide' | 'scan' | 'error';
export type ReviewStep = 'view' | 'check' | 'fail';
export type CardStep = 'guide' | 'scan' | 'mismatch' | 'error';
export type FaceStep = 'consent' | 'live' | 'match' | 'result';
export type BankStep = 'ask' | 'guide' | 'scan' | 'review' | 'error';

export interface KycState {
  route: Route;
  session: Session | null;
  /** ระบบต้นทางที่ส่งผู้ใช้เข้ามา (จาก ?return_url= หรือ ?domain=) */
  partner: Partner | null;
  personIdx: number;
  path: PathKind | null;
  info: IdInfo;
  ocrDone: boolean;
  showErr: boolean;
  agree: boolean;
  reviewStep: ReviewStep;
  dopa: DopaResult | null;
  cardStep: CardStep;
  cardOk: boolean;
  cardSample: boolean;
  ocrStep: OcrStep;
  faceStep: FaceStep;
  consent: boolean;
  kyc: KycResult | null;
  bankStep: BankStep;
  bookEdit: BookEdit | null;
  book: BookResult | null;
  last: ReturnStatus | null;
  scenario: Scenario;
  log: LogEntry[];
  payload: CallbackPayload | null;
}

export interface CallbackPayload {
  session_id: string;
  state: string;
  status: ReturnStatus;
  input_mode?: PathKind;
  id_card?: {
    title: string;
    first_name: string;
    last_name: string;
    id_number: string;
    date_of_birth: string;
    issue_date: string;
    expiry_date: string;
    laser_id: string;
  };
  dopa?: { status: string; ref: string };
  face?: { status: string; ref: string; liveness_score: number; face_match_score: number };
  bankbook?:
    | { captured: false }
    | { captured: true; bank: string; branch: string; account_no: string; name_match: boolean };
  completed_at: string;
}

export interface CardDiff {
  label: string;
  mine: string;
  card: string;
}

export interface Images {
  card: string | null;
  selfie: string | null;
  book: string | null;
}
