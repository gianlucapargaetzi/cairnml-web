import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {RepoAccess} from '@common/shared/services/repo-access.service';
import {TooltipDirective} from '@common/shared/ui-components/indicators/tooltip/tooltip.directive';
import {MatIconModule} from '@angular/material/icon';

// How a project reads a repository: the credential assigned to it, "None needed", the default (no credential is assigned:
// the host allows a read without one), or "Access refused" (with the reason in the tooltip). A read the project should look
// at (the runner's own credential was used, or the assigned one failed on a public repository) is marked with the alert
// icon and the server's message, whatever the state.
@Component({
  selector: 'sm-repo-access-badge',
  templateUrl: './repo-access-badge.component.html',
  styleUrls: ['./repo-access-badge.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TooltipDirective, MatIconModule],
})
export class RepoAccessBadgeComponent {
  access = input<RepoAccess | null>(null);
  // only the icon (the words stay as its tooltip and its accessible name): for a table cell
  iconOnly = input(false);

  protected readonly label = computed(() => {
    const access = this.access();
    if (!access) {
      return '';
    }
    switch (access.state) {
      case 'assigned': return access.via ? `Read with ${access.via}` : 'Read with a credential';
      case 'none_needed': return 'None needed';
      case 'unreachable': return 'Access refused';
      default: return 'No credential assigned';
    }
  });

  protected readonly refused = computed(() => this.access()?.state === 'unreachable');
  // readable: the green open lock (public repositories too); not readable: the red closed lock
  protected readonly ok = computed(() => ['assigned', 'none_needed', 'anonymous'].includes(this.access()?.state ?? ''));
  // the server says the read is a fallback the project should look at: the alert icon, the message in the tooltip
  protected readonly warned = computed(() => this.access()?.warning === true);

  // icon and label together: the colour is never the only signal
  protected readonly icon = computed(() => {
    if (this.warned()) {
      return 'al-ico-alert';
    }
    switch (this.access()?.state) {
      case 'none_needed':
      case 'anonymous':
      case 'assigned':
      case 'unknown': return 'al-ico-lock-open';
      default: return 'al-ico-lock';
    }
  });
}
