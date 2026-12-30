/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { AiCorePanel } from './components/layout/AiCorePanel';
import { DashboardView } from './components/dashboard/DashboardView';
import { UploadView } from './components/upload/UploadView';
import { ProfileView } from './components/profile/ProfileView';
import { QualityView } from './components/quality/QualityView';
import { ExploreView } from './components/explore/ExploreView';
import { VisualizationsView } from './components/visualizations/VisualizationsView';
import { InsightsView } from './components/insights/InsightsView';
import { AnalystView } from './components/analyst/AnalystView';
import { ReportsView } from './components/reports/ReportsView';
import { WorkflowsView } from './components/workflows/WorkflowsView';
import { AlertsView } from './components/alerts/AlertsView';
import { SystemMonitorView } from './components/monitor/SystemMonitorView';
import { SettingsView } from './components/settings/SettingsView';
import { Dataset } from './types/dataset';
import { SAMPLE_DATASETS } from './utils/sampleDatasets';
import { buildDatasetFromRecords } from './utils/dataParser';
import { generateDeterministicInsights } from './utils/localInsights';

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiAvailable, setAiAvailable] = useState<boolean>(true);
  const [dataEngineStatus, setDataEngineStatus] = useState<'READY' | 'PROCESSING'>('READY');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAiCoreOpen, setIsAiCoreOpen] = useState(false);

  // Probe server health and Gemini API availability on mount
  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) {
          setAiAvailable(false);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return; // health check failed: keep AI marked unavailable
        if (data.hasApiKey === false) {
          setAiAvailable(false);
        } else {
          setAiAvailable(true);
        }
      })
      .catch(() => {
        setAiAvailable(false);
      });
  }, []);

  // Initialize with premier benchmark dataset on mount
  useEffect(() => {
    const demo = SAMPLE_DATASETS[0]; // E-commerce demo
    const initialDataset = buildDatasetFromRecords(demo.data, {
      name: demo.name,
      fileName: demo.fileName,
      fileSize: JSON.stringify(demo.data).length,
      fileType: 'csv',
      isDemo: true,
    });
    initialDataset.insights = generateDeterministicInsights(
      initialDataset.data,
      initialDataset.profile,
      initialDataset.kpis
    );
    setDataset(initialDataset);
  }, []);

  // Handle uploaded or parsed dataset
  const handleDatasetLoaded = (newDataset: Dataset) => {
    setDataEngineStatus('PROCESSING');
    setDataset(newDataset);
    setCurrentTab('dashboard');
    setTimeout(() => {
      setDataEngineStatus('READY');
    }, 400);
  };

  // Handle sample selection from dashboard or upload screen
  const handleSelectSample = (sampleId: string) => {
    const sample = SAMPLE_DATASETS.find((s) => s.id === sampleId);
    if (!sample) return;

    setDataEngineStatus('PROCESSING');
    const newDataset = buildDatasetFromRecords(sample.data, {
      name: sample.name,
      fileName: sample.fileName,
      fileSize: JSON.stringify(sample.data).length,
      fileType: sample.fileName.endsWith('.xlsx') ? 'xlsx' : sample.fileName.endsWith('.json') ? 'json' : 'csv',
      isDemo: true,
    });

    newDataset.insights = generateDeterministicInsights(
      newDataset.data,
      newDataset.profile,
      newDataset.kpis
    );

    setDataset(newDataset);
    setCurrentTab('dashboard');
    setTimeout(() => {
      setDataEngineStatus('READY');
    }, 300);
  };

  // Trigger Gemini AI insights analysis via server proxy
  const handleTriggerAIInsights = async () => {
    if (!dataset || isAiLoading) return;
    setIsAiLoading(true);

    try {
      const summaryPayload = {
        name: dataset.name,
        rowCount: dataset.profile.rowCount,
        columnCount: dataset.profile.columnCount,
        numericColumns: dataset.profile.numericCols,
        categoricalColumns: dataset.profile.categoricalCols,
        dateColumns: dataset.profile.dateCols,
        totalMissingCells: dataset.profile.totalMissingCells,
        missingRatio: dataset.profile.missingRatio,
        kpis: dataset.kpis.map((k) => ({
          label: k.label,
          value: k.value,
          formatted: k.formattedValue,
          category: k.category,
        })),
        columns: dataset.profile.columns.map((c) => ({
          name: c.name,
          type: c.type,
          min: c.min,
          max: c.max,
          mean: c.mean,
          median: c.median,
          stdDev: c.stdDev,
          outliers: c.outliersCount,
        })),
      };

      const fallbackInsights = generateDeterministicInsights(
        dataset.data,
        dataset.profile,
        dataset.kpis
      );

      const response = await fetch('/api/gemini/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          datasetSummary: summaryPayload,
          domain: dataset.profile.domain,
          fallbackInsights,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.aiAvailable === false) {
          setAiAvailable(false);
        } else {
          setAiAvailable(true);
        }
        if (data.insights && Array.isArray(data.insights)) {
          setDataset((prev) => (prev ? { ...prev, insights: data.insights } : null));
        }
      } else {
        setAiAvailable(false);
      }
    } catch (err) {
      console.warn('AI insights API call returned error, maintaining deterministic insights:', err);
      setAiAvailable(false);
    } finally {
      setIsAiLoading(false);
      setCurrentTab('insights');
    }
  };

  // Automated remediation cleanup
  const handleApplyCleanup = (cleanedRows: Record<string, any>[]) => {
    if (!dataset) return;
    setDataEngineStatus('PROCESSING');
    const updated = buildDatasetFromRecords(cleanedRows, {
      name: `${dataset.name} (Cleaned)`,
      fileName: dataset.fileName,
      fileSize: dataset.fileSize,
      fileType: dataset.fileType,
      isDemo: dataset.isDemo,
    });
    updated.insights = generateDeterministicInsights(
      updated.data,
      updated.profile,
      updated.kpis
    );
    setDataset(updated);
    setTimeout(() => {
      setDataEngineStatus('READY');
    }, 300);
  };

  // Clear dataset
  const handleClearDataset = () => {
    setDataset(null);
    setCurrentTab('upload');
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#050811] text-slate-100 font-sans">
      {/* Persistent / Collapsible Left Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        dataset={dataset}
        aiConnected={aiAvailable}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Command Workspace Container */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Global Command Bar */}
        <Header
          currentTab={currentTab}
          dataset={dataset}
          onNavigate={setCurrentTab}
          onTriggerAIInsights={handleTriggerAIInsights}
          isAiLoading={isAiLoading}
          aiAvailable={aiAvailable}
          dataEngineStatus={dataEngineStatus}
          onToggleAiCore={() => setIsAiCoreOpen((prev) => !prev)}
          isAiCoreOpen={isAiCoreOpen}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        />

        {/* Scrollable View Area */}
        <main className="flex-1 overflow-y-auto bg-[#070b16] bg-command-grid flex flex-col custom-scrollbar">
          {currentTab === 'dashboard' && (
            <DashboardView
              dataset={dataset}
              onNavigate={setCurrentTab}
              onSelectSample={handleSelectSample}
              onTriggerAIInsights={handleTriggerAIInsights}
              isAiLoading={isAiLoading}
            />
          )}

          {currentTab === 'upload' && (
            <UploadView
              onDatasetLoaded={handleDatasetLoaded}
              activeDataset={dataset}
            />
          )}

          {currentTab === 'profile' && dataset && (
            <ProfileView dataset={dataset} />
          )}

          {currentTab === 'quality' && dataset && (
            <QualityView
              dataset={dataset}
              onApplyCleanup={handleApplyCleanup}
            />
          )}

          {currentTab === 'explore' && dataset && (
            <ExploreView dataset={dataset} />
          )}

          {currentTab === 'visualizations' && dataset && (
            <VisualizationsView dataset={dataset} />
          )}

          {currentTab === 'insights' && dataset && (
            <InsightsView
              dataset={dataset}
              onGenerateInsights={handleTriggerAIInsights}
              isAiLoading={isAiLoading}
            />
          )}

          {currentTab === 'analyst' && dataset && (
            <AnalystView dataset={dataset} />
          )}

          {currentTab === 'reports' && (
            <ReportsView dataset={dataset} onNavigate={setCurrentTab} />
          )}

          {currentTab === 'workflows' && (
            <WorkflowsView
              dataset={dataset}
              onNavigate={setCurrentTab}
              onTriggerAIInsights={handleTriggerAIInsights}
              isAiLoading={isAiLoading}
            />
          )}

          {currentTab === 'alerts' && (
            <AlertsView dataset={dataset} onNavigate={setCurrentTab} />
          )}

          {currentTab === 'monitor' && (
            <SystemMonitorView
              dataset={dataset}
              onNavigate={setCurrentTab}
              aiAvailable={aiAvailable}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsView
              dataset={dataset}
              onClearDataset={handleClearDataset}
            />
          )}

          {/* Fallback for views requiring dataset if none loaded */}
          {['profile', 'quality', 'explore', 'visualizations', 'insights', 'analyst'].includes(currentTab) && !dataset && (
            <div className="flex-1 p-12 flex flex-col items-center justify-center text-center space-y-4">
              <p className="text-base text-slate-400">Please upload or connect a dataset first to access this module.</p>
              <button
                onClick={() => setCurrentTab('upload')}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/25 transition-all cursor-pointer"
              >
                Go to Data Intake →
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Right Contextual SBMA AI CORE Panel */}
      <AiCorePanel
        isOpen={isAiCoreOpen}
        onClose={() => setIsAiCoreOpen(false)}
        dataset={dataset}
        isAiLoading={isAiLoading}
        aiAvailable={aiAvailable}
        onTriggerAIInsights={handleTriggerAIInsights}
        onNavigate={setCurrentTab}
      />
    </div>
  );
}
