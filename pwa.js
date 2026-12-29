// 설치한 앱에서만 쓰는 부분: 오프라인 실행, 새 버전 알림, 저장 공간 보호
if ('serviceWorker' in navigator) addEventListener('load', async () => {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) window.outlinerToast?.('새 버전을 받았습니다. 다시 열면 적용됩니다.', 5000); });
  try { const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); document.addEventListener('visibilitychange', () => document.hidden || r.update().catch(() => 0)); } catch { }
  try { if (!await navigator.storage.persisted()) await navigator.storage.persist(); } catch { }
});
