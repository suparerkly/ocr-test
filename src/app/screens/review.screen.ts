import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { KycStore } from '../core/kyc-store.service';
import { MockApiService } from '../core/mock-api.service';
import { CHECKS } from '../core/mock-data';
import { DopaResult } from '../core/models';
import { fullName, thDate } from '../core/format';
import { ICON } from '../shared/svg';
import { Timers } from '../shared/timers';
import { AppBar, Checklist, SafeHtmlPipe } from '../shared/ui';

@Component({
  selector: 'scr-review',
  host: { class: 'dc' },
  imports: [AppBar, Checklist, SafeHtmlPipe, NgTemplateOutlet],
  template: `<app-bar heading="ตรวจสอบข้อมูล" [sub]="store.subStep('review') + ' · ยืนยันข้อมูลบัตร'" />
    @switch (store.s().reviewStep) {
      @case ('check') {
        <div class="pad">
          <ng-container *ngTemplateOutlet="sum" />
          <h3>กำลังตรวจสอบกับ DOPA…</h3>
          <app-checklist [items]="checks" [gap]="650" [failAt]="failAt()" (done)="ok()" (failed)="fail()" />
        </div>
      }
      @case ('fail') {
        <div class="pad">
          <div class="big">
            <div class="ic bad" [innerHTML]="icon.bad | safeHtml"></div>
            <h3>ข้อมูลไม่ตรงกับ DOPA</h3>
            <p class="fine">เลขหลังบัตรไม่ตรงกับเลขประจำตัวประชาชน หรือบัตรใบนี้ถูกยกเลิกแล้ว ตรวจสอบข้อมูลอีกครั้ง</p>
          </div>
        </div>
        <div class="foot">
          <button class="btn ghost" (click)="store.returnTo('failed')">ยกเลิกการยืนยัน</button>
          <button class="btn" (click)="store.editInfo()">แก้ไขข้อมูล</button>
        </div>
      }
      @default {
        <div class="pad">
          <h3>ข้อมูลถูกต้องหรือไม่</h3>
          <p class="fine">ตรวจให้ตรงกับบัตรตัวจริง หลังยืนยัน ระบบจะตรวจกับกรมการปกครอง (DOPA)</p>
          <ng-container *ngTemplateOutlet="sum" />
          <label class="consent">
            <input type="checkbox" [checked]="store.s().agree" (change)="store.patch({ agree: $any($event.target).checked })" />
            <span>ข้าพเจ้ายืนยันว่าข้อมูลข้างต้นถูกต้องตรงตามบัตรประจำตัวประชาชนของข้าพเจ้า</span>
          </label>
        </div>
        <div class="foot">
          <p class="fine foot-note">
            ถัดไป: {{ store.s().path === 'ocr' ? 'สแกนใบหน้า' : 'ถ่ายรูปบัตรประชาชน แล้วสแกนใบหน้า' }}
          </p>
          <button class="btn ghost" (click)="store.editInfo()">แก้ไขข้อมูล</button>
          <button class="btn" [disabled]="!store.s().agree" (click)="confirm()">ยืนยันข้อมูล</button>
        </div>
      }
    }

    <ng-template #sum>
      <div class="idsum">
        <div class="hd">
          <b>ข้อมูลบัตรประชาชน</b>
          <span class="tag" [class.w]="store.s().path !== 'ocr'">{{ store.s().path === 'ocr' ? 'จาก OCR' : 'กรอกเอง' }}</span>
        </div>
        <dl class="kv">
          <dt>ชื่อ-นามสกุล</dt><dd>{{ name() }}</dd>
          <dt>เลขประจำตัว</dt><dd>{{ info().cid }}</dd>
          <dt>วันเกิด</dt><dd>{{ thDate(info().dob) }}</dd>
          <dt>วันออกบัตร</dt><dd>{{ thDate(info().issue) }}</dd>
          <dt>วันหมดอายุ</dt><dd>{{ thDate(info().expiry) }}</dd>
          <dt>เลขหลังบัตร</dt><dd>{{ info().laser }}</dd>
        </dl>
      </div>
    </ng-template>`,
})
export class ReviewScreen implements OnInit {
  store = inject(KycStore);
  private api = inject(MockApiService);
  private t = new Timers();
  icon = ICON;
  checks = CHECKS.dopa;
  thDate = thDate;
  info = computed(() => this.store.s().info);
  name = computed(() => fullName(this.info()));
  failAt = signal<number | null>(null);
  private result: DopaResult | null = null;

  ngOnInit() {
    if (this.store.s().reviewStep === 'check') this.check();
  }

  confirm() {
    this.store.log('event', 'ผู้ใช้ยืนยันข้อมูลบัตร');
    this.check();
  }

  private async check() {
    this.failAt.set(null);
    this.store.patch({ reviewStep: 'check' });
    const r = await this.api.verifyDopa(this.info(), this.store.s().scenario);
    this.result = r.result;
    if (this.t.alive) this.failAt.set(r.failAt);
  }

  ok() {
    this.store.patch({ dopa: this.result });
    this.store.log('check', 'DOPA ตอบกลับ: ข้อมูลถูกต้อง บัตรใช้งานได้');
    if (this.store.s().path === 'ocr') {
      this.store.patch({ faceStep: 'consent' });
      this.store.hop('face', 'ไปหน้าสแกนใบหน้า');
    } else {
      this.store.patch({ cardStep: 'guide' });
      this.store.hop('card', 'ไปหน้าถ่ายรูปบัตรประชาชน');
    }
  }

  fail() {
    this.store.patch({ dopa: this.result, reviewStep: 'fail' });
    this.store.log('check', 'DOPA ตอบกลับ: เลขหลังบัตรไม่ตรง');
  }
}
