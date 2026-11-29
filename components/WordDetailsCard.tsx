'use client';

import { WordToken } from '@/types/types';

interface WordDetailsCardProps {
  token: WordToken | null;
}

const POS_BADGES: Record<string, string> = {
  N: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  V: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  Adj: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  Adv: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
};

const POS_LABELS: Record<string, string> = {
  N: 'Существительное',
  V: 'Глагол',
  Adj: 'Прилагательное',
  Adv: 'Наречие',
};

export function WordDetailsCard({ token }: WordDetailsCardProps) {
  if (!token || !token.entries || token.entries.length === 0) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 space-y-6 mb-4">
      <div className="border-b border-gray-200 dark:border-gray-700 pb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">{token.text}</h3>
          {token.variants && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Начальные формы:{' '}
              {Array.from(new Set(token.variants.map((v) => v.lemma))).join(', ')}
            </p>
          )}
        </div>
        <span className="text-xs text-gray-400">
          Найдено значений: {token.entries.length}
        </span>
      </div>

  <div className="space-y-4">
        {token.entries.map((entry, idx) => (
          <div
            key={idx}
            className="p-4 rounded-md bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 space-y-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded ${
                  POS_BADGES[entry.pos] || 'bg-gray-100 text-gray-800'
                }`}
              >
                {POS_LABELS[entry.pos] || entry.pos}
              </span>
              {entry.def && (
                <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm break-words">
                  {entry.def}
                </span>
              )}
            </div>

            {entry.synonyms.length > 0 && (
              <div className="text-sm leading-relaxed break-words">
                <span className="font-medium text-gray-700 dark:text-gray-300">Синонимы: </span>
                <span className="text-gray-600 dark:text-gray-400">
                  {entry.synonyms.join(', ')}
                </span>
              </div>
            )}

            {entry.up.length > 0 && (
              <div className="text-sm leading-relaxed break-words">
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  Шире по смыслу (гиперонимы):{' '}
                </span>
                <span className="text-gray-600 dark:text-gray-400">
                  {entry.up.map((group) => group.join(', ')).join('; ')}
                </span>
              </div>
            )}

            {entry.down.length > 0 && (
              <div className="text-sm leading-relaxed break-words">
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  Уже по смыслу (гипонимы):{' '}
                </span>
                <span className="text-gray-600 dark:text-gray-400">
                  {entry.down
                    .slice(0, 8)
                    .map((group) => group.join(', '))
                    .join('; ')}
                  {entry.down.length > 8 ? ` и ещё ${entry.down.length - 8}...` : ''}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
