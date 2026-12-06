import { useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { ExamView } from './components/ExamView';
import { FlashcardView } from './components/FlashcardView';
import { MemoryDrillView, type MemoryMode } from './components/MemoryDrillView';
import { Navbar } from './components/Navbar';
import { NotebookView } from './components/NotebookView';
import { PracticeView } from './components/PracticeView';
import { SearchView } from './components/SearchView';
import { TOTAL_EXPECTED_QUESTIONS } from './data/metadata';
import { ALL_QUESTIONS } from './data/questions';
import { useProgress } from './hooks/useProgress';
import { useTheme } from './hooks/useTheme';
import type { AppTab } from './types/quiz';

export default function App() {
  const { isDark, toggleTheme } = useTheme();
  const {
    progress,
    recordAnswer,
    toggleBookmark,
    setFlashcardMastered,
    addExamAttempt,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useProgress();

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('I.1');
  const [jumpQuestionId, setJumpQuestionId] = useState<number | null>(null);
  const [flashcardDeck, setFlashcardDeck] = useState<string>('ALL');
  const [memoryInitialMode, setMemoryInitialMode] = useState<MemoryMode>('drill');
  const [memoryModeSignal, setMemoryModeSignal] = useState<number>(0);

  const handleOpenTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setJumpQuestionId(null);
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToQuestion = (topicId: string, questionId: number) => {
    setSelectedTopicId(topicId);
    setJumpQuestionId(questionId);
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPracticeSet = (setKey: 'WRONG' | 'BOOKMARKED') => {
    setSelectedTopicId(setKey);
    setJumpQuestionId(null);
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFlashcardSet = (setKey: 'WRONG' | 'BOOKMARKED') => {
    setFlashcardDeck(setKey);
    setActiveTab('flashcard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: AppTab) => {
    if (tab === 'memory') {
      setMemoryInitialMode('drill');
      setMemoryModeSignal((s) => s + 1);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenConfusable = () => {
    setMemoryInitialMode('confusable');
    setMemoryModeSignal((s) => s + 1);
    setActiveTab('memory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface-light text-slate-900 transition-colors dark:bg-surface-dark dark:text-slate-100">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        loadedCount={ALL_QUESTIONS.length}
        totalExpected={TOTAL_EXPECTED_QUESTIONS}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-12">
        {activeTab === 'dashboard' && (
          <DashboardView
            progress={progress}
            onOpenTopic={handleOpenTopic}
            onNavigate={handleSelectTab}
            onOpenConfusable={handleOpenConfusable}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeView
            selectedTopicId={selectedTopicId}
            initialQuestionId={jumpQuestionId}
            onSelectTopic={(id) => {
              setSelectedTopicId(id);
              setJumpQuestionId(null);
            }}
            progress={progress}
            onRecordAnswer={recordAnswer}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === 'memory' && (
          <MemoryDrillView
            progress={progress}
            onRecordAnswer={recordAnswer}
            onToggleBookmark={toggleBookmark}
            initialMode={memoryInitialMode}
            modeSignal={memoryModeSignal}
          />
        )}

        {activeTab === 'flashcard' && (
          <FlashcardView
            initialDeck={flashcardDeck}
            progress={progress}
            onSetMastered={setFlashcardMastered}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === 'exam' && (
          <ExamView onSaveAttempt={addExamAttempt} onRecordAnswer={recordAnswer} />
        )}

        {activeTab === 'search' && (
          <SearchView
            progress={progress}
            onToggleBookmark={toggleBookmark}
            onJumpToQuestion={handleJumpToQuestion}
          />
        )}

        {activeTab === 'notebook' && (
          <NotebookView
            progress={progress}
            onExportJson={exportProgressJson}
            onImportJson={importProgressJson}
            onResetProgress={resetProgress}
            onOpenPracticeSet={handleOpenPracticeSet}
            onOpenFlashcardSet={handleOpenFlashcardSet}
            onJumpToQuestion={handleJumpToQuestion}
          />
        )}
      </main>

      <footer className="hidden border-t border-slate-200/80 bg-white/70 py-5 text-center text-xs text-slate-500 dark:border-army-800/80 dark:bg-army-950/60 dark:text-slate-400 lg:block">
        <div className="mx-auto max-w-7xl px-6">
          Ôn tập Ngân hàng 1.328 câu hỏi môn Giáo dục Quốc phòng và An ninh (V5) · Biên soạn: Phạm
          Anh Vĩnh – 0365750121 – Đại học Sài Gòn.
        </div>
      </footer>
    </div>
  );
}
