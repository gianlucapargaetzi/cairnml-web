import {EntityChipComponent} from '@common/shared/ui-components/tags/entity-chip/entity-chip.component';
import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialog, MatDialogClose, MatDialogRef} from '@angular/material/dialog';
import {MatButtonModule} from '@angular/material/button';
import {DialogTemplateComponent} from '@common/shared/ui-components/overlay/dialog-template/dialog-template.component';
import {RepoAccessBadgeComponent} from '@common/shared/ui-components/data/repo-access-badge/repo-access-badge.component';
import {RepoAccess, RepoAccessService} from '@common/shared/services/repo-access.service';
import {RepositoriesService} from '../dataset-git/repositories.service';
import {assignCredentials} from '../dataset-credential-dialog/assign-credentials';

export interface DispatchWarningData {
  rows: RepoAccess[];
  // the tasks being dispatched, to read the requirement again after a credential is assigned
  tasks: string[];
}

// Shown before a dispatch when a repository is private (or its host could not be asked) and no assigned credential reaches
// it. A public repository is never asked about: the server leaves it out. "Run anyway" is offered while no repository is
// known to be unreachable. "Assign credentials" opens the assignment for the one who may; once every repository has an
// assignment the dispatch goes on.
@Component({
  selector: 'sm-dispatch-warning-dialog',
  templateUrl: './dispatch-warning-dialog.component.html',
  styleUrls: ['./dispatch-warning-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EntityChipComponent, MatButtonModule, DialogTemplateComponent, MatDialogClose, RepoAccessBadgeComponent],
})
export class DispatchWarningDialogComponent {
  private dialog = inject(MatDialog);
  private repoAccess = inject(RepoAccessService);
  private access = inject(RepositoriesService);
  private dialogRef = inject(MatDialogRef<DispatchWarningDialogComponent, boolean>);
  private data = inject<DispatchWarningData>(MAT_DIALOG_DATA);

  protected readonly rows = signal<RepoAccess[]>(this.data.rows);
  protected readonly pending = computed(() => this.rows().filter(row => row.ask));
  // a repository that is private or cannot be reached cannot be run anyway: it needs an assignment first
  protected readonly canRunAnyway = computed(() => this.pending().every(row => row.state !== 'unreachable'));

  protected explanation(row: RepoAccess): string {
    switch (row.state) {
      case 'unknown': return 'The host could not be asked whether it is public.';
      case 'unreachable': return 'It is private and no credential reaches it.';
      default: return row.message;
    }
  }

  protected assign(row: RepoAccess): void {
    assignCredentials(this.dialog, this.access, row).subscribe(saved => {
      if (saved) {
        this.reload();
      }
    });
  }

  private reload(): void {
    this.repoAccess.requirement(this.data.tasks).subscribe(rows => {
      this.rows.set(rows);
      if (!rows.some(row => row.ask)) {
        this.dialogRef.close(true);
      }
    });
  }

  protected run(): void {
    this.dialogRef.close(true);
  }
}
