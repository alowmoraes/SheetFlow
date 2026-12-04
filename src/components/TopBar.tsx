import React from 'react';
import { Download, Zap } from 'lucide-react';

export type WorkspaceView = 'exporter' | 'queues' | 'code';

interface TopBarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  onQuickExport: () => void;
  lastSavedProfileName: string;
  selectedCount: number;
  onDownloadZip: () => void;
  activeQueueCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onQuickExport,
  lastSavedProfileName,
  selectedCount,
  onDownloadZip,
  activeQueueCount,
}) => {
  const navItems: Array<{ id: WorkspaceView; label: string }> = [
    { id: 'exporter', label: 'Exportador em Lote' },
    {
      id: 'queues',
      label: activeQueueCount > 0 ? `Painel de Filas (${activeQueueCount})` : 'Painel de Filas',
    },
    { id: 'code', label: 'Código Revit 2025+' },
  ];

  return (
    <header className="bg-[var(--bg)] border-b-2 border-[var(--ink)] px-5 lg:px-10 h-20 flex items-center justify-between gap-6 sticky top-0 z-30 transition-colors">
      <div className="flex items-center gap-8 min-w-0">
        <button
          type="button"
          onClick={() => onSelectView('exporter')}
          className="font-display font-extrabold text-xl sm:text-2xl tracking-[-0.04em] uppercase text-[var(--ink)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
        >
          SheetFlow
        </button>

        <nav className="flex items-center gap-6 lg:gap-8 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? 'text-[var(--ink)] font-bold underline decoration-2 underline-offset-4'
                    : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onQuickExport}
          title={`Exportar ${selectedCount} item(ns) selecionados usando o último perfil salvo: ${lastSavedProfileName}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
        >
          <Zap className="w-3.5 h-3.5" />
          Exportação Rápida
        </button>

        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--bg)] bg-[var(--ink)] hover:opacity-90 border-[1.5px] border-[var(--ink)] transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Download className="w-3.5 h-3.5" />
          Baixar Plugin (.zip)
        </button>
      </div>
    </header>
  );
};
