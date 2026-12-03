<script lang="ts">
  import { t } from '../../../i18n';
  import { closeModal } from '../../state/actions';
</script>

<button class="close-button" aria-label={t('ui.modal.close')} onclick={closeModal}>×</button>
