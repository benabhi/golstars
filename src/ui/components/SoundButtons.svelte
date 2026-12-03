<!-- Music and sound effects switches (top bar of the menu and of the match). -->
<script lang="ts">
  import { t } from '../../i18n';
  import { sound, toggleMusic, toggleSfx } from '../audio/audio';

  let music = $state(sound.music);
  let sfx = $state(sound.sfx);
</script>

<button
  class={['top-btn', 'sound-btn', !music && 'off']}
  title={music ? t('ui.sound.musicOff') : t('ui.sound.musicOn')}
  aria-label={music ? t('ui.sound.musicOff') : t('ui.sound.musicOn')}
  aria-pressed={music}
  onclick={() => {
    toggleMusic();
    music = sound.music;
  }}
>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path class="fill" d="M9 18.5a3 3 0 1 1-2-2.83V5.5l12-2.5v12.5a3 3 0 1 1-2-2.83V7.4L9 9.07z" />
    {#if !music}<path class="slash" d="M3 3l18 18" />{/if}
  </svg>
</button>
<button
  class={['top-btn', 'sound-btn', !sfx && 'off']}
  title={sfx ? t('ui.sound.sfxOff') : t('ui.sound.sfxOn')}
  aria-label={sfx ? t('ui.sound.sfxOff') : t('ui.sound.sfxOn')}
  aria-pressed={sfx}
  onclick={() => {
    toggleSfx();
    sfx = sound.sfx;
  }}
>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path class="fill" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    {#if sfx}
      <path class="wave" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    {:else}
      <path class="slash" d="M15.5 9.5l5 5M20.5 9.5l-5 5" />
    {/if}
  </svg>
</button>
