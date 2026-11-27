import { Component, computed, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { KycStore, downstream } from '../core/kyc-store.service';
import { fmtCid, fmtLaser, infoErrors, thDate } from '../core/format';
import { LOW_CONFIDENCE, TITLES, personInfo } from '../core/mock-data';
import { InfoErrors, InfoKey } from '../core/models';
import { backCardSvg } from '../shared/svg';
import { AppBar, Art, SafeHtmlPipe } from '../shared/ui';

interface FieldMeta {
  label: string;
  type: 'text' | 'date';
  inputmode?: string;
  maxlength?: number;
  placeholder?: string;
}

const META: Record<Exclude<InfoKey, 'title'>, FieldMeta> = {
  fname: { label: 'ชื่อ', type: 'text' },
  lname: { label: 'นามสกุล', type: 'text' },
  cid: { label: 'เลขประจำตัวประชาชน', type: 'text', inputmode: 'numeric', maxlength: 17, placeholder: 'x-xxxx-xxxxx-xx-x' },
  dob: { label: 'วันเดือนปีเกิด', type: 'date' },
  issue: { label: 'วันออกบัตร', type: 'date' },
  expiry: { label: 'วันบัตรหมดอายุ', type: 'date' },
  laser: { label: 'เลขหลังบัตร (Laser ID)', type: 'text', maxlength: 14, placeholder: 'XX0-0000000-00' },
};

@Component({
  selector: 'scr-info',
  host: { class: 'dc' },
  imports: [AppBar, Art, SafeHtmlPipe, NgTemplateOutlet],
  template: `<app-bar
      [heading]="ocr() ? 'ตรวจและแก้ไขข้อมูลบัตร' : 'กรอกข้อมูลตามบัตร'"
      [sub]="store.subStep('info') + ' · ข้อมูลบัตรประชาชน'"
    />
    <div class="pad">
      @if (ocr()) {
        <div class="thumb">
          <div class="mini"><app-art kind="card" /></div>
          <div>
            <b>อ่านข้อมูลจากบัตรแล้ว</b>
            <p class="fine">ตรวจทุกช่องให้ตรงกับบัตร ช่องสีส้มคือช่องที่ระบบไม่มั่นใจ</p>
          </div>
        </div>
      } @else {
        <div class="note info">
          <b>กรอกให้ตรงกับบัตรทุกตัวอักษร</b>
          <span>ขั้นถัดไปจะให้ถ่ายรูปบัตรเพื่อเทียบกับข้อมูลที่กรอก</span>
        </div>
        @if (store.debug()) {
          <button class="linkbtn dev" style="align-self:start" (click)="fillSample()">เติมข้อมูลตัวอย่าง (dev)</button>
        }
      }

      <div class="field" [class.has-err]="!!errors().title">
        <label for="i-title"
          >คำนำหน้า <span class="req">*</span>
          @if (conf('title'); as c) {
            <span class="tag">OCR {{ c }}%</span>
          }
        </label>
        <select id="i-title" (change)="set('title', $any($event.target).value)">
          <option value="">เลือก</option>
          @for (o of titles; track o) {
            <option [selected]="info().title === o">{{ o }}</option>
          }
        </select>
        <small class="ferr">{{ errors().title || '' }}</small>
      </div>

      <div class="row2">
        <ng-container *ngTemplateOutlet="fld; context: { $implicit: 'fname' }" />
        <ng-container *ngTemplateOutlet="fld; context: { $implicit: 'lname' }" />
      </div>
      <ng-container *ngTemplateOutlet="fld; context: { $implicit: 'cid' }" />
      <ng-container *ngTemplateOutlet="fld; context: { $implicit: 'dob' }" />
      <div class="row2">
        <ng-container *ngTemplateOutlet="fld; context: { $implicit: 'issue' }" />
        <ng-container *ngTemplateOutlet="fld; context: { $implicit: 'expiry' }" />
      </div>
      <ng-container *ngTemplateOutlet="fld; context: { $implicit: 'laser' }" />

      <details class="hint">
        <summary>เลขหลังบัตรอยู่ตรงไหน</summary>
        <div [innerHTML]="backCard() | safeHtml"></div>
      </details>
    </div>
    <div class="foot"><button class="btn" (click)="toReview()">ถัดไป: ตรวจสอบข้อมูล</button></div>

    <ng-template #fld let-k>
      @let m = metaOf(k);
      @let c = conf(k);
      @let low = c !== null && c < lowC;
      @let er = err(k);
      <div class="field" [class.lowc]="low" [class.has-err]="!!er" [class.laser]="k === 'laser'">
        <label [for]="'i-' + k"
          >{{ m.label }} <span class="req">*</span>
          @if (c !== null) {
            <span class="tag" [class.w]="low">{{ low ? 'โปรดตรวจสอบ · ' : 'OCR ' }}{{ c.toFixed(1) }}%</span>
          }
        </label>
        <input
          [id]="'i-' + k"
          [type]="m.type"
          [value]="val(k)"
          autocomplete="off"
          [attr.inputmode]="m.inputmode ?? null"
          [attr.maxlength]="m.maxlength ?? null"
          [attr.placeholder]="m.placeholder ?? null"
          [attr.autocapitalize]="k === 'laser' ? 'characters' : null"
          (input)="onInput(k, $event)"
        />
        @if (m.type === 'date') {
          <small>{{ val(k) ? 'พ.ศ. ' + thDate(val(k)) : 'วัน/เดือน/ปี ค.ศ. ตามปฏิทิน' }}</small>
        }
        <small class="ferr">{{ er }}</small>
      </div>
    </ng-template>`,
})
export class InfoScreen {
  store = inject(KycStore);
  meta = META;
  titles = TITLES;
  lowC = LOW_CONFIDENCE;
  thDate = thDate;

  info = computed(() => this.store.s().info);
  ocr = computed(() => this.store.s().path === 'ocr');
  errors = computed<InfoErrors>(() => (this.store.s().showErr ? infoErrors(this.info()) : {}));
  backCard = computed(() => backCardSvg(this.store.person()));

  metaOf(k: Exclude<InfoKey, 'title'>): FieldMeta {
    return META[k];
  }
  val(k: InfoKey) {
    return this.info()[k];
  }
  err(k: InfoKey) {
    return this.errors()[k] ?? '';
  }
  conf(k: InfoKey): number | null {
    return this.ocr() ? this.store.person().confidence[k] : null;
  }

  set(k: InfoKey, v: string) {
    this.store.patch({ info: { ...this.info(), [k]: v }, ...downstream() });
  }

  onInput(k: InfoKey, e: Event) {
    const el = e.target as HTMLInputElement;
    let v = el.value;
    if (k === 'cid') v = fmtCid(v);
    if (k === 'laser') v = fmtLaser(v);
    if (v !== el.value) el.value = v;
    this.set(k, v);
  }

  fillSample() {
    this.store.patch({ info: personInfo(this.store.person()), ...downstream() });
  }

  toReview() {
    if (Object.keys(infoErrors(this.info())).length) {
      this.store.patch({ showErr: true });
      setTimeout(() =>
        document.querySelector('.screen .has-err')?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
      );
      return;
    }
    this.store.patch({ reviewStep: 'view', agree: false });
    this.store.hop('review', 'ไปหน้าตรวจสอบข้อมูล');
  }
}
