import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({plugins:[react(),tailwindcss()],server:{port:5180,strictPort:true,proxy:{"/api":{target:"http://127.0.0.1:8787"}}},resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}});
