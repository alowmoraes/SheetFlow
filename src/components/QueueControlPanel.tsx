import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ExportBatch, ExportQueueJob } from '../types/revit';

interface QueueControlPanelProps {
  batches: ExportBatch[];
  jobs: ExportQueueJob[];
  onStartBatch: (batchId: string) => void;
  onPauseBatch: (batchId: string) => void;
  onResumeBatch: (batchId: string) => void;
  onRetryFailedInBatch: (batchId: string) => void;
  onDeleteBatch: (batchId: string) => void;
  onDownloadBatchReport: (batchId: string, format: 'csv' | 'json') => void;
  onOpenBatchFolder: (batchId: string) => void;
  onGoToExporter: () => void;
}

export const QueueControlPanel: React.FC<QueueControlPanelProps> = ({
  batches,
  jobs,
  onStartBatch,
  onPauseBatch,
  onResumeBatch,
  onRetryFailedInBatch,
  onDeleteBatch,
  onDownloadBatchReport,
  onOpenBatchFolder,
  onGoToExporter,
}) => {
  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0]?.id ?? '');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed' | 'scheduled'>('all');

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (statusFilter === 'active') return b.status === 'running' || b.status === 'paused' || b.status === 'idle';
      if (statusFilter === 'completed') return b.status === 'completed';
      if (statusFilter === 'scheduled') return b.status === 'scheduled';
      return true;
    });
  }, [batches, statusFilter]);

  const activeBatch = useMemo(() => {
    return batches.find((b) => b.id === selectedBatchId) || filteredBatches[0] || null;
  }, [batches, selectedBatchId, filteredBatches]);

  const batchJobs = useMemo(() => {
    if (!activeBatch) return [];
    return jobs.filter((j) => j.batchId === activeBatch.id);
  }, [jobs, activeBatch]);

  const summary = useMemo(() => {
    const running = batches.filter((b) => b.status === 'running').length;
    const scheduled = batches.filter((b) => b.status === 'scheduled').length;
    const totalFiles = jobs.filter((j) => j.status === 'completed').length;
    const totalErrors = jobs.filter((j) => j.status === 'error').length;
    return { running, scheduled, totalFiles, totalErrors };
  }, [batches, jobs]);

  const renderBatchStatus = (batch: ExportBatch) => {
    switch (batch.status) {
      case 'running':
        return (
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
            <Play className="w-3 h-3" />
            Em execução
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)]">
            <Pause className="w-3 h-3" />
            Pausada
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink-medium)]">
            <CalendarClock className="w-3 h-3" />
            Agendada ({batch.scheduledFor})
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[var(--success)]">
            <CheckCircle2 className="w-3 h-3" />
            Concluída
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--ink-medium)]">
            <Clock className="w-3 h-3" />
            Aguardando
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho e KPIs planos */}
      <div className="flex flex-wrap items-end justify-between gap-6 pb-5 border-b-2 border-[var(--ink)]">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--ink-medium)] block mb-2">
            Monitoramento Multi-Lote
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-[0.95] tracking-[-0.04em] text-[var(--ink)]">
            Painel de Filas
          </h1>
          <p className="text-xs text-[var(--ink-medium)] mt-2">
            Gerencie múltiplos lotes de PDF e DWG, monitore progresso individual, pause ou reexecute tarefas com falha.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs tabular-nums">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-medium)] block">
              Ativas
            </span>
            <strong className="font-mono text-xl font-bold text-[var(--ink)]">{summary.running}</strong>
          </div>
          <div className="h-8 w-[1.5px] bg-[var(--ink-faint)]" />
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-medium)] block">
              Agendadas
            </span>
            <strong className="font-mono text-xl font-bold text-[var(--ink)]">{summary.scheduled}</strong>
          </div>
          <div className="h-8 w-[1.5px] bg-[var(--ink-faint)]" />
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-medium)] block">
              Gerados
            </span>
            <strong className="font-mono text-xl font-bold text-[var(--success)]">{summary.totalFiles}</strong>
          </div>
          <div className="h-8 w-[1.5px] bg-[var(--ink-faint)]" />
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-medium)] block">
              Falhas
            </span>
            <strong className="font-mono text-xl font-bold text-[var(--danger)]">{summary.totalErrors}</strong>
          </div>
        </div>
      </div>

      {/* Filtro de filas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border-[1.5px] border-[var(--ink)] bg-[var(--surface)]">
          {(
            [
              { id: 'all', label: 'Todas as Filas' },
              { id: 'active', label: 'Ativas / Em Espera' },
              { id: 'scheduled', label: 'Agendadas' },
              { id: 'completed', label: 'Concluídas' },
            ] as const
          ).map((tab, idx) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                idx > 0 ? 'border-l-[1.5px] border-[var(--ink)]' : ''
              } ${
                statusFilter === tab.id
                  ? 'bg-[var(--ink)] text-[var(--bg)]'
                  : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onGoToExporter}
          className="px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] transition-colors cursor-pointer"
        >
          + Montar Novo Lote no Exportador
        </button>
      </div>

      {filteredBatches.length === 0 ? (
        <div className="bg-[var(--surface-elevated)] border-2 border-[var(--ink)] p-12 text-center space-y-3">
          <p className="text-sm font-bold text-[var(--ink)]">
            Nenhuma fila encontrada neste filtro.
          </p>
          <p className="text-xs text-[var(--ink-medium)]">
            Selecione folhas ou vistas no Exportador em Lote para criar e acompanhar novas filas de PDF e DWG.
          </p>
          <button
            type="button"
            onClick={onGoToExporter}
            className="px-4 py-2 font-mono text-[11px] font-bold uppercase text-[var(--bg)] bg-[var(--ink)] cursor-pointer"
          >
            Abrir Exportador em Lote
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Lista de Filas (Esquerda) */}
          <div className="lg:col-span-5 bg-[var(--surface-elevated)] border-2 border-[var(--ink)] divide-y divide-[var(--ink-faint)] overflow-hidden">
            {filteredBatches.map((batch) => {
              const isSelected = activeBatch?.id === batch.id;
              const pct =
                batch.totalCount > 0
                  ? Math.round((batch.completedCount / batch.totalCount) * 100)
                  : 0;

              return (
                <div
                  key={batch.id}
                  onClick={() => setSelectedBatchId(batch.id)}
                  className={`p-4 cursor-pointer transition-colors border-l-4 ${
                    isSelected
                      ? 'bg-[var(--selection-bg)] border-l-[var(--accent)]'
                      : 'border-l-transparent hover:bg-[var(--surface)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--ink)] truncate">
                        {batch.name}
                      </h3>
                      <div className="font-mono text-[11px] text-[var(--ink-medium)] mt-0.5 flex items-center gap-1.5">
                        <span>Perfil: {batch.profileName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{batch.totalCount} itens</span>
                      </div>
                    </div>
                    {renderBatchStatus(batch)}
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="w-full h-2 bg-[var(--surface)] border border-[var(--ink-faint)] overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            batch.status === 'completed' ? 'var(--success)' : 'var(--accent)',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-[var(--ink-medium)] tabular-nums">
                      <span>
                        {batch.completedCount} de {batch.totalCount} concluídos
                        {batch.failedCount > 0 ? ` · ${batch.failedCount} falhas` : ''}
                      </span>
                      <span>{pct}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detalhes e Itens da Fila Selecionada (Direita) */}
          {activeBatch && (
            <div className="lg:col-span-7 bg-[var(--surface-elevated)] border-2 border-[var(--ink)] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b-[1.5px] border-[var(--ink)]">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[var(--ink)]">{activeBatch.name}</h2>
                  <p className="text-xs font-mono text-[var(--ink-medium)] mt-0.5 truncate">
                    {activeBatch.destinationPath}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(activeBatch.status === 'idle' || activeBatch.status === 'scheduled') && (
                    <button
                      type="button"
                      onClick={() => onStartBatch(activeBatch.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Executar Agora
                    </button>
                  )}

                  {activeBatch.status === 'running' && (
                    <button
                      type="button"
                      onClick={() => onPauseBatch(activeBatch.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)] bg-[var(--surface)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pausar
                    </button>
                  )}

                  {activeBatch.status === 'paused' && (
                    <button
                      type="button"
                      onClick={() => onResumeBatch(activeBatch.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Retomar
                    </button>
                  )}

                  {activeBatch.failedCount > 0 && activeBatch.status !== 'running' && (
                    <button
                      type="button"
                      onClick={() => onRetryFailedInBatch(activeBatch.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--danger)] border-[1.5px] border-[var(--danger)] hover:bg-[var(--danger)] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reprocessar Falhas
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenBatchFolder(activeBatch.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)] bg-[var(--surface)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Abrir Pasta
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownloadBatchReport(activeBatch.id, 'csv')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)] bg-[var(--surface)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteBatch(activeBatch.id)}
                    disabled={activeBatch.status === 'running'}
                    title="Excluir fila"
                    className="p-1.5 text-[var(--ink-medium)] hover:text-[var(--danger)] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[var(--surface)] border-b-[1.5px] border-[var(--ink)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-medium)]">
                    <tr>
                      <th className="px-3 py-2.5">Nº</th>
                      <th className="px-3 py-2.5">Arquivo Gerado</th>
                      <th className="px-3 py-2.5">Fmt</th>
                      <th className="px-3 py-2.5">Progresso</th>
                      <th className="px-3 py-2.5 text-right">Tamanho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
                    {batchJobs.map((job) => (
                      <tr key={job.id} className="h-10">
                        <td className="px-3 py-1.5 font-mono font-bold text-[var(--ink)] tabular-nums">
                          {job.number}
                        </td>
                        <td className="px-3 py-1.5 font-mono text-[11px] text-[var(--ink)] truncate max-w-[240px]">
                          {job.outputFileName}.{job.format.toLowerCase()}
                        </td>
                        <td className="px-3 py-1.5 font-mono font-bold text-[var(--ink)]">
                          {job.format}
                        </td>
                        <td className="px-3 py-1.5 font-mono text-[11px]">
                          {job.status === 'completed' && (
                            <span className="inline-flex items-center gap-1 text-[var(--success)] font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              100%
                            </span>
                          )}
                          {job.status === 'exporting' && (
                            <span className="text-[var(--accent)] font-bold tabular-nums">
                              {job.progress}%
                            </span>
                          )}
                          {job.status === 'queued' && (
                            <span className="text-[var(--ink-medium)]">Na fila</span>
                          )}
                          {job.status === 'paused' && (
                            <span className="text-[var(--ink-medium)]">Pausado ({job.progress}%)</span>
                          )}
                          {job.status === 'error' && (
                            <span className="inline-flex items-center gap-1 text-[var(--danger)] font-bold">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Erro
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono text-[var(--ink-medium)] tabular-nums">
                          {job.fileSizeKb > 0 ? `${(job.fileSizeKb / 1024).toFixed(2)} MB` : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
