import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  DEFAULT_DESTINATION,
  DEFAULT_DWG_SETTINGS,
  DEFAULT_FORMATS,
  DEFAULT_NAMING_CONFIG,
  DEFAULT_NAMING_PROFILES,
  DEFAULT_PDF_SETTINGS,
  DEFAULT_PROFILES,
  INITIAL_SHEETS_AND_VIEWS,
} from './data/revitProjectData';
import { buildRevitPluginFiles, REVIT_PLUGIN_FONT_FILES } from './data/revitPluginSource';
import {
  DwgExportSettings,
  ExportBatch,
  ExportDestinationSettings,
  ExportFormatSelection,
  ExportProfile,
  ExportQueueJob,
  InterfaceThemeMode,
  NamingConfig,
  NamingProfile,
  PdfExportSettings,
  SheetOrViewItem,
} from './types/revit';
import { resolveFileName } from './utils/namingEngine';
import { buildZipBlob } from './utils/zipGenerator';
import { TopBar, WorkspaceView } from './components/TopBar';
import { SelectionStep } from './components/SelectionStep';
import {
  AuxiliaryPanel,
  AuxiliaryTab,
  SimulatedRevitHostTheme,
} from './components/AuxiliaryPanel';
import { QueueControlPanel } from './components/QueueControlPanel';
import { PluginCodeExplorer } from './components/PluginCodeExplorer';
import {
  BackgroundExportBar,
  SimulationSpeed,
} from './components/BackgroundExportBar';
import { ExportFolderModal } from './components/ExportFolderModal';

const STORAGE_NAMING_PROFILES_KEY = 'sheetflow_naming_profiles_v2';
const STORAGE_LAST_SAVED_PROFILE_KEY = 'sheetflow_last_saved_naming_profile_v2';
const STORAGE_THEME_MODE_KEY = 'sheetflow_theme_mode_v1';
const STORAGE_REVIT_HOST_THEME_KEY = 'sheetflow_revit_host_theme_v1';

const INITIAL_HISTORY_BATCH: ExportBatch = {
  id: 'batch-hist-01',
  name: 'Entrega Preliminar · Torre A (PDF + DWG)',
  profileName: 'RD RV 2',
  destinationPath: 'D:\\RD Arquitetura\\Produção\\SAGA\\202305 - Village Europa 2\\04_Entregas',
  createdAt: '2026-11-15T16:40:00Z',
  startedAt: '2026-11-15T16:40:05Z',
  completedAt: '2026-11-15T16:40:14Z',
  status: 'completed',
  totalCount: 4,
  completedCount: 4,
  failedCount: 0,
};

const INITIAL_HISTORY_JOBS: ExportQueueJob[] = [
  {
    id: 'hist-j1',
    batchId: 'batch-hist-01',
    itemId: 'sh-001a',
    itemKind: 'sheet',
    number: '001',
    name: 'PLANTA BAIXA DE IMPLANTAÇÃO, MACROLOCALIZAÇÃO',
    format: 'PDF',
    size: 'A0',
    orientation: 'Landscape',
    outputFileName: '202305-VEU2-ARQ-001-PLANTA BAIXA DE IMPLANTAÇÃO_MACROLOCALIZAÇÃO-R02',
    outputPath: 'D:\\RD Arquitetura\\Produção\\SAGA\\202305 - Village Europa 2\\04_Entregas\\PDF',
    status: 'completed',
    progress: 100,
    durationMs: 1120,
    estimatedMs: 1100,
    fileSizeKb: 4280,
    createdAt: '2026-11-15T16:40:05Z',
  },
  {
    id: 'hist-j2',
    batchId: 'batch-hist-01',
    itemId: 'sh-001a',
    itemKind: 'sheet',
    number: '001',
    name: 'PLANTA BAIXA DE IMPLANTAÇÃO, MACROLOCALIZAÇÃO',
    format: 'DWG',
    size: 'DWG',
    orientation: '-',
    outputFileName: '202305-VEU2-ARQ-001-PLANTA BAIXA DE IMPLANTAÇÃO_MACROLOCALIZAÇÃO-R02',
    outputPath: 'D:\\RD Arquitetura\\Produção\\SAGA\\202305 - Village Europa 2\\04_Entregas\\DWG',
    status: 'completed',
    progress: 100,
    durationMs: 1640,
    estimatedMs: 1600,
    fileSizeKb: 6910,
    createdAt: '2026-11-15T16:40:07Z',
  },
  {
    id: 'hist-j3',
    batchId: 'batch-hist-01',
    itemId: 'sh-003',
    itemKind: 'sheet',
    number: '003',
    name: 'PLANTA DO PAVIMENTO 02 - LAZER, PAVIMENTO SUPERIOR CLUBE',
    format: 'PDF',
    size: 'PS_1189x590',
    orientation: 'Landscape',
    outputFileName: '202305-VEU2-ARQ-003-PLANTA DO PAVIMENTO 02 - LAZER_PAVIMENTO SUPERIOR CLUBE-R03',
    outputPath: 'D:\\RD Arquitetura\\Produção\\SAGA\\202305 - Village Europa 2\\04_Entregas\\PDF',
    status: 'completed',
    progress: 100,
    durationMs: 980,
    estimatedMs: 1000,
    fileSizeKb: 3150,
    createdAt: '2026-11-15T16:40:09Z',
  },
  {
    id: 'hist-j4',
    batchId: 'batch-hist-01',
    itemId: 'sh-004',
    itemKind: 'sheet',
    number: '004',
    name: 'PLANTA DO PAVIMENTO-TIPO (03 A 10), PAVIMENTOS 11 E 12, MAPA DE VÃOS',
    format: 'PDF',
    size: 'A0',
    orientation: 'Landscape',
    outputFileName: '202305-VEU2-ARQ-004-PLANTA DO PAVIMENTO-TIPO (03 A 10)_PAVIMENTOS 11 E 12_MAPA DE VÃOS-R02',
    outputPath: 'D:\\RD Arquitetura\\Produção\\SAGA\\202305 - Village Europa 2\\04_Entregas\\PDF',
    status: 'completed',
    progress: 100,
    durationMs: 1340,
    estimatedMs: 1300,
    fileSizeKb: 5120,
    createdAt: '2026-11-15T16:40:11Z',
  },
];

function buildJobsForSelection(
  batchId: string,
  items: SheetOrViewItem[],
  selectedIds: string[],
  profile: ExportProfile
): ExportQueueJob[] {
  const selectedLookup = new Set(selectedIds);
  const selectedItems = items.filter((item) => selectedLookup.has(item.id));
  const jobs: ExportQueueJob[] = [];

  if (profile.formats.pdf && profile.pdfSettings.fileMode === 'combineSingle' && selectedItems.length > 0) {
    const targetFolder = profile.destination.splitByFormat
      ? `${profile.destination.folderPath}\\PDF`
      : profile.destination.folderPath;

    jobs.push({
      id: `job-${batchId}-combined-pdf`,
      batchId,
      itemId: selectedItems[0].id,
      itemKind: 'sheet',
      number: `LOTE (${selectedItems.length})`,
      name: `PDF Combinado: ${selectedItems.map((i) => i.number).join(', ')}`,
      format: 'PDF',
      size: profile.pdfSettings.keepPaperSizeAndOrientation ? 'Misto' : selectedItems[0].size,
      orientation: 'Landscape',
      outputFileName: profile.pdfSettings.combinedFileName || 'Pacote-Combinado',
      outputPath: targetFolder,
      status: 'queued',
      progress: 0,
      durationMs: 0,
      estimatedMs: 900 + selectedItems.length * 250,
      fileSizeKb: 0,
      createdAt: new Date().toISOString(),
    });
  }

  for (const item of selectedItems) {
    if (profile.formats.pdf && profile.pdfSettings.fileMode !== 'combineSingle') {
      const targetFolder = profile.destination.splitByFormat
        ? `${profile.destination.folderPath}\\PDF`
        : profile.destination.folderPath;

      jobs.push({
        id: `job-${batchId}-${item.id}-pdf`,
        batchId,
        itemId: item.id,
        itemKind: item.kind,
        number: item.number,
        name: item.name,
        format: 'PDF',
        size: item.size,
        orientation: item.orientation === '-' ? 'Landscape' : item.orientation,
        outputFileName: resolveFileName(item, profile.namingConfig, profile.projectCode, 'PDF'),
        outputPath: targetFolder,
        status: 'queued',
        progress: 0,
        durationMs: 0,
        estimatedMs: profile.pdfSettings.hiddenLineProcessing === 'Vector' ? 850 : 1250,
        fileSizeKb: 0,
        createdAt: new Date().toISOString(),
      });
    }

    if (profile.formats.dwg) {
      const targetFolder = profile.destination.splitByFormat
        ? `${profile.destination.folderPath}\\DWG`
        : profile.destination.folderPath;

      jobs.push({
        id: `job-${batchId}-${item.id}-dwg`,
        batchId,
        itemId: item.id,
        itemKind: item.kind,
        number: item.number,
        name: item.name,
        format: 'DWG',
        size: 'DWG',
        orientation: '-',
        outputFileName: resolveFileName(item, profile.namingConfig, profile.projectCode, 'DWG'),
        outputPath: targetFolder,
        status: 'queued',
        progress: 0,
        durationMs: 0,
        estimatedMs: profile.dwgSettings.exportViewsOnSheetsAsXrefs ? 1400 : 1050,
        fileSizeKb: 0,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return jobs;
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('exporter');
  const [auxiliaryTab, setAuxiliaryTab] = useState<AuxiliaryTab>('general');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(true);

  useEffect(() => {
    if (isSidebarCollapsed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSidebarCollapsed(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSidebarCollapsed]);

  // Tema da interface: Claro, Escuro ou Automático (de acordo com Revit)
  const [themeMode, setThemeMode] = useState<InterfaceThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_MODE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'auto') return saved;
    } catch {
      // Fallback
    }
    return 'auto';
  });

  const [revitHostTheme, setRevitHostTheme] = useState<SimulatedRevitHostTheme>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_REVIT_HOST_THEME_KEY);
      if (saved === 'system' || saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Fallback
    }
    return 'system';
  });

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' = useMemo(() => {
    if (themeMode === 'light') return 'light';
    if (themeMode === 'dark') return 'dark';
    if (revitHostTheme === 'light') return 'light';
    if (revitHostTheme === 'dark') return 'dark';
    return systemPrefersDark ? 'dark' : 'light';
  }, [themeMode, revitHostTheme, systemPrefersDark]);

  useEffect(() => {
    const isDark = resolvedTheme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THEME_MODE_KEY, themeMode);
    } catch {
      // Ignora erro de quota
    }
  }, [themeMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REVIT_HOST_THEME_KEY, revitHostTheme);
    } catch {
      // Ignora erro de quota
    }
  }, [revitHostTheme]);

  // Perfis salvos exclusivos de Nomenclatura de Arquivos
  const [namingProfiles, setNamingProfiles] = useState<NamingProfile[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_NAMING_PROFILES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as NamingProfile[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return DEFAULT_NAMING_PROFILES;
  });

  const [activeNamingProfileId, setActiveNamingProfileId] = useState<string>(
    () => namingProfiles[0].id
  );
  const [lastSavedNamingProfileId, setLastSavedNamingProfileId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_LAST_SAVED_PROFILE_KEY);
      if (savedId) return savedId;
    } catch {
      // Fallback
    }
    return namingProfiles[0].id;
  });

  const activeNamingProfile = useMemo(
    () => namingProfiles.find((p) => p.id === activeNamingProfileId) ?? namingProfiles[0],
    [namingProfiles, activeNamingProfileId]
  );

  const lastSavedNamingProfile = useMemo(
    () =>
      namingProfiles.find((p) => p.id === lastSavedNamingProfileId) ??
      activeNamingProfile,
    [namingProfiles, lastSavedNamingProfileId, activeNamingProfile]
  );

  const [projectCode, setProjectCode] = useState<string>('202305-VEU2');
  const [formats, setFormats] = useState<ExportFormatSelection>(DEFAULT_FORMATS);
  const [pdfSettings, setPdfSettings] = useState<PdfExportSettings>(DEFAULT_PDF_SETTINGS);
  const [dwgSettings, setDwgSettings] = useState<DwgExportSettings>(DEFAULT_DWG_SETTINGS);
  const [destination, setDestination] = useState<ExportDestinationSettings>(DEFAULT_DESTINATION);
  const [namingConfig, setNamingConfig] = useState<NamingConfig>(
    () => activeNamingProfile?.namingConfig ?? DEFAULT_NAMING_CONFIG
  );

  const activeProfile: ExportProfile = useMemo(
    () => ({
      id: activeNamingProfile.id,
      name: activeNamingProfile.name,
      projectCode,
      formats,
      pdfSettings,
      dwgSettings,
      namingConfig,
      destination,
    }),
    [activeNamingProfile, projectCode, formats, pdfSettings, dwgSettings, namingConfig, destination]
  );

  const [showNewProfileModal, setShowNewProfileModal] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const [items, setItems] = useState<SheetOrViewItem[]>(INITIAL_SHEETS_AND_VIEWS);
  const [selectedIds, setSelectedIds] = useState<string[]>(['sh-001a', 'sh-003', 'sh-004']);
  const lastClickedIdRef = useRef<string | null>('sh-004');

  const [backgroundMonitorBatchId, setBackgroundMonitorBatchId] = useState<string | null>(null);
  const [folderModalBatchId, setFolderModalBatchId] = useState<string | null>(null);
  const [simulationSpeed, setSimulationSpeed] = useState<SimulationSpeed>(1);
  const [batches, setBatches] = useState<ExportBatch[]>(() => {
    const initialJobs = buildJobsForSelection(
      'batch-active-01',
      INITIAL_SHEETS_AND_VIEWS,
      ['sh-001a', 'sh-003', 'sh-004'],
      DEFAULT_PROFILES[0]
    );
    return [
      {
        id: 'batch-active-01',
        name: 'Fila Atual · RD RV 2',
        profileName: DEFAULT_PROFILES[0].name,
        destinationPath: DEFAULT_PROFILES[0].destination.folderPath,
        createdAt: new Date().toISOString(),
        status: 'idle',
        totalCount: initialJobs.length,
        completedCount: 0,
        failedCount: 0,
      },
      INITIAL_HISTORY_BATCH,
    ];
  });

  const [jobs, setJobs] = useState<ExportQueueJob[]>(() => [
    ...buildJobsForSelection(
      'batch-active-01',
      INITIAL_SHEETS_AND_VIEWS,
      ['sh-001a', 'sh-003', 'sh-004'],
      DEFAULT_PROFILES[0]
    ),
    ...INITIAL_HISTORY_JOBS,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NAMING_PROFILES_KEY, JSON.stringify(namingProfiles));
    } catch {
      // Ignora erro de quota
    }
  }, [namingProfiles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LAST_SAVED_PROFILE_KEY, lastSavedNamingProfileId);
    } catch {
      // Ignora erro de quota
    }
  }, [lastSavedNamingProfileId]);

  const handleSelectNamingProfile = useCallback(
    (profileId: string) => {
      const found = namingProfiles.find((p) => p.id === profileId);
      if (!found) return;
      setActiveNamingProfileId(found.id);
      setNamingConfig(found.namingConfig);
    },
    [namingProfiles]
  );

  const handleToggleSelect = useCallback(
    (id: string, shiftKey?: boolean) => {
      setSelectedIds((prev) => {
        if (shiftKey && lastClickedIdRef.current) {
          const idxA = items.findIndex((i) => i.id === lastClickedIdRef.current);
          const idxB = items.findIndex((i) => i.id === id);
          if (idxA !== -1 && idxB !== -1) {
            const [start, end] = idxA < idxB ? [idxA, idxB] : [idxB, idxA];
            const rangeIds = items.slice(start, end + 1).map((i) => i.id);
            const next = new Set(prev);
            for (const rId of rangeIds) next.add(rId);
            lastClickedIdRef.current = id;
            return Array.from(next);
          }
        }
        lastClickedIdRef.current = id;
        return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      });
    },
    [items]
  );

  const handleSelectBatch = useCallback(
    (ids: string[], mode: 'set' | 'add' | 'remove') => {
      if (mode === 'set') {
        setSelectedIds(ids);
      } else if (mode === 'add') {
        setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
      } else {
        const removeSet = new Set(ids);
        setSelectedIds((prev) => prev.filter((id) => !removeSet.has(id)));
      }
    },
    []
  );

  const handleStartMainExport = useCallback(() => {
    if (selectedIds.length === 0) {
      showToast('Selecione ao menos 1 folha ou vista para exportar.');
      return;
    }

    if (!formats.pdf && !formats.dwg) {
      showToast('Selecione ao menos um formato (PDF ou DWG) para exportar.');
      return;
    }

    if (!destination.folderPath.trim()) {
      showToast('Informe a pasta de destino onde os arquivos serão salvos.');
      return;
    }

    const newBatchId = `batch-${Date.now()}`;
    const newJobs = buildJobsForSelection(newBatchId, items, selectedIds, activeProfile);

    if (newJobs.length === 0) {
      showToast('Nenhum item válido para gerar exportação.');
      return;
    }

    const newBatch: ExportBatch = {
      id: newBatchId,
      name: `Exportação · ${activeProfile.name}`,
      profileName: activeProfile.name,
      destinationPath: destination.folderPath,
      createdAt: new Date().toISOString(),
      startedAt: new Date().toISOString(),
      status: 'running',
      totalCount: newJobs.length,
      completedCount: 0,
      failedCount: 0,
    };

    setBatches((prev) => [newBatch, ...prev]);
    setJobs((prev) => [...newJobs, ...prev]);
    setBackgroundMonitorBatchId(newBatchId);
    showToast(
      `Exportação iniciada (${newJobs.length} arquivo(s)). Acompanhe no Painel de Filas.`
    );
  }, [selectedIds, formats, destination.folderPath, items, activeProfile, showToast]);

  useEffect(() => {
    const hasRunning = batches.some((b) => b.status === 'running');
    if (!hasRunning) return;

    const timer = setInterval(() => {
      const runningBatchIds = new Set(
        batches.filter((b) => b.status === 'running').map((b) => b.id)
      );

      setJobs((prevJobs) => {
        const nextJobs = [...prevJobs];
        const batchCompletionCheck = new Map<
          string,
          { total: number; completed: number; failed: number; activeFound: boolean }
        >();

        for (const bId of runningBatchIds) {
          batchCompletionCheck.set(bId, {
            total: 0,
            completed: 0,
            failed: 0,
            activeFound: false,
          });
        }

        for (let i = 0; i < nextJobs.length; i++) {
          const job = nextJobs[i];
          if (!runningBatchIds.has(job.batchId)) continue;

          const stats = batchCompletionCheck.get(job.batchId)!;
          stats.total++;

          if (job.status === 'exporting') {
            stats.activeFound = true;
            const tickMs = 130 * simulationSpeed;
            const step = Math.max(8, Math.round((tickMs / job.estimatedMs) * 100));
            const nextProg = Math.min(100, job.progress + step);
            const nextDur = job.durationMs + 130;

            if (nextProg >= 100) {
              const estSizeKb =
                job.format === 'PDF'
                  ? 1800 + Math.round(Math.random() * 2600)
                  : 3200 + Math.round(Math.random() * 4200);
              nextJobs[i] = {
                ...job,
                progress: 100,
                durationMs: nextDur,
                status: 'completed',
                fileSizeKb: estSizeKb,
              };
              stats.completed++;
              stats.activeFound = false;
            } else {
              nextJobs[i] = {
                ...job,
                progress: nextProg,
                durationMs: nextDur,
              };
            }
          } else if (job.status === 'completed') {
            stats.completed++;
          } else if (job.status === 'error') {
            stats.failed++;
          }
        }

        for (const [bId, stats] of batchCompletionCheck.entries()) {
          if (!stats.activeFound) {
            const nextIdx = nextJobs.findIndex(
              (j) => j.batchId === bId && (j.status === 'queued' || j.status === 'paused')
            );
            if (nextIdx !== -1) {
              nextJobs[nextIdx] = {
                ...nextJobs[nextIdx],
                status: 'exporting',
                progress: Math.max(10, nextJobs[nextIdx].progress),
              };
            }
          }
        }

        setBatches((prevBatches) =>
          prevBatches.map((b) => {
            const stats = batchCompletionCheck.get(b.id);
            if (!stats) return b;
            const doneAll = stats.completed + stats.failed >= stats.total && stats.total > 0;
            return {
              ...b,
              totalCount: stats.total,
              completedCount: stats.completed,
              failedCount: stats.failed,
              status: doneAll ? 'completed' : 'running',
              completedAt: doneAll ? new Date().toISOString() : undefined,
            };
          })
        );

        return nextJobs;
      });
    }, 130);

    return () => clearInterval(timer);
  }, [batches, simulationSpeed]);

  const prevBatchStatusRef = useRef<Map<string, ExportBatch['status']>>(new Map());
  useEffect(() => {
    const prevMap = prevBatchStatusRef.current;
    for (const batch of batches) {
      const prevStatus = prevMap.get(batch.id);
      if (prevStatus === 'running' && batch.status === 'completed') {
        if (destination.openFolderOnFinish) {
          setFolderModalBatchId(batch.id);
          showToast(`Exportação finalizada! Pasta aberta: ${batch.destinationPath}`);
        } else {
          showToast(`Exportação concluída (${batch.completedCount} arquivo(s)).`);
        }
      }
      prevMap.set(batch.id, batch.status);
    }
  }, [batches, destination.openFolderOnFinish, showToast]);

  const startBatch = useCallback(
    (batchId: string) => {
      const batchJobs = jobs.filter((j) => j.batchId === batchId);
      if (batchJobs.length === 0) return;

      const allDone = batchJobs.every(
        (j) => j.status === 'completed' || j.status === 'error'
      );

      if (allDone) {
        setJobs((prev) =>
          prev.map((j) =>
            j.batchId === batchId
              ? { ...j, status: 'queued', progress: 0, durationMs: 0, errorMessage: undefined }
              : j
          )
        );
      }

      setBatches((prev) =>
        prev.map((b) =>
          b.id === batchId
            ? {
                ...b,
                status: 'running',
                startedAt: new Date().toISOString(),
                completedAt: undefined,
                completedCount: allDone ? 0 : b.completedCount,
                failedCount: allDone ? 0 : b.failedCount,
              }
            : b
        )
      );
      setBackgroundMonitorBatchId(batchId);
    },
    [jobs]
  );

  const pauseBatch = useCallback((batchId: string) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, status: 'paused' } : b))
    );
    setJobs((prev) =>
      prev.map((j) =>
        j.batchId === batchId && j.status === 'exporting'
          ? { ...j, status: 'paused' }
          : j
      )
    );
  }, []);

  const resumeBatch = useCallback((batchId: string) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, status: 'running' } : b))
    );
  }, []);

  const cancelBatch = useCallback((batchId: string) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, status: 'idle', completedCount: 0 } : b))
    );
    setJobs((prev) =>
      prev.map((j) =>
        j.batchId === batchId ? { ...j, status: 'queued', progress: 0, durationMs: 0 } : j
      )
    );
  }, []);

  const retryFailedInBatch = useCallback((batchId: string) => {
    setJobs((prev) =>
      prev.map((j) =>
        j.batchId === batchId && j.status === 'error'
          ? { ...j, status: 'queued', progress: 0, errorMessage: undefined }
          : j
      )
    );
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, status: 'running', failedCount: 0 } : b))
    );
  }, []);

  const handleDownloadReport = useCallback(
    (batchId: string, format: 'csv' | 'json') => {
      const targetJobs = jobs.filter((j) => j.batchId === batchId);
      if (targetJobs.length === 0) return;

      let content = '';
      let mime = 'text/plain;charset=utf-8';
      const ext = format;

      if (format === 'csv') {
        const header = 'Numero;Nome;Formato;TamanhoPapel;ArquivoFinal;Pasta;Status;TempoMs\n';
        const rows = targetJobs
          .map(
            (j) =>
              `${j.number};"${j.name}";${j.format};${j.size};"${j.outputFileName}";"${j.outputPath}";${j.status};${j.durationMs}`
          )
          .join('\n');
        content = header + rows;
        mime = 'text/csv;charset=utf-8';
      } else {
        content = JSON.stringify(targetJobs, null, 2);
        mime = 'application/json;charset=utf-8';
      }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SheetFlow_Relatorio_${batchId}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Relatório ${format.toUpperCase()} exportado.`);
    },
    [jobs, showToast]
  );

  const handleDownloadPluginZip = useCallback(async () => {
    const sourceFiles = buildRevitPluginFiles(activeProfile);
    const fontEntries = await Promise.all(
      REVIT_PLUGIN_FONT_FILES.map(async (fileName) => {
        try {
          const response = await fetch(`/fonts/${fileName}`);
          if (!response.ok) return null;
          const buffer = await response.arrayBuffer();
          return {
            path: `SheetFlow-Revit2025/Assets/Fonts/${fileName}`,
            content: new Uint8Array(buffer),
          };
        } catch {
          return null;
        }
      })
    );

    const zipBlob = buildZipBlob([
      ...sourceFiles.map((f) => ({
        path: `SheetFlow-Revit2025/${f.path}`,
        content: f.content,
      })),
      ...fontEntries.filter((entry): entry is NonNullable<typeof entry> => entry !== null),
    ]);

    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SheetFlow-Revit2025-Plugin.zip';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Pacote completo (.zip) com fontes embutidas e instalador baixado.');
  }, [activeProfile, showToast]);

  const handleSaveNamingProfile = useCallback(() => {
    setNamingProfiles((prev) =>
      prev.map((p) =>
        p.id === activeNamingProfile.id
          ? { ...p, namingConfig, updatedAt: new Date().toISOString() }
          : p
      )
    );
    setLastSavedNamingProfileId(activeNamingProfile.id);
    showToast(
      `Perfil de nome "${activeNamingProfile.name}" salvo com ${namingConfig.tokens.length} parâmetro(s).`
    );
  }, [activeNamingProfile, namingConfig, showToast]);

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    const newProf: NamingProfile = {
      id: `nprof-${Date.now()}`,
      name: newProfileName.trim(),
      namingConfig,
      updatedAt: new Date().toISOString(),
    };
    setNamingProfiles((prev) => [...prev, newProf]);
    setActiveNamingProfileId(newProf.id);
    setLastSavedNamingProfileId(newProf.id);
    setNewProfileName('');
    setShowNewProfileModal(false);
    showToast(`Perfil de nome "${newProf.name}" salvo.`);
  };

  const handleDeleteProfile = () => {
    if (namingProfiles.length <= 1) {
      showToast('Mantenha pelo menos 1 perfil de nomeação salvo.');
      return;
    }
    const next = namingProfiles.filter((p) => p.id !== activeNamingProfile.id);
    setNamingProfiles(next);
    setActiveNamingProfileId(next[0].id);
    setNamingConfig(next[0].namingConfig);
    if (lastSavedNamingProfileId === activeNamingProfile.id) {
      setLastSavedNamingProfileId(next[0].id);
    }
    showToast(`Perfil de nome "${activeNamingProfile.name}" removido.`);
  };

  const handleQuickExport = useCallback(() => {
    if (selectedIds.length === 0) {
      setActiveView('exporter');
      showToast('Selecione ao menos 1 folha ou vista para usar a Exportação Rápida.');
      return;
    }

    if (!formats.pdf && !formats.dwg) {
      setActiveView('exporter');
      showToast('Ative ao menos PDF ou DWG para exportar.');
      return;
    }

    const quickProfile: ExportProfile = {
      ...activeProfile,
      id: lastSavedNamingProfile.id,
      name: lastSavedNamingProfile.name,
      namingConfig: lastSavedNamingProfile.namingConfig,
    };

    const quickBatchId = `batch-quick-${Date.now()}`;
    const quickJobs = buildJobsForSelection(quickBatchId, items, selectedIds, quickProfile);

    if (quickJobs.length === 0) {
      showToast('Nenhum item válido para gerar fila.');
      return;
    }

    const quickBatch: ExportBatch = {
      id: quickBatchId,
      name: `Exportação Rápida · ${lastSavedNamingProfile.name}`,
      profileName: lastSavedNamingProfile.name,
      destinationPath: destination.folderPath,
      createdAt: new Date().toISOString(),
      startedAt: new Date().toISOString(),
      status: 'running',
      totalCount: quickJobs.length,
      completedCount: 0,
      failedCount: 0,
    };

    setBatches((prev) => [quickBatch, ...prev]);
    setJobs((prev) => [...quickJobs, ...prev]);
    setBackgroundMonitorBatchId(quickBatchId);

    showToast(
      `Exportação Rápida iniciada com perfil "${lastSavedNamingProfile.name}" (${quickJobs.length} arquivo(s)).`
    );
  }, [
    selectedIds,
    formats,
    activeProfile,
    lastSavedNamingProfile,
    items,
    destination.folderPath,
    showToast,
  ]);

  const runningQueuesCount = batches.filter(
    (b) => b.status === 'running' || b.status === 'scheduled'
  ).length;

  const monitoredBackgroundBatch = useMemo(() => {
    const running = batches.find((b) => b.status === 'running');
    if (running) return running;
    const paused = batches.find((b) => b.status === 'paused');
    if (paused) return paused;
    if (backgroundMonitorBatchId) {
      return batches.find((b) => b.id === backgroundMonitorBatchId) ?? null;
    }
    return null;
  }, [batches, backgroundMonitorBatchId]);

  const activeTokenSequenceLabel = useMemo(() => {
    if (namingConfig.tokens.length === 0) return 'Sem parâmetros';
    return namingConfig.tokens
      .map((t) => `[${t.type === 'text' ? t.customText || 'Texto' : t.label}]`)
      .join(namingConfig.separator || '');
  }, [namingConfig]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onQuickExport={handleQuickExport}
        lastSavedProfileName={lastSavedNamingProfile.name}
        selectedCount={selectedIds.length}
        onDownloadZip={handleDownloadPluginZip}
        activeQueueCount={runningQueuesCount}
      />

      {activeView === 'exporter' ? (
        <main
          className={`relative flex-1 flex flex-col min-h-0 overflow-x-clip ${
            monitoredBackgroundBatch ? 'pb-20' : ''
          }`}
        >
          {/* Backdrop com escurecimento suave para o painel auxiliar flutuante */}
          <div
            aria-hidden="true"
            onClick={() => setIsSidebarCollapsed(true)}
            className={`fixed inset-0 top-20 z-30 bg-black/35 transition-opacity duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
              !isSidebarCollapsed
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none'
            }`}
          />

          {/* Painel Auxiliar Flutuante (Abas internas: Geral | PDF | DWG) */}
          <AuxiliaryPanel
            isOpen={!isSidebarCollapsed}
            onClose={() => setIsSidebarCollapsed(true)}
            activeTab={auxiliaryTab}
            onSelectTab={setAuxiliaryTab}
            namingProfiles={namingProfiles}
            activeNamingProfileId={activeNamingProfile.id}
            onSelectNamingProfile={handleSelectNamingProfile}
            onOpenNewProfileModal={() => setShowNewProfileModal(true)}
            onSaveNamingProfile={handleSaveNamingProfile}
            onDeleteProfile={handleDeleteProfile}
            activeTokenSequenceLabel={activeTokenSequenceLabel}
            destination={destination}
            onUpdateDestination={setDestination}
            themeMode={themeMode}
            onChangeThemeMode={setThemeMode}
            resolvedTheme={resolvedTheme}
            revitHostTheme={revitHostTheme}
            onChangeRevitHostTheme={setRevitHostTheme}
            systemPrefersDark={systemPrefersDark}
            pdfSettings={pdfSettings}
            onUpdatePdfSettings={setPdfSettings}
            dwgSettings={dwgSettings}
            onUpdateDwgSettings={setDwgSettings}
          />

          {/* Área de Trabalho Principal */}
          <section
            className={`w-full flex-1 min-w-0 p-6 lg:p-10 flex flex-col gap-6 ${
              !isSidebarCollapsed ? 'select-none pointer-events-none' : ''
            }`}
          >
            <SelectionStep
              items={items}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onSelectBatch={handleSelectBatch}
              onAddCustomItem={(newItem) => setItems((prev) => [newItem, ...prev])}
              namingConfig={namingConfig}
              onUpdateNamingConfig={setNamingConfig}
              projectCode={projectCode}
              onUpdateProjectCode={setProjectCode}
              exportFormats={formats}
              onUpdateFormats={setFormats}
              destination={destination}
              onUpdateDestination={setDestination}
              onStartExport={handleStartMainExport}
              isSettingsOpen={!isSidebarCollapsed}
              onToggleSettings={() => setIsSidebarCollapsed((prev) => !prev)}
            />
          </section>
        </main>
      ) : (
        <main
          className={`flex-1 w-full max-w-[1440px] mx-auto px-6 lg:px-10 py-8 ${
            monitoredBackgroundBatch ? 'pb-24' : ''
          }`}
        >
          {activeView === 'queues' && (
            <QueueControlPanel
              batches={batches}
              jobs={jobs}
              onStartBatch={startBatch}
              onPauseBatch={pauseBatch}
              onResumeBatch={resumeBatch}
              onRetryFailedInBatch={retryFailedInBatch}
              onDeleteBatch={(bId) => {
                setBatches((prev) => prev.filter((b) => b.id !== bId));
                setJobs((prev) => prev.filter((j) => j.batchId !== bId));
              }}
              onDownloadBatchReport={handleDownloadReport}
              onOpenBatchFolder={(bId) => setFolderModalBatchId(bId)}
              onGoToExporter={() => setActiveView('exporter')}
            />
          )}

          {activeView === 'code' && (
            <PluginCodeExplorer
              activeProfile={activeProfile}
              onDownloadZip={handleDownloadPluginZip}
            />
          )}
        </main>
      )}

      {/* Modal Criar Perfil de Nomenclatura */}
      {showNewProfileModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProfile}
            className="bg-[var(--bg)] border-2 border-[var(--ink)] w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b-[1.5px] border-[var(--ink-faint)]">
              <h3 className="font-display font-extrabold text-base uppercase tracking-tight text-[var(--ink)]">
                Novo Perfil de Nomenclatura
              </h3>
              <button
                type="button"
                onClick={() => setShowNewProfileModal(false)}
                className="p-1 text-[var(--ink-medium)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[var(--surface)] border border-[var(--ink-faint)] text-xs space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] block">
                Sequência de parâmetros a salvar:
              </span>
              <span className="font-mono text-xs font-bold text-[var(--ink)] break-all">
                {activeTokenSequenceLabel}
              </span>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                Nome do Perfil
              </label>
              <input
                type="text"
                autoFocus
                required
                placeholder="Ex: Executivo Torre B (Número + Disciplina)"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] placeholder:text-[var(--ink-medium)]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowNewProfileModal(false)}
                className="px-4 py-2 font-mono text-[11px] font-bold uppercase text-[var(--ink)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 font-mono text-[11px] font-bold uppercase text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] cursor-pointer"
              >
                Salvar Perfil
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal da Pasta de Exportação */}
      <ExportFolderModal
        batch={batches.find((b) => b.id === folderModalBatchId) ?? null}
        jobs={jobs}
        onClose={() => setFolderModalBatchId(null)}
        onDownloadReport={handleDownloadReport}
      />

      {/* Barra de Progresso Global em Background */}
      <BackgroundExportBar
        batch={monitoredBackgroundBatch}
        jobs={jobs}
        speed={simulationSpeed}
        onChangeSpeed={setSimulationSpeed}
        onPause={pauseBatch}
        onResume={resumeBatch}
        onCancel={(bId) => {
          cancelBatch(bId);
          setBackgroundMonitorBatchId(null);
        }}
        onOpenQueueView={() => setActiveView('queues')}
        onOpenExportFolder={(bId) => setFolderModalBatchId(bId)}
        onDismiss={() => setBackgroundMonitorBatchId(null)}
      />

      {/* Toast discreto de confirmação */}
      {toastMessage && (
        <div
          className={`fixed right-6 z-50 bg-[var(--ink)] text-[var(--bg)] border-2 border-[var(--accent)] font-mono text-xs font-bold px-4 py-3 transition-all ${
            monitoredBackgroundBatch ? 'bottom-20' : 'bottom-6'
          }`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
