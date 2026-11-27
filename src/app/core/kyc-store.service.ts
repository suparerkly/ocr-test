import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { infoErrors, nowTime, rid, safeReturnUrl } from './format';
import { MockApiService } from './mock-api.service';
import { EKYC_URL, MOCK_PEOPLE, PATHS, RETURN_URL, ROUTE_LABEL, emptyInfo } from './mock-data';
import { Images, KycState, LogKind, Partner, ReturnStatus, Route } from './models';

const KEY = 'ekyc-angular-v2';
const DEBUG_KEY = 'ekyc-debug';

export const freshState = (): KycState => ({
  route: 'method',
  session: null,
  partner: null,
  personIdx: 0,
  path: null,
  info: emptyInfo(),
  ocrDone: false,
  showErr: false,
  agree: false,
  reviewStep: 'view',
  dopa: null,
  cardStep: 'guide',
  cardOk: false,
  cardSample: true,
  ocrStep: 'guide',
  faceStep: 'consent',
  consent: false,
  kyc: null,
  bankStep: 'ask',
  bookEdit: null,
  book: null,
  last: null,
  scenario: 'ok',
  log: [],
  payload: null,
});

/** ค่าที่ต้องล้างเมื่อข้อมูลบัตรเปลี่ยน */
export const downstream = (): Partial<KycState> => ({
  dopa: null,
  cardOk: false,
  cardStep: 'guide',
  reviewStep: 'view',
  agree: false,
  kyc: null,
  faceStep: 'consent',
  book: null,
  bankStep: 'ask',
});

function load(): KycState {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return { ...freshState(), ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return freshState();
}

/** Route ภายใน → URL ของเว็บ */
export const urlOf = (r: Route) => (r === 'back' ? '/result' : `/verify/${r}`);

@Injectable({ providedIn: 'root' })
export class KycStore {
  private api = inject(MockApiService);
  private router = inject(Router);

  readonly s = signal<KycState>(load());
  /** ภาพที่ผู้ใช้ถ่าย/อัปโหลด (เก็บในหน่วยความจำเท่านั้น ไม่ส่งออกไปที่ใด) */
  readonly images = signal<Images>({ card: null, selfie: null, book: null });
  /** โหมดนักพัฒนา: เปิดด้วย ?debug=1 ปิดด้วย ?debug=0 */
  readonly debug = signal(sessionStorage.getItem(DEBUG_KEY) === '1');
  /** URL ปัจจุบันของเว็บ */
  readonly url = signal('/');

  readonly route = computed(() => this.s().route);
  readonly person = computed(() => MOCK_PEOPLE[this.s().personIdx] ?? MOCK_PEOPLE[0]);
  /** URL ฝั่งบริการ eKYC (ใช้ในบันทึกเหตุการณ์ของโหมดนักพัฒนา) */
  readonly serviceUrl = computed(() => this.urlFor(this.s().route));
  readonly inFlow = computed(() => this.url().startsWith('/verify/'));
  /** โดเมนของระบบต้นทาง (ไว้แสดงผู้ใช้) */
  readonly partnerHost = computed(() => {
    const p = this.s().partner;
    return p ? new URL(p.returnUrl).host : null;
  });
  /** มีการส่ง return_url / domain มาแต่ไม่ผ่านการตรวจ */
  readonly partnerError = signal<string | null>(null);

  readonly steps = computed(() => {
    const st = this.s();
    const p = PATHS[st.path ?? 'ocr'];
    const done = this.url() === '/result' && st.last === 'success';
    const cur = done ? p.length : this.inFlow() ? p.indexOf(st.route) : -1;
    return p.map((k, i) => ({
      key: k,
      label: k === 'info' && st.path === 'manual' ? 'กรอกข้อมูล' : ROUTE_LABEL[k],
      cls: i < cur ? 'done' : i === cur ? 'cur' : '',
    }));
  });
  readonly progress = computed(() => {
    const steps = this.steps();
    const i = steps.findIndex((s) => s.cls === 'cur');
    const n = steps.length;
    return i < 0 ? (steps.every((s) => s.cls === 'done') ? 100 : 0) : Math.round((i / (n - 1)) * 100);
  });

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      const u = new URL((e as NavigationEnd).urlAfterRedirects, location.origin);
      const d = u.searchParams.get('debug');
      if (d === '1' || d === '0') {
        this.debug.set(d === '1');
        sessionStorage.setItem(DEBUG_KEY, d);
      }
      this.readPartner(u.searchParams);
      this.url.set(u.pathname);
      const m = u.pathname.match(/^\/verify\/(\w+)/);
      const r = (m ? m[1] : u.pathname === '/result' ? 'back' : null) as Route | null;
      if (r && r !== this.s().route) this.patch({ route: r });
    });
  }

  /** อ่าน ?return_url= / ?domain= (+ session, state) ที่ระบบต้นทางส่งมา */
  private readPartner(q: URLSearchParams) {
    const ru = q.get('return_url') ?? q.get('redirect_uri');
    const dm = q.get('domain');
    if (ru === null && dm === null) return;
    const returnUrl = safeReturnUrl(ru, dm);
    if (!returnUrl) {
      this.partnerError.set(ru || dm);
      return;
    }
    this.partnerError.set(null);
    const partner: Partner = { returnUrl, session: q.get('session'), state: q.get('state') };
    const cur = this.s();
    const same =
      cur.partner?.returnUrl === partner.returnUrl &&
      cur.partner?.session === partner.session &&
      cur.partner?.state === partner.state;
    if (same) return;
    // คำขอใหม่จากระบบต้นทาง → เริ่มรอบใหม่ (ไม่ใช้ผลของรอบเก่า)
    this.s.set({ ...freshState(), scenario: cur.scenario, log: cur.log, partner });
    this.patch({});
    this.log('event', `รับคำขอจากระบบต้นทาง · return_url=${returnUrl}`);
  }

  /** URL สำหรับ redirect กลับระบบต้นทาง (ไม่มีข้อมูลส่วนบุคคลใน URL) */
  redirectUrl(status: ReturnStatus): string | null {
    const st = this.s();
    if (!st.partner) return null;
    const u = new URL(st.partner.returnUrl);
    u.searchParams.set('status', status);
    if (st.session) {
      u.searchParams.set('session', st.session.id);
      u.searchParams.set('state', st.session.state);
    }
    if (status === 'success' && st.kyc) u.searchParams.set('ref', st.kyc.ref);
    return u.toString();
  }

  patch(p: Partial<KycState>) {
    this.s.update((v) => ({ ...v, ...p }));
    try {
      sessionStorage.setItem(KEY, JSON.stringify(this.s()));
    } catch {
      /* ignore */
    }
  }

  log(kind: LogKind, text: string, url?: string) {
    this.patch({ log: [...this.s().log, { t: nowTime(), kind, text, url }] });
  }

  subStep(r: Route) {
    const p = PATHS[this.s().path ?? 'ocr'];
    return `ขั้นที่ ${p.indexOf(r)} จาก ${p.length - 2}`;
  }

  urlFor(r: Route): string {
    const st = this.s();
    const s = st.session;
    if (!s) return '';
    const ret = st.partner?.returnUrl ?? RETURN_URL;
    if (r === 'back') return (st.last && this.redirectUrl(st.last)) || ret;
    if (r === 'method')
      return `${EKYC_URL}/start?session=${s.id}&state=${s.state}&return_url=${encodeURIComponent(ret)}`;
    return `${EKYC_URL}/${r}?session=${s.id}${st.path && r !== 'done' ? '&mode=' + st.path : ''}`;
  }

  reach(r: Route): boolean {
    const st = this.s();
    const s = !!st.session;
    const dp = st.dopa?.status === 'success';
    const ks = st.kyc?.status === 'success';
    switch (r) {
      case 'back':
        return !!st.last && !!st.payload;
      case 'method':
        return s && !st.last;
      case 'ocr':
        return s && !st.last && st.path === 'ocr';
      case 'info':
        return s && !st.last && (st.path === 'manual' || (st.path === 'ocr' && st.ocrDone));
      case 'review':
        return this.reach('info') && !Object.keys(infoErrors(st.info)).length;
      case 'card':
        return !st.last && dp && st.path === 'manual';
      case 'face':
        return !st.last && dp && (st.path === 'ocr' || st.cardOk);
      case 'bank':
        return !st.last && ks;
      case 'done':
        return !st.last && ks && !!st.book;
    }
  }

  /** หน้าที่ไกลที่สุดที่ผู้ใช้ไปถึงได้ (ใช้ตอน guard ปฏิเสธ) */
  fallbackUrl(): string {
    const st = this.s();
    if (this.reach('back')) return '/result';
    if (!st.session) return '/';
    const p = (st.path ? PATHS[st.path] : (['method'] as Route[])).filter((r) => this.reach(r)).pop();
    return p ? urlOf(p) : '/';
  }

  /** เปลี่ยนหน้า + บันทึกเหตุการณ์ */
  hop(r: Route, text: string) {
    this.patch({ route: r });
    this.log('redirect', text, this.urlFor(r));
    this.router.navigateByUrl(urlOf(r));
  }

  startKyc() {
    const { scenario, log, partner } = this.s();
    this.s.set({
      ...freshState(),
      scenario,
      log,
      partner,
      personIdx: Math.floor(Math.random() * MOCK_PEOPLE.length),
      // ใช้ session / state ของระบบต้นทางถ้าส่งมา เพื่อให้ต้นทางจับคู่ผลได้
      session: { id: partner?.session || 'ks_' + rid(10), state: partner?.state || rid(16) },
    });
    this.images.set({ card: null, selfie: null, book: null });
    this.log('event', 'ระบบต้นทางสร้าง session และ state');
    this.hop('method', 'เริ่มยืนยันตัวตน · หน้าเลือกวิธี');
  }

  switchManual() {
    this.patch({ path: 'manual', ocrDone: false, info: emptyInfo(), showErr: false, ...downstream() });
    this.log('event', 'เปลี่ยนเป็นกรอกข้อมูลเอง');
    this.hop('info', 'ไปหน้ากรอกข้อมูลบัตร');
  }

  editInfo() {
    this.patch({ ...downstream(), showErr: true });
    this.hop('info', 'กลับไปแก้ไขข้อมูลบัตร');
  }

  returnTo(status: ReturnStatus) {
    const payload = this.api.buildCallback(this.s(), status);
    this.patch({ payload, last: status, route: 'back' });
    this.log('redirect', `redirect กลับระบบต้นทาง · status=${status}`, this.urlFor('back'));
    this.log('check', 'ระบบต้นทางตรวจ state ตรงกับที่ส่งไป แล้วดึงผลจาก server (ไม่เชื่อค่าใน URL)');
    const back = this.redirectUrl(status);
    // สำเร็จ + มีระบบต้นทาง → redirect กลับทันที  · กรณีอื่นแสดงหน้าผลลัพธ์ (มีปุ่มกลับ)
    if (status === 'success' && back) {
      location.assign(back);
      return;
    }
    this.router.navigateByUrl('/result');
  }

  resetAll() {
    const sc = this.s().scenario;
    this.s.set({ ...freshState(), scenario: sc });
    this.images.set({ card: null, selfie: null, book: null });
    this.patch({});
    this.router.navigateByUrl('/');
  }
}
