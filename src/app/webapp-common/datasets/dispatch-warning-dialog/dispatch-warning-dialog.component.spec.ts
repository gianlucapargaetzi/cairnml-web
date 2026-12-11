import {TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {provideRouter} from '@angular/router';
import {RepoAccess, RepoAccessService} from '@common/shared/services/repo-access.service';
import {RepositoriesService} from '../dataset-git/repositories.service';
import {DispatchWarningDialogComponent} from './dispatch-warning-dialog.component';

const row = (over: Partial<RepoAccess>): RepoAccess => ({
  repository: 'o/n', url: 'https://github.zhaw.ch/o/n', id: 'r1', project: 'p1', state: 'unknown', via: '', message: 'm',
  can_assign: true, ask: true, ...over,
});

describe('DispatchWarningDialogComponent', () => {
  function open(rows: RepoAccess[]) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {provide: MAT_DIALOG_DATA, useValue: {rows, tasks: ['t1']}},
        {provide: MatDialogRef, useValue: {close: jasmine.createSpy('close')}},
        {provide: RepoAccessService, useValue: {}},
        {provide: RepositoriesService, useValue: {assign: jasmine.createSpy('assign')}},
      ],
    });
    const fixture = TestBed.createComponent(DispatchWarningDialogComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('offers no "don\'t ask again": a public repository is never asked about, so there is nothing to mark', () => {
    const fixture = open([row({state: 'anonymous'}), row({state: 'unknown', id: 'r2', url: 'https://x/y/z'})]);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-id="dontAskAgain"]')).toBeNull();
    expect(el.querySelectorAll('[data-id="dispatchRepository"]').length).toBe(2);
  });

  it('has no sentence about a public repository being cloned without a credential', () => {
    const fixture = open([row({state: 'anonymous'})]);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('It is public');
  });
});
