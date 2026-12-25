import React, {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/newsreader';
import '@fontsource/noto-sans-gujarati/gujarati-400.css';
import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import {App} from './App';
import './styles.css';
const Agentation = import.meta.env.DEV
  ? lazy(() => import('agentation').then(({Agentation}) => ({default: Agentation})))
  : null;

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App/>
    {Agentation && <Suspense fallback={null}><Agentation/></Suspense>}
  </React.StrictMode>
);
