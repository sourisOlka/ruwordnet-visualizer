import { WordNetAnalyzer } from '@/components/wordnet/WordNetAnalyzer';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50 font-sans dark:bg-gray-900 dark:text-gray-100">
      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
              Семантический анализатор текста
            </h1>
            <p className="mt-3 text-lg text-gray-500 dark:text-gray-400">
              Введите русский текст, чтобы выделить значимые слова и изучить их связи, синонимы и иерархию в RuWordNet.
            </p>
          </div>

          <WordNetAnalyzer />
        </div>
      </main>

      <footer className="border-t border-gray-200 dark:border-gray-800 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center text-xs text-gray-500 dark:text-gray-400 space-y-1.5">
          <p className="font-medium text-gray-700 dark:text-gray-300">
            © 2026 Горобец О.А.{' '}
            <a
              href="https://github.com/sourisOlka/ruwordnet-visualizer"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              GitHub проекта
            </a>
          </p>
          <p>
            В проекте используется модифицированная база данных тезауруса{' '}
            <a
              href="https://ruwordnet.ru/ru"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
            >
              RuWordNet
            </a>{' '}
            (Н. В. Лукашевич и др.), распространяемая по лицензии{' '}
            <a
              href="https://creativecommons.org"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
            >
              CC BY-SA 4.0
            </a>
            .
          </p>
          <p>
            Данные преобразованы и оптимизированы для быстрого поиска; оригинальные права на лексическую базу данных принадлежат правообладателям RuWordNet.
          </p>
        </div>
      </footer>
    </div>
  );
}
