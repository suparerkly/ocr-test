import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { KycStore } from '../core/kyc-store.service';
import { MockApiService } from '../core/mock-api.service';
import { CHECKS } from '../core/mock-data';
import { BookEdit } from '../core/models';
import { digits, fmtAcct, maskAcct } from '../core/format';
import { ICON, bookSvg, ghostBook } from '../shared/svg';
import { Timers } from '../shared/timers';
import { AppBar, Art, CamFrame, Checklist, SafeHtmlPipe, Upload } from '../shared/ui';

@Component({
  selector: 'scr-bank',
  host: { class: 'dc' },
  imports: [AppBar, CamFrame, Checklist, Upload, Art, SafeHtmlPipe],
  template: `<app-bar heading="สมุดบัญชีธนาคาร" [sub]="store.subStep('bank') + ' · ไม่บังคับ'" />
    @switch (store.s().bankStep) {
      @case ('ask') {
        <div class="pad">
          <div class="big">
            <div class="ic q" [innerHTML]="icon.book | safeHtml"></div>
            <h3>ต้องการถ่ายหน้าสมุดบัญชีธนาคารหรือไม่</h3>
            <p class="fine">ใช้ผูกบัญชีสำหรับรับเงิน ชื่อบัญชีต้องตรงกับชื่อบนบัตรประชาชน ข้ามได้และแนบภายหลังได้</p>
          </div>
          <div class="illus" [innerHTML]="sampleBook() | safeHtml"></div>
        </div>
        <div class="foot">
          <button class="btn wide" (click)="yes()">ถ่ายหน้าสมุดบัญชี</button>
          <button class="btn ghost wide" (click)="finish(false)">ไม่ถ่าย ข้ามขั้นตอนนี้</button>
        </div>
      }
      @case ('guide') {
        <div class="pad">
          <app-cam [tall]="true"><div class="ghostcard" [innerHTML]="ghost | safeHtml"></div></app-cam>
          <h3>ถ่ายหน้าแรกของสมุดบัญชี</h3>
          <ul class="tips">
            <li>หน้าที่มีชื่อบัญชีและเลขที่บัญชี</li>
            <li>เปิดสมุดให้แบนราบ ไม่มีเงาบังตัวเลข</li>
          </ul>
          <div class="stackbtn">
            <app-upload label="ถ่ายรูป / อัปโหลดหน้าสมุด" (picked)="upload($event)" />
            <button class="btn ghost" (click)="sample()">ใช้สมุดบัญชีตัวอย่าง</button>
          </div>
          <button class="linkbtn" (click)="finish(false)">ข้ามขั้นตอนนี้</button>
        </div>
      }
      @case ('scan') {
        <div class="pad">
          <app-cam [tall]="true" [scan]="true"><app-art kind="book" /></app-cam>
          <h3>กำลังอ่านหน้าสมุดบัญชี…</h3>
          <app-checklist [items]="checks" [failAt]="failAt()" (done)="ok()" (failed)="fail()" />
        </div>
      }
      @case ('review') {
        @let b = book()!;
        <div class="pad">
          <div class="thumb">
            <div class="mini"><app-art kind="book" /></div>
            <div><b>อ่านข้อมูลบัญชีแล้ว</b><p class="fine">ตรวจเลขที่บัญชีให้ถูกต้อง</p></div>
          </div>
          <dl class="kv">
            <dt>ธนาคาร</dt><dd>{{ b.bank }}</dd>
            <dt>สาขา</dt><dd>{{ b.branch }}</dd>
            <dt>ประเภท</dt><dd>{{ b.type }}</dd>
            <dt>ชื่อบัญชี</dt>
            <dd>
              {{ b.name }}
              <span class="tag" [class.b]="!b.name_match">{{ b.name_match ? 'ตรงกับบัตร' : 'ไม่ตรงกับบัตร' }}</span>
            </dd>
          </dl>
          <div class="field" [class.has-err]="!acctOk()">
            <label for="b-acct">เลขที่บัญชี <span class="req">*</span></label>
            <input id="b-acct" inputmode="numeric" maxlength="13" [value]="b.acct" (input)="onAcct($event)" />
            <small class="ferr">{{ acctOk() ? '' : 'เลขที่บัญชี 10 หลัก' }}</small>
          </div>
          @if (!b.name_match) {
            <div class="note bad"><b>ชื่อบัญชีต้องตรงกับชื่อบนบัตร</b><span>ใช้สมุดบัญชีของตัวเองเท่านั้น</span></div>
          }
        </div>
        <div class="foot">
          <button class="btn wide" [disabled]="!(b.name_match && acctOk())" (click)="finish(true)">ยืนยันบัญชีนี้</button>
          <button class="btn ghost wide" (click)="store.patch({ bankStep: 'guide' })">ถ่ายใหม่</button>
        </div>
      }
      @default {
        <div class="pad">
          <div class="big">
            <div class="ic bad" [innerHTML]="icon.bad | safeHtml"></div>
            <h3>อ่านหน้าสมุดบัญชีไม่ได้</h3>
            <p class="fine">ภาพเบลอหรือมีเงาบังเลขที่บัญชี ลองถ่ายใหม่ หรือข้ามแล้วแนบภายหลัง</p>
          </div>
          <button class="btn wide" (click)="store.patch({ bankStep: 'guide' })">ถ่ายใหม่</button>
          <button class="btn ghost wide" (click)="finish(false)">ข้ามขั้นตอนนี้</button>
        </div>
      }
    }`,
})
export class BankScreen implements OnInit {
  store = inject(KycStore);
  private api = inject(MockApiService);
  private t = new Timers();
  icon = ICON;
  ghost = ghostBook;
  checks = CHECKS.book;
  failAt = signal<number | null>(null);
  book = computed(() => this.store.s().bookEdit);
  acctOk = computed(() => digits(this.book()?.acct).length === 10);
  sampleBook = computed(() => bookSvg(this.store.person()));

  ngOnInit() {
    if (this.store.s().bankStep === 'scan') this.scan();
  }

  yes() {
    this.store.log('event', 'ผู้ใช้เลือกถ่ายสมุดบัญชี');
    this.store.patch({ bankStep: 'guide' });
  }

  upload(src: string) {
    this.store.images.update((i) => ({ ...i, book: src }));
    this.store.log('event', 'อัปโหลดภาพหน้าสมุดบัญชี');
    this.scan();
  }

  sample() {
    this.store.images.update((i) => ({ ...i, book: null }));
    this.store.log('event', 'ใช้สมุดบัญชีตัวอย่าง');
    this.scan();
  }

  private bookRes: BookEdit | undefined;

  private async scan() {
    this.failAt.set(null);
    this.store.patch({ bankStep: 'scan' });
    const st = this.store.s();
    const r = await this.api.ocrBankbook(st.info, this.store.person(), st.scenario, !this.store.images().book);
    this.bookRes = r.book;
    if (this.t.alive) this.failAt.set(r.failAt);
  }

  ok() {
    const b = this.bookRes!;
    this.store.patch({ bookEdit: b, bankStep: 'review' });
    this.store.log('event', `อ่านสมุดบัญชีสำเร็จ · ชื่อบัญชี${b.name_match ? 'ตรง' : 'ไม่ตรง'}กับบัตร`);
  }

  fail() {
    this.store.log('event', 'อ่านหน้าสมุดบัญชีไม่ได้');
    this.store.patch({ bankStep: 'error' });
  }

  onAcct(e: Event) {
    const el = e.target as HTMLInputElement;
    const v = fmtAcct(el.value);
    el.value = v;
    this.store.patch({ bookEdit: { ...this.book()!, acct: v } });
  }

  finish(captured: boolean) {
    if (captured) {
      const b = this.book()!;
      this.store.patch({
        book: { captured: true, bank: b.bank, branch: b.branch, type: b.type, acct: b.acct, name_match: true },
      });
      this.store.log('event', 'แนบสมุดบัญชี ' + maskAcct(b.acct));
    } else {
      this.store.patch({ book: { captured: false } });
      this.store.log('event', 'ผู้ใช้เลือกไม่ถ่ายสมุดบัญชี');
    }
    this.store.hop('done', 'ไปหน้ายืนยันตัวตนสำเร็จ');
  }
}
