'use client';

import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import Placeholder from '@tiptap/extension-placeholder';
import { WordToken } from '@/types/types';
import { WordNetHighlightExtension, wordHighlightPluginKey } from '@/services/wordHighlightPlugin';

interface WordNetEditorProps {
  tokens: WordToken[];
  loading: boolean;
  onTextChange: (text: string) => void;
  onSelectToken: (token: WordToken) => void;
}

export function WordNetEditor({
  tokens,
  loading,
  onTextChange,
  onSelectToken,
}: WordNetEditorProps) {
  const tokensRef = useRef<WordToken[]>(tokens);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      Document,
      Paragraph,
      Text,
      Placeholder.configure({
        placeholder:
          'Начните печатать русский текст... Например: Однажды осенью поднялся сильный ветер.',
      }),
      WordNetHighlightExtension.configure({
        tokensRef,
        onSelectToken,
      }),
    ],
    editorProps: {
      attributes: {
        class:
          'min-h-[160px] w-full px-4 py-3 text-lg leading-relaxed text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500',
      },
    },
    onUpdate({ editor }) {
      onTextChange(editor.getText({ blockSeparator: '\n' }));
    },
  });

  // Обновляем декорации в редакторе, когда приходят новые токены с сервера
  useEffect(() => {
    tokensRef.current = tokens;
    if (editor && !editor.isDestroyed) {
      editor.view.dispatch(editor.state.tr.setMeta(wordHighlightPluginKey, tokens));
    }
  }, [tokens, editor]);

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Редактор текста (нажмите на подчёркнутое слово для просмотра связей):
        </span>
        {loading && (
          <span className="text-sm text-indigo-600 dark:text-indigo-400 animate-pulse">
            Анализирую...
          </span>
        )}
      </div>

      <EditorContent editor={editor} />

      <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-blue-500 inline-block" /> Существительное
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-green-500 inline-block" /> Глагол
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-purple-500 inline-block" /> Прилагательное
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-yellow-500 inline-block" /> Наречие
        </span>
      </div>
    </div>
  );
}
