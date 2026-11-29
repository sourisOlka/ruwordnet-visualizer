import { MutableRefObject } from 'react';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { WordToken } from '@/types/types';

export const wordHighlightPluginKey = new PluginKey('wordnetHighlight');

const COLOR_MAP: Record<string, string> = {
  N: 'decoration-blue-500 hover:bg-blue-100/70 dark:hover:bg-blue-900/40',
  V: 'decoration-green-500 hover:bg-green-100/70 dark:hover:bg-green-900/40',
  Adj: 'decoration-purple-500 hover:bg-purple-100/70 dark:hover:bg-purple-900/40',
  Adv: 'decoration-yellow-500 hover:bg-yellow-100/70 dark:hover:bg-yellow-900/40',
};

function extractWord(text: string): string | undefined {
  const matched = text.match(/[а-яА-ЯёЁa-zA-Z-]+/);
  return matched?.at(0)?.toLowerCase();
}

export const WordNetHighlightExtension = Extension.create<{
  tokensRef: MutableRefObject<WordToken[]>;
  onSelectToken: (token: WordToken) => void;
}>({
  name: 'wordnetHighlight',

  addProseMirrorPlugins() {
    const { tokensRef, onSelectToken } = this.options;

    return [
      new Plugin({
        key: wordHighlightPluginKey,
        state: {
          init() {
            return DecorationSet.empty;
          },
          apply(tr, oldSet) {
            const newTokens: WordToken[] | undefined = tr.getMeta(wordHighlightPluginKey);
            const tokens = newTokens ?? tokensRef.current;

            if (!newTokens && !tr.docChanged) return oldSet;
            if (!tokens || tokens.length === 0) return DecorationSet.empty;

            const matchedMap = new Map<string, WordToken>();
            for (const t of tokens) {
              if (t.entries && t.entries.length > 0) {
                const clean = extractWord(t.text);
                if (clean) matchedMap.set(clean, t);
              }
            }

            if (matchedMap.size === 0) return DecorationSet.empty;

            const decorations: Decoration[] = [];

            tr.doc.descendants((node, pos) => {
              if (!node.isText || !node.text) return;

              const regex = /[а-яА-ЯёЁa-zA-Z-]+/g;
              let match: RegExpExecArray | null;

              while ((match = regex.exec(node.text)) !== null) {
                const matchedWord = match.at(0);
                if (!matchedWord) continue;

                const wordLower = matchedWord.toLowerCase();
                const tokenData = matchedMap.get(wordLower);

                if (tokenData && tokenData.entries && tokenData.entries.length > 0) {
                  const from = pos + match.index;
                  const to = from + matchedWord.length;
                  const primaryPos = tokenData.entries.at(0)?.pos;
                  const colorClass =
                    (primaryPos && COLOR_MAP[primaryPos]) || 'decoration-indigo-500';

                  decorations.push(
                    Decoration.inline(from, to, {
                      class: `underline decoration-2 underline-offset-4 rounded-sm cursor-pointer transition-colors ${colorClass}`,
                      'data-word-clean': wordLower,
                    })
                  );
                }
              }
            });

            return DecorationSet.create(tr.doc, decorations);
          },
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
          /*handleClick(_view, _pos, event) {
            const target = event.target as HTMLElement | null;
            const cleanWord = target?.getAttribute('data-word-clean');
            if (!cleanWord) return false;

            const found = tokensRef.current.find((t) => {
              const c = extractWord(t.text);
              return c === cleanWord && t.entries && t.entries.length > 0;
            });

            if (found) {
              onSelectToken(found);
              return true;
            }
            return false;
          },*/
          handleDOMEvents: {
            click(_view, event) {
              const target = event.target as HTMLElement | null;
              const wordEl = target?.closest('[data-word-clean]') as HTMLElement | null;
              const cleanWord = wordEl?.getAttribute('data-word-clean');
              if (!cleanWord) return false;

              const found = tokensRef.current.find((t) => {
                const c = extractWord(t.text);
                return c === cleanWord && t.entries && t.entries.length > 0;
              });

              if (found) {
                onSelectToken(found);
                return true;
              }
              return false;
            },
            touchend(_view, event) {
              const selection = window.getSelection();
              if (selection && selection.toString().length > 0) return false;

              const target = event.target as HTMLElement | null;
              const wordEl = target?.closest('[data-word-clean]') as HTMLElement | null;
              const cleanWord = wordEl?.getAttribute('data-word-clean');
              if (!cleanWord) return false;

              const found = tokensRef.current.find((t) => {
                const c = extractWord(t.text);
                return c === cleanWord && t.entries && t.entries.length > 0;
              });

              if (found) {
                onSelectToken(found);
                return true;
              }
              return false;
            },
          },
        },
      }),
    ];
  },
});
