'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { WordToken } from './types';
import { WordDetailsCard } from './WordDetailsCard';
import { MorphAnalyzer } from './MorphAnalyzer';
import { WordNetJsonService } from './WordNetJsonService';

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
        // 1. Разбираем текст на леммы и части речи в браузере
        const analysisResult = await MorphAnalyzer.analyzeText(trimmed);

        // 2. Ищем синсеты в локальных JSON-шардах из public/wordnet-data/
        const enrichedTokens = await WordNetJsonService.enrichTokens(
          analysisResult.tokens,
          analysisResult.uniqueLemmas
        );

        setTokens(enrichedTokens);
      } catch (err) {
        console.error(err);
        setError('Ошибка при разборе текста или загрузке словарей');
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
