import { Component, inject } from '@angular/core';
import { KycStore, downstream } from '../core/kyc-store.service';
import { METHODS, emptyInfo } from '../core/mock-data';
import { PathKind } from '../core/models';
import { ICON } from '../shared/svg';
import { AppBar, SafeHtmlPipe } from '../shared/ui';

@Component({
  selector: 'scr-method',
  host: { class: 'dc' },
  imports: [AppBar, SafeHtmlPipe],
  template: `<app-bar heading="ยืนยันตัวตน" sub="เลือกวิธีใส่ข้อมูลบัตรประชาชน" />
    <div class="pad">
      <h3>คุณต้องการใส่ข้อมูลบัตรอย่างไร</h3>
      <div class="opts" role="radiogroup" aria-label="วิธีใส่ข้อมูลบัตร">
        @for (m of methods; track m.id) {
          <label class="opt">
            <input type="radio" name="path" [value]="m.id" [checked]="store.s().path === m.id" (change)="pick(m.id)" />
            <span class="opt-ic" [innerHTML]="icon[m.icon] | safeHtml"></span>
            <span>
              <b>{{ m.title }}</b><small>{{ m.desc }}</small>
              <span class="chips">
                @for (c of m.chips; track c) {
                  <em>{{ c }}</em>
                }
              </span>
              <span class="route">{{ m.route }}</span>
            </span>
            <span class="mark"></span>
          </label>
        }
      </div>
      <p class="fine">ทั้งสองวิธีต้องใช้บัตรประชาชนตัวจริง และต้องสแกนใบหน้าก่อนเสร็จสิ้น</p>
    </div>
    <div class="foot">
      <button class="btn wide" [disabled]="!store.s().path" (click)="go()">ดำเนินการต่อ</button>
    </div>`,
})
export class MethodScreen {
  store = inject(KycStore);
  methods = METHODS;
  icon = ICON;

  pick(id: PathKind) {
    this.store.patch({ path: id });
  }

  go() {
    const path = this.store.s().path;
    const m = METHODS.find((x) => x.id === path)!;
    this.store.log('event', 'เลือกวิธี: ' + m.title);
    if (path === 'ocr') {
      this.store.patch({ ...downstream(), ocrStep: 'guide' });
      this.store.hop('ocr', 'ไปหน้าถ่ายรูปบัตร (OCR)');
    } else {
      this.store.patch({ ...downstream(), ocrDone: false, info: emptyInfo(), showErr: false });
      this.store.hop('info', 'ไปหน้ากรอกข้อมูลบัตร');
    }
  }
}
