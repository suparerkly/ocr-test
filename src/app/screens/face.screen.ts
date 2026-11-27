import { Component, OnInit, WritableSignal, computed, inject, signal, viewChild } from '@angular/core';
import { makeRef } from '../core/format';
import { KycStore } from '../core/kyc-store.service';
import { MockApiService } from '../core/mock-api.service';
import { LIVE_ACTIONS, PASS_THRESHOLD } from '../core/mock-data';
import { ICON, portraitSvg } from '../shared/svg';
import { Timers } from '../shared/timers';
import { AppBar, Me, SafeHtmlPipe, Upload } from '../shared/ui';
import { Camera } from '../shared/camera';

@Component({
  selector: 'scr-face',
  host: { class: 'dc' },
  imports: [AppBar, Me, Upload, SafeHtmlPipe, Camera],
  template: `<app-bar heading="สแกนใบหน้า" [sub]="store.subStep('face') + ' · eKYC'" />
    @switch (store.s().faceStep) {
      @case ('consent') {
        <div class="pad">
          <div class="split">
            <div class="split-media"><div class="ovalwrap"><div class="oval"><app-me /></div></div></div>
            <div class="split-text">
              <h3>สแกนใบหน้าเพื่อเทียบกับรูปบนบัตร</h3>
              <p class="fine">ระบบจะขอใช้กล้องหน้า ทำท่าทางตามคำแนะนำ 4 ขั้นเพื่อยืนยันว่าเป็นบุคคลจริง (liveness) แล้วเทียบใบหน้ากับรูปบนบัตร</p>
              <ul class="tips">
                <li>อยู่ในที่มีแสงสว่าง หน้าไม่ย้อนแสง</li>
                <li>ถอดแว่นกันแดด หมวก หรือหน้ากาก</li>
                <li>ให้ใบหน้าอยู่ในกรอบวงรี</li>
              </ul>
              <label class="consent">
                <input type="checkbox" [checked]="store.s().consent" (change)="store.patch({ consent: $any($event.target).checked })" />
                <span>ยินยอมให้เก็บและใช้ข้อมูลชีวมิติ (ภาพใบหน้า) เพื่อยืนยันตัวตนตาม พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล</span>
              </label>
              <app-upload
                [ghost]="true"
                capture="user"
                [label]="store.images().selfie ? 'เปลี่ยนภาพเซลฟี่' : 'ไม่มีกล้อง? อัปโหลดภาพเซลฟี่'"
                (picked)="selfie($event)"
              />
            </div>
          </div>
        </div>
        <div class="foot">
          <button class="btn" [disabled]="!store.s().consent" (click)="live()">เริ่มสแกนใบหน้า</button>
        </div>
      }
      @case ('live') {
        <div class="pad center">
          <div class="ovalwrap big-oval">
            <div class="oval">
              @if (!store.images().selfie) {
                <app-camera #cam facing="user" frame="oval" [controls]="false" />
              }
              @if (store.images().selfie || cam()?.state() !== 'live') {
                <div class="oval-fallback"><app-me [pose]="pose()" /></div>
              }
            </div>
            <svg class="ring" viewBox="0 0 236 296" aria-hidden="true">
              <ellipse class="bgr" cx="118" cy="148" rx="113" ry="143" />
              <ellipse
                class="fg"
                cx="118" cy="148" rx="113" ry="143"
                pathLength="100"
                [style.stroke-dashoffset]="ringOffset()"
                [style.stroke]="ringBad() ? 'var(--bad)' : null"
              />
            </svg>
          </div>
          <p class="instr" aria-live="polite">{{ instr() }}</p>
          <div class="dots">
            @for (a of actions; track $index) {
              <b [class.on]="$index < dots()"></b>
            }
          </div>
        </div>
      }
      @case ('match') {
        <div class="pad">
          <div class="pair" style="padding-top:18px">
            <div class="av">
              @if (store.images().card; as src) {
                <img [src]="src" alt="" />
              } @else {
                <div class="fill" [innerHTML]="portrait | safeHtml"></div>
              }
            </div>
            <div class="link"></div>
            <div class="av"><app-me /></div>
          </div>
          <h3 style="text-align:center">กำลังเทียบใบหน้ากับรูปบนบัตร…</h3>
          <div class="meter">
            <div class="lab"><span>Liveness (บุคคลจริง)</span><b>{{ lvN().toFixed(1) }}%</b></div>
            <div class="bar"><i [style.width.%]="lvW()"></i><u></u></div>
          </div>
          <div class="meter">
            <div class="lab"><span>Face match กับรูปบนบัตร</span><b>{{ fmN().toFixed(1) }}%</b></div>
            <div class="bar"><i [style.width.%]="fmW()" [class.lo]="fmW() > 0 && fmW() < threshold"></i><u></u></div>
          </div>
          <p class="fine">เส้นแนวตั้งคือเกณฑ์ผ่าน {{ threshold }}%</p>
        </div>
      }
      @default {
        @if (kyc()?.status === 'success') {
          <div class="pad">
            <div class="big">
              <div class="ic ok" [innerHTML]="icon.ok | safeHtml"></div>
              <h3>ยืนยันใบหน้าสำเร็จ</h3>
              <p class="fine">Liveness {{ kyc()!.liveness }}% · Face match {{ kyc()!.face_match }}%</p>
            </div>
          </div>
          <div class="foot"><button class="btn" (click)="toBank()">ถัดไป: บัญชีธนาคาร</button></div>
        } @else {
          <div class="pad">
            <div class="big">
              <div class="ic bad" [innerHTML]="icon.bad | safeHtml"></div>
              @if (kyc()?.reason === 'liveness') {
                <h3>ตรวจไม่พบการเคลื่อนไหวของบุคคลจริง</h3>
                <p class="fine">อยู่ในที่มีแสงสว่าง ถอดแว่นกันแดดหรือหน้ากาก แล้วทำตามคำแนะนำช้าๆ</p>
              } @else {
                <h3>ใบหน้าไม่ตรงกับรูปบนบัตร</h3>
                <p class="fine">Face match {{ kyc()?.face_match ?? 0 }}% ต่ำกว่าเกณฑ์ {{ threshold }}%</p>
              }
            </div>
          </div>
          <div class="foot">
            <button class="btn ghost" (click)="store.returnTo('failed')">ยกเลิกการยืนยัน</button>
            <button class="btn" (click)="retry()">สแกนใบหน้าอีกครั้ง</button>
          </div>
        }
      }
    }`,
})
export class FaceScreen implements OnInit {
  store = inject(KycStore);
  private api = inject(MockApiService);
  private t = new Timers();
  icon = ICON;
  portrait = portraitSvg();
  actions = LIVE_ACTIONS;
  threshold = PASS_THRESHOLD;
  kyc = computed(() => this.store.s().kyc);
  cam = viewChild<Camera>('cam');
  private fromCam = false;

  instr = signal('เตรียมตัว…');
  pose = signal('');
  dots = signal(0);
  ringOffset = signal(100);
  ringBad = signal(false);

  lvW = signal(0);
  fmW = signal(0);
  lvN = signal(0);
  fmN = signal(0);

  ngOnInit() {
    const s = this.store.s().faceStep;
    if (s === 'live') this.live();
    if (s === 'match') this.match();
  }

  selfie(src: string) {
    this.store.images.update((i) => ({ ...i, selfie: src }));
    this.store.log('event', 'แนบภาพเซลฟี่');
  }

  retry() {
    if (this.fromCam) {
      this.fromCam = false;
      this.store.images.update((i) => ({ ...i, selfie: null }));
    }
    this.store.patch({ kyc: null });
    this.live();
  }

  async live() {
    this.t.clear();
    this.instr.set('เตรียมตัว…');
    this.pose.set('');
    this.dots.set(0);
    this.ringOffset.set(100);
    this.ringBad.set(false);
    this.store.patch({ faceStep: 'live' });
    const res = await this.api.liveness(this.store.s().scenario);
    if (!this.t.alive) return;

    LIVE_ACTIONS.forEach((a, i) => {
      this.t.later(() => {
        this.instr.set(a.text);
        this.pose.set(a.pose);
        if (i === res.failAtAction) {
          this.t.clear();
          this.t.later(() => {
            this.instr.set('ตรวจไม่พบการเคลื่อนไหว');
            this.ringBad.set(true);
          }, 1000);
          this.t.later(() => {
            this.store.patch({
              kyc: { status: 'failed', reason: 'liveness', liveness: res.score, face_match: 0, ref: makeRef('EKYC') },
              faceStep: 'result',
            });
            this.store.log('event', `Liveness ไม่ผ่าน · ${res.score}%`);
          }, 2200);
        }
      }, 400 + i * 1800);
      this.t.later(() => {
        this.dots.set(i + 1);
        this.ringOffset.set(100 - (i + 1) * 25);
      }, 400 + i * 1800 + 1300);
    });
    this.t.later(() => {
      this.instr.set('เยี่ยม! กำลังประมวลผล');
      const shot = this.cam()?.capture();
      if (shot) {
        this.fromCam = true;
        this.store.images.update((i) => ({ ...i, selfie: shot }));
      }
      this.store.log('event', 'Liveness ครบ 4 ท่าทาง');
      this.t.later(() => this.match(), 700);
    }, 400 + LIVE_ACTIONS.length * 1800);
  }

  private async match() {
    this.lvW.set(0);
    this.fmW.set(0);
    this.lvN.set(0);
    this.fmN.set(0);
    this.store.patch({ faceStep: 'match' });
    const r = await this.api.faceMatch(this.store.s().scenario);
    if (!this.t.alive) return;
    this.t.later(() => {
      this.lvW.set(r.liveness);
      this.fmW.set(r.face_match);
      this.count(this.lvN, r.liveness);
      this.count(this.fmN, r.face_match);
    }, 250);
    this.t.later(() => {
      const ok = r.face_match >= PASS_THRESHOLD && r.liveness >= PASS_THRESHOLD;
      this.store.patch({
        kyc: { status: ok ? 'success' : 'failed', reason: ok ? null : 'face', liveness: r.liveness, face_match: r.face_match, ref: r.ref },
        faceStep: 'result',
      });
      this.store.log('event', `Face match ${r.face_match}% · ${ok ? 'ผ่าน' : 'ไม่ผ่าน'}เกณฑ์ ${PASS_THRESHOLD}%`);
    }, 2300);
  }

  private count(sig: WritableSignal<number>, to: number) {
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      sig.set(to * (1 - (1 - p) ** 3));
      if (p < 1) this.t.frame(step);
    };
    this.t.frame(step);
  }

  toBank() {
    this.store.patch({ bankStep: 'ask' });
    this.store.hop('bank', 'ไปหน้าถามเรื่องสมุดบัญชี');
  }
}
