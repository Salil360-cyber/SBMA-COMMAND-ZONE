import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  User,
  Send,
  Sparkles,
  ArrowRight,
  TrendingUp,
  BarChart3,
  Cpu,
  Trash2,
  Loader2,
  Database,
  HelpCircle,
  ChevronDown,
  Table as TableIcon,
  CheckCircle2,
  PlayCircle,
  AlertCircle,
} from 'lucide-react';
import { Dataset, ChatMessage, StructuredQueryPlan } from '../../types/dataset';
import { InteractiveChart } from '../charts/InteractiveChart';
import { generateQueryPlan } from '../../utils/queryPlanner';
import {
  executeQueryPlan,
  validateQueryPlan,
  runAnalyticalEngineSelfTest,
} from '../../utils/analyticalEngine';

interface AnalystViewProps {
  dataset: Dataset;
}

export const AnalystView: React.FC<AnalystViewProps> = ({ dataset }) => {
  const { profile, data, kpis } = dataset;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: `Hello! I am your SBMA AI Analyst powered by our dual-layer deterministic analytics engine and Gemini. I execute multi-metric and grouped mathematical calculations directly against the **${profile.rowCount.toLocaleString()} records** in **${dataset.name}**. What would you like to calculate?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      calculationBasis: 'Direct row-level deterministic execution engine initialized.',
      dataBasis: `Columns: ${profile.columns.map((c) => c.name).join(', ')}`,
      recommendation: 'Try selecting one of the suggested query chips below or ask multi-metric questions.',
    },
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastPlan, setLastPlan] = useState<StructuredQueryPlan | null>(null);
  const [selfTestReport, setSelfTestReport] = useState<any | null>(null);
  const [showSelfTestModal, setShowSelfTestModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Suggested prompt chips dynamically tailored to dataset domain
  const getSuggestedQueries = (): string[] => {
    if (profile.domain === 'healthcare') {
      return [
        'Calculate total patients, average Patient Age, average Patient Waittime, median Patient Waittime, minimum Patient Waittime, maximum Patient Waittime, and admission rate.',
        'What is the average Patient Waittime for each Department Referral? Include missing referral as Unknown.',
        'Show the number of patients for each Department Referral.',
        'Show monthly patient count using Patient Admission Date.',
        'Calculate the correlation between Patient Age and Patient Waittime.',
        'Show missing values and missing percentages for every column.',
        'Compare admission rate by Department Referral.',
      ];
    }

    if (profile.domain === 'aviation') {
      return [
        'Compare all airlines by average delay.',
        'Which route has the highest average delay?',
        'Show flight volume over time.',
        'Show missing values and missing percentages for every column.',
      ];
    }

    if (profile.domain === 'ecommerce') {
      const dim = profile.dimensionCols[0] || 'Category';
      const metric = profile.metricCols[0] || 'Sales';
      return [
        `What is the total ${metric} for each ${dim}?`,
        `Which ${dim} has the highest ${metric}?`,
        'Show missing values and missing percentages for every column.',
        profile.dateCols[0] ? `Show ${metric} over time.` : `What is the average ${metric}?`,
      ];
    }

    // Generic domain
    const dim = profile.dimensionCols[0];
    const metric = profile.metricCols[0];
    const suggestions: string[] = [];
    if (dim && metric) {
      suggestions.push(`What is the average ${metric} for each ${dim}?`);
      suggestions.push(`Which ${dim} has the highest ${metric}?`);
    }
    if (metric) {
      suggestions.push(`What is the average ${metric}?`);
    }
    if (profile.dateCols[0]) {
      suggestions.push('Show volume over time.');
    }
    suggestions.push('Show missing values and missing percentages for every column.');
    return suggestions;
  };

  const suggestedQueries = getSuggestedQueries();

  // Run the Developer Automated Self-Test (Requirement 18)
  const handleRunSelfTest = () => {
    const report = runAnalyticalEngineSelfTest(data, profile);
    setSelfTestReport(report);
    setShowSelfTestModal(true);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputQuery).trim();
    if (!query || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery('');
    setIsLoading(true);

    try {
      // 1. QUERY UNDERSTANDING & MULTI-METRIC PARSER (With follow-up context support)
      const plan = generateQueryPlan(query, profile, lastPlan || undefined);
      setLastPlan(plan);

      // 2. VALIDATION
      const validation = validateQueryPlan(plan, profile);
      if (!validation.valid) {
        const errorMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: validation.reason || 'Cannot calculate this metric because the required column does not exist.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          calculationBasis: 'Validation: Requested fields unavailable or incompatible.',
          dataBasis: `Inspected ${profile.columns.length} columns in ${dataset.name}.`,
          recommendation: `Available numeric metrics: ${profile.metricCols.join(', ') || 'N/A'}.`,
        };
        setMessages((prev) => [...prev, errorMsg]);
        setIsLoading(false);
        return;
      }

      // 3. DETERMINISTIC EXECUTION ON ACTUAL CANONICAL DATASET
      const executionResult = executeQueryPlan(plan, data, profile);

      // 4. OPTIONAL GEMINI EXPLANATION LAYER (Explaining the exact calculated numbers)
      let finalAnswer = executionResult.directAnswer;
      let finalRecommendation = executionResult.recommendation;
      let finalCalcBasis = executionResult.calculationDetails.formula || 'Row-level deterministic aggregation';
      const domainEntity =
        profile.domain === 'aviation'
          ? 'flight records'
          : profile.domain === 'healthcare'
          ? 'patient records'
          : profile.domain === 'hr'
          ? 'employee records'
          : profile.domain === 'logistics'
          ? 'shipment records'
          : 'records';
      let finalDataBasis = `${executionResult.calculationDetails.rowsAnalyzed.toLocaleString()} ${domainEntity} evaluated across ${dataset.name}.`;
      let aiExplanationStatus: 'available' | 'unavailable' | 'none' = 'none';

      try {
        const response = await fetch('/api/gemini/analyst', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: query,
            plan,
            executionResult,
            datasetSummary: {
              name: dataset.name,
              rowCount: profile.rowCount,
              domain: profile.domain,
            },
            history: messages.slice(-4).map((m) => ({ role: m.role, text: m.text })),
          }),
        });

        if (response.ok) {
          const aiData = await response.json();
          if (aiData.aiAvailable === false) {
            aiExplanationStatus = 'unavailable';
            finalAnswer = executionResult.directAnswer;
          } else if (aiData.answer && executionResult.success) {
            aiExplanationStatus = 'available';
            if (executionResult.intent === 'multi_metric_analysis' || executionResult.intent === 'metric_calculation') {
              finalAnswer = `${executionResult.directAnswer}\n\n**Executive Insight:**\n${aiData.answer}`;
            } else {
              finalAnswer = aiData.answer;
            }
            if (aiData.recommendation) {
              finalRecommendation = aiData.recommendation;
            }
            if (aiData.calculationBasis) {
              finalCalcBasis = aiData.calculationBasis;
            }
          }
        } else {
          aiExplanationStatus = 'unavailable';
          finalAnswer = executionResult.directAnswer;
        }
      } catch (geminiErr) {
        console.log('Gemini explanation call skipped/failed, preserving deterministic result:', geminiErr);
        aiExplanationStatus = 'unavailable';
        finalAnswer = executionResult.directAnswer;
      }

      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: finalAnswer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        calculationBasis: finalCalcBasis,
        dataBasis: finalDataBasis,
        recommendation: finalRecommendation,
        calculationDetails: executionResult.calculationDetails,
        tableResult: executionResult.tableResult,
        analyticalResult: executionResult.analyticalResult,
        chartSuggestion: executionResult.chartSuggestion,
        aiExplanationStatus,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: any) {
      console.error('Error executing query:', err);
      const fallbackMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: `Error calculating response: ${err.message || 'Execution failed.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setLastPlan(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: `Conversation cleared. I am ready for your next multi-metric or grouped question regarding **${dataset.name}**.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="flex-1 p-4 md:p-6 lg:p-8 flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto w-full select-text">
      {/* Analyst Header Card */}
      <div className="p-4 rounded-2xl bg-[#090e1f]/90 border border-purple-500/25 flex items-center justify-between shrink-0 mb-4 shadow-lg shadow-purple-950/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-purple-500/25 border border-purple-400/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-white tracking-tight uppercase font-mono">SBMA AI ANALYST</h2>
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                ● DETERMINISTIC CORE READY
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Querying <span className="font-semibold text-slate-300">{dataset.name}</span> ({profile.rowCount.toLocaleString()} rows • Domain: <span className="capitalize text-cyan-300 font-mono">{profile.domain}</span>)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Automated Self-Test Trigger Button (Requirement 18) */}
          <button
            onClick={handleRunSelfTest}
            className="px-2.5 py-1.5 rounded-lg bg-purple-900/40 hover:bg-purple-900/60 text-purple-200 border border-purple-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Run Engine Self-Test on Canonical Dataset"
          >
            <PlayCircle className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Engine Self-Test</span>
          </button>

          <button
            onClick={handleClearChat}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-xs transition-colors cursor-pointer"
            title="Clear Conversation"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 select-text custom-scrollbar">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center shrink-0 text-cyan-300 mt-1 shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[90%] sm:max-w-[85%] rounded-2xl p-4 text-xs space-y-3 leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-purple-700 to-indigo-700 text-white shadow-md shadow-purple-900/30 rounded-tr-none border border-purple-400/30'
                  : 'bg-[#090e1f]/95 border border-slate-800/90 text-slate-200 rounded-tl-none shadow-md'
              }`}
            >
              {/* Message text with basic markdown formatting */}
              <div className="space-y-1">
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              </div>

              {/* Truthful non-blocking notice if Gemini explanation was unavailable */}
              {msg.aiExplanationStatus === 'unavailable' && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-mono font-medium my-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>AI EXPLANATION TEMPORARILY UNAVAILABLE • DETERMINISTIC RESULTS VALIDATED</span>
                </div>
              )}

              {/* Exact Data Table Result (for Multi-KPI, Grouped, or Quality queries) */}
              {msg.tableResult && msg.tableResult.rows.length > 0 && (
                <div className="my-2 rounded-xl border border-slate-800 overflow-hidden bg-slate-950/90 shadow-inner">
                  <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] font-semibold text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <TableIcon className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Deterministic Calculation Table</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {msg.tableResult.rows.length} row(s)
                    </span>
                  </div>
                  <div className="max-h-64 overflow-y-auto overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-900/80 text-slate-400 font-semibold border-b border-slate-800 text-[10px] uppercase">
                        <tr>
                          {msg.tableResult.headers.map((h, idx) => (
                            <th key={idx} className="py-2 px-3 whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                        {msg.tableResult.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-800/30 transition-colors">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="py-2 px-3 whitespace-nowrap">
                                {String(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Suggested Mini-Chart inside bubble */}
              {msg.chartSuggestion && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 mt-2 space-y-2">
                  <span className="text-[11px] font-bold text-white uppercase tracking-wider">
                    {msg.chartSuggestion.title}
                  </span>
                  <InteractiveChart
                    type={msg.chartSuggestion.type}
                    data={msg.chartSuggestion.data}
                    xAxisLabel={msg.chartSuggestion.xAxisLabel}
                    yAxisLabel={msg.chartSuggestion.yAxisLabel}
                    height={180}
                    colorScheme="indigo"
                  />
                </div>
              )}

              {/* Expandable "Calculation Details" Section */}
              {msg.calculationDetails && (
                <details className="pt-2 border-t border-slate-800 text-[11px] font-mono group cursor-pointer">
                  <summary className="text-indigo-400 hover:text-indigo-300 font-semibold font-sans list-none flex items-center justify-between select-none py-0.5">
                    <span>Calculation Details</span>
                    <span className="text-[10px] text-slate-500 font-sans group-open:rotate-180 transition-transform">▼</span>
                  </summary>
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1.5 text-slate-300 text-[11px]">
                    <div>
                      <span className="text-slate-400 font-sans font-semibold">Intent: </span>
                      {msg.calculationDetails.intent}
                    </div>
                    {msg.calculationDetails.dimension && (
                      <div>
                        <span className="text-slate-400 font-sans font-semibold">Dimension: </span>
                        {msg.calculationDetails.dimension}
                      </div>
                    )}
                    {msg.calculationDetails.metric && (
                      <div>
                        <span className="text-slate-400 font-sans font-semibold">Metric(s): </span>
                        {msg.calculationDetails.metric}
                      </div>
                    )}
                    {msg.calculationDetails.aggregation && (
                      <div>
                        <span className="text-slate-400 font-sans font-semibold">Aggregation: </span>
                        {msg.calculationDetails.aggregation}
                      </div>
                    )}
                    <div>
                      <span className="text-slate-400 font-sans font-semibold">Rows analyzed: </span>
                      {msg.calculationDetails.rowsAnalyzed.toLocaleString()}
                    </div>
                    <div>
                      <span className="text-slate-400 font-sans font-semibold">Filters: </span>
                      {msg.calculationDetails.filters || 'None'}
                    </div>
                    {msg.calculationDetails.formula && (
                      <div>
                        <span className="text-slate-400 font-sans font-semibold">Formula: </span>
                        <code className="text-cyan-400 break-words">{msg.calculationDetails.formula}</code>
                      </div>
                    )}

                    {/* Multi-metric items list */}
                    {msg.calculationDetails.multiMetrics && msg.calculationDetails.multiMetrics.length > 1 && (
                      <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1">
                        <span className="text-slate-400 font-sans font-semibold">Calculated Metrics ({msg.calculationDetails.multiMetrics.length}):</span>
                        {msg.calculationDetails.multiMetrics.map((m, mIdx) => (
                          <div key={mIdx} className="text-[10px] text-slate-400">
                            • <span className="text-white">{m.metricName}</span>: <span className="text-cyan-300 font-bold">{m.formattedValue}</span> ({m.formula})
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              )}

              {/* Recommendation footnote */}
              {msg.recommendation && (
                <div className="flex items-start gap-1.5 pt-1 text-[11px] text-emerald-400/90">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{msg.recommendation}</span>
                </div>
              )}

              <div
                className={`text-[9px] font-mono text-right ${
                  msg.role === 'user' ? 'text-indigo-200' : 'text-slate-400'
                }`}
              >
                {msg.timestamp}
              </div>
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 text-slate-300 mt-1">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0 text-indigo-400">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span>Executing calculations on row-level dataset...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompts Chips */}
      <div className="pt-2 pb-2 flex items-center gap-2 overflow-x-auto text-xs no-scrollbar shrink-0">
        <span className="text-[10px] font-mono font-bold uppercase text-slate-400 shrink-0">DIRECTIVES:</span>
        {suggestedQueries.map((query, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(query)}
            disabled={isLoading}
            className="px-3 py-1 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-purple-500/40 text-[11px] font-mono shrink-0 transition-all cursor-pointer shadow-sm"
          >
            {query}
          </button>
        ))}
      </div>

      {/* Command-Line Inspired Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#090e1f]/95 border border-purple-500/30 focus-within:border-cyan-400 focus-within:shadow-[0_0_20px_rgba(6,182,212,0.25)] shrink-0 transition-all"
      >
        <span className="text-cyan-400 font-mono font-bold text-sm pl-3 select-none">❯</span>
        <input
          type="text"
          placeholder="Enter analytical directive or question (e.g. 'Compare all airlines by average delay')..."
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          disabled={isLoading}
          className="flex-1 bg-transparent px-2 py-2 text-xs font-mono text-white placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!inputQuery.trim() || isLoading}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-purple-600/30 cursor-pointer flex items-center gap-1.5 text-xs font-mono font-bold"
        >
          <span>EXECUTE</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Self-Test Report Modal (Requirement 18) */}
      {showSelfTestModal && selfTestReport && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Analytical Engine Automated Self-Test</h3>
              </div>
              <button
                onClick={() => setShowSelfTestModal(false)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer px-2 py-1 bg-slate-800 rounded-lg"
              >
                Close
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-300 font-semibold">Test Suite Status:</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selfTestReport.passed ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                  {selfTestReport.passed ? 'ALL TESTS PASSED' : 'TEST FAILURES DETECTED'} ({selfTestReport.passedTests}/{selfTestReport.totalTests})
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1 font-mono text-[11px]">
                {selfTestReport.results.map((r: any, idx: number) => (
                  <div key={idx} className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-start justify-between gap-3">
                    <div>
                      <span className="text-slate-300 font-sans font-semibold">{r.test}</span>
                      <div className="text-[10px] text-cyan-400/90 mt-0.5 truncate max-w-sm">
                        Output: {typeof r.output === 'object' ? JSON.stringify(r.output) : String(r.output)}
                      </div>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${r.status === 'PASS' ? 'text-emerald-400 bg-emerald-500/10' : 'text-red-400 bg-red-500/10'}`}>
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowSelfTestModal(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
