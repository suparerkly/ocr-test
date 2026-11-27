import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { KycStore } from './core/kyc-store.service';
import { Route } from './core/models';
import { LandingScreen } from './screens/landing.screen';
import { MethodScreen } from './screens/method.screen';
import { OcrScreen } from './screens/ocr.screen';
import { InfoScreen } from './screens/info.screen';
import { ReviewScreen } from './screens/review.screen';
import { CardScreen } from './screens/card.screen';
import { FaceScreen } from './screens/face.screen';
import { BankScreen } from './screens/bank.screen';
import { BackScreen, DoneScreen } from './screens/result.screens';

/** อนุญาตเข้าหน้าได้เฉพาะเมื่อทำขั้นก่อนหน้าครบแล้ว */
const step =
  (r: Route): CanActivateFn =>
  () => {
    const store = inject(KycStore);
    return store.reach(r) || inject(Router).parseUrl(store.fallbackUrl());
  };

const T = 'ยืนยันตัวตนออนไลน์';

export const routes: Routes = [
  { path: '', component: LandingScreen, title: T },
  {
    path: 'verify',
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'method' },
      { path: 'method', component: MethodScreen, canActivate: [step('method')], title: `เลือกวิธี · ${T}` },
      { path: 'ocr', component: OcrScreen, canActivate: [step('ocr')], title: `ถ่ายรูปบัตร · ${T}` },
      { path: 'info', component: InfoScreen, canActivate: [step('info')], title: `ข้อมูลบัตร · ${T}` },
      { path: 'review', component: ReviewScreen, canActivate: [step('review')], title: `ยืนยันข้อมูล · ${T}` },
      { path: 'card', component: CardScreen, canActivate: [step('card')], title: `ถ่ายรูปบัตร · ${T}` },
      { path: 'face', component: FaceScreen, canActivate: [step('face')], title: `สแกนใบหน้า · ${T}` },
      { path: 'bank', component: BankScreen, canActivate: [step('bank')], title: `บัญชีธนาคาร · ${T}` },
      { path: 'done', component: DoneScreen, canActivate: [step('done')], title: `สำเร็จ · ${T}` },
    ],
  },
  { path: 'result', component: BackScreen, canActivate: [step('back')], title: `ผลการยืนยัน · ${T}` },
  { path: '**', redirectTo: '' },
];
