import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  X,
} from 'lucide-react';
import { ExportBatch, ExportQueueJob } from '../types/revit';

interface ExportFolderModalProps {
  batch: ExportBatch | null;
  jobs: ExportQueueJob[];
  onClose: () => void;
  onDownloadReport: (batchId: string, format: 'csv' | 'json') => void;
}

export const ExportFolderModal: React.FC<ExportFolderModalProps> = ({
  batch,
  jobs,
  onClose,
  onDownloadReport,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('ALL');
  const [copiedPath, setCopiedPath] = useState(false);

  const batchJobs = useMemo(() => {
    if (!batch) return [];
    return jobs.filter((j) => j.batchId === batch.id);
  }, [batch, jobs]);

  const folderPaths = useMemo(() => {
    const unique = new Set<string>();
    for (const job of batchJobs) {
      if (job.outputPath) unique.add(job.outputPath);
    }
    return Array.from(unique);
  }, [batchJobs]);

  const visibleJobs = useMemo(() => {
    if (selectedFolder === 'ALL') return batchJobs;
    return batchJobs.filter((j) => j.outputPath === selectedFolder);
  }, [batchJobs, selectedFolder]);

  if (!batch) return null;

  const activePath =
    selectedFolder === 'ALL' ? batch.destinationPath : selectedFolder;

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(activePath);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      // Clipboard indisponível no contexto
    }
  };

  const completedFiles = batchJobs.filter((j) => j.status === 'completed');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Explorador da pasta de exportação"
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
    >
      <div className="bg-[var(--bg)] border-2 border-[var(--ink)] w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Cabeçalho */}
        <div className="px-5 py-4 bg-[var(--surface)] border-b-2 border-[var(--ink)] flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-extrabold text-base uppercase tracking-tight text-[var(--ink)] truncate">
                Pasta de Exportação · {batch.name}
              </h3>
              <p className="font-mono text-[11px] text-[var(--ink-medium)] mt-0.5">
                {completedFiles.length} de {batchJobs.length} arquivo(s) gerados no diretório selecionado
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela da pasta"
            className="p-1 text-[var(--ink-medium)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de endereço Windows + Copiar caminho */}
        <div className="px-5 py-3 border-b-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-medium)] whitespace-nowrap">
            Caminho:
          </span>
          <div className="flex-1 min-w-[200px] px-3 py-1.5 bg-[var(--surface)] border-[1.5px] border-[var(--ink)] font-mono text-xs text-[var(--ink)] truncate">
            {activePath}
          </div>
          <button
            type="button"
            onClick={handleCopyPath}
            className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase bg-[var(--surface)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedPath ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copiar Caminho
              </>
            )}
          </button>
        </div>

        {/* Subpastas e Lista de Arquivos */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          <div className="md:col-span-4 border-b-[1.5px] md:border-b-0 md:border-r-[1.5px] border-[var(--ink)] bg-[var(--surface)] p-3 space-y-1 overflow-y-auto">
            <div className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-medium)]">
              Estrutura de Pastas
            </div>
            <button
              type="button"
              onClick={() => setSelectedFolder('ALL')}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs text-left transition-colors cursor-pointer ${
                selectedFolder === 'ALL'
                  ? 'bg-[var(--ink)] text-[var(--bg)] font-bold'
                  : 'text-[var(--ink)] hover:bg-[var(--selection-bg)]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <FolderOpen className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="truncate">Pasta Raiz (Todos)</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums">{batchJobs.length}</span>
            </button>

            {folderPaths.map((folder) => {
              const folderLabel =
                folder.split('\\').filter(Boolean).pop() || folder;
              const count = batchJobs.filter((j) => j.outputPath === folder).length;
              const active = selectedFolder === folder;
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => setSelectedFolder(folder)}
                  className={`w-full flex items-center justify-between gap-2 pl-5 pr-2.5 py-1.5 text-xs text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--ink)] text-[var(--bg)] font-bold'
                      : 'text-[var(--ink-medium)] hover:bg-[var(--selection-bg)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Folder className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate font-mono text-[11px]">\{folderLabel}</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-8 overflow-y-auto bg-[var(--surface-elevated)]">
            {visibleJobs.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--ink-medium)]">
                Nenhum arquivo encontrado nesta pasta.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-[var(--surface)] border-b-[1.5px] border-[var(--ink)] sticky top-0">
                  <tr className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-medium)]">
                    <th className="px-4 py-2.5">Arquivo</th>
                    <th className="px-3 py-2.5 w-20">Tipo</th>
                    <th className="px-4 py-2.5 w-24 text-right">Tamanho</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
                  {visibleJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-[var(--surface)]"
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {job.format === 'PDF' ? (
                            <FileText className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                          ) : (
                            <FileCode2 className="w-3.5 h-3.5 text-[var(--ink)] shrink-0" />
                          )}
                          <span className="font-mono text-[11px] text-[var(--ink)] truncate">
                            {job.outputFileName}.{job.format.toLowerCase()}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--ink-medium)]">
                        {job.format}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-[11px] text-[var(--ink-medium)] tabular-nums">
                        {job.fileSizeKb > 0
                          ? `${(job.fileSizeKb / 1024).toFixed(2)} MB`
                          : job.status === 'error'
                            ? 'Falha'
                            : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Rodapé */}
        <div className="px-5 py-3 bg-[var(--surface)] border-t-2 border-[var(--ink)] flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-[var(--ink-medium)]">
            No plugin Revit 2025+, esta pasta é aberta diretamente no Windows Explorer (<code className="font-mono text-[var(--ink)]">explorer.exe</code>).
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDownloadReport(batch.id, 'csv')}
              className="h-8 px-3 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] text-[var(--ink)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-4 font-mono text-[10px] font-bold uppercase text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
