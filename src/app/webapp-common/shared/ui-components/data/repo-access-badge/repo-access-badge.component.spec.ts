import {ComponentFixture, TestBed} from '@angular/core/testing';
import {RepoAccess} from '@common/shared/services/repo-access.service';
import {RepoAccessBadgeComponent} from './repo-access-badge.component';

const access = (over: Partial<RepoAccess>): RepoAccess => ({
  repository: 'o/n', url: 'https://github.com/o/n', id: 'r1', project: null, state: 'assigned', via: 'My App', message: '',
  can_assign: true, ask: false, ...over,
});

describe('RepoAccessBadgeComponent', () => {
  let fixture: ComponentFixture<RepoAccessBadgeComponent>;
  const badge = () => (fixture.nativeElement as HTMLElement).querySelector('[data-id="repoAccessBadge"]') as HTMLElement;

  function show(value: RepoAccess) {
    fixture.componentRef.setInput('access', value);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({imports: [RepoAccessBadgeComponent]});
    fixture = TestBed.createComponent(RepoAccessBadgeComponent);
  });

  it('shows no warning for an assigned credential that works', () => {
    show(access({}));
    expect(badge().classList).not.toContain('warned');
    expect(badge().querySelector('mat-icon')?.getAttribute('fonticon')).toBe('al-ico-lock-open');
    expect(badge().textContent).toContain('Read with My App');
  });

  it('shows the alert icon and the warning colour whenever the server sets the warning, whatever the state', () => {
    for (const state of ['assigned', 'anonymous'] as const) {
      show(access({state, warning: true, message: 'read with the runner credential'}));
      expect(badge().classList).toContain('warned');
      expect(badge().querySelector('mat-icon')?.getAttribute('fonticon')).toBe('al-ico-alert');
    }
  });

  it('keeps the words of its state when it is warned: only the icon and colour change', () => {
    show(access({state: 'assigned', warning: true, via: 'Runner App'}));
    expect(badge().textContent).toContain('Read with Runner App');
    show(access({state: 'anonymous', warning: true}));
    expect(badge().textContent).toContain('No credential assigned');
  });

  it('has no label for a company fallback any more', () => {
    show(access({state: 'anonymous'}));
    expect(badge().textContent).not.toContain('Company');
    expect(badge().classList).not.toContain('warned');
  });

  it('a refused repository keeps the closed lock', () => {
    show(access({state: 'unreachable', message: 'refused'}));
    expect(badge().classList).toContain('refused');
    expect(badge().querySelector('mat-icon')?.getAttribute('fonticon')).toBe('al-ico-lock');
  });
});
