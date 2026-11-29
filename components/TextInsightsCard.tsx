'use client';

import React, { useMemo } from 'react';
import {
  TextInsightsAnalyzer,
  AnalyzedTokenNode,
  TopicItem,
} from '@/services/TextInsightsAnalyzer';

interface TextInsightsCardProps {
  tokens: AnalyzedTokenNode[];
}

export const TextInsightsCard: React.FC<TextInsightsCardProps> = ({ tokens }) => {
  const insights = useMemo(() => {
    if (!tokens || tokens.length === 0) return null;
    return TextInsightsAnalyzer.analyze(tokens);
  }, [tokens]);

  if (!insights) return null;

  const { subjects, actions, features } = insights;
  const hasAnyTopics =
    subjects.length > 0 || actions.length > 0 || features.length > 0;

  if (!hasAnyTopics) {
    return null;
  }

  const renderTopicTags = (items: TopicItem[], tagClassName: string) => (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item.title}
          title={`Слова в тексте: ${item.matchedWords.join(', ')}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-default ${tagClassName}`}
        >
          <span>{item.title}</span>
          {item.matchedWords.length > 1 && (
            <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-white/80 dark:bg-black/30 font-semibold">
              {item.matchedWords.length}
            </span>
          )}
        </span>
      ))}
    </div>
  );

  return (
    <section
      aria-label="Общие понятия и категории"
      className="w-full rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/50 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
            Общие понятия и категории
          </h2>
          <span className="text-xs text-gray-400 dark:text-gray-500">
            Ближайшие гиперонимы слов в RuWordNet
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Существительные — Синий (blue-500) */}
          {subjects.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <span className="w-2.5 h-0.5 bg-blue-500 inline-block" />
                Предметы и понятия
              </span>
              {renderTopicTags(
                subjects,
                'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60 dark:hover:bg-blue-900/50'
              )}
            </div>
          )}

          {/* 2. Глаголы — Зелёный (green-500) */}
          {actions.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <span className="w-2.5 h-0.5 bg-green-500 inline-block" />
                Действия и процессы
              </span>
              {renderTopicTags(
                actions,
                'bg-green-50 text-green-700 border-green-200 hover:bg-green-100 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800/60 dark:hover:bg-green-900/50'
              )}
            </div>
          )}

          {/* 3. Прилагательные — Фиолетовый (purple-500) */}
          {features.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <span className="w-2.5 h-0.5 bg-purple-500 inline-block" />
                Признаки и качества
              </span>
              {renderTopicTags(
                features,
                'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60 dark:hover:bg-purple-900/50'
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
