import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import published from '../../content/site.json';
import App from './App.jsx';
import { AssetContext } from './ui.jsx';
import './styles.css';

const isPreview = new URLSearchParams(location.search).has('preview') && window.parent !== window;

function Root() {
  const [state, setState] = useState({ content: published, assets: {} });
  useEffect(() => {
    if (!isPreview) return undefined;
    // Hanya menerima draf dari halaman CMS di origin yang sama.
    const onMessage = (e) => {
      if (e.origin !== location.origin || e.source !== window.parent || e.data?.type !== 'cms:content') return;
      setState({ content: e.data.content, assets: e.data.assets || {} });
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'cms:ready' }, location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return <AssetContext.Provider value={state.assets}><App content={state.content} /></AssetContext.Provider>;
}

createRoot(document.getElementById('root')).render(<StrictMode><Root /></StrictMode>);
