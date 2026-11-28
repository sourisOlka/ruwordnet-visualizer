// @ts-ignore
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { MorphAnalyzer, WordFormVariant } from '@/app/lib/MorphAnalyzer';

const dbPath = path.join(process.cwd(), 'data', 'wordnet_ru.db');
const db = new DatabaseSync(dbPath, { readOnly: true });

export interface SynsetItem {
  pos: string;
  def?: string;
  synonyms: string[];
  up: string[][];
  down: string[][];
}

export interface WordToken {
  index: number;
  text: string;
  isWord: boolean;
  variants?: WordFormVariant[];
  entries?: SynsetItem[];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text = body?.text;

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Текст не передан' },
        { status: 400 }
      );
    }

    if (text.length > 15000) {
      return NextResponse.json(
        { success: false, error: 'Текст слишком длинный (максимум 15 000 символов)' },
        { status: 400 }
      );
    }

    // 1. Разбираем текст через наш класс MorphAnalyzer
    const { tokens: analyzedTokens, uniqueLemmas } = await MorphAnalyzer.analyzeText(text);

    const lemmaToIds = new Map<string, number[]>();
    const allSynsetIds = new Set<number>();

    // 2. Ищем ID синсетов в dictionary по уникальным леммам
    if (uniqueLemmas.length > 0) {
      const chunkSize = 500;
      for (let i = 0; i < uniqueLemmas.length; i += chunkSize) {
        const chunk = uniqueLemmas.slice(i, i + chunkSize);
        const placeholders = chunk.map(() => '?').join(',');
        const stmt = db.prepare(
          `SELECT lemma, ids FROM dictionary WHERE lemma IN (${placeholders})`
        );

        const rows = stmt.all(...chunk) as { lemma: string; ids: string }[];
        for (const row of rows) {
          const ids: number[] = JSON.parse(row.ids);
          lemmaToIds.set(row.lemma, ids);
          ids.forEach((id) => allSynsetIds.add(id));
        }
      }
    }

    // 3. Загружаем сами синсеты из таблицы synsets
    const synsetsMap = new Map<number, SynsetItem>();
    const idsArray = Array.from(allSynsetIds);

    if (idsArray.length > 0) {
      const chunkSize = 500;
      for (let i = 0; i < idsArray.length; i += chunkSize) {
        const chunk = idsArray.slice(i, i + chunkSize);
        const placeholders = chunk.map(() => '?').join(',');
        const stmt = db.prepare(
          `SELECT id, data FROM synsets WHERE id IN (${placeholders})`
        );

        const rows = stmt.all(...chunk) as { id: number; data: string }[];
        for (const row of rows) {
          const raw = JSON.parse(row.data);
          synsetsMap.set(row.id, {
            pos: raw.p,
            def: raw.t,
            synonyms: raw.s || [],
            up: raw.u || [],
            down: raw.d || [],
          });
        }
      }
    }

    // 4. Собираем итоговый массив токенов для фронтенда
    const resultTokens: WordToken[] = analyzedTokens.map((token) => {
      if (!token.isSuitable) {
        return {
          index: token.index,
          text: token.original,
          isWord: Boolean(token.cleanWord),
        };
      }

      // Собираем уникальные синсеты для всех подходящих лемм и частей речи этого слова
      const matchedSynsetsMap = new Map<number, SynsetItem>();

      for (const variant of token.variants) {
        const ids = lemmaToIds.get(variant.lemma);
        if (!ids) continue;

        for (const id of ids) {
          const synset = synsetsMap.get(id);
          if (!synset) continue;

          // Оставляем синсет, только если его часть речи (raw.p) совпадает с частью речи из az
          if (synset.pos === variant.pos) {
            matchedSynsetsMap.set(id, synset);
          }
        }
      }

      const entries = Array.from(matchedSynsetsMap.values());

      return {
        index: token.index,
        text: token.original,
        isWord: true,
        variants: token.variants,
        entries: entries.length > 0 ? entries : undefined,
      };
    });

    return NextResponse.json({
      success: true,
      data: resultTokens,
    });
  } catch (error) {
    console.error('Ошибка в /api/wordnet:', error);
    return NextResponse.json(
      { success: false, error: 'Ошибка при обработке текста на сервере' },
      { status: 500 }
    );
  }
}
