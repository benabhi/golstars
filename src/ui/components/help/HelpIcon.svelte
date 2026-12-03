<!-- Line icons for the "How to play" screen (24×24, drawn with the current color). -->
<script lang="ts" module>
  const ICONS: Record<string, string> = {
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3"/>',
    coach: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7M12 14l-1.5 3 1.5 4 1.5-4z"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    whistle:
      '<path d="M3 11h9a5 5 0 1 1-1 8.5L3 14z"/><circle cx="15" cy="15" r="1.4"/><path d="M14 8l1-3M18 9l2-2M10 8V5"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4zM12 3v4.5M16 10.4l4.3-1.6M14.5 15.1l2.6 4M9.5 15.1l-2.6 4M8 10.4L3.7 8.8"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
    draw: '<rect x="4" y="6" width="10" height="14" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12M17 11l3 3 3-3" transform="translate(-3 0)"/>',
    board:
      '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 12h4M17 12h4"/><circle cx="12" cy="12" r="2.5"/>',
    play: '<path d="M5 12h12M13 7l5 5-5 5"/><circle cx="4" cy="12" r="1.5"/>',
    hand: '<rect x="3" y="7" width="8" height="12" rx="1.5" transform="rotate(-12 7 13)"/><rect x="13" y="7" width="8" height="12" rx="1.5" transform="rotate(12 17 13)"/><rect x="8" y="5" width="8" height="12" rx="1.5"/>',
    deck: '<rect x="6" y="3" width="12" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/>',
    bench: '<path d="M3 12h18M5 12v6M19 12v6M3 8h18v4H3z"/>',
    locker:
      '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M12 3v18M8.5 8h1M14.5 8h1M8.5 11h1M14.5 11h1"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 7 18z"/>',
    boot: '<path d="M6 4h5v7l8 3a2 2 0 0 1 2 2v2H4l1-7zM6 21h1M10 21h1M14 21h1M18 21h1"/>',
    cross: '<path d="M4 18c3-9 10-13 16-12M16 3l4 3-3 4"/><circle cx="20" cy="18" r="2"/>',
    pass: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h10M14 9l3 3-3 3"/>',
    dribble: '<path d="M3 17c3 0 3-10 6-10s3 10 6 10 3-10 6-10"/><circle cx="21" cy="7" r="1.5"/>',
    shot: '<path d="M3 21L19 5M14 5h5v5"/><rect x="15" y="2" width="7" height="5" rx="1" opacity=".5"/>',
    longBall: '<path d="M3 19C7 5 17 5 21 19"/><circle cx="21" cy="19" r="1.6"/><path d="M3 19h2"/>',
    press: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h1M10 10h1M14 10h1M18 10h1M7 14h10"/>',
    cards: '<rect x="3" y="6" width="11" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/>',
    table:
      '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 5v14M2 9h3v6H2M22 9h-3v6h3"/><circle cx="12" cy="12" r="2.5"/>',
    duel: '<path d="M4 4l9 9M4 4v4M4 4h4M20 4l-9 9M20 4v4M20 4h-4M7 17l-3 3M17 17l3 3"/>',
    marker: '<path d="M4 4h10l6 8-6 8H4z"/><circle cx="9" cy="12" r="1.6"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7"/>',
  };
</script>

<script lang="ts">
  let { name, size = 22 }: { name: string; size?: number } = $props();
</script>

<svg class="help-icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
  {@html ICONS[name] ?? ICONS.ball}
</svg>
