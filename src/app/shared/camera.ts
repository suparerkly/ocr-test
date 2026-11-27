import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { Upload } from './ui';

type CamState = 'idle' | 'starting' | 'live' | 'error';

/**
 * กล้องจริงผ่าน getUserMedia พร้อมกรอบนำสายตา
 * ถ้าไม่มีกล้องหรือไม่อนุญาต ผู้ใช้อัปโหลดรูปจากเครื่องแทนได้
 */
@Component({
  selector: 'app-camera',
  host: { class: 'dc' },
  imports: [Upload],
  template: `<div class="cam" [class]="'cam ' + frame()" [class.mirror]="facing() === 'user'">
      <video #video autoplay playsinline muted [hidden]="state() !== 'live'"></video>
      @if (state() === 'live') {
        <div class="cam-guide" aria-hidden="true"><i></i></div>
      } @else {
        <div class="cam-idle">
          @switch (state()) {
            @case ('starting') {
              <span class="spin" aria-hidden="true"></span>
              <p>กำลังเปิดกล้อง…</p>
            }
            @case ('error') {
              <p><b>ไม่สามารถเปิดกล้องได้</b></p>
              <p class="fine">{{ error() }}</p>
              @if (controls()) {
                <button class="btn sm" type="button" (click)="start()">ลองอีกครั้ง</button>
              }
            }
            @default {
              <div class="cam-ghost" aria-hidden="true"></div>
              @if (controls()) {
                <button class="btn sm" type="button" (click)="start()">เปิดกล้อง</button>
              }
            }
          }
        </div>
      }
    </div>
    @if (controls()) {
      <div class="cam-actions">
        <button class="btn" type="button" [disabled]="state() !== 'live'" (click)="shoot()">
          <svg width="20" height="20" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 9h4l2-3h8l2 3h4v13H4z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="14" cy="15" r="4.2" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>
          ถ่ายภาพ
        </button>
        <app-upload [ghost]="true" label="อัปโหลดรูปจากเครื่อง" [capture]="facing()" (picked)="picked($event)" />
        @if (store.debug()) {
          <button class="btn ghost dev" type="button" (click)="sample.emit()">ใช้ภาพตัวอย่าง (dev)</button>
        }
      </div>
    }`,
})
export class Camera implements OnInit {
  store = inject(KycStore);
  facing = input<'environment' | 'user'>('environment');
  frame = input<'card' | 'book' | 'oval'>('card');
  autoStart = input(true);
  controls = input(true);
  captured = output<string>();
  sample = output<void>();

  state = signal<CamState>('idle');
  error = signal('');
  private video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private stream: MediaStream | null = null;
  private alive = true;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.alive = false;
      this.stop();
    });
  }

  ngOnInit() {
    if (this.autoStart()) this.start();
  }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.fail('เบราว์เซอร์นี้ไม่รองรับกล้อง หรือเว็บไม่ได้เปิดผ่าน HTTPS — อัปโหลดรูปจากเครื่องแทนได้');
      return;
    }
    this.state.set('starting');
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: this.facing() }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      if (!this.alive) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = s;
      const v = this.video().nativeElement;
      v.srcObject = s;
      await v.play().catch(() => undefined);
      this.state.set('live');
    } catch (e) {
      const name = (e as DOMException)?.name;
      this.fail(
        name === 'NotAllowedError'
          ? 'คุณไม่ได้อนุญาตให้ใช้กล้อง เปิดสิทธิ์กล้องในเบราว์เซอร์ หรืออัปโหลดรูปจากเครื่องแทน'
          : name === 'NotFoundError' || name === 'OverconstrainedError'
            ? 'ไม่พบกล้องในอุปกรณ์นี้ — อัปโหลดรูปจากเครื่องแทนได้'
            : 'เกิดข้อผิดพลาดในการเปิดกล้อง — อัปโหลดรูปจากเครื่องแทนได้',
      );
    }
  }

  private fail(msg: string) {
    this.error.set(msg);
    this.state.set('error');
  }

  stop() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  /** ถ่ายภาพจากวิดีโอ คืนค่า data URL (หรือ null ถ้ากล้องไม่ทำงาน) */
  capture(): string | null {
    if (this.state() !== 'live') return null;
    const v = this.video().nativeElement;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext('2d')!;
    if (this.facing() === 'user') {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0);
    return c.toDataURL('image/jpeg', 0.9);
  }

  shoot() {
    const d = this.capture();
    if (d) {
      this.stop();
      this.captured.emit(d);
    }
  }

  picked(d: string) {
    this.stop();
    this.captured.emit(d);
  }
}
