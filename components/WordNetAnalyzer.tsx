'use client';

import { useState } from 'react';

interface ProcessedWord {
  originalWord: string;
  lemma: string;
  pos: string;
  definition: string;
  parent: string[] | null;
}

export  function WordNetAnalyzer() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ProcessedWord[]>([]);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setError('');
    setResults([]);

    try {
      const response = await fetch('/api/wordnet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      const json = await response.json();

      if (json.success) {
        setResults(json.data);
      } else {
        setError(json.error || 'Something went wrong');
      }
    } catch (err) {
      setError('Failed to connect to the server');
    } finally {
      setLoading(false);
    }
  };

  const getPosBadge = (pos: string) => {
    const badges: Record<string, string> = {
      n: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
      v: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      a: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
      r: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    };
    const labels: Record<string, string> = { n: 'Noun', v: 'Verb', a: 'Adj', r: 'Adv' };
    
    return (
      <span className={`text-xs font-medium px-2 py-0.5 rounded ${badges[pos] || 'bg-gray-100 text-gray-800'}`}>
        {labels[pos] || pos}
      </span>
    );
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Форма ввода текста */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="text-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Your English text:
            </label>
            <textarea
              id="text-input"
              rows={4}
              className="w-full px-3 py-2 text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="The swift foxes are jumping over lazy dogs..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={loading}
            />
          </div>
          
          <button
            type="submit"
            disabled={loading || !text.trim()}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Analyzing Graph...' : 'Analyze Text'}
          </button>
        </form>
      </div>


      {error && (
        <div className="p-4 mb-6 rounded-md bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

    </div>
  );
}