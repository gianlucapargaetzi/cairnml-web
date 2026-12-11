import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {of} from 'rxjs';
import {ApiGitCredentialsService} from '~/business-logic/api-services/git_credentials.service';
import {ApiUserAccessService} from '~/business-logic/api-services/user_access.service';
import {AddAccessDialogComponent} from './add-access-dialog.component';

describe('AddAccessDialogComponent', () => {
  let close: jasmine.Spy;
  let git: {git_credentialsSet: jasmine.Spy};
  let app: {user_accessAddApp: jasmine.Spy};
  let fixture: ComponentFixture<AddAccessDialogComponent>;
  const el = () => fixture.nativeElement as HTMLElement;
  const field = (id: string) => el().querySelector(`[data-id="${id}"]`) as HTMLInputElement | null;

  function open(isAdmin: boolean) {
    close = jasmine.createSpy('close');
    git = {git_credentialsSet: jasmine.createSpy('set').and.returnValue(of({}))};
    app = {user_accessAddApp: jasmine.createSpy('add').and.returnValue(of({}))};
    TestBed.configureTestingModule({
      providers: [
        {provide: MAT_DIALOG_DATA, useValue: {isAdmin}},
        {provide: MatDialogRef, useValue: {close}},
        {provide: ApiGitCredentialsService, useValue: git},
        {provide: ApiUserAccessService, useValue: app},
      ],
    });
    fixture = TestBed.createComponent(AddAccessDialogComponent);
    fixture.detectChanges();
  }

  function type(id: string, value: string) {
    const input = field(id) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('offers an admin the type GitHub App or Git token, a GitHub App first', () => {
    open(true);
    expect(field('credentialType')).not.toBeNull();
    expect(field('accessAppId')).not.toBeNull();
    expect(field('gitHost')).toBeNull();
  });

  it('does not offer a non-admin the type: the dialog is the GitHub App one', () => {
    open(false);
    expect(field('credentialType')).toBeNull();
    expect(field('accessAppId')).not.toBeNull();
    expect(field('gitHost')).toBeNull();
  });

  it('a Git token asks for host, optional path, username and secret, and sends them to git_credentials.set', async () => {
    open(true);
    (fixture.componentInstance as unknown as {chooseType(t: string): void}).chooseType('token');
    fixture.detectChanges();
    expect(field('accessAppId')).toBeNull();
    expect(field('accessApiUrl')).toBeNull();
    expect(field('accessKeyFile')).toBeNull();
    expect(field('credentialScope')).toBeNull();
    const save = field('SaveAccessButton') as HTMLButtonElement;
    expect(save.disabled).toBeTrue();

    type('gitHost', 'github.zhaw.ch');
    type('gitPath', 'waep');
    type('gitUsername', 'ci-bot');
    type('gitSecret', 'tok-123');
    expect((field('gitSecret') as HTMLInputElement).type).toBe('password');
    expect(save.disabled).toBeFalse();

    save.click();
    await fixture.whenStable();

    expect(git.git_credentialsSet).toHaveBeenCalledOnceWith({host: 'github.zhaw.ch', path: 'waep', username: 'ci-bot', secret: 'tok-123'});
    expect(app.user_accessAddApp).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledWith(true);
  });

  it('the path is optional and is left out of the request when empty', async () => {
    open(true);
    (fixture.componentInstance as unknown as {chooseType(t: string): void}).chooseType('token');
    fixture.detectChanges();
    type('gitHost', 'gitlab.example.com');
    type('gitUsername', 'oauth2');
    type('gitSecret', 's');
    (field('SaveAccessButton') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(git.git_credentialsSet).toHaveBeenCalledOnceWith({host: 'gitlab.example.com', username: 'oauth2', secret: 's'});
  });

  it('a GitHub App is still saved with the App call', async () => {
    open(true);
    type('accessLabel', 'Company App');
    type('accessAppId', '12345');
    const component = fixture.componentInstance as unknown as {form: {controls: {key: {setValue(v: string): void}}}};
    component.form.controls.key.setValue('-----BEGIN-----');
    fixture.detectChanges();
    (field('SaveAccessButton') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(app.user_accessAddApp).toHaveBeenCalledTimes(1);
    expect(git.git_credentialsSet).not.toHaveBeenCalled();
  });
});
