import { Component, OnInit, inject, signal } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { MockApiService, cardDiff } from '../core/mock-api.service';
import { CHECKS } from '../core/mock-data';
import { CardDiff } from '../core/models';
import { ICON } from '../shared/svg';
import { Timers } from '../shared/timers';
import { AppBar, Art, CamFrame, Checklist, SafeHtmlPipe, Upload } from '../shared/ui';

@Component({
  selector: 'scr-card',
  host: { class: 'dc' },
  imports: [AppBar, CamFrame, Checklist, Upload, Art, SafeHtmlPipe],
  template: `<app-bar heading="ถ่ายรูปบัตรประชาชน" [sub]="store.subStep('card') + ' · เทียบกับข้อมูลที่กรอก'" />
    @switch (store.s().cardStep) {
      @case ('guide') {
        <div class="pad">
          <app-cam><div class="ghostcard" [innerHTML]="icon.card | safeHtml"></div></app-cam>
          <h3>ถ่ายรูปบัตรใบที่ใช้กรอกข้อมูล</h3>
          <p class="fine">ระบบจะเทียบชื่อ นามสกุล และเลขบัตรบนภาพกับข้อมูลที่คุณกรอก และใช้รูปบนบัตรเทียบใบหน้าในขั้นถัดไป</p>
          <ul class="tips">
            <li>วางบัตรบนพื้นเรียบสีเข้ม</li>
            <li>ให้เห็นมุมบัตรครบทั้ง 4 มุม ไม่มีนิ้วบังข้อมูล</li>
          </ul>
          <div class="stackbtn">
            <app-upload label="ถ่ายรูป / อัปโหลดบัตร" (picked)="upload($event)" />
            <button class="btn ghost" (click)="sample()">ใช้บัตรตัวอย่าง</button>
          </div>
        </div>
      }
      @case ('scan') {
        <div class="pad">
          <app-cam [scan]="true"><app-art kind="card" /></app-cam>
          <h3>กำลังตรวจภาพบัตร…</h3>
          <app-checklist [items]="checks" [failAt]="failAt()" (done)="ok()" (failed)="fail()" />
        </div>
      }
      @case ('mismatch') {
        <div class="pad">
          <div class="big" style="padding-top:8px">
            <div class="ic bad" [innerHTML]="icon.bad | safeHtml"></div>
            <h3>ข้อมูลบนบัตรไม่ตรงกับที่กรอก</h3>
          </div>
          <div class="diff">
            @for (d of diff(); track d.label) {
              <div>
                <b>{{ d.label }}</b>
                <span><small>ที่กรอก</small>{{ d.mine || '–' }}</span>
                <span><small>บนบัตร</small>{{ d.card }}</span>
              </div>
            }
          </div>
          <button class="btn wide" (click)="store.editInfo()">แก้ไขข้อมูลที่กรอก</button>
          <button class="btn ghost wide" (click)="store.patch({ cardStep: 'guide' })">ถ่ายบัตรใหม่</button>
        </div>
      }
      @default {
        <div class="pad">
          <div class="big">
            <div class="ic bad" [innerHTML]="icon.bad | safeHtml"></div>
            <h3>ภาพบัตรไม่ชัด</h3>
            <p class="fine">มีแสงสะท้อนบริเวณข้อมูลบนบัตร ลองถ่ายใหม่อีกครั้ง</p>
          </div>
          <button class="btn wide" (click)="store.patch({ cardStep: 'guide' })">ถ่ายบัตรใหม่</button>
          <button class="btn ghost wide" (click)="store.returnTo('failed')">ยกเลิกและกลับระบบต้นทาง</button>
        </div>
      }
    }`,
})
export class CardScreen implements OnInit {
  store = inject(KycStore);
  private api = inject(MockApiService);
  private t = new Timers();
  icon = ICON;
  checks = CHECKS.card;
  failAt = signal<number | null>(null);
  diff = signal<CardDiff[]>([]);

  ngOnInit() {
    if (this.store.s().cardStep === 'scan') this.scan();
    const st = this.store.s();
    if (st.cardStep === 'mismatch') this.diff.set(cardDiff(st.info, this.store.person()));
  }

  upload(src: string) {
    this.store.images.update((i) => ({ ...i, card: src }));
    this.store.patch({ cardSample: false });
    this.store.log('event', 'อัปโหลดภาพบัตร');
    this.scan();
  }

  sample() {
    this.store.images.update((i) => ({ ...i, card: null }));
    this.store.patch({ cardSample: true });
    this.store.log('event', 'ใช้ภาพบัตรตัวอย่าง');
    this.scan();
  }

  private async scan() {
    this.failAt.set(null);
    this.store.patch({ cardStep: 'scan' });
    const st = this.store.s();
    const r = await this.api.inspectCardPhoto(st.info, this.store.person(), st.scenario, st.cardSample);
    this.diff.set(r.diff);
    if (this.t.alive) this.failAt.set(r.failAt);
  }

  ok() {
    if (this.diff().length) {
      this.store.log('event', 'ข้อมูลบนบัตรไม่ตรงกับที่กรอก');
      this.store.patch({ cardStep: 'mismatch' });
      return;
    }
    this.store.patch({ cardOk: true, faceStep: 'consent' });
    this.store.log('event', 'ข้อมูลบนบัตรตรงกับที่กรอก');
    this.store.hop('face', 'ไปหน้าสแกนใบหน้า');
  }

  fail() {
    this.store.log('event', 'ภาพบัตรไม่ชัด');
    this.store.patch({ cardStep: 'error' });
  }
}
