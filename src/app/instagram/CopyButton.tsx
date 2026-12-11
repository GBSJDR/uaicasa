'use client';

import { useState } from 'react';

export default function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch {
          const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
        }
        setOk(true); setTimeout(() => setOk(false), 2000);
      }}
      className="rounded-lg bg-serra px-4 py-2 text-sm font-semibold text-white active:scale-95"
    >
      {ok ? '✓ Copiado' : label}
    </button>
  );
}
