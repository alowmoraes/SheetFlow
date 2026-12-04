import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import {
  ExportBatch,
  ExportDestinationSettings,
  ExportQueueJob,
  PaperOrientation,
  ScheduleSettings,
} from '../types/revit';
import { PAPER_SIZES } from '../data/revitProjectData';

interface CreateQueueStepProps {
  destination: ExportDestinationSettings;
  onUpdateDestination: (dest: ExportDestinationSettings) => void;
  schedule: ScheduleSettings;
  onUpdateSchedule: (schedule: ScheduleSettings) => void;
  jobs: ExportQueueJob[];
  activeBatch: ExportBatch | null;
  onSyncQueueFromSelection: () => void;
  onStartBatch: () => void;
  onPauseBatch: () => void;
  onResumeBatch: () => void;
  onCancelBatch: () => void;
  onRetryFailed: () => void;
  onMoveJob: (jobId: string, direction: -1 | 1) => void;
  onRemoveJob: (jobId: string) => void;
  onBulkSetPaperSize: (size: string) => void;
  onBulkSetOrientation: (orientation: PaperOrientation) => void;
  onScheduleBatch: () => void;
  onDownloadReport: (format: 'csv' | 'json') => void;
  onOpenExportFolder: () => void;
  onBack: () => void;
}

const WEEK_DAYS = [
  { id: 'Mon', label: 'Seg' },
  { id: 'Tue', label: 'Ter' },
  { id: 'Wed', label: 'Qua' },
  { id: 'Thu', label: 'Qui' },
  { id: 'Fri', label: 'Sex' },
  { id: 'Sat', label: 'Sáb' },
  { id: 'Sun', label: 'Dom' },
];

export const CreateQueueStep: React.FC<CreateQueueStepProps> = ({
  destination,
  onUpdateDestination,
  schedule,
  onUpdateSchedule,
  jobs,
  activeBatch,
  onSyncQueueFromSelection,
  onStartBatch,
  onPauseBatch,
  onResumeBatch,
  onCancelBatch,
  onRetryFailed,
  onMoveJob,
  onRemoveJob,
  onBulkSetPaperSize,
  onBulkSetOrientation,
  onScheduleBatch,
  onDownloadReport,
  onOpenExportFolder,
  onBack,
}) => {
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'PDF' | 'DWG'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFolderPresets, setShowFolderPresets] = useState(false);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (formatFilter !== 'ALL' && job.format !== formatFilter) return false;
      if (q) {
        const hay = `${job.number} ${job.name} ${job.outputFileName} ${job.format}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, formatFilter, searchQuery]);

  const metrics = useMemo(() => {
    const total = jobs.length;
    const completed = jobs.filter((j) => j.status === 'completed').length;
    const failed = jobs.filter((j) => j.status === 'error').length;
    const exporting = jobs.filter((j) => j.status === 'exporting').length;
    const queued = jobs.filter((j) => j.status === 'queued' || j.status === 'paused').length;

    const sumProgress = jobs.reduce((acc, j) => acc + j.progress, 0);
    const overallPct = total > 0 ? Math.round(sumProgress / total) : 0;

    const remainingMs = jobs
      .filter((j) => j.status === 'queued' || j.status === 'exporting' || j.status === 'paused')
      .reduce((acc, j) => acc + Math.max(0, j.estimatedMs * (1 - j.progress / 100)), 0);

    return { total, completed, failed, exporting, queued, overallPct, remainingMs };
  }, [jobs]);

  const isRunning = activeBatch?.status === 'running';
  const isPaused = activeBatch?.status === 'paused';

  const toggleDay = (dayId: string) => {
    const exists = schedule.daysOfWeek.includes(dayId);
    onUpdateSchedule({
      ...schedule,
      daysOfWeek: exists
        ? schedule.daysOfWeek.filter((d) => d !== dayId)
        : [...schedule.daysOfWeek, dayId],
    });
  };

  const renderStatusLabel = (job: ExportQueueJob) => {
    switch (job.status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--success)]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Concluído ({(job.durationMs / 1000).toFixed(1)}s)
          </span>
        );
      case 'exporting':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--accent)] tabular-nums">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            Exportando {job.progress}%
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-medium)]">
            <Pause className="w-3.5 h-3.5" />
            Pausado ({job.progress}%)
          </span>
        );
      case 'error':
        return (
          <span
            className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--danger)]"
            title={job.errorMessage}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Falha
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-medium)]">
            <Clock className="w-3.5 h-3.5" />
            Na fila
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Linha Superior: Regras de Exportação (Esq) + Monitor de Progresso (Dir) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Regras de Exportação */}
        <fieldset className="lg:col-span-7 border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
          <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
            Regras de Exportação e Destino
          </legend>

          <div className="flex items-center gap-2">
            <label className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-medium)] whitespace-nowrap w-28">
              Pasta Destino:
            </label>
            <input
              type="text"
              value={destination.folderPath}
              onChange={(e) =>
                onUpdateDestination({ ...destination, folderPath: e.target.value })
              }
              className="flex-1 h-9 px-2.5 text-xs font-mono bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
            />
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowFolderPresets((v) => !v)}
                title="Selecionar pasta sugerida"
                className="h-9 px-3 border-[1.5px] border-[var(--ink)] bg-[var(--surface)] hover:bg-[var(--ink)] hover:text-[var(--bg)] text-[var(--ink)] inline-flex items-center gap-1.5 font-mono text-xs cursor-pointer transition-colors"
              >
                <Folder className="w-3.5 h-3.5" />
                ...
              </button>
              {showFolderPresets && (
                <div className="absolute right-0 mt-1 w-80 bg-[var(--bg)] border-2 border-[var(--ink)] z-20 py-1 text-xs">
                  {[
                    'D:\\RD Arquitetura\\Produção\\SAGA\\202305 - Village Europa 2\\04_Entregas',
                    'C:\\Projetos_BIM\\2026_Executivo\\Exportacoes',
                    '%USERPROFILE%\\Desktop\\Revit_Batch_Output',
                    '\\\\ServidorBIM\\Obras\\Entrega_Semanal',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        onUpdateDestination({ ...destination, folderPath: preset });
                        setShowFolderPresets(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[var(--selection-bg)] font-mono text-[11px] text-[var(--ink)] truncate cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="folderSplit"
                  checked={!destination.splitByFormat}
                  onChange={() =>
                    onUpdateDestination({ ...destination, splitByFormat: false })
                  }
                />
                Salvar todos os arquivos na mesma pasta
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="folderSplit"
                  checked={destination.splitByFormat}
                  onChange={() =>
                    onUpdateDestination({ ...destination, splitByFormat: true })
                  }
                />
                Separar arquivos em subpastas por formato (/PDF e /DWG)
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={destination.openFolderOnFinish}
                  onChange={(e) =>
                    onUpdateDestination({ ...destination, openFolderOnFinish: e.target.checked })
                  }
                  className="w-3.5 h-3.5"
                />
                Abrir pasta selecionada automaticamente após a finalização
              </label>
            </div>

            <div className="flex items-center gap-2">
              <label className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-medium)]">
                Relatório:
              </label>
              <select
                value={destination.reportFormat}
                onChange={(e) =>
                  onUpdateDestination({
                    ...destination,
                    reportFormat: e.target.value as ExportDestinationSettings['reportFormat'],
                  })
                }
                className="h-8 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                <option value="none">Não salvar relatório</option>
                <option value="csv">Salvar Relatório CSV</option>
                <option value="json">Salvar Resumo JSON</option>
              </select>
            </div>
          </div>
        </fieldset>

        {/* Painel de Progresso Geral */}
        <div className="lg:col-span-5 border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-medium)]">
              Monitoramento em Tempo Real
            </span>
            <span className="font-mono text-sm font-bold text-[var(--ink)] tabular-nums">
              {metrics.overallPct}%
            </span>
          </div>

          <div className="w-full h-3.5 bg-[var(--surface)] border-[1.5px] border-[var(--ink)] overflow-hidden">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${metrics.overallPct}%`,
                backgroundColor:
                  metrics.failed > 0 && metrics.overallPct === 100
                    ? 'var(--accent)'
                    : metrics.overallPct === 100
                      ? 'var(--success)'
                      : 'var(--accent)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-medium)] tabular-nums">
            <div className="flex items-center gap-2">
              <span>
                <strong className="font-mono text-[var(--ink)]">{metrics.completed}</strong>/{metrics.total}{' '}
                arquivos
              </span>
              <span aria-hidden="true">·</span>
              <span>Na fila: {metrics.queued}</span>
              {metrics.failed > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--danger)] font-bold">Falhas: {metrics.failed}</span>
                </>
              )}
            </div>
            <div className="font-mono text-[11px] uppercase text-[var(--ink-medium)]">
              {metrics.remainingMs > 0
                ? `ETA ~${Math.ceil(metrics.remainingMs / 1000)}s`
                : metrics.completed > 0
                  ? 'Lote finalizado'
                  : 'Pronto'}
            </div>
          </div>

          {/* Ações diretas pós-execução */}
          {metrics.completed > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--ink-faint)]">
              <button
                type="button"
                onClick={onOpenExportFolder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Abrir Pasta
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDownloadReport('csv')}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  CSV
                </button>
                <span aria-hidden="true" className="text-[var(--ink-faint)]">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => onDownloadReport('json')}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  JSON
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Barra de Controle em Lote da Fila */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onBulkSetPaperSize(e.target.value);
                e.target.value = '';
              }
            }}
            className="h-9 px-2.5 text-xs font-medium bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
          >
            <option value="" disabled>
              Definir Papel em Lote...
            </option>
            {PAPER_SIZES.map((s) => (
              <option key={s} value={s}>
                Aplicar {s} em toda a fila
              </option>
            ))}
          </select>

          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onBulkSetOrientation(e.target.value as PaperOrientation);
                e.target.value = '';
              }
            }}
            className="h-9 px-2.5 text-xs font-medium bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
          >
            <option value="" disabled>
              Definir Orientação...
            </option>
            <option value="Landscape">Paisagem (Landscape)</option>
            <option value="Portrait">Retrato (Portrait)</option>
          </select>

          <button
            type="button"
            onClick={onSyncQueueFromSelection}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] disabled:opacity-45 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sincronizar Seleção
          </button>

          {metrics.failed > 0 && !isRunning && (
            <button
              type="button"
              onClick={onRetryFailed}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] border-[1.5px] border-[var(--danger)] text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reprocessar ({metrics.failed})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex border-[1.5px] border-[var(--ink)] bg-[var(--surface)]">
            {(['ALL', 'PDF', 'DWG'] as const).map((fmt, idx) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                  idx > 0 ? 'border-l-[1.5px] border-[var(--ink)]' : ''
                } ${
                  formatFilter === fmt
                    ? 'bg-[var(--ink)] text-[var(--bg)]'
                    : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
                }`}
              >
                {fmt === 'ALL' ? 'Todos' : fmt}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--ink-medium)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar fila..."
              className="h-9 pl-8 pr-3 w-48 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] placeholder:text-[var(--ink-medium)]"
            />
          </div>
        </div>
      </div>

      {/* Tabela da Fila */}
      <div className="border-2 border-[var(--ink)] bg-[var(--surface-elevated)] overflow-hidden">
        <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[var(--surface)] border-b-2 border-[var(--ink)] sticky top-0 z-10">
              <tr className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-medium)]">
                <th className="px-3 py-3 w-16">Tipo</th>
                <th className="px-3 py-3 w-24">Número</th>
                <th className="px-3 py-3 min-w-[200px]">Nome / Arquivo Final</th>
                <th className="px-3 py-3 w-20">Formato</th>
                <th className="px-3 py-3 w-24">Tamanho</th>
                <th className="px-3 py-3 w-24">Orientação</th>
                <th className="px-3 py-3 min-w-[220px]">Progresso</th>
                <th className="px-3 py-3 w-24 text-right">Ordem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-[var(--ink-medium)]">
                    Nenhuma tarefa na fila. Clique em Sincronizar Seleção ou selecione folhas na aba 1.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job, idx) => (
                  <tr key={job.id} className="h-12 hover:bg-[var(--surface)] transition-colors">
                    <td className="px-3 py-2 text-[var(--ink-medium)]">
                      {job.itemKind === 'sheet' ? 'Folha' : 'Vista'}
                    </td>
                    <td className="px-3 py-2 font-mono font-bold text-[var(--ink)] tabular-nums">
                      {job.number}
                    </td>
                    <td className="px-3 py-2 max-w-[280px]">
                      <div className="font-medium text-[var(--ink)] truncate">{job.name}</div>
                      <div className="font-mono text-[11px] text-[var(--ink-medium)] truncate">
                        {job.outputFileName}.{job.format.toLowerCase()}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-[var(--ink)]">
                        {job.format === 'PDF' ? (
                          <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                        ) : (
                          <FileCode2 className="w-3.5 h-3.5 text-[var(--ink)]" />
                        )}
                        {job.format}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[var(--ink)] tabular-nums">
                      {job.format === 'DWG' ? 'DWG' : job.size}
                    </td>
                    <td className="px-3 py-2 text-[var(--ink-medium)]">{job.orientation}</td>
                    <td className="px-3 py-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          {renderStatusLabel(job)}
                        </div>
                        <div className="w-full h-1.5 bg-[var(--surface)] border border-[var(--ink-faint)] overflow-hidden">
                          <div
                            className="h-full transition-all duration-150"
                            style={{
                              width: `${job.progress}%`,
                              backgroundColor:
                                job.status === 'completed'
                                  ? 'var(--success)'
                                  : job.status === 'error'
                                    ? 'var(--danger)'
                                    : 'var(--accent)',
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMoveJob(job.id, -1)}
                          disabled={idx === 0 || isRunning}
                          title="Subir prioridade"
                          className="p-1 text-[var(--ink-medium)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveJob(job.id, 1)}
                          disabled={idx === filteredJobs.length - 1 || isRunning}
                          title="Descer prioridade"
                          className="p-1 text-[var(--ink-medium)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveJob(job.id)}
                          disabled={job.status === 'exporting'}
                          title="Remover da fila"
                          className="p-1 text-[var(--ink-medium)] hover:text-[var(--danger)] disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Agendamento Automático */}
      <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)]">
        <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
          Assistente de Agendamento de Fila
        </legend>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={schedule.enabled}
              onChange={(e) =>
                onUpdateSchedule({ ...schedule, enabled: e.target.checked })
              }
              className="w-3.5 h-3.5"
            />
            Agendar publicação automática da fila
          </label>

          <div
            className={`flex flex-wrap items-center gap-2.5 transition-opacity ${
              schedule.enabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
            }`}
          >
            <input
              type="date"
              value={schedule.startDate}
              onChange={(e) =>
                onUpdateSchedule({ ...schedule, startDate: e.target.value })
              }
              className="h-8 px-2.5 text-xs font-mono bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
            />
            <input
              type="time"
              value={schedule.startTime}
              onChange={(e) =>
                onUpdateSchedule({ ...schedule, startTime: e.target.value })
              }
              className="h-8 px-2.5 text-xs font-mono bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
            />
            <select
              value={schedule.repeatMode}
              onChange={(e) =>
                onUpdateSchedule({
                  ...schedule,
                  repeatMode: e.target.value as ScheduleSettings['repeatMode'],
                })
              }
              className="h-8 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
            >
              <option value="none">Não repetir</option>
              <option value="daily">Diariamente</option>
              <option value="weekly">Semanalmente</option>
            </select>

            {schedule.repeatMode === 'weekly' && (
              <div className="flex items-center gap-1">
                {WEEK_DAYS.map((day) => {
                  const active = schedule.daysOfWeek.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => toggleDay(day.id)}
                      className={`px-2 py-1 font-mono text-[10px] font-bold uppercase border cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'bg-[var(--surface)] text-[var(--ink-medium)] border-[var(--ink)]'
                      }`}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={onScheduleBatch}
              disabled={!schedule.enabled || jobs.length === 0}
              className="inline-flex items-center gap-1.5 h-8 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--bg)] bg-[var(--ink)] hover:opacity-90 border-[1.5px] border-[var(--ink)] cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              Enviar para Fila Agendada
            </button>
          </div>
        </div>
      </fieldset>

      {/* Rodapé com controles principais */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t-[1.5px] border-[var(--ink-faint)]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Voltar para Formato
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {isRunning && (
            <>
              <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                Exportando em Background (Revit)
              </span>
              <button
                type="button"
                onClick={onPauseBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 font-mono text-[11px] font-bold uppercase text-[var(--ink)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                Pausar Fila
              </button>
              <button
                type="button"
                onClick={onCancelBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 font-mono text-[11px] font-bold uppercase text-[var(--danger)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--danger)] hover:bg-[var(--danger)] hover:text-white cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                Cancelar
              </button>
            </>
          )}

          {isPaused && (
            <>
              <button
                type="button"
                onClick={onResumeBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 font-mono text-[11px] font-bold uppercase text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Retomar Fila
              </button>
              <button
                type="button"
                onClick={onCancelBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 font-mono text-[11px] font-bold uppercase text-[var(--danger)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--danger)] hover:bg-[var(--danger)] hover:text-white cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                Cancelar
              </button>
            </>
          )}

          {!isRunning && !isPaused && (
            <button
              type="button"
              onClick={onStartBatch}
              disabled={jobs.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Iniciar Exportação ({jobs.length} itens)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
