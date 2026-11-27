import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { fullName, maskAcct } from '../core/format';
import { ICON } from '../shared/svg';
import { Timers } from '../shared/timers';
import { AppBar, SafeHtmlPipe } from '../shared/ui';

@Component({
  selector: 'scr-done',
  host: { class: 'dc' },
  imports: [AppBar, SafeHtmlPipe],
  template: `<app-bar heading="ยืนยันตัวตนสำเร็จ" sub="เสร็จสิ้น" act="return-now" />
    <div class="pad">
      <div class="big">
        <div class="ic ok" [innerHTML]="icon.ok | safeHtml"></div>
        <h3>ยืนยันตัวตนสำเร็จ</h3>
        <p class="fine">อ้างอิง {{ st().kyc?.ref }}</p>
      </div>
      <dl class="kv">
        <dt>ชื่อ</dt><dd>{{ name() }}</dd>
        <dt>วิธีใส่ข้อมูลบัตร</dt><dd>{{ st().path === 'ocr' ? 'ถ่ายบัตร (OCR)' : 'กรอกเอง + ถ่ายรูปบัตร' }}</dd>
        <dt>ตรวจกับ DOPA</dt><dd>ผ่าน · {{ st().dopa?.ref }}</dd>
        <dt>Face match</dt><dd>{{ st().kyc?.face_match }}%</dd>
        <dt>สมุดบัญชี</dt><dd>{{ bookText() }}</dd>
      </dl>
      <p style="text-align:center">กำลังพากลับไปยังระบบต้นทางใน <b>{{ cd() }}</b> วินาที</p>
    </div>
    <div class="foot"><button class="btn wide" (click)="store.returnTo('success')">กลับระบบต้นทางทันที</button></div>`,
})
export class DoneScreen implements OnInit {
  store = inject(KycStore);
  private t = new Timers();
  icon = ICON;
  st = this.store.s;
  cd = signal(5);
  name = computed(() => fullName(this.st().info));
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

@Component({
  selector: 'scr-back',
  host: { class: 'dc' },
  imports: [AppBar, SafeHtmlPipe],
  template: `<app-bar heading="ระบบต้นทาง" sub="หน้าที่รับ redirect กลับ (return_url)" act="none" />
    <div class="pad">
      <div class="big">
        <div class="ic" [class.ok]="ok()" [class.bad]="!ok()" [innerHTML]="(ok() ? icon.ok : icon.bad) | safeHtml"></div>
        <h3>{{ titles[st().last ?? 'failed'] }}</h3>
        <p class="fine">status={{ st().last }} · ตรวจ state ตรงกันแล้ว และดึงผลจาก server</p>
      </div>
      @if (ok() && p(); as P) {
        <dl class="kv">
          <dt>ชื่อ</dt><dd>{{ name() }}</dd>
          <dt>เลขบัตร</dt><dd>{{ P.id_card?.id_number }}</dd>
          <dt>วิธีใส่ข้อมูล</dt><dd>{{ st().path === 'ocr' ? 'OCR' : 'กรอกเอง' }}</dd>
          <dt>DOPA</dt><dd>{{ P.dopa?.ref }}</dd>
          <dt>eKYC</dt><dd>{{ P.face?.ref }}</dd>
          <dt>สมุดบัญชี</dt><dd>{{ P.bankbook?.captured ? $any(P.bankbook).account_no : 'ไม่ได้แนบ' }}</dd>
        </dl>
      }
    </div>
    <div class="foot">
      <button class="btn wide" (click)="store.startKyc()">{{ ok() ? 'ทดสอบใหม่อีกครั้ง' : 'เริ่มยืนยันตัวตนใหม่' }}</button>
    </div>`,
})
export class BackScreen {
  store = inject(KycStore);
  icon = ICON;
  st = this.store.s;
  p = computed(() => this.st().payload);
  ok = computed(() => this.st().last === 'success');
  name = computed(() => fullName(this.st().info));
  titles = {
    success: 'ได้รับผลการยืนยันตัวตนแล้ว',
    cancelled: 'ผู้ใช้ยกเลิกการยืนยันตัวตน',
    failed: 'ยืนยันตัวตนไม่สำเร็จ',
  };
}
