const CACHE_NAME='hifz-checker-shell-v13';
const APP_SHELL=[
  './',
  './index.html',
  './manifest.json',
  './src/core/arabic-normalization.js',
  './src/core/finalized-segment.js',
  './src/core/ayah-coverage.js',
  './src/core/session-report.js',
  './src/core/segment-window-aligner.js',
  './src/core/recitation-diagnostics.js',
  './src/core/ayah-playback.js',
  './src/core/ayah-phrase-index.js',
  './src/core/quran-integrity.js',
  './src/core/tanzil-simple-reference.js',
  './data/quran-simple.txt',
  './src/core/quran-cache.js',
  './src/core/offline-asr-contract.js',
  './src/core/asr-evaluation.js',
  './src/core/asr-dataset.js',
  './src/core/asr-model-candidates.js',
  './src/core/local-asr-model-manifest.js',
  './src/core/local-asr-installation.js',
  './docs/local-quran-asr-model-package.md',
  './src/core/audio-resampler.js',
  './src/adapters/local-whisper-adapter.js',
  './src/adapters/transformers-runtime.js',
  './src/adapters/microphone-capture.js',
  './src/adapters/local-recitation-transcriber.js',
  './src/worklets/pcm-capture-processor.js'
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('hifz-checker-shell-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  // Range probes are intentionally used by the installation checker. Never
  // cache a partial 206 response under the same URL as the full model asset.
  if(request.headers.has('range')) {
    event.respondWith(fetch(request));
    return;
  }
  // Navigation and auth pages must always get fresh code from the network so a
  // cached auth.js can never replay a stale redirect flow; fall back to cache
  // only when offline.
  const isNavigation=request.mode==='navigate'||url.pathname.endsWith('/preview/auth.html')||url.pathname.endsWith('/preview/auth.js');
  if(isNavigation){
    event.respondWith(fetch(request).then(response=>{
      if(response.ok&&response.status===200) {
        const copy=response.clone();
        caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));
      }
      return response;
    }).catch(()=>caches.match(request).then(cached=>cached||Response.error())));
    return;
  }
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok&&response.status===200&&request.url.startsWith(self.location.origin)) {
      const copy=response.clone();
      caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));
    }
    return response;
  })));
});
