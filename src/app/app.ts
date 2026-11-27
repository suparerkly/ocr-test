import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { KycStore } from './core/kyc-store.service';
import { DebugPanel } from './layout/debug-panel';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, DebugPanel],
  template: `<header class="site-head">
      <div class="site-in">
        <a class="brand" routerLink="/" aria-label="หน้าแรก">
          <span class="brand-mark" aria-hidden="true">N</span>
          <span><b>NovaBank</b><small>ยืนยันตัวตนออนไลน์</small></span>
        </a>
        <div class="head-right">
          <span class="secure" title="การเชื่อมต่อปลอดภัย">
            <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="5" width="8" height="6" rx="1.5" fill="currentColor"/><path d="M4 5V3.6a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>
            เชื่อมต่อปลอดภัย
          </span>
          @if (store.inFlow()) {
            <button class="btn sm ghost" (click)="askCancel.set(true)">ยกเลิก</button>
          }
        </div>
      </div>
      @if (store.inFlow()) {
        <div class="progress" aria-hidden="true"><i [style.width.%]="store.progress()"></i></div>
      }
    </header>

    <main class="site-main" [class.flow]="store.inFlow()">
      @if (store.inFlow()) {
        <nav class="stepper" aria-label="ขั้นตอนการยืนยันตัวตน">
          <p class="stepper-title">{{ store.s().path === 'manual' ? 'กรอกข้อมูลเอง' : 'ถ่ายรูปบัตร (OCR)' }}</p>
          <ol>
            @for (s of store.steps(); track s.key) {
              <li [class]="s.cls" [attr.aria-current]="s.cls === 'cur' ? 'step' : null">
                <span class="dot">{{ $index + 1 }}</span><span class="lbl">{{ s.label }}</span>
              </li>
            }
          </ol>
        </nav>
        <section class="card-page">
          <router-outlet />
        </section>
      } @else {
        <router-outlet />
      }
    </main>

    <footer class="site-foot">
      <div class="site-in">
        <span>© 2026 NovaBank (ตัวอย่าง) · ข้อมูลทั้งหมดในเว็บนี้เป็นข้อมูลจำลอง</span>
        <span>ความปลอดภัย · นโยบายความเป็นส่วนตัว · ติดต่อ 02-000-0000</span>
      </div>
    </footer>

    @if (askCancel()) {
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="cx-t" (click)="askCancel.set(false)">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <h2 id="cx-t">ยกเลิกการยืนยันตัวตน?</h2>
          <p class="fine">ข้อมูลที่กรอกไว้จะไม่ถูกบันทึก คุณสามารถเริ่มใหม่ได้ภายหลัง</p>
          <div class="modal-act">
            <button class="btn ghost" (click)="askCancel.set(false)">ทำต่อ</button>
            <button class="btn danger" (click)="cancel()">ยกเลิกการยืนยัน</button>
          </div>
        </div>
      </div>
    }

    @if (store.debug()) {
      <app-debug-panel />
    }`,
})
export class App {
  store = inject(KycStore);
  askCancel = signal(false);
  cancel() {
    this.askCancel.set(false);
    this.store.returnTo('cancelled');
  }
}
