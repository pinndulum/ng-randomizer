import { CdkCopyToClipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, DatePipe, JsonPipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, combineLatest, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ndx_sig_of } from '../../../interfaces/index-signature-of-t.interface';
import { AlertService } from '../../../services/alert.service';
import { MockService } from '../../../services/mock.service';

interface HistoryItem {
  Id: string;
  TimeStamp: Date;
  User: {
    Id: number;
    Name: string;
    Email: string;
  };
  Data: {
    Id: string;
    ChangeType: 'Insert' | 'Update' | 'Delete';
    RecordId: number;
    TableName: 'Claimant' | 'Processor' | 'Advisor' | 'Supervisor' | 'Client' | 'Vendor';
    FieldName: 'Id' | 'Name' | 'Address' | 'City' | 'State' | 'Zip';
    PrevValue?: ndx_sig_of<unknown>;
    CurrValue?: ndx_sig_of<unknown>;
  }[];
}

type HistoryDataItem = HistoryItem['Data'][number];

interface SamplePlace {
  city: string;
  state: string;
  zip: string;
  phone: string;
}

interface GeneratedSnapshot {
  Id: number;
  version: string;
  Name: string;
  Company: string;
  Address: string;
  Email: string;
  HasApproval: boolean;
  CreatedOn: Date;
  CreatedBy: string;
  ModifiedOn: Date;
  ModifiedBy: string;
  Place: SamplePlace;
}

const SAMPLE_FIRST_NAMES = [
  'Amara', 'Jordan', 'Priya', 'Luis', 'Elena', 'Noah', 'Mei', 'Andre', 'Sofia', 'Caleb', 'Hannah', 'Omar'
];

const SAMPLE_LAST_NAMES = [
  'Okonkwo', 'Alvarez', 'Nguyen', 'Patel', 'Brooks', 'Chen', 'Ibrahim', 'Rossi', 'Nakamura', 'Singh', 'Keller', 'Diaz'
];

const SAMPLE_COMPANIES = [
  'Northwind Benefits',
  'Harbor Line Claims',
  'Lumen Advisory Group',
  'Redwood Health Partners',
  'Cascade Vendor Services',
  'Brightpath Client Services',
  'Summit Processor Group',
  'Oak Street Advisors'
];

const SAMPLE_STREETS = [
  '1842 Maple Avenue',
  '90 Harbor Street',
  '415 Oak Court',
  '27 Cedar Lane',
  '800 Market Street',
  '16 Willow Drive',
  '2310 Birch Road',
  '55 Pine Street'
];

const SAMPLE_PLACES: SamplePlace[] = [
  { city: 'Austin', state: 'TX', zip: '78701', phone: '(512) 555-0148' },
  { city: 'Denver', state: 'CO', zip: '80202', phone: '(303) 555-0196' },
  { city: 'Portland', state: 'OR', zip: '97204', phone: '(503) 555-0172' },
  { city: 'Madison', state: 'WI', zip: '53703', phone: '(608) 555-0114' },
  { city: 'Raleigh', state: 'NC', zip: '27601', phone: '(919) 555-0160' },
  { city: 'Boise', state: 'ID', zip: '83702', phone: '(208) 555-0133' },
  { city: 'Tacoma', state: 'WA', zip: '98402', phone: '(253) 555-0188' },
  { city: 'Ann Arbor', state: 'MI', zip: '48104', phone: '(734) 555-0155' },
  { city: 'Savannah', state: 'GA', zip: '31401', phone: '(912) 555-0107' },
  { city: 'Providence', state: 'RI', zip: '02903', phone: '(401) 555-0129' }
];

@Component({
    selector: 'app-change-log-history',
    templateUrl: './change-log-history.component.html',
    styleUrls: ['./change-log-history.component.scss'],
    imports: [RouterLink, FormsModule, CdkCopyToClipboard, MatTooltip, AsyncPipe, JsonPipe, DatePipe]
})
export class ChangeLogHistoryComponent implements OnInit {
  private mock = inject(MockService);
  private alert = inject(AlertService);


  protected readonly change_history$: Observable<HistoryItem[]>;
  protected seed = '';
  protected replayEnabled = false;
  protected clockEnabled = true;
  protected clockValue = '2026-05-14T12:00';
  protected replayStatus = '';
  protected historyCount = 0;

  private readonly logs_sub: BehaviorSubject<HistoryItem[]> = new BehaviorSubject<HistoryItem[]>([]);
  private readonly page_sub: BehaviorSubject<number> = new BehaviorSubject(0);
  private lastSeed = '';
  private lastClock = '';
  private lastSnapshot = '';

  protected readonly pg = {
    perpg: 10,
    current: 0,
    pages: [0],
    pgcount: (count: number) => {
      const perpg = this.pg.perpg;
      return Math.floor(count / perpg) + (count % perpg > 0 ? 1 : 0);
    },
    prev: () => {
      this.pg.current--;
      this.page_sub.next(this.pg.current);
    },
    goto: (pg: number) => {
      this.pg.current = pg;
      this.page_sub.next(this.pg.current);
    },
    next: () => {
      this.pg.current++;
      this.page_sub.next(this.pg.current);
    }
  };

  constructor() {
    this.change_history$ = combineLatest([this.logs_sub, this.page_sub]).pipe(
      map(([logs, page]) => logs.slice(
        page * this.pg.perpg,
        (page + 1) * this.pg.perpg
      ))
    );
  }

  ngOnInit(): void {
    this.seed = this.createSeed();
    this.refreshContent();
  }

  protected readonly refreshContent = () => {
    const seed = this.replayEnabled ? this.seed.trim() : '';
    const clockValue = this.replayEnabled && this.clockEnabled ? this.clockValue.trim() : '';
    const previousSeed = this.lastSeed;
    const previousClock = this.lastClock;
    const previousSnapshot = this.lastSnapshot;
    let logs: HistoryItem[];

    try {
      logs = this.generateHistory(seed || undefined, clockValue || undefined);
    } catch (error) {
      this.replayStatus = error instanceof Error ? error.message : `${error}`;
      return;
    }

    const snapshot = JSON.stringify(logs);

    this.historyCount = logs.length;
    this.resetPagination(logs.length);
    this.replayStatus = this.describeReplay(seed, clockValue, previousSeed, previousClock, previousSnapshot, snapshot, logs.length);
    this.lastSeed = seed;
    this.lastClock = clockValue;
    this.lastSnapshot = snapshot;
    this.page_sub.next(this.pg.current);
    this.logs_sub.next(logs);
  };

  protected readonly generateSeed = () => {
    this.seed = `change-history:v1:${this.mock.random.string(6, 'lower')}-${this.mock.random.numeric(4)}`;
    this.replayEnabled = true;
    this.refreshContent();
  };

  protected readonly replayModeChanged = (enabled: boolean) => {
    this.replayEnabled = enabled;
    if (enabled && !this.seed.trim()) {
      this.seed = this.createSeed();
    }
    this.lastSeed = '';
    this.lastClock = '';
    this.lastSnapshot = '';
    this.replayStatus = enabled
      ? 'Replay enabled. Reload Content will reuse the visible seed so the synthetic dataset can be regenerated.'
      : 'Replay disabled. Reload Content will generate a fresh unseeded synthetic dataset.';
  };

  protected readonly clockModeChanged = (enabled: boolean) => {
    this.clockEnabled = enabled;
    if (enabled && !this.clockValue.trim()) {
      this.clockValue = '2026-05-14T12:00';
    }
    this.lastSeed = '';
    this.lastClock = '';
    this.lastSnapshot = '';
    this.replayStatus = enabled
      ? 'Fixed clock enabled. Reload Content will run date generation inside mock-randomizer withClock.'
      : 'Fixed clock disabled. Relative date expressions such as now and today use the real current clock.';
  };

  protected readonly changeSummary = (data: HistoryDataItem): string => {
    const previous = this.fieldText(data.PrevValue, data.FieldName);
    const current = this.fieldText(data.CurrValue, data.FieldName);

    if (previous && current) {
      return `from ${previous} to ${current}`;
    }

    return current || previous;
  };

  protected readonly change_type_icon = (type: 'Insert' | 'Update' | 'Delete') => {
    const icon = 'bi-clipboard';
    switch (type) {
      case 'Insert':
        return `${icon}-plus`;
      case 'Update':
        return `${icon}-check`;
      case 'Delete':
        return `${icon}-minus`;
    }
  };

  protected readonly showDetailDialog = (data: HistoryDataItem): void => {
    void this.alert.showDialog({
      title: `Change Log Details -> ${data.ChangeType}: ${data.TableName}.${data.FieldName}`,
      message: this.getDetailDialogMessage(data),
      opts: {
        buttons: [],
        maxWidth: 'calc(100vw - 2rem)',
        width: 'min(900px, calc(100vw - 2rem))'
      }
    }, false);
  };

  private generateHistory(seed?: string, clockValue?: string): HistoryItem[] {
    const generate = (): HistoryItem[] => this.mock.complex.list<HistoryItem>({
      Id: { $mock: 'guid' },
      TimeStamp: {
        $mock: 'date',
        min: 'now-10D',
        max: 'now'
      },
      User: {
        $vars: {
          first: { $mock: 'choose', choices: SAMPLE_FIRST_NAMES },
          last: { $mock: 'choose', choices: SAMPLE_LAST_NAMES }
        },
        Id: { $mock: 'number', min: 1400, max: 1900 },
        Name: { $mock: 'compose', format: '{first} {last}' },
        Email: {
          $mock: 'compose',
          format: '{first}.{last}@example.com',
          transform: ['lower', 'compact']
        }
      },
      Data: [{
        Id: { $mock: 'guid' },
        ChangeType: { $mock: 'choose', choices: ['Insert', 'Update', 'Delete'] },
        RecordId: { $mock: 'number', min: 48000, max: 49000 },
        TableName: { $mock: 'choose', choices: ['Claimant', 'Processor', 'Advisor', 'Supervisor', 'Client', 'Vendor'] },
        FieldName: { $mock: 'choose', choices: ['Id', 'Name', 'Address', 'City', 'State', 'Zip'] }
      }]
    }, {
      range: { min: 11, max: 75 },
      Data: { min: 1, max: 4 },
      ...(seed ? { seed } : {})
    }).map(entry => {
      for (const data of entry.Data || []) {
        const dataSeed = seed ? `${seed}:${entry.Id}:${data.Id}` : undefined;
        data.PrevValue = ['Delete', 'Update'].includes(data.ChangeType)
          ? this.sampleRecord(dataSeed ? `${dataSeed}:prev` : undefined)
          : undefined;
        data.CurrValue = ['Insert', 'Update'].includes(data.ChangeType)
          ? this.sampleRecord(dataSeed ? `${dataSeed}:curr` : undefined)
          : undefined;
      }
      return entry;
    });

    return clockValue ? this.mock.clock.withClock(clockValue, generate) : generate();
  }

  private resetPagination(count: number): void {
    this.pg.current = 0;
    this.pg.pages.splice(0);
    const pgcount = this.pg.pgcount(count);
    this.pg.pages.push(...Array(pgcount).keys());
  }

  private createSeed(): string {
    return `change-history:v1:${this.mock.random.string(6, 'lower')}-${this.mock.random.numeric(4)}`;
  }

  private sampleRecord(valueSeed?: string): ndx_sig_of<unknown> {
    const snapshot = this.mock.complex.object<GeneratedSnapshot>({
      $vars: {
        first: { $mock: 'choose', choices: SAMPLE_FIRST_NAMES },
        last: { $mock: 'choose', choices: SAMPLE_LAST_NAMES },
        editorFirst: { $mock: 'choose', choices: SAMPLE_FIRST_NAMES },
        editorLast: { $mock: 'choose', choices: SAMPLE_LAST_NAMES },
        modifierFirst: { $mock: 'choose', choices: SAMPLE_FIRST_NAMES },
        modifierLast: { $mock: 'choose', choices: SAMPLE_LAST_NAMES }
      },
      Id: { $mock: 'number', min: 24000, max: 25000 },
      version: { $mock: 'ver' },
      Name: { $mock: 'compose', format: '{first} {last}' },
      Company: { $mock: 'choose', choices: SAMPLE_COMPANIES },
      Address: { $mock: 'choose', choices: SAMPLE_STREETS },
      Email: {
        $mock: 'compose',
        format: '{first}.{last}@example.com',
        transform: ['lower', 'compact']
      },
      HasApproval: { $mock: 'boolean' },
      CreatedOn: { $mock: 'date', min: 'today-12M', max: 'today-1M' },
      CreatedBy: { $mock: 'compose', format: '{editorFirst} {editorLast}' },
      ModifiedOn: { $mock: 'date', min: 'today-7D', max: 'now' },
      ModifiedBy: { $mock: 'compose', format: '{modifierFirst} {modifierLast}' },
      Place: { $mock: 'choose', choices: SAMPLE_PLACES }
    }, valueSeed ? { seed: valueSeed } : undefined);

    return {
      Id: snapshot.Id,
      version: snapshot.version,
      Name: snapshot.Name,
      Company: snapshot.Company,
      Address: snapshot.Address,
      City: snapshot.Place.city,
      State: snapshot.Place.state,
      Zip: snapshot.Place.zip,
      Phone: snapshot.Place.phone,
      Email: snapshot.Email,
      HasApproval: snapshot.HasApproval,
      CreatedOn: snapshot.CreatedOn,
      CreatedBy: snapshot.CreatedBy,
      ModifiedOn: snapshot.ModifiedOn,
      ModifiedBy: snapshot.ModifiedBy
    };
  }

  private getDetailDialogMessage(data: HistoryDataItem): string {
    return [
      data.CurrValue ? this.getDetailTable('Current value', data, data.CurrValue) : '',
      data.PrevValue ? this.getDetailTable('Previous value', data, data.PrevValue) : ''
    ].filter(Boolean).join('');
  }

  private getDetailTable(title: string, data: HistoryDataItem, value: ndx_sig_of<unknown>): string {
    const rows = this.detailRows(data, value).map(([label, cell], index) => `
            <tr${index === 0 ? ' class="dialog-detail-changed"' : ''}>
              <th scope="row">${this.escapeHtml(label)}</th>
              <td>${this.escapeHtml(cell)}</td>
            </tr>`).join('');

    return `
      <section class="dialog-detail-section">
        <h2 class="dialog-detail-heading">${this.escapeHtml(title)}</h2>
        <table class="dialog-detail-table">
          <tbody>
            ${rows}
          </tbody>
        </table>
      </section>`;
  }

  private detailRows(data: HistoryDataItem, value: ndx_sig_of<unknown>): [string, string][] {
    const recordLabels: [string, string][] = [
      ['Name', 'Name'],
      ['Company', 'Company'],
      ['Address', 'Address'],
      ['City', 'City'],
      ['State', 'State'],
      ['Zip', 'Zip'],
      ['Phone', 'Phone'],
      ['Email', 'Email']
    ];
    const rows: [string, string][] = [
      [data.FieldName, this.fieldText(value, data.FieldName)]
    ];

    for (const [label, key] of recordLabels) {
      if (key !== data.FieldName) {
        rows.push([label, this.fieldText(value, key)]);
      }
    }

    if (data.FieldName !== 'Id') {
      rows.push(['Record id', this.fieldText(value, 'Id')]);
    }

    rows.push(
      ['Approved', value['HasApproval'] === true ? 'Yes' : 'No'],
      ['Version', this.fieldText(value, 'version')],
      ['Created by', this.fieldText(value, 'CreatedBy')],
      ['Created on', this.formatDialogDate(value['CreatedOn'])],
      ['Modified by', this.fieldText(value, 'ModifiedBy')],
      ['Modified on', this.formatDialogDate(value['ModifiedOn'])]
    );

    return rows;
  }

  private fieldText(value: ndx_sig_of<unknown> | undefined, field: string): string {
    if (!value) {
      return '';
    }

    const cell = value[field];
    return cell instanceof Date ? this.formatDialogDate(cell) : `${cell ?? ''}`;
  }

  private formatDialogDate(value: unknown): string {
    return value instanceof Date ? value.toLocaleString() : `${value ?? ''}`;
  }

  private escapeHtml(value: unknown): string {
    return `${value ?? ''}`
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private describeReplay(
    seed: string,
    clockValue: string,
    previousSeed: string,
    previousClock: string,
    previousSnapshot: string,
    snapshot: string,
    count: number
  ): string {
    if (!this.replayEnabled) {
      return `Fresh unseeded dataset generated with ${count} records. Enable replay to reuse a seed.`;
    }

    if (!seed) {
      return `Fresh unseeded dataset generated with ${count} records. Enter a seed value to make the dataset replayable.`;
    }

    const clockLabel = clockValue ? ` with fixed clock "${clockValue}"` : '';

    if (previousSeed !== seed || previousClock !== clockValue || !previousSnapshot) {
      return `Seed "${seed}"${clockLabel} generated ${count} records. Press Reload Content again to replay the same dataset.`;
    }

    if (previousSnapshot === snapshot) {
      return `Replay matched the previous state for "${seed}"${clockLabel} with ${count} records and no data changes.`;
    }

    return `Seed "${seed}" replayed, but the dataset changed. Check whether the template or generation options changed.`;
  }
}
