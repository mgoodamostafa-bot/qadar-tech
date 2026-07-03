import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import sourceIdentifierPlugin from 'vite-plugin-source-identifier'

const isProd = process.env.BUILD_MODE === 'prod'
export default defineConfig({
  server: {
    host: '0.0.0.0', // Listen on all local IPs
  },
  plugins: [
    react(),
    sourceIdentifierPlugin({
      enabled: !isProd,
      attributePrefix: 'data-matrix',
      includeProps: true,
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Target modern browsers to reduce polyfill bloat
    target: 'es2020',
    // Split chunks for better caching and faster mobile loads
    rollupOptions: {
      output: {
        manualChunks: {
          // React core - rarely changes, cached well
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          // Firebase - large dependency, separate chunk
          'vendor-firebase': ['firebase/app', 'firebase/firestore'],
          // UI icons - large but rarely changes
          'vendor-icons': ['@heroicons/react/24/outline', '@heroicons/react/24/solid'],
          // Heavy pages separated into their own chunks
          'page-reports': ['./src/pages/Reports.tsx'],
          'page-settings': ['./src/pages/Settings.tsx'],
          'page-owner': ['./src/pages/OwnerDashboardPage.tsx'],
          'page-sales': ['./src/pages/NewSale.tsx', './src/pages/Sales.tsx'],
          'page-purchases': ['./src/pages/NewPurchase.tsx', './src/pages/Purchases.tsx'],
          'page-products': ['./src/pages/Products.tsx', './src/pages/NewProduct.tsx'],
        },
      },
    },
    // Increase chunk size warning to reduce noise
    chunkSizeWarningLimit: 600,
  },
})
