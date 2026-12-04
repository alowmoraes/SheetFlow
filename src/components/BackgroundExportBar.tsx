import React from 'react';
import {
  CheckCircle2,
  Eye,
  FolderOpen,
  Loader2,
  Pause,
  Play,
  Square,
  X,
} from 'lucide-react';
import { ExportBatch, ExportQueueJob } from '../types/revit';

export type SimulationSpeed = 1 | 2 | 0.5;

interface BackgroundExportBarProps {
  batch: ExportBatch | null;
  jobs: ExportQueueJob[];
  speed: SimulationSpeed;
  onChangeSpeed: (speed: SimulationSpeed) => void;
  onPause: (batchId: string) => void;
  onResume: (batchId: string) => void;
  onCancel: (batchId: string) => void;
  onOpenQueueView: () => void;
  onOpenExportFolder: (batchId: string) => void;
  onDismiss: () => void;
}

export const BackgroundExportBar: React.FC<BackgroundExportBarProps> = ({
  batch,
  jobs,
  speed,
  onChangeSpeed,
  onPause,
  onResume,
  onCancel,
  onOpenQueueView,
  onOpenExportFolder,
  onDismiss,
}) => {
  if (!batch) return null;

  const batchJobs = jobs.filter((j) => j.batchId === batch.id);
  const total = batchJobs.length || batch.totalCount;
  const completed = batchJobs.filter((j) => j.status === 'completed').length;
  const failed = batchJobs.filter((j) => j.status === 'error').length;
  const activeJob = batchJobs.find((j) => j.status === 'exporting');

  const sumProgress = batchJobs.reduce((acc, j) => acc + j.progress, 0);
  const overallPct =
    total > 0 ? Math.min(100, Math.round(sumProgress / total)) : 0;

  const remainingMs = batchJobs
    .filter((j) => j.status === 'queued' || j.status === 'exporting' || j.status === 'paused')
    .reduce(
      (acc, j) => acc + Math.max(0, (j.estimatedMs / speed) * (1 - j.progress / 100)),
      0
    );

  const isRunning = batch.status === 'running';
  const isPaused = batch.status === 'paused';
  const isCompleted = batch.status === 'completed';

  return (
    <div
      role="region"
      aria-label="Monitor global de exportação em background"
      className="fixed bottom-0 inset-x-0 z-40 bg-[var(--bg)] border-t-2 border-[var(--ink)] transition-colors"
    >
      {/* Barra de progresso no topo */}
      <div className="w-full h-1.5 bg-[var(--surface)]">
        <div
          className="h-full transition-all duration-150"
          style={{
            width: `${overallPct}%`,
            backgroundColor: isCompleted
              ? 'var(--success)'
              : isPaused
                ? 'var(--ink-medium)'
                : 'var(--accent)',
          }}
        />
      </div>

      <div className="max-w-[1440px] mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Esquerda */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {isRunning && (
            <Loader2 className="w-4 h-4 text-[var(--accent)] animate-spin shrink-0" />
          )}
          {isPaused && (
            <Pause className="w-4 h-4 text-[var(--ink-medium)] shrink-0" />
          )}
          {isCompleted && (
            <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink)] whitespace-nowrap">
                {isRunning
                  ? 'Exportando em Background'
                  : isPaused
                    ? 'Exportação Pausada'
                    : 'Exportação Concluída'}
              </span>
              <span aria-hidden="true" className="text-[var(--ink-faint)]">
                ·
              </span>
              <span className="text-[var(--ink-medium)] truncate">{batch.name}</span>
            </div>

            <div className="text-[11px] text-[var(--ink-medium)] truncate font-mono mt-0.5">
              {isRunning && activeJob
                ? `Processando ${activeJob.format}: ${activeJob.number} — ${activeJob.outputFileName}.${activeJob.format.toLowerCase()} (${activeJob.progress}%)`
                : isPaused
                  ? 'Você pode navegar livremente pelo painel ou retomar quando desejar.'
                  : `${completed} de ${total} arquivos gerados em ${batch.destinationPath}`}
            </div>
          </div>
        </div>

        {/* Centro */}
        <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
          <div className="hidden sm:flex items-center gap-2 w-40">
            <div className="flex-1 h-2.5 bg-[var(--surface)] border border-[var(--ink)] overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${overallPct}%`,
                  backgroundColor: isCompleted
                    ? 'var(--success)'
                    : isPaused
                      ? 'var(--ink-medium)'
                      : 'var(--accent)',
                }}
              />
            </div>
            <span className="font-mono font-bold text-[var(--ink)] w-9 text-right">
              {overallPct}%
            </span>
          </div>

          <div className="font-mono text-[11px] text-[var(--ink-medium)] whitespace-nowrap">
            <strong className="text-[var(--ink)]">{completed}</strong>/{total}
            {failed > 0 && (
              <span className="text-[var(--danger)] ml-1.5">({failed} falhas)</span>
            )}
          </div>

          {isRunning && (
            <span className="hidden md:inline font-mono text-[11px] text-[var(--ink-medium)] whitespace-nowrap">
              ~{Math.max(1, Math.ceil(remainingMs / 1000))}s restantes
            </span>
          )}
        </div>

        {/* Direita */}
        <div className="flex items-center gap-2 shrink-0">
          {(isRunning || isPaused) && (
            <div
              className="hidden lg:inline-flex border-[1.5px] border-[var(--ink)] bg-[var(--surface)]"
              title="Velocidade do simulador"
            >
              {(
                [
                  { val: 0.5, label: '0.5x' },
                  { val: 1, label: '1x' },
                  { val: 2, label: '2x' },
                ] as const
              ).map((opt, idx) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeSpeed(opt.val)}
                  className={`px-2.5 py-1 text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                    idx > 0 ? 'border-l border-[var(--ink)]' : ''
                  } ${
                    speed === opt.val
                      ? 'bg-[var(--ink)] text-[var(--bg)]'
                      : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {isRunning && (
            <button
              type="button"
              onClick={() => onPause(batch.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] cursor-pointer"
            >
              <Pause className="w-3 h-3" />
              Pausar
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={() => onResume(batch.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Retomar
            </button>
          )}

          {(isRunning || isPaused) && (
            <button
              type="button"
              onClick={() => onCancel(batch.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--danger)] border-[1.5px] border-[var(--danger)] hover:bg-[var(--danger)] hover:text-white cursor-pointer"
            >
              <Square className="w-3 h-3" />
              Cancelar
            </button>
          )}

          {isCompleted && (
            <button
              type="button"
              onClick={() => onOpenExportFolder(batch.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white bg-[var(--success)] hover:opacity-90 cursor-pointer"
            >
              <FolderOpen className="w-3 h-3" />
              Abrir Pasta
            </button>
          )}

          <button
            type="button"
            onClick={onOpenQueueView}
            className="inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] cursor-pointer"
          >
            <Eye className="w-3 h-3" />
            Ver Fila
          </button>

          {isCompleted && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar barra de progresso global"
              className="p-1.5 text-[var(--ink-medium)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
