'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { WordToken } from './types';
import { WordDetailsCard } from './WordDetailsCard';

const WordNetEditor = dynamic(
  () => import('./WordNetEditor').then((mod) => mod.WordNetEditor),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[160px] w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md animate-pulse" />
    ),
  }
);

export function WordNetAnalyzer() {
  const [text, setText] = useState('');
  const [tokens, setTokens] = useState<WordToken[]>([]);
  const [selectedToken, setSelectedToken] = useState<WordToken | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setTokens([]);
      setSelectedToken(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch('/api/wordnet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: trimmed }),
        });

        const json = await response.json();

        if (json.success) {
          setTokens(json.data);
        } else {
          setError(json.error || 'Ошибка при разборе');
        }
      } catch {
        setError('Не удалось подключиться к серверу');
      } finally {
        setLoading(false);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className="max-w-3xl mx-auto">
      <WordNetEditor
        tokens={tokens}
        loading={loading}
        onTextChange={setText}
        onSelectToken={setSelectedToken}
      />

      {error && (
        <div className="p-4 mb-6 rounded-md bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      <WordDetailsCard token={selectedToken} />
    </div>
  );
}
