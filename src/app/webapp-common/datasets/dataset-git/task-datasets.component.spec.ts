import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ErrorHandler} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {provideRouter} from '@angular/router';
import {of, throwError} from 'rxjs';
import {RepoAccessService} from '@common/shared/services/repo-access.service';
import {RepositoriesService} from './repositories.service';
import {TaskDatasetsComponent} from './task-datasets.component';
import {repoAddressKey} from './dataset-git.model';

describe('TaskDatasetsComponent when the access of its datasets cannot be read', () => {
  let reported: unknown[];
  let fixture: ComponentFixture<TaskDatasetsComponent>;

  beforeEach(async () => {
    reported = [];
    await TestBed.configureTestingModule({
      imports: [TaskDatasetsComponent],
      providers: [
        provideRouter([]),
        {
          provide: RepoAccessService,
          useValue: {requirement: () => throwError(() => new HttpErrorResponse({status: 400, url: '/x'}))},
        },
        {provide: RepositoriesService, useValue: {}},
        {provide: ErrorHandler, useValue: {handleError: (e: unknown) => reported.push(e)}},
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(TaskDatasetsComponent);
    fixture.componentRef.setInput('taskId', 'task1');
    fixture.componentRef.setInput('hyperparams', {
      Datasets: {
        'train/kind': {value: 'local'},
        'train/repo': {value: 'https://example.test/org/data.git'},
        'train/commit': {value: 'abc1234'},
      },
    });
  });

  it('shows the dataset link without an access badge, and reports nothing', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-id="taskDatasetLink"]')).not.toBeNull();
    expect(el.querySelector('[data-id="assignDatasetCredentials"]')).toBeNull();
    expect(reported).toEqual([]);
  });
});

describe('repoAddressKey', () => {
  it('gives one key to the https, ssh and scp forms of an address, on any host', () => {
    const keys = [
      'https://github.zhaw.ch/Owner/Name.git',
      'https://user@github.zhaw.ch/owner/name/',
      'git@github.zhaw.ch:owner/name.git',
      'ssh://git@github.zhaw.ch:2222/owner/name',
      'github.zhaw.ch/owner/name',
      'git@github.zhaw.ch:/owner/name.git',
    ].map(repoAddressKey);
    expect(new Set(keys)).toEqual(new Set(['github.zhaw.ch/owner/name']));
  });

  it('keeps the host in the key, so two hosts with one owner and name differ', () => {
    expect(repoAddressKey('https://github.com/o/n.git')).toBe('github.com/o/n');
    expect(repoAddressKey('https://github.com/o/n.git')).not.toBe(repoAddressKey('https://github.zhaw.ch/o/n.git'));
  });
});

describe('TaskDatasetsComponent.accessOf', () => {
  it('finds the row of a dataset repository by host and path, with .git on either side', async () => {
    const rows = [
      {url: 'https://github.zhaw.ch/waep/data', kinds: ['dataset'], state: 'assigned'},
      {url: 'https://github.com/waep/data.git', kinds: ['dataset'], state: 'unreachable'},
    ];
    await TestBed.configureTestingModule({
      imports: [TaskDatasetsComponent],
      providers: [
        provideRouter([]),
        {provide: RepoAccessService, useValue: {requirement: () => of(rows)}},
        {provide: RepositoriesService, useValue: {}},
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(TaskDatasetsComponent);
    fixture.componentRef.setInput('taskId', 'task1');
    fixture.componentRef.setInput('hyperparams', {
      Datasets: {
        'a/kind': {value: 'local'}, 'a/repo': {value: 'git@github.zhaw.ch:waep/data.git'}, 'a/commit': {value: 'abc1234'},
        'b/kind': {value: 'local'}, 'b/repo': {value: 'https://github.com/waep/data'}, 'b/commit': {value: 'def5678'},
      },
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as {accessOf(repo: string): {state: string} | null};
    expect(component.accessOf('git@github.zhaw.ch:waep/data.git')?.state).toBe('assigned');
    expect(component.accessOf('https://github.com/waep/data')?.state).toBe('unreachable');
    expect(component.accessOf('https://github.zhaw.ch/waep/data.git')?.state).toBe('assigned');
    expect(component.accessOf('https://github.zhaw.ch/waep/other')).toBeNull();
  });
});
