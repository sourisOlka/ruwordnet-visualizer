export interface RuWordNetEntry {
  pos: string; // 'N' | 'V' | 'Adj' | 'Adv'
  def?: string;
  synonyms: string[];
  up: string[][];
  down: string[][];
}

export interface AnalyzedTokenNode {
  index: number;
  text: string;
  isWord: boolean;
  variants?: {
    lemma: string;
    pos: string;
    case: string | null;
  }[];
  entries?: RuWordNetEntry[];
}

export interface TopicItem {
  title: string;
  pos: 'N' | 'V' | 'Adj';
  score: number;
  matchedWords: string[];
}

export interface TextInsightsResult {
  subjects: TopicItem[];   // О ком и о чём (существительные N)
  actions: TopicItem[];    // Что происходит (глаголы V)
  features: TopicItem[];   // Качества и свойства (прилагательные Adj)
}

export class TextInsightsAnalyzer {
  // Слишком общие корни RuWordNet, которые не несут конкретики как тема
  private static readonly STOP_TOPICS = new Set([
    'сущность', 'объект', 'предмет', 'явление', 'вещество', 'пространство',
    'время', 'часть', 'состояние', 'свойство', 'признак',
    'быть', 'делать', 'сделать', 'поделать', 'стать', 'становиться',
    'находиться', 'иметь', 'осуществлять', 'производить', 'совершать',
    'такой', 'какой', 'всякий', 'определенный', 'определённый'
  ]);

  public static analyze(tokens: AnalyzedTokenNode[]): TextInsightsResult {
    return {
      subjects: this.extractTopicsByPos(tokens, 'N', 4),
      actions: this.extractTopicsByPos(tokens, 'V', 4),
      features: this.extractTopicsByPos(tokens, 'Adj', 3),
    };
  }

  private static extractTopicsByPos(
    tokens: AnalyzedTokenNode[],
    targetPos: 'N' | 'V' | 'Adj',
    limit: number
  ): TopicItem[] {
    const topicMap = new Map<string, { score: number; words: Set<string> }>();

    for (const token of tokens) {
      if (!token.isWord || !token.entries || token.entries.length === 0) continue;

      const matchingEntries = token.entries.filter((e) => e.pos === targetPos);
      if (matchingEntries.length === 0) continue;

      // Мягко снижаем вес многозначных слов, чтобы редкие омонимы не выходили на 1-е место
      const entryWeight = 1 / Math.sqrt(matchingEntries.length);

      const variant = token.variants?.find((v) => v.pos === targetPos);
      const baseWord = (
        variant?.lemma ||
        token.variants?.[0]?.lemma ||
        token.text
      )
        .toLowerCase()
        .replace(/[^а-яёa-z-]+/gi, '');

      if (!baseWord) continue;

      const seenForThisToken = new Set<string>();

      for (const entry of matchingEntries) {
        if (!entry.up) continue;

        for (const hypernymGroup of entry.up) {
          const mainHypernym = Array.isArray(hypernymGroup)
            ? hypernymGroup?.[0]?.toLowerCase().trim()
            : String(hypernymGroup).toLowerCase().trim();

          if (!mainHypernym || this.STOP_TOPICS.has(mainHypernym)) continue;
          if (seenForThisToken.has(mainHypernym)) continue;

          seenForThisToken.add(mainHypernym);

          const current = topicMap.get(mainHypernym) || {
            score: 0,
            words: new Set<string>(),
          };
          current.score += entryWeight;
          current.words.add(baseWord);
          topicMap.set(mainHypernym, current);
        }
      }
    }

    return Array.from(topicMap.entries())
      .map(([title, data]) => ({
        title,
        pos: targetPos,
        score: Number(data.score.toFixed(2)),
        matchedWords: Array.from(data.words),
      }))
      .sort((a, b) => {
        // Сначала темы, которые объединяют 2 и более разных слов из текста
        if (b.matchedWords.length !== a.matchedWords.length) {
          return b.matchedWords.length - a.matchedWords.length;
        }
        return b.score - a.score;
      })
      .slice(0, limit);
  }
}
