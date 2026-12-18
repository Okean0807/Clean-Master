import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // v1.58.2: Vendor + große Datenkataloge getrennt cachebar (Sprachwörterbücher und Ansichten sind dynamische Importe)
        manualChunks(id) {
          if (id.includes('node_modules')) return /react|scheduler/.test(id) ? 'vendor-react' : 'vendor';
          if (/src\/data\/(catalog|specializations|catalogCourses|catalogServices|scenarios|marketing|tarifRtv|names)/.test(id)) return 'data';
          if (/src\/engine\/(simulation|staffOps|gear|hardcore|staffHub|dispatch|tenderEngine)/.test(id)) return 'engine-core';
          if (/src\/engine\/(livingWorld|world|events|market|laborMarket|betriebsrat|incText|incidents|crises|competitors|growth)/.test(id)) return 'engine-world';
          if (/src\/store\//.test(id)) return 'store';
          return undefined;
        },
      },
    },
  },
});
