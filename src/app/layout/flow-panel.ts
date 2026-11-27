import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { SCENARIOS } from '../core/mock-data';
import { Scenario } from '../core/models';

@Component({
  selector: 'app-flow-panel',
  host: { class: 'dc' },
  template: `<aside class="panel">
    <h2>เส้นทางของผู้ใช้</h2>
    <p class="pathlbl">{{ pathLabel() }}</p>
    <ol class="steps">
      @for (s of store.steps(); track $index) {
        <li [class]="s.cls">{{ s.label }}</li>
      }
    </ol>

    <h2>จำลองผลลัพธ์</h2>
    <div class="seg">
      @for (sc of scenarios; track sc.value) {
        <label>
          <input type="radio" name="sc" [value]="sc.value" [checked]="store.s().scenario === sc.value" (change)="setScenario(sc.value)" />
          {{ sc.label }}
        </label>
      }
    </div>
    <p class="explain">
      ระบบต้นทางส่ง <code>session</code>, <code>state</code> และ <code>return_url</code> ไปให้บริการ eKYC เมื่อจบ บริการจะ
      redirect กลับพร้อม <code>status</code> แล้วระบบต้นทางตรวจว่า <code>state</code> ตรงกันก่อนดึงผลจาก server เมื่อกด
      “ยืนยันข้อมูล” ระบบตรวจเลขบัตรและเลขหลังบัตรกับ DOPA
    </p>
    <p class="explain">บุคคลตัวอย่างใน session นี้: <b>{{ person() }}</b> (สุ่มใหม่ทุกครั้งที่เริ่ม)</p>

    <h2>บันทึกการ redirect และเหตุการณ์</h2>
    <ol class="log" #log>
      @for (x of store.s().log; track $index) {
        <li>
          <time>{{ x.t }}</time><span class="k" [class]="'k ' + x.kind">{{ x.kind }}</span>
          <span style="grid-column:1/-1">{{ x.text }}</span>
          @if (x.url) {
            <code>{{ x.url }}</code>
          }
        </li>
      } @empty {
        <li class="empty">ยังไม่มีเหตุการณ์</li>
      }
    </ol>

    <div class="payhead">
      <h2>ผลที่ส่งกลับ (callback)</h2>
      <button class="btn sm ghost" (click)="copy()">{{ copyLabel() }}</button>
    </div>
    <pre id="pay">{{ payload() }}</pre>
    <button class="btn ghost" (click)="store.resetAll()">เริ่มใหม่ทั้งหมด</button>
  </aside>`,
})
export class FlowPanel {
  store = inject(KycStore);
  scenarios = SCENARIOS;
  copyLabel = signal('คัดลอก');
  private logEl = viewChild.required<ElementRef<HTMLElement>>('log');

  pathLabel = computed(() => {
    const p = this.store.s().path;
    return p
      ? `เส้นทาง: ${p === 'ocr' ? 'ถ่ายรูปบัตร (OCR)' : 'กรอกข้อมูลเอง'}`
      : 'เส้นทางจะเปลี่ยนตามวิธีที่ผู้ใช้เลือก (แสดงแบบ OCR)';
  });
  person = computed(() => {
    const p = this.store.person();
    return `${p.title} ${p.fname} ${p.lname}`;
  });
  payload = computed(() => {
    const p = this.store.s().payload;
    return p ? JSON.stringify(p, null, 2) : '// ยังไม่มีผล จะแสดงเมื่อ redirect กลับระบบต้นทาง';
  });

  constructor() {
    effect(() => {
      this.store.s().log.length;
      const el = this.logEl().nativeElement;
      requestAnimationFrame(() => (el.scrollTop = el.scrollHeight));
    });
  }

  setScenario(v: Scenario) {
    this.store.patch({ scenario: v });
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.payload());
      this.copyLabel.set('คัดลอกแล้ว');
    } catch {
      this.copyLabel.set('คัดลอกไม่ได้');
    }
    setTimeout(() => this.copyLabel.set('คัดลอก'), 1600);
  }
}
