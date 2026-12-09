import type { ApkApp, SiteSettings } from '../types';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_gaming_portal_1796822968077.jpg';
export const SCREENSHOT_ARENA_IMAGE = '/src/assets/images/screenshot_cyber_arena_1796822971345.jpg';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  site_name: 'NexusAPK',
  tagline: 'High-speed Android APKs, modded builds & next-gen mobile games.',
  logo_url: '',
  hero_badge: 'Verified Android Builds',
  hero_title: 'Next-Gen Android APKs & Modded Releases',
  hero_subtitle:
    'Clean, fast-mirror Android games, performance tools, and unlocked mods. Free direct downloads up to 500 MB — unlock full-size builds & MediaFire mirrors with a free YouTube VIP Pass.',
  announcement_enabled: true,
  announcement_text:
    'All builds under 500 MB are free direct downloads. Subscribe on YouTube to unlock 500 MB+ AAA games and MediaFire high-speed mirrors.',
  primary_color: '#8b5cf6',
  secondary_color: '#3b82f6',
  cyan_color: '#06b6d4',
  youtube_channel_url: 'https://www.youtube.com/@HACKERX-v5?sub_confirmation=1',
  vip_gate_enabled: true,
  free_size_limit_mb: 500,
  vip_pin_enabled: false,
  vip_pin_code: 'HACKERX2026',
  vip_pass_duration: '7d',
  updated_at: new Date().toISOString(),
};

export const DEFAULT_APPS: ApkApp[] = [
  {
    id: 'app-cyber-drift-apex',
    title: 'Cyber Drift: Apex Horizon',
    developer: 'Vortex Mobile Interactive',
    category: 'Games',
    version: 'v4.8.2',
    file_size_mb: 840,
    android_req: 'Android 11+',
    downloads: 184920,
    icon_url: '/src/assets/images/apk_icon_cyber_drift_1796822966700.jpg',
    screenshots: [
      '/src/assets/images/screenshot_cyber_arena_1796822971345.jpg',
      '/src/assets/images/hero_gaming_portal_1796822968077.jpg',
    ],
    short_description:
      '120 FPS midnight street racing with ray-traced wet asphalt, full garage tuning, and offline career mode.',
    description:
      'Cyber Drift: Apex Horizon pushes modern Android GPUs to their peak with Vulkan-accelerated reflections, over 75 hypercars, and precision drift physics. Includes complete OBB assets packed into a single signed installer with unlocked 120Hz display support and controller mapping.',
    changelog:
      '• Added 6 new midnight coastal circuits with dynamic rain shaders\n• Unlocked 120 FPS mode for Snapdragon 8 Gen 2/3 & Dimensity 9300\n• Reduced thermal throttling by 18% during long endurance races\n• Fixed Bluetooth DualSense trigger deadzone calibration',
    apk_url: 'https://example.com/downloads/cyber-drift-apex-v4.8.2.apk',
    mediafire_url: 'https://www.mediafire.com/file/cyber-drift-apex-v4-8-2/file',
    is_featured: true,
    created_at: '2026-11-28T10:00:00.000Z',
    updated_at: '2026-12-08T08:30:00.000Z',
  },
  {
    id: 'app-overclock-pulse',
    title: 'PulseCore GFX & FPS Tuner',
    developer: 'KernelLab Tools',
    category: 'Tools',
    version: 'v3.2.0',
    file_size_mb: 48,
    android_req: 'Android 9+',
    downloads: 312450,
    icon_url: '/src/assets/images/apk_icon_overclock_pro_1796822969394.jpg',
    screenshots: [
      '/src/assets/images/hero_gaming_portal_1796822968077.jpg',
    ],
    short_description:
      'Zero-root game booster, Vulkan shader optimizer, and live frame-time overlay for competitive Android play.',
    description:
      'PulseCore GFX & FPS Tuner optimizes background memory allocation, clears shader cache bloat, and lets you configure per-game resolution scaling and refresh-rate locks without root access. Built for low-latency mobile esports.',
    changelog:
      '• Added Android 15 Game Mode API integration\n• New ultra-lightweight 1% low FPS counter HUD\n• Improved RAM cleaner safety allowlist for voice chat apps\n• Smaller APK footprint (48 MB)',
    apk_url: 'https://example.com/downloads/pulsecore-gfx-v3.2.0.apk',
    mediafire_url: null,
    is_featured: false,
    created_at: '2026-11-19T14:20:00.000Z',
    updated_at: '2026-12-06T12:15:00.000Z',
  },
  {
    id: 'app-shadow-ronin-zero',
    title: 'Shadow Ronin: Neo Protocol',
    developer: 'Kurogane Forge',
    category: 'Games',
    version: 'v2.4.1',
    file_size_mb: 1240,
    android_req: 'Android 12+',
    downloads: 129600,
    icon_url: '/src/assets/images/apk_icon_shadow_realm_1796822968240.jpg',
    screenshots: [
      '/src/assets/images/hero_gaming_portal_1796822968077.jpg',
      '/src/assets/images/screenshot_cyber_arena_1796822971345.jpg',
    ],
    short_description:
      'Fast-paced cyberpunk blade combat RPG featuring boss gauntlets, parry mechanics, and full offline play.',
    description:
      'Master razor-sharp deflect timing across 18 neon megastructure districts. Shadow Ronin: Neo Protocol delivers console-grade melee animations, customizable cyber-blade loadouts, and zero forced online DRM.',
    changelog:
      '• Added Chapter 5: Orbital Spire Boss Rush\n• New Katana plasma parry visual trails\n• Fixed rare audio crackle on Android 14 devices\n• Rebalanced nightmare difficulty stamina regeneration',
    apk_url: 'https://example.com/downloads/shadow-ronin-v2.4.1.apk',
    mediafire_url: 'https://www.mediafire.com/file/shadow-ronin-neo-v2-4-1/file',
    is_featured: false,
    created_at: '2026-11-10T09:15:00.000Z',
    updated_at: '2026-12-05T16:45:00.000Z',
  },
  {
    id: 'app-prism-studio-mod',
    title: 'PrismCut Pro Video Mod',
    developer: 'PrismForge Community',
    category: 'Mods',
    version: 'v7.1.5',
    file_size_mb: 165,
    android_req: 'Android 10+',
    downloads: 248310,
    icon_url: '/src/assets/images/apk_icon_pixel_forge_1796822970400.jpg',
    screenshots: [
      '/src/assets/images/screenshot_cyber_arena_1796822971345.jpg',
    ],
    short_description:
      'Unlocked 4K 60fps mobile video editor mod with watermark removal, LUT packs, and speed-ramp keyframes.',
    description:
      'PrismCut Pro Video Mod unlocks every cinematic color grading LUT, multi-track timeline layer, optical flow slow-motion, and clean 4K 60fps HEVC export with zero export watermarks. Hosted on high-speed MediaFire VIP mirror.',
    changelog:
      '• Unlocked Pro 4K 60fps HDR10 export pipeline\n• Added 24 new cyberpunk & film emulation LUTs\n• Stripped analytics trackers for faster cold startup\n• Fixed timeline scrub lag on long 10-minute clips',
    apk_url: null,
    mediafire_url: 'https://www.mediafire.com/file/prismcut-pro-mod-v7-1-5/file',
    is_featured: false,
    created_at: '2026-10-29T11:00:00.000Z',
    updated_at: '2026-12-03T18:10:00.000Z',
  },
  {
    id: 'app-netshield-dns',
    title: 'ZeroPing DNS & Route Guard',
    developer: 'RelayGrid Labs',
    category: 'Apps',
    version: 'v1.9.4',
    file_size_mb: 32,
    android_req: 'Android 8.1+',
    downloads: 94180,
    icon_url: '',
    screenshots: [
      '/src/assets/images/hero_gaming_portal_1796822968077.jpg',
    ],
    short_description:
      'Ultra-fast encrypted DoH/DoQ DNS switcher built to reduce gaming packet jitter and block in-app ad trackers.',
    description:
      'ZeroPing DNS & Route Guard runs a local Android VPN service solely for low-latency DNS routing — zero external proxy overhead, minimal battery drain, and custom regional gaming DNS presets.',
    changelog:
      '• Added DNS-over-QUIC (DoQ) support for lower handshake latency\n• Live ping benchmark tool across 14 global resolvers\n• Material You OLED true-black widget support',
    apk_url: 'https://example.com/downloads/zeroping-dns-v1.9.4.apk',
    mediafire_url: null,
    is_featured: false,
    created_at: '2026-10-15T16:40:00.000Z',
    updated_at: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'app-titanium-shaders-mod',
    title: 'CraftX Ultra RTX Shader Pack',
    developer: 'VoxelMod Collective',
    category: 'Mods',
    version: 'v5.0.3',
    file_size_mb: 650,
    android_req: 'Android 11+',
    downloads: 162400,
    icon_url: '',
    screenshots: [
      '/src/assets/images/screenshot_cyber_arena_1796822971345.jpg',
      '/src/assets/images/hero_gaming_portal_1796822968077.jpg',
    ],
    short_description:
      'Complete 4K PBR texture & volumetric lighting mod suite with one-tap Android installer and preset switcher.',
    description:
      'Transform mobile sandbox worlds with dynamic volumetric clouds, physically based water reflections, specular metallic blocks, and custom night skyboxes optimized for Adreno and Mali GPUs.',
    changelog:
      '• Upgraded volumetric fog renderer for 25% higher frame rates\n• Added 3 preset tiers: Balanced, Ultra, and Cinematic 4K\n• Full compatibility with latest 1.21+ engine builds',
    apk_url: 'https://example.com/downloads/craftx-rtx-pack-v5.0.3.apk',
    mediafire_url: 'https://www.mediafire.com/file/craftx-ultra-rtx-v5-0-3/file',
    is_featured: false,
    created_at: '2026-10-02T13:10:00.000Z',
    updated_at: '2026-11-29T21:00:00.000Z',
  },
];
