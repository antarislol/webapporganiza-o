import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.chronos.organization',
  appName: 'Chronos Organization',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
};

export default config;