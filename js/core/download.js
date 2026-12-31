/* 파일로 저장 */
let dl = null;
const HOSTED = self === top && !window.claude; // 따로 올린 앱: 브라우저의 보통 내려받기를 쓴다
if (HOSTED)
  dl = {
    save: async ({ filename, data }) => {
      const a = document.createElement('a'),
        u = URL.createObjectURL(new Blob([data]));
      a.href = u;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 30000);
    },
  };
else
  try {
    window.claude?.use?.('downloads').then(
      d => (dl = d),
      () => 0,
    );
  } catch {}
