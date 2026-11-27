import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KycStore } from '../core/kyc-store.service';
import { SCENARIOS } from '../core/mock-data';
import { Scenario } from '../core/models';

/** เครื่องมือนักพัฒนา (เปิดด้วย ?debug=1): เลือกผลจำลอง ดูบันทึกเหตุการณ์ และ callback */
@Component({
  selector: 'app-debug-panel',
  host: { class: 'dc' },
  imports: [RouterLink],
  template: `<button class="dbg-fab" (click)="open.set(!open())" [attr.aria-expanded]="open()">
      {{ open() ? 'ปิด' : 'Dev' }}
    </button>
    @if (open()) {
      <aside class="dbg" aria-label="เครื่องมือนักพัฒนา">
        <h2>ผลจำลองของ mock API</h2>
        <div class="seg">
          @for (sc of scenarios; track sc.value) {
            <label>
              <input type="radio" name="sc" [checked]="store.s().scenario === sc.value" (change)="set(sc.value)" />
              {{ sc.label }}
            </label>
          }
        </div>
        <p class="fine">บุคคลจำลอง: <b>{{ person() }}</b> · URL บริการ: <code>{{ store.serviceUrl() }}</code></p>
        <h2>บันทึกเหตุการณ์</h2>
        <ol class="log">
          @for (x of logRev(); track $index) {
            <li>
              <time>{{ x.t }}</time><span [class]="'k ' + x.kind">{{ x.kind }}</span>
              <span style="grid-column:1/-1">{{ x.text }}</span>
              @if (x.url) {
                <code>{{ x.url }}</code>
              }
            </li>
          } @empty {
            <li class="empty">ยังไม่มีเหตุการณ์</li>
          }
        </ol>
        <h2>Callback payload</h2>
        <pre class="pay">{{ payload() }}</pre>
        <div class="dbg-act">
          <button class="btn sm ghost" (click)="store.resetAll()">ล้างข้อมูลทั้งหมด</button>
          <a class="btn sm ghost" routerLink="/" [queryParams]="{ debug: 0 }">ปิดโหมดนักพัฒนา</a>
        </div>
      </aside>
    }`,
})
export class DebugPanel {
  store = inject(KycStore);
  scenarios = SCENARIOS;
  open = signal(false);
  logRev = computed(() => [...this.store.s().log].reverse());
  person = computed(() => {
    const p = this.store.person();
    return `${p.title} ${p.fname} ${p.lname}`;
  });
  payload = computed(() => {
    const p = this.store.s().payload;
    return p ? JSON.stringify(p, null, 2) : '// ยังไม่มีผล';
  });
  set(v: Scenario) {
    this.store.patch({ scenario: v });
  }
}
