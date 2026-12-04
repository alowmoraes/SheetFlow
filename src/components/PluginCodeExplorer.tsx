import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree } from 'lucide-react';
import { ExportProfile } from '../types/revit';
import { buildRevitPluginFiles } from '../data/revitPluginSource';

interface PluginCodeExplorerProps {
  activeProfile: ExportProfile;
  onDownloadZip: () => void;
}

export const PluginCodeExplorer: React.FC<PluginCodeExplorerProps> = ({
  activeProfile,
  onDownloadZip,
}) => {
  const files = useMemo(() => buildRevitPluginFiles(activeProfile), [activeProfile]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const currentFile = useMemo(
    () => files.find((f) => f.path === selectedPath) ?? files[0],
    [files, selectedPath]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentFile.content);
      setCopiedPath(currentFile.path);
      setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      // Clipboard indisponível
    }
  };

  const handleDownloadSingleFile = () => {
    const blob = new Blob([currentFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = currentFile.path.split('/').pop() || 'file.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b-2 border-[var(--ink)]">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--ink-medium)] block mb-2">
            Solução Visual Studio · .NET 10.0 WPF
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-[0.95] tracking-[-0.04em] text-[var(--ink)]">
            Código Revit 2025+
          </h1>
          <p className="text-xs text-[var(--ink-medium)] mt-2">
            Solução pronta para compilar e gerar o instalador (<span className="font-mono text-[var(--ink)] font-bold">Installer\Gerar-Instalador.bat</span>), com fontes <span className="font-mono text-[var(--ink)] font-bold">Syne, Roboto Mono e Plus Jakarta Sans</span> embutidas na DLL e perfil em{' '}
            <span className="font-mono text-[var(--ink)] font-bold">default-profile.json</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Baixar Solução + Instalador (.zip)
        </button>
      </div>

      {/* Requisitos e instalador para outra máquina */}
      <div className="grid grid-cols-1 md:grid-cols-3 border-2 border-[var(--ink)] bg-[var(--surface-elevated)] divide-y md:divide-y-0 md:divide-x divide-[var(--ink)] text-xs">
        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-medium)] block mb-1">
            Instalador para Outra Máquina
          </span>
          <span className="font-mono font-bold text-[var(--ink)]">
            Installer\Gerar-Instalador.bat → .EXE + Portátil
          </span>
        </div>
        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-medium)] block mb-1">
            Tipografia &amp; Design Preservados
          </span>
          <span className="font-mono font-bold text-[var(--ink)]">
            7 Fontes .TTF Embutidas na DLL + Registro Windows
          </span>
        </div>
        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--ink-medium)] block mb-1">
            Compatibilidade Target
          </span>
          <span className="font-mono font-bold text-[var(--ink)]">
            Revit 2025 / 2026 (.NET 8 &amp; .NET 10 Auto-Detect)
          </span>
        </div>
      </div>

      {/* Explorador de Arquivos + Visualizador de Código */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-2 border-[var(--ink)] bg-[var(--surface-elevated)] min-h-[540px]">
        {/* Árvore de arquivos */}
        <aside className="lg:col-span-3 border-b-2 lg:border-b-0 lg:border-r-2 border-[var(--ink)] bg-[var(--surface)] p-3 space-y-1">
          <div className="flex items-center gap-2 px-2 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] border-b border-[var(--ink-faint)] mb-2">
            <FolderTree className="w-3.5 h-3.5 text-[var(--accent)]" />
            SheetFlow.sln
          </div>
          {files.map((file) => {
            const active = file.path === currentFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left flex items-center gap-2 px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--bg)] font-bold'
                    : 'text-[var(--ink)] hover:bg-[var(--selection-bg)]'
                }`}
              >
                <FileCode2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'text-[var(--accent)]' : 'text-[var(--ink-medium)]'
                  }`}
                />
                <span className="font-mono text-[11px] truncate">{file.path}</span>
              </button>
            );
          })}
        </aside>

        {/* Visualizador de código */}
        <div className="lg:col-span-9 flex flex-col min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)]">
            <div className="min-w-0">
              <div className="font-mono text-xs font-bold text-[var(--ink)] truncate">
                {currentFile.path}
              </div>
              <div className="text-[11px] text-[var(--ink-medium)] truncate">{currentFile.summary}</div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadSingleFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)] bg-[var(--surface)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar Arquivo
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-[var(--ink)] bg-[var(--surface)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors cursor-pointer"
              >
                {copiedPath === currentFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>

          <pre className="flex-1 p-5 bg-[#141312] text-[#f2efeb] font-mono text-xs leading-relaxed overflow-auto max-h-[540px]">
            <code>{currentFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
