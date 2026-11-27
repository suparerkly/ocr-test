import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { fullName, maskAcct, maskCid } from '../core/format';
import { ICON } from '../shared/svg';
import { Timers } from '../shared/timers';
import { AppBar, SafeHtmlPipe } from '../shared/ui';

@Component({
  selector: 'scr-done',
  host: { class: 'dc' },
  imports: [AppBar, SafeHtmlPipe],
  template: `<app-bar heading="ยืนยันตัวตนสำเร็จ" sub="ขั้นตอนสุดท้าย" />
    <div class="pad">
      <div class="big">
        <div class="ic ok" [innerHTML]="icon.ok | safeHtml"></div>
        <h3>ตรวจสอบตัวตนของคุณเรียบร้อยแล้ว</h3>
        <p class="fine">เลขอ้างอิง {{ st().kyc?.ref }}</p>
      </div>
      <dl class="kv boxed">
        <dt>ชื่อ-นามสกุล</dt><dd>{{ name() }}</dd>
        <dt>เลขประจำตัวประชาชน</dt><dd>{{ cid() }}</dd>
        <dt>วิธีใส่ข้อมูลบัตร</dt><dd>{{ st().path === 'ocr' ? 'ถ่ายรูปบัตร (OCR)' : 'กรอกเอง + ถ่ายรูปบัตร' }}</dd>
        <dt>ตรวจสอบกับ DOPA</dt><dd>ผ่าน · {{ st().dopa?.ref }}</dd>
        <dt>ความตรงกันของใบหน้า</dt><dd>{{ st().kyc?.face_match }}%</dd>
        <dt>บัญชีธนาคาร</dt><dd>{{ bookText() }}</dd>
      </dl>
      <p class="fine" style="text-align:center">
        @if (store.partnerHost(); as host) {
          กำลังพาคุณกลับไปยัง <b>{{ host }}</b> ใน <b>{{ cd() }}</b> วินาที
        } @else {
          กำลังพาคุณไปยังขั้นตอนถัดไปใน <b>{{ cd() }}</b> วินาที
        }
      </p>
    </div>
    <div class="foot">
      <button class="btn" (click)="store.returnTo('success')">
        {{ store.partnerHost() ? 'กลับไปยัง ' + store.partnerHost() + ' ทันที' : 'ดำเนินการต่อ' }}
      </button>
    </div>`,
})
export class DoneScreen implements OnInit {
  store = inject(KycStore);
  private t = new Timers();
  icon = ICON;
  st = this.store.s;
  cd = signal(5);
  name = computed(() => fullName(this.st().info));
  cid = computed(() => maskCid(this.st().info.cid));
  bookText = computed(() => {
    const b = this.st().book;
    return b?.captured ? `${b.bank} ${maskAcct(b.acct)}` : 'ไม่ได้แนบ';
  });

  ngOnInit() {
    [4, 3, 2, 1, 0].forEach((n, i) =>
      this.t.later(() => {
        this.cd.set(n);
        if (n === 0) this.store.returnTo('success');
      }, (i + 1) * 1000),
    );
  }
}

/** หน้าผลลัพธ์หลังจบ flow (สำเร็จ / ยกเลิก / ไม่สำเร็จ) */
@Component({
  selector: 'scr-back',
  host: { class: 'dc' },
  imports: [SafeHtmlPipe],
  template: `<section class="result">
    <div class="result-card">
      <div class="big">
        <div class="ic" [class.ok]="ok()" [class.bad]="!ok()" [innerHTML]="(ok() ? icon.ok : icon.bad) | safeHtml"></div>
        <h1>{{ copy().title }}</h1>
        <p class="lead">{{ copy().desc }}</p>
      </div>
      @if (ok()) {
        <dl class="kv boxed">
          <dt>ชื่อ-นามสกุล</dt><dd>{{ name() }}</dd>
          <dt>เลขประจำตัวประชาชน</dt><dd>{{ p()?.id_card?.id_number }}</dd>
          <dt>เลขอ้างอิง eKYC</dt><dd>{{ p()?.face?.ref }}</dd>
          <dt>บัญชีธนาคาร</dt><dd>{{ p()?.bankbook?.captured ? $any(p()!.bankbook).account_no : 'ไม่ได้แนบ' }}</dd>
        </dl>
        <div class="note ok"><b>ขั้นตอนถัดไป</b><span>ธนาคารจะส่ง SMS แจ้งผลการเปิดบัญชีภายใน 1 วันทำการ</span></div>
      }
      <div class="result-act">
        @if (back(); as url) {
          @if (!ok()) {
            <button class="btn ghost" (click)="store.startKyc()">ลองยืนยันตัวตนอีกครั้ง</button>
          }
          <a class="btn" [href]="url">กลับไปยัง {{ store.partnerHost() }}</a>
        } @else if (ok()) {
          <button class="btn ghost" (click)="store.resetAll()">กลับหน้าแรก</button>
        } @else {
          <button class="btn ghost" (click)="store.resetAll()">กลับหน้าแรก</button>
          <button class="btn" (click)="store.startKyc()">เริ่มยืนยันตัวตนใหม่</button>
        }
      </div>
    </div>
  </section>`,
})
export class BackScreen {
  store = inject(KycStore);
  icon = ICON;
  st = this.store.s;
  p = computed(() => this.st().payload);
  ok = computed(() => this.st().last === 'success');
  name = computed(() => fullName(this.st().info));
  /** ลิงก์กลับระบบต้นทาง (พร้อม status) ถ้ามี */
  back = computed(() => {
    const last = this.st().last;
    return last ? this.store.redirectUrl(last) : null;
  });
  copy = computed(() => {
    switch (this.st().last) {
      case 'success':
        return { title: 'ยืนยันตัวตนสำเร็จ', desc: 'ขอบคุณที่ยืนยันตัวตนกับเรา ข้อมูลของคุณถูกส่งไปยังระบบเปิดบัญชีเรียบร้อยแล้ว' };
      case 'cancelled':
        return { title: 'ยกเลิกการยืนยันตัวตนแล้ว', desc: 'ข้อมูลที่กรอกไว้ไม่ถูกบันทึก คุณสามารถเริ่มใหม่ได้ทุกเมื่อ' };
      default:
        return { title: 'ยืนยันตัวตนไม่สำเร็จ', desc: 'ไม่สามารถยืนยันตัวตนได้ในครั้งนี้ ลองใหม่อีกครั้ง หรือติดต่อสาขาใกล้บ้าน' };
    }
  });
}
