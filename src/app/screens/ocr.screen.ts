import { Component, OnInit, inject, signal } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { MockApiService, OcrResponse } from '../core/mock-api.service';
import { CHECKS } from '../core/mock-data';
import { ICON } from '../shared/svg';
import { Timers } from '../shared/timers';
import { AppBar, Art, CamFrame, Checklist, SafeHtmlPipe, Upload } from '../shared/ui';

@Component({
  selector: 'scr-ocr',
  host: { class: 'dc' },
  imports: [AppBar, CamFrame, Checklist, Upload, Art, SafeHtmlPipe],
  template: `<app-bar heading="ถ่ายรูปบัตรประชาชน" [sub]="store.subStep('ocr') + ' · OCR'" />
    @switch (store.s().ocrStep) {
      @case ('guide') {
        <div class="pad">
          <app-cam><div class="ghostcard" [innerHTML]="icon.card | safeHtml"></div></app-cam>
          <h3>วางบัตรด้านหน้าให้อยู่ในกรอบ</h3>
          <ul class="tips">
            <li>ใช้บัตรตัวจริง ไม่ใช่สำเนาหรือภาพบนจอ</li>
            <li>ถ่ายในที่มีแสงพอ หลีกเลี่ยงแสงสะท้อน</li>
            <li>ให้เห็นมุมบัตรครบทั้ง 4 มุม</li>
          </ul>
          <div class="stackbtn">
            <app-upload label="ถ่ายรูป / อัปโหลดบัตร" (picked)="upload($event)" />
            <button class="btn ghost" (click)="sample()">ใช้บัตรตัวอย่าง</button>
          </div>
          <button class="linkbtn" (click)="store.switchManual()">อ่านบัตรไม่ได้? กรอกข้อมูลเองแทน</button>
          <p class="fine">ต้นแบบนี้ไม่ได้อ่านตัวอักษรจากภาพจริง ผล OCR เป็นข้อมูลจำลองเสมอ</p>
        </div>
      }
      @case ('scan') {
        <div class="pad">
          <app-cam [scan]="true"><app-art kind="card" /></app-cam>
          <h3>กำลังอ่านข้อมูลจากบัตร…</h3>
          <app-checklist [items]="checks" [failAt]="failAt()" (done)="ok()" (failed)="fail()" />
        </div>
      }
      @default {
        <div class="pad">
          <div class="big">
            <div class="ic bad" [innerHTML]="icon.bad | safeHtml"></div>
            <h3>อ่านข้อมูลบนบัตรไม่ชัด</h3>
            <p class="fine">ภาพมีแสงสะท้อนบริเวณเลขบัตร ลองเอียงบัตรเล็กน้อยหรือย้ายไปที่แสงนุ่มกว่า</p>
          </div>
          <button class="btn wide" (click)="store.patch({ ocrStep: 'guide' })">ถ่ายบัตรใหม่</button>
          <button class="btn ghost wide" (click)="store.switchManual()">กรอกข้อมูลเองแทน</button>
        </div>
      }
    }`,
})
export class OcrScreen implements OnInit {
  store = inject(KycStore);
  private api = inject(MockApiService);
  private t = new Timers();
  icon = ICON;
  checks = CHECKS.ocr;
  failAt = signal<number | null>(null);
  private res: OcrResponse | null = null;

  ngOnInit() {
    if (this.store.s().ocrStep === 'scan') this.scan();
  }

  upload(src: string) {
    this.store.images.update((i) => ({ ...i, card: src }));
    this.store.log('event', 'อัปโหลดภาพบัตร');
    this.scan();
  }

  sample() {
    this.store.images.update((i) => ({ ...i, card: null }));
    this.store.log('event', 'ใช้ภาพบัตรตัวอย่าง');
    this.scan();
  }

  private async scan() {
    this.failAt.set(null);
    this.store.patch({ ocrStep: 'scan' });
    const st = this.store.s();
    this.res = await this.api.ocrIdCard(this.store.person(), st.scenario);
    if (this.t.alive) this.failAt.set(this.res.failAt);
  }

  ok() {
    const r = this.res!;
    this.store.patch({ info: r.data!, ocrDone: true, showErr: false });
    this.store.log('event', `OCR สำเร็จ · ความมั่นใจเฉลี่ย ${r.average}%`);
    this.store.hop('info', 'ไปหน้าตรวจ/แก้ไขข้อมูลบัตร');
  }

  fail() {
    this.store.log('event', 'OCR ล้มเหลว · แสงสะท้อนบนเลขบัตร');
    this.store.patch({ ocrStep: 'error' });
  }
}
