import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { infoErrors, nowTime, rid } from './format';
import { MockApiService } from './mock-api.service';
import { EKYC_URL, MOCK_PEOPLE, PATHS, RETURN_URL, ROUTE_LABEL, emptyInfo } from './mock-data';
import { Images, KycState, LogKind, ReturnStatus, Route } from './models';

const KEY = 'ekyc-angular-v2';
const DEBUG_KEY = 'ekyc-debug';

export const freshState = (): KycState => ({
  route: 'method',
  session: null,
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
      this.url.set(u.pathname);
      const m = u.pathname.match(/^\/verify\/(\w+)/);
      const r = (m ? m[1] : u.pathname === '/result' ? 'back' : null) as Route | null;
      if (r && r !== this.s().route) this.patch({ route: r });
    });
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
    if (r === 'back')
      return RETURN_URL + (st.last ? `?session=${s.id}&state=${s.state}&status=${st.last}` : '');
    if (r === 'method')
      return `${EKYC_URL}/start?session=${s.id}&state=${s.state}&return_url=${encodeURIComponent(RETURN_URL)}`;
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
    const { scenario, log } = this.s();
    this.s.set({
      ...freshState(),
      scenario,
      log,
      personIdx: Math.floor(Math.random() * MOCK_PEOPLE.length),
      session: { id: 'ks_' + rid(10), state: rid(16) },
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
