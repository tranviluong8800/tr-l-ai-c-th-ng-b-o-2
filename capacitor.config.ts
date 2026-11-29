import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.viluong.trolyai',
  appName: 'Trợ lý AI',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
