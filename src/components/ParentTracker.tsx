import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  BarChart3,
  RotateCcw,
  Sparkles,
  Volume2,
  Mic,
  Award,
  Search,
  Globe,
  BookOpen,
} from 'lucide-react';
import {
  VocabItem,
  ParentStatsMap,
  SupportedLanguage,
  DEFAULT_ACTIVE_LANGUAGES,
  LANGUAGE_CONFIG,
} from '../types';

interface ParentTrackerProps {
  vocabList: VocabItem[];
  stats: ParentStatsMap;
  onResetStats: () => void;
  activeLanguages?: SupportedLanguage[];
  onOpenLanguageSelector?: () => void;
  onOpenVocabManager?: () => void;
}

export const ParentTracker: React.FC<ParentTrackerProps> = ({
  vocabList,
  stats,
  onResetStats,
  activeLanguages = DEFAULT_ACTIVE_LANGUAGES,
  onOpenLanguageSelector,
  onOpenVocabManager,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Compute aggregate statistics
  let totalHeard = 0;
  let totalSpoken = 0;

  vocabList.forEach((item) => {
    const itemStat = stats[item.id] || { heard: 0, spoken: 0 };
    totalHeard += itemStat.heard;
    totalSpoken += itemStat.spoken;
  });

  const responseRate =
    totalHeard > 0 ? Math.round((totalSpoken / totalHeard) * 100) : 0;

  // Extract unique categories
  const categories = Array.from(
    new Set(vocabList.map((item) => item.category))
  );

  // Filter vocabulary
  const filteredVocab = vocabList.filter((item) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      item.en.text.toLowerCase().includes(term) ||
      (item.es && item.es.text.toLowerCase().includes(term)) ||
      (item.de && item.de.text.toLowerCase().includes(term)) ||
      (item.fr && item.fr.text.toLowerCase().includes(term)) ||
      (item.it && item.it.text.toLowerCase().includes(term)) ||
      (item.hi && item.hi.text.toLowerCase().includes(term)) ||
      (item.sd && item.sd.text.toLowerCase().includes(term)) ||
      (item.zh && item.zh.text.toLowerCase().includes(term)) ||
      (item.category && item.category.toLowerCase().includes(term)) ||
      String(item.id).includes(term);
    const matchesCat =
      selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div
      id="parent-tracker-panel"
      className="w-full max-w-4xl mx-auto mt-8 bg-white rounded-[32px] border border-[#e4e3d5]/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] overflow-hidden transition-all duration-300"
    >
      {/* Panel Header & Collapsible Toggle Bar */}
      <button
        id="parent-tracker-toggle-btn"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-[#42473e] text-white p-4 sm:p-5 flex items-center justify-between hover:bg-[#383d35] transition"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#b2c9ab]/20 text-[#b2c9ab] rounded-2xl border border-[#b2c9ab]/30">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                Parental Progress Tracking Dashboard
              </h2>
              <span className="hidden sm:inline-flex bg-[#b2c9ab]/20 text-[#b2c9ab] border border-[#b2c9ab]/30 text-[11px] font-black px-2.5 py-0.5 rounded-full">
                Real-Time Vocabulary Analytics
              </span>
            </div>
            <p className="text-xs text-[#cfcfc4] font-medium">
              Monitor heard repetitions, verbal responses, and language acquisition milestones
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-3 text-xs">
            <span className="bg-white/10 px-3 py-1.5 rounded-full font-semibold">
              Heard: <strong className="text-[#a8dadc]">{totalHeard}</strong>
            </span>
            <span className="bg-white/10 px-3 py-1.5 rounded-full font-semibold">
              Spoken: <strong className="text-[#b2c9ab]">{totalSpoken}</strong>
            </span>
            <span className="bg-[#b2c9ab]/30 px-3 py-1.5 rounded-full font-black text-[#b2c9ab]">
              {responseRate}% Engagement
            </span>
          </div>

          <div className="p-2 rounded-full bg-white/10 text-white">
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </button>

      {/* Expanded Dashboard Content */}
      {isOpen && (
        <div className="p-5 sm:p-6 bg-[#fdfcf7] border-t border-[#eceae0]">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
            <div className="bg-white p-4 rounded-2xl border border-[#eceae0] shadow-sm flex flex-col items-center text-center">
              <div className="p-2 bg-[#edf6f7] text-[#3b7d80] rounded-xl mb-1.5">
                <Volume2 className="w-5 h-5" />
              </div>
              <span className="text-2xl sm:text-3xl font-black text-[#333]">
                {totalHeard}
              </span>
              <span className="text-[11px] font-bold text-[#888] uppercase tracking-wide">
                Total Words Heard
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#eceae0] shadow-sm flex flex-col items-center text-center">
              <div className="p-2 bg-[#f0f7ef] text-[#4a6b5d] rounded-xl mb-1.5">
                <Mic className="w-5 h-5" />
              </div>
              <span className="text-2xl sm:text-3xl font-black text-[#4a6b5d]">
                {totalSpoken}
              </span>
              <span className="text-[11px] font-bold text-[#888] uppercase tracking-wide">
                Total Words Spoken
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#eceae0] shadow-sm flex flex-col items-center text-center">
              <div className="p-2 bg-[#fbf0ec] text-[#c86b4f] rounded-xl mb-1.5">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-2xl sm:text-3xl font-black text-[#c86b4f]">
                {responseRate}%
              </span>
              <span className="text-[11px] font-bold text-[#888] uppercase tracking-wide">
                Engagement Rate
              </span>
            </div>
          </div>

          {/* Active Languages Options Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-[#eceae0] mb-3 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#777] uppercase tracking-wider">
                Active Languages ({activeLanguages.length}):
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {activeLanguages.map((lang) => {
                  const cfg = LANGUAGE_CONFIG[lang] || LANGUAGE_CONFIG.en;
                  return (
                    <span
                      key={lang}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#f7f6ed] text-[#444] border border-[#eceae0]"
                    >
                      <span>{cfg.flag}</span>
                      <span>{cfg.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {onOpenLanguageSelector && (
              <button
                type="button"
                id="parent-tracker-change-lang-btn"
                onClick={onOpenLanguageSelector}
                className="flex items-center gap-1.5 bg-[#f0f7ef] hover:bg-[#e4f1e2] text-[#4a6b5d] font-bold px-3.5 py-1.5 rounded-full border border-[#b2c9ab]/40 text-xs shadow-xs transition active:scale-95"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Change Languages</span>
              </button>
            )}
          </div>

          {/* Table Controls (Search, Filter, Vocabulary Manager, Reset) in Next Line */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-1">
              <div className="relative flex-1 sm:w-60">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#999]" />
                <input
                  id="vocab-search-input"
                  type="text"
                  placeholder="Search word in any language..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#eceae0] rounded-full focus:outline-none focus:ring-2 focus:ring-[#b2c9ab] font-medium"
                />
              </div>

              <select
                id="vocab-category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-sm bg-white border border-[#eceae0] rounded-full px-4 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-[#b2c9ab]"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              {onOpenVocabManager && (
                <button
                  type="button"
                  id="parent-tracker-vocab-btn"
                  onClick={onOpenVocabManager}
                  className="flex items-center gap-1.5 bg-[#fbf0ec] hover:bg-[#f5e0d8] text-[#c86b4f] font-bold px-3.5 py-2 rounded-full border border-[#e29578]/40 text-xs shadow-sm transition active:scale-95"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Vocabulary</span>
                </button>
              )}
              <button
                id="reset-stats-btn"
                onClick={onResetStats}
                className="flex items-center gap-1.5 bg-[#fbf0ec] hover:bg-[#f5e0d8] text-[#c86b4f] font-bold px-3.5 py-2 rounded-full border border-[#e29578]/40 text-xs shadow-sm transition active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Progress Breakdown Table */}
          <div className="bg-white rounded-2xl border border-[#eceae0] shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse" id="parent-stats-table">
              <thead>
                <tr className="bg-[#f7f6ed] text-[#4a4a4a] text-xs font-black uppercase tracking-wider border-b border-[#eceae0]">
                  <th className="py-3 px-4">Item & Emoji</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">{activeLanguages.length}-Language Translations</th>
                  <th className="py-3 px-3 text-center">Heard</th>
                  <th className="py-3 px-3 text-center">Spoken</th>
                  <th className="py-3 px-4 text-center">Response %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0eee4] text-sm">
                {filteredVocab.map((item) => {
                  const itemStat = stats[item.id] || { heard: 0, spoken: 0 };
                  const itemRate =
                    itemStat.heard > 0
                      ? Math.round((itemStat.spoken / itemStat.heard) * 100)
                      : 0;

                  return (
                    <tr key={item.id} className="hover:bg-[#fbfbf6] transition">
                      <td className="py-3 px-4 font-bold text-[#333]">
                        <div className="flex items-center gap-2.5">
                          <div className="relative flex items-center justify-center">
                            <span className="text-2xl">{item.emoji}</span>
                            {item.colorHex && (
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white shadow-xs absolute -bottom-0.5 -right-0.5"
                                style={{ backgroundColor: item.colorHex }}
                              />
                            )}
                          </div>
                          <div>
                            <div className="font-black text-[#333] flex items-center gap-1.5">
                              <span>{item.en.text}</span>
                              {item.visualItem && (
                                <span className="text-xs text-[#888] font-normal">
                                  ({item.visualItem})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="bg-[#f7f6ed] text-[#555] px-2.5 py-1 rounded-full text-xs font-bold border border-[#eceae0]">
                          {item.category}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-xs space-y-1">
                        {activeLanguages.map((lang) => {
                          const langEntry = (item as any)[lang] || item.en;
                          return (
                            <div key={lang} className="flex items-center gap-1.5">
                              <span className="font-bold text-[10px] text-[#777] uppercase w-5">
                                {lang}:
                              </span>
                              <span className="font-semibold text-[#444]">
                                {langEntry.text}
                              </span>
                              {(langEntry.roman || langEntry.phonetic) && (
                                <span className="text-[10px] text-[#888] italic">
                                  ({langEntry.roman || langEntry.phonetic})
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-8 font-black text-[#3b7d80] bg-[#edf6f7] border border-[#a8dadc] px-2.5 py-1 rounded-full text-xs">
                          {itemStat.heard}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-8 font-black text-[#4a6b5d] bg-[#f0f7ef] border border-[#b2c9ab] px-2.5 py-1 rounded-full text-xs">
                          {itemStat.spoken}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <div className="w-20 bg-[#f0eee4] h-2 rounded-full overflow-hidden border border-[#e4e3d5]">
                            <div
                              className="h-full bg-[#b2c9ab] rounded-full transition-all duration-300"
                              style={{ width: `${itemRate}%` }}
                            />
                          </div>
                          <span className="text-xs font-black text-[#4a6b5d]">
                            {itemRate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
