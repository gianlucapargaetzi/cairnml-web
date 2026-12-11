import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogClose, MatDialogRef} from '@angular/material/dialog';
import {MatButtonModule} from '@angular/material/button';
import {MatError, MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {lastValueFrom} from 'rxjs';
import {ApiGitCredentialsService} from '~/business-logic/api-services/git_credentials.service';
import {ApiUserAccessService} from '~/business-logic/api-services/user_access.service';
import {DialogTemplateComponent} from '@common/shared/ui-components/overlay/dialog-template/dialog-template.component';
import {serverMessage} from '@common/shared/utils/server-message';

export interface AddCredentialData {
  isAdmin: boolean;
}

export type CredentialType = 'app' | 'token';

// Adds one GitHub App, for the user or, for an admin, for the whole company; an admin may also add a Git token (a company
// credential for a host, or a path on it, that is not GitHub.com). The key or the secret is sent once and never shown again.
@Component({
  selector: 'sm-add-access-dialog',
  templateUrl: './add-access-dialog.component.html',
  styleUrls: ['./add-access-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatError,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    DialogTemplateComponent,
    MatDialogClose,
  ],
})
export class AddAccessDialogComponent {
  private fb = inject(FormBuilder);
  private userAccess = inject(ApiUserAccessService);
  private gitCredentials = inject(ApiGitCredentialsService);
  private dialogRef = inject(MatDialogRef<AddAccessDialogComponent>);
  protected data = inject<AddCredentialData>(MAT_DIALOG_DATA);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected keyFileName = signal<string | null>(null);
  protected readonly type = signal<CredentialType>('app');

  protected readonly form = this.fb.group({
    scope: ['user', Validators.required],
    label: ['', [Validators.required, Validators.maxLength(80)]],
    app_id: ['', [Validators.required, Validators.pattern(/^\d{1,12}$/)]],
    api_url: [''],
    key: ['', Validators.required],
  });

  // A Git token: where it is used (host, and optionally a path on it), who it logs in as, and the secret. It is always the
  // company's, so there is no "valid for" to choose.
  protected readonly tokenForm = this.fb.group({
    host: ['', [Validators.required, Validators.maxLength(253), Validators.pattern(/^[^\s/]+$/)]],
    path: [''],
    username: ['', [Validators.required, Validators.pattern(/\S/)]],
    secret: ['', Validators.required],
  });

  protected chooseType(type: CredentialType) {
    this.type.set(type);
    this.tokenForm.controls.secret.reset('');
    this.error.set(null);
  }

  protected valid(): boolean {
    return (this.type() === 'token' ? this.tokenForm : this.form).valid;
  }

  // The key file is read in the browser and sent with the request; the text is not shown.
  protected async keyFileChosen(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    this.form.controls.key.setValue(await file.text());
    this.keyFileName.set(file.name);
  }

  protected async save() {
    if (!this.valid() || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    try {
      if (this.type() === 'token') {
        const {host, path, username, secret} = this.tokenForm.getRawValue();
        await lastValueFrom(this.gitCredentials.git_credentialsSet({
          host: host.trim(), ...(path.trim() ? {path: path.trim()} : {}), username: username.trim(), secret,
        }));
        this.tokenForm.controls.secret.reset('');
      } else {
        const value = this.form.getRawValue();
        await lastValueFrom(this.userAccess.user_accessAddApp({
          label: value.label, app_id: value.app_id, api_url: value.api_url, key: value.key, scope: value.scope,
        }));
      }
      this.dialogRef.close(true);
    } catch (error) {
      this.error.set(serverMessage(error) ?? 'The credential could not be saved.');
    } finally {
      this.saving.set(false);
    }
  }
}
