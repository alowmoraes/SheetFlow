import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FilePlus2,
  Folder,
  FolderOpen,
  PanelRightOpen,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExportDestinationSettings,
  ExportFormatSelection,
  ItemKind,
  NamingCaseMode,
  NamingConfig,
  NamingTokenType,
  ParameterScope,
  ProjectParameterInfo,
  SheetOrViewItem,
} from '../types/revit';
import { resolveFileName } from '../utils/namingEngine';
import { buildProjectParametersCatalog, PAPER_SIZES } from '../data/revitProjectData';

interface SelectionStepProps {
  items: SheetOrViewItem[];
  selectedIds: string[];
  onToggleSelect: (id: string, shiftKey?: boolean) => void;
  onSelectBatch: (ids: string[], mode: 'set' | 'add' | 'remove') => void;
  onAddCustomItem: (item: SheetOrViewItem) => void;
  namingConfig: NamingConfig;
  onUpdateNamingConfig: (config: NamingConfig) => void;
  projectCode: string;
  onUpdateProjectCode: (code: string) => void;
  exportFormats: ExportFormatSelection;
  onUpdateFormats: (formats: ExportFormatSelection) => void;
  destination: ExportDestinationSettings;
  onUpdateDestination: (dest: ExportDestinationSettings) => void;
  onStartExport: () => void;
  isSettingsOpen: boolean;
  onToggleSettings: () => void;
}

export const SelectionStep: React.FC<SelectionStepProps> = ({
  items,
  selectedIds,
  onToggleSelect,
  onSelectBatch,
  onAddCustomItem,
  namingConfig,
  onUpdateNamingConfig,
  projectCode,
  onUpdateProjectCode,
  exportFormats,
  onUpdateFormats,
  destination,
  onUpdateDestination,
  onStartExport,
  isSettingsOpen,
  onToggleSettings,
}) => {
  const [kindFilter, setKindFilter] = useState<'all' | ItemKind>('sheet');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showNamingDrawer, setShowNamingDrawer] = useState<boolean>(false);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showFolderPresets, setShowFolderPresets] = useState<boolean>(false);
  const headerTableRef = useRef<HTMLTableElement | null>(null);
  const DEFAULT_COL_PCTS = [4.5, 9.5, 32, 9.5, 9.5, 35];
  const [colWidthsPx, setColWidthsPx] = useState<number[] | null>(null);
  const [resizingColIndex, setResizingColIndex] = useState<number | null>(null);
  const totalTableWidthPx = useMemo(
    () => (colWidthsPx ? colWidthsPx.reduce((sum, w) => sum + w, 0) : null),
    [colWidthsPx]
  );

  const startColumnResize = (colIndex: number, startX: number) => {
    const tableEl = headerTableRef.current;
    if (!tableEl || colIndex < 0 || colIndex >= DEFAULT_COL_PCTS.length - 1) return;

    let baseWidths = colWidthsPx;
    if (!baseWidths) {
      const ths = Array.from(tableEl.querySelectorAll('thead th'));
      if (ths.length === DEFAULT_COL_PCTS.length) {
        baseWidths = ths.map((th) => th.getBoundingClientRect().width);
      } else {
        const w = tableEl.getBoundingClientRect().width;
        if (w <= 0) return;
        baseWidths = DEFAULT_COL_PCTS.map((pct) => (pct / 100) * w);
      }
      setColWidthsPx(baseWidths);
    }

    const minWidthsPx = [42, 72, 140, 72, 76, 150];
    const initialLeftPx = baseWidths[colIndex];
    const snapshot = [...baseWidths];

    setResizingColIndex(colIndex);
    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onPointerMove = (ev: PointerEvent) => {
      const deltaPx = ev.clientX - startX;
      const nextLeftPx = Math.max(minWidthsPx[colIndex], initialLeftPx + deltaPx);
      const next = [...snapshot];
      next[colIndex] = nextLeftPx;
      setColWidthsPx(next);
    };

    const onPointerUp = () => {
      setResizingColIndex(null);
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  useEffect(() => {
    if (!showNamingDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNamingDrawer(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNamingDrawer]);

  // Add custom item form state
  const [newKind, setNewKind] = useState<ItemKind>('sheet');
  const [newNumber, setNewNumber] = useState('009');
  const [newName, setNewName] = useState('DETALHAMENTO DE ÁREAS MOLHADAS');
  const [newRevision, setNewRevision] = useState('R00');
  const [newSize, setNewSize] = useState('A1');
  const [newDiscipline, setNewDiscipline] = useState('ARQ');

  // Custom token text input & project parameter explorer
  const [customTextToken, setCustomTextToken] = useState('');
  const [paramSearchQuery, setParamSearchQuery] = useState('');
  const [paramScopeFilter, setParamScopeFilter] = useState<'ALL' | ParameterScope>('ALL');

  const discoveredParameters = useMemo(
    () => buildProjectParametersCatalog(items, projectCode),
    [items, projectCode]
  );

  const filteredProjectParameters = useMemo(() => {
    const q = paramSearchQuery.trim().toLowerCase();
    return discoveredParameters.filter((param) => {
      if (paramScopeFilter !== 'ALL' && param.scope !== paramScopeFilter) return false;
      if (q) {
        const hay = `${param.name} ${param.scope} ${param.sampleValue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [discoveredParameters, paramScopeFilter, paramSearchQuery]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (q) {
        const hay = `${item.number} ${item.name} ${item.discipline} ${item.viewType} ${item.size}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, kindFilter, searchQuery]);

  const selectedSetLookup = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectedSheetsCount = useMemo(
    () => items.filter((i) => i.kind === 'sheet' && selectedSetLookup.has(i.id)).length,
    [items, selectedSetLookup]
  );

  const selectedViewsCount = useMemo(
    () => items.filter((i) => i.kind === 'view' && selectedSetLookup.has(i.id)).length,
    [items, selectedSetLookup]
  );

  const allVisibleSelected =
    filteredItems.length > 0 && filteredItems.every((i) => selectedSetLookup.has(i.id));

  const handleToggleAllVisible = () => {
    const visibleIds = filteredItems.map((i) => i.id);
    if (allVisibleSelected) {
      onSelectBatch(visibleIds, 'remove');
    } else {
      onSelectBatch(visibleIds, 'add');
    }
  };

  const handleInvertVisible = () => {
    const currentlySelected = new Set(selectedIds);
    const next = new Set(selectedIds);
    for (const item of filteredItems) {
      if (currentlySelected.has(item.id)) next.delete(item.id);
      else next.add(item.id);
    }
    onSelectBatch(Array.from(next), 'set');
  };

  const addToken = (
    type: NamingTokenType,
    label: string,
    customText?: string,
    parameterName?: string,
    scope?: ParameterScope
  ) => {
    onUpdateNamingConfig({
      ...namingConfig,
      tokens: [
        ...namingConfig.tokens,
        {
          id: `tok-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type,
          label,
          parameterName,
          scope,
          customText,
        },
      ],
    });
  };

  const addProjectParameterToken = (param: ProjectParameterInfo) => {
    addToken('param', param.name, undefined, param.name, param.scope);
  };

  const removeToken = (tokenId: string) => {
    onUpdateNamingConfig({
      ...namingConfig,
      tokens: namingConfig.tokens.filter((t) => t.id !== tokenId),
    });
  };

  const moveToken = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= namingConfig.tokens.length) return;
    const copy = [...namingConfig.tokens];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, item);
    onUpdateNamingConfig({ ...namingConfig, tokens: copy });
  };

  const handleCreateCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNumber.trim() || !newName.trim()) return;
    const created: SheetOrViewItem = {
      id: `custom-${Date.now()}`,
      kind: newKind,
      number: newNumber.trim(),
      name: newName.trim().toUpperCase(),
      revision: newRevision.trim() || 'R00',
      size: newSize,
      orientation: 'Landscape',
      discipline: newDiscipline.trim() || 'ARQ',
      viewType: newKind === 'sheet' ? 'Folha' : 'Planta de Piso',
      viewSheetSet: 'Conjunto Executivo',
      scale: '1:50',
      isActive: true,
    };
    onAddCustomItem(created);
    onSelectBatch([created.id], 'add');
    setShowAddModal(false);
    setNewNumber('');
    setNewName('');
  };

  const previewExt =
    exportFormats.pdf && exportFormats.dwg
      ? '.pdf / .dwg'
      : exportFormats.dwg
        ? '.dwg'
        : '.pdf';

  const sampleItem = filteredItems[0] || items[0];

  return (
    <div className="space-y-5">
      {/* Barra de Filtro Editorial */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b-[1.5px] border-[var(--ink-faint)]">
        <div className="flex flex-wrap items-center gap-3">
          {/* Tipo: Folhas / Vistas / Tudo */}
          <div className="inline-flex border-[1.5px] border-[var(--ink)] bg-[var(--surface)]">
            {(
              [
                { id: 'sheet', label: 'Folhas' },
                { id: 'view', label: 'Vistas' },
                { id: 'all', label: 'Todas' },
              ] as const
            ).map((tab, idx) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.06em] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  idx > 0 ? 'border-l-[1.5px] border-[var(--ink)]' : ''
                } ${
                  kindFilter === tab.id
                    ? 'bg-[var(--ink)] text-[var(--bg)]'
                    : 'text-[var(--ink-medium)] hover:text-[var(--ink)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--ink-medium)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar número, nome, disciplina..."
              className="h-9 pl-9 pr-3 w-64 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] placeholder:text-[var(--ink-medium)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowNamingDrawer((v) => !v)}
            className={`inline-flex items-center justify-center h-9 px-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.05em] border-[1.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showNamingDrawer
                ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                : 'bg-[var(--surface-elevated)] border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]'
            }`}
          >
            Personalizar Nome
          </button>

          <button
            type="button"
            onClick={onToggleSettings}
            aria-label="Configurações"
            title="Abrir Configurações (Perfis, PDF, DWG e Tema)"
            className={`inline-flex items-center justify-center w-9 h-9 border-[1.5px] transition-colors shrink-0 cursor-pointer ${
              isSettingsOpen
                ? 'bg-[var(--ink)] border-[var(--ink)] text-[var(--bg)]'
                : 'bg-[var(--surface-elevated)] border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]'
            }`}
          >
            <PanelRightOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 h-9 px-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.05em] border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Adicionar Item
          </button>
        </div>
      </div>

      {/* Ações rápidas de seleção em lote */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggleAllVisible}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            {allVisibleSelected ? 'Desmarcar visíveis' : 'Selecionar todos visíveis'}
          </button>
          <span aria-hidden="true" className="text-[var(--ink-faint)]">
            /
          </span>
          <button
            type="button"
            onClick={handleInvertVisible}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Inverter seleção
          </button>
          <span aria-hidden="true" className="text-[var(--ink-faint)]">
            /
          </span>
          <button
            type="button"
            onClick={() => onSelectBatch([], 'set')}
            className="font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--ink-medium)] hover:text-[var(--danger)] cursor-pointer"
          >
            Limpar tudo
          </button>
        </div>

        <div className="font-mono text-[11px] text-[var(--ink-medium)] tabular-nums">
          Dica: <span className="text-[var(--ink)] font-bold">Shift + Clique</span> para intervalos
        </div>
      </div>

      {/* Tabela Editorial de Alta Densidade */}
      <div className="border-2 border-[var(--ink)] bg-[var(--surface-elevated)] overflow-hidden">
        <div className="overflow-x-auto">
          <div
            style={
              totalTableWidthPx !== null
                ? { width: `${totalTableWidthPx + 10}px`, minWidth: '100%' }
                : undefined
            }
          >
            {/* Cabeçalho fixo acima da área de rolagem */}
            <div className="flex bg-[var(--surface)] border-b-2 border-[var(--ink)]">
              <table
                ref={headerTableRef}
                style={
                  totalTableWidthPx !== null
                    ? { width: `${totalTableWidthPx}px`, flex: 'none' }
                    : undefined
                }
                className={`${totalTableWidthPx !== null ? 'table-fixed' : 'flex-1 table-fixed'} text-left border-collapse`}
              >
                <colgroup>
                  {(colWidthsPx ?? DEFAULT_COL_PCTS).map((width, idx) => (
                    <col
                      key={idx}
                      style={{ width: colWidthsPx ? `${width}px` : `${width}%` }}
                    />
                  ))}
                </colgroup>
                <thead>
                  <tr className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-medium)] divide-x divide-[var(--ink-faint)]">
                    <th className="relative px-2 py-3 text-center select-none">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={handleToggleAllVisible}
                        title={allVisibleSelected ? 'Desmarcar todas visíveis' : 'Selecionar todas visíveis'}
                        aria-label="Selecionar todas as folhas e vistas visíveis"
                        className="w-4 h-4 cursor-pointer"
                      />
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label="Redimensionar coluna de seleção"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          startColumnResize(0, e.clientX);
                        }}
                        title="Arraste para redimensionar"
                        className="absolute top-0 right-0 bottom-0 w-2 translate-x-1/2 cursor-col-resize z-20 group flex justify-center"
                      >
                        <span
                          className={`w-[2px] h-full transition-colors ${
                            resizingColIndex === 0
                              ? 'bg-[var(--accent)]'
                              : 'bg-transparent group-hover:bg-[var(--accent)]'
                          }`}
                        />
                      </div>
                    </th>
                    {(
                      [
                        { idx: 1, label: 'Número', align: 'text-left' },
                        { idx: 2, label: 'Nome da Folha / Vista', align: 'text-left' },
                        { idx: 3, label: 'Tipo', align: 'text-left' },
                        { idx: 4, label: 'Tamanho', align: 'text-left' },
                        { idx: 5, label: 'Nome do Arquivo', align: 'text-left' },
                      ] as const
                    ).map((col) => (
                      <th
                        key={col.idx}
                        className={`relative px-3 py-3 ${col.align} truncate select-none`}
                      >
                        <span className="block truncate">{col.label}</span>
                        {col.idx < DEFAULT_COL_PCTS.length - 1 && (
                          <div
                            role="separator"
                            aria-orientation="vertical"
                            aria-label={`Redimensionar coluna ${col.label}`}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              startColumnResize(col.idx, e.clientX);
                            }}
                            title="Arraste para redimensionar"
                            className="absolute top-0 right-0 bottom-0 w-2 translate-x-1/2 cursor-col-resize z-20 group flex justify-center"
                          >
                            <span
                              className={`w-[2px] h-full transition-colors ${
                                resizingColIndex === col.idx
                                  ? 'bg-[var(--accent)]'
                                  : 'bg-transparent group-hover:bg-[var(--accent)]'
                              }`}
                            />
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
              </table>
              <div
                aria-hidden="true"
                className={
                  totalTableWidthPx !== null
                    ? 'flex-1 min-w-[10px] bg-[var(--surface)] border-l border-[var(--ink-faint)]'
                    : 'w-[10px] shrink-0 bg-[var(--surface)] border-l border-[var(--ink-faint)]'
                }
              />
            </div>

            {/* Corpo rolável: barra de rolagem inicia imediatamente abaixo dos títulos */}
            <div className="max-h-[410px] overflow-y-scroll">
              <table
                style={totalTableWidthPx !== null ? { width: `${totalTableWidthPx}px` } : undefined}
                className={`${totalTableWidthPx !== null ? 'table-fixed' : 'w-full table-fixed'} text-left border-collapse`}
              >
                <colgroup>
                  {(colWidthsPx ?? DEFAULT_COL_PCTS).map((width, idx) => (
                    <col
                      key={idx}
                      style={{ width: colWidthsPx ? `${width}px` : `${width}%` }}
                    />
                  ))}
                </colgroup>
                <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-[var(--ink-medium)]">
                        Nenhum item encontrado com os filtros atuais. Ajuste a busca ou adicione uma nova folha/vista.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                  const isChecked = selectedSetLookup.has(item.id);
                  const previewName = resolveFileName(
                    item,
                    namingConfig,
                    projectCode,
                    exportFormats.pdf ? 'PDF' : 'DWG'
                  );

                  return (
                    <tr
                      key={item.id}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).tagName !== 'INPUT') {
                          onToggleSelect(item.id, e.shiftKey);
                        }
                      }}
                      className={`h-10 transition-colors cursor-pointer divide-x divide-[var(--ink-faint)] ${
                        isChecked
                          ? 'bg-[var(--selection-bg)]'
                          : 'hover:bg-[var(--surface)]'
                      }`}
                    >
                      <td className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            onToggleSelect(
                              item.id,
                              (e.nativeEvent as MouseEvent).shiftKey
                            )
                          }
                          className="w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-[var(--ink)] tabular-nums truncate">
                        {item.number}
                      </td>
                      <td className="px-3 py-2 text-left text-[var(--ink)] font-medium truncate">
                        {item.name}
                      </td>
                      <td className="px-3 py-2 text-[var(--ink-medium)] truncate">{item.viewType}</td>
                      <td className="px-3 py-2 font-mono text-[var(--ink)] tabular-nums truncate">
                        {item.size}
                      </td>
                      <td className="px-3 py-2 text-left font-mono text-xs text-[var(--ink)] bg-[var(--surface)]/60 truncate">
                        {previewName}
                      </td>
                    </tr>
                  );
                })
              )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Rodapé integrado: Pasta de Destino + Formatos (PDF/DWG) + Exportar */}
      <div className="pt-4 border-t-2 border-[var(--ink)] space-y-3">
        <div className="flex flex-wrap items-end gap-4">
          {/* Campo Pasta de Destino */}
          <div className="flex-1 min-w-[280px] space-y-1.5">
            <label
              htmlFor="export-folder-input"
              className="block font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-medium)]"
            >
              Pasta de Destino
            </label>
            <div className="flex items-center gap-1.5 relative">
              <input
                id="export-folder-input"
                type="text"
                value={destination.folderPath}
                onChange={(e) =>
                  onUpdateDestination({ ...destination, folderPath: e.target.value })
                }
                placeholder="Selecione ou informe o caminho da pasta..."
                className="flex-1 h-10 px-3 text-xs font-mono bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setShowFolderPresets((v) => !v)}
                title="Selecionar pasta sugerida"
                className="h-10 px-3 border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] hover:bg-[var(--ink)] hover:text-[var(--bg)] text-[var(--ink)] inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Folder className="w-3.5 h-3.5" />
                Procurar
              </button>
              {showFolderPresets && (
                <div className="absolute right-0 bottom-11 w-96 max-w-[90vw] bg-[var(--bg)] border-2 border-[var(--ink)] z-30 py-1 text-xs shadow-[6px_6px_0_rgba(26,26,26,0.18)]">
                  <div className="px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-medium)] border-b border-[var(--ink-faint)]">
                    Pastas recentes / sugeridas
                  </div>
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
                      className="w-full text-left px-3 py-2 hover:bg-[var(--selection-bg)] font-mono text-xs text-[var(--ink)] truncate cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Caixas de seleção de formatos (PDF e DWG) */}
          <div className="space-y-1.5 shrink-0">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-medium)]">
              Formatos
            </span>
            <div className="h-10 px-3.5 flex items-center gap-5 border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)]">
              <label className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase text-[var(--ink)] cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={exportFormats.pdf}
                  onChange={(e) =>
                    onUpdateFormats({ ...exportFormats, pdf: e.target.checked })
                  }
                  className="w-4 h-4 cursor-pointer"
                />
                PDF
              </label>
              <span aria-hidden="true" className="h-5 w-[1.5px] bg-[var(--ink-faint)]" />
              <label className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase text-[var(--ink)] cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={exportFormats.dwg}
                  onChange={(e) =>
                    onUpdateFormats({ ...exportFormats, dwg: e.target.checked })
                  }
                  className="w-4 h-4 cursor-pointer"
                />
                DWG
              </label>
            </div>
          </div>

          {/* Botão Exportar */}
          <button
            type="button"
            onClick={onStartExport}
            disabled={selectedIds.length === 0 || (!exportFormats.pdf && !exportFormats.dwg)}
            className="h-10 inline-flex items-center gap-2 px-6 font-mono text-xs font-bold uppercase tracking-[0.08em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Exportar
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-medium)] tabular-nums">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>
              <strong className="font-mono text-[var(--ink)]">{selectedSheetsCount}</strong> folhas ·{' '}
              <strong className="font-mono text-[var(--ink)]">{selectedViewsCount}</strong> vistas ·{' '}
              Total: <strong className="font-mono text-[var(--ink)]">{selectedIds.length}</strong>
            </span>
          </div>
          <span className="font-mono text-[11px]">
            {destination.splitByFormat
              ? 'Subpastas: /PDF e /DWG'
              : 'Mesma pasta de destino'}
          </span>
        </div>
      </div>

      {/* Modal para adicionar folha/vista customizada */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCustomItem}
            className="bg-[var(--bg)] border-2 border-[var(--ink)] w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b-[1.5px] border-[var(--ink-faint)]">
              <h3 className="font-display font-extrabold text-base uppercase tracking-tight text-[var(--ink)]">
                Adicionar Folha ou Vista
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-[var(--ink-medium)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                  Tipo
                </label>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as ItemKind)}
                  className="w-full h-9 px-2.5 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="sheet">Folha (ViewSheet)</option>
                  <option value="view">Vista (View)</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                  Número / ID
                </label>
                <input
                  type="text"
                  required
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                Nome da Folha ou Vista
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full h-9 px-2.5 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                  Disciplina
                </label>
                <input
                  type="text"
                  value={newDiscipline}
                  onChange={(e) => setNewDiscipline(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                  Revisão
                </label>
                <input
                  type="text"
                  value={newRevision}
                  onChange={(e) => setNewRevision(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                  Papel
                </label>
                <select
                  value={newSize}
                  onChange={(e) => setNewSize(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  {PAPER_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 font-mono text-[11px] font-bold uppercase text-[var(--ink)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 font-mono text-[11px] font-bold uppercase text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] cursor-pointer"
              >
                Adicionar e Selecionar
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Pop-up Modal: Personalizar Nome (Parâmetros em Lista) */}
      {showNamingDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setShowNamingDrawer(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="naming-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg)] border-2 border-[var(--ink)] w-full max-w-4xl min-h-[78vh] max-h-[92vh] flex flex-col shadow-[10px_10px_0_rgba(26,26,26,0.25)]"
          >
            {/* Cabeçalho do Pop-up */}
            <div className="px-6 py-4 border-b-2 border-[var(--ink)] flex items-center justify-between gap-4 shrink-0 bg-[var(--surface)]">
              <h3 id="naming-modal-title" className="font-display text-lg font-extrabold text-[var(--ink)]">
                Personalizar Nome
              </h3>
              <button
                type="button"
                onClick={() => setShowNamingDrawer(false)}
                className="p-1.5 border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors cursor-pointer"
                aria-label="Fechar pop-up de personalização de nome"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Corpo Rolável */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Sequência atual de tokens */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-medium)]">
                    Ordem atual dos blocos no nome do arquivo
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateNamingConfig({ ...namingConfig, tokens: [] })}
                    disabled={namingConfig.tokens.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.05em] border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Limpar parâmetros
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 min-h-[48px] p-3 bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)]">
                  {namingConfig.tokens.length === 0 && (
                    <span className="text-xs text-[var(--ink-medium)]">
                      Nenhum bloco adicionado. Selecione os parâmetros na lista abaixo.
                    </span>
                  )}
                  {namingConfig.tokens.map((token, idx) => (
                    <div
                      key={token.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--bg)] border-[1.5px] border-[var(--ink)] text-xs font-medium text-[var(--ink)]"
                    >
                      <button
                        type="button"
                        onClick={() => moveToken(idx, -1)}
                        disabled={idx === 0}
                        className="text-[var(--ink-medium)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer font-bold"
                        title="Mover para esquerda"
                      >
                        ‹
                      </button>
                      <span className="text-[13px] font-semibold text-[var(--ink)]">
                        [{token.type === 'text' ? `"${token.customText}"` : token.label}]
                      </span>
                      <button
                        type="button"
                        onClick={() => moveToken(idx, 1)}
                        disabled={idx === namingConfig.tokens.length - 1}
                        className="text-[var(--ink-medium)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer font-bold"
                        title="Mover para direita"
                      >
                        ›
                      </button>
                      <button
                        type="button"
                        onClick={() => removeToken(token.id)}
                        className="ml-1 text-[var(--ink-medium)] hover:text-[var(--danger)] cursor-pointer"
                        title="Remover token"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Catálogo de Parâmetros em Lista */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-medium)]">
                      Parâmetros do projeto ({filteredProjectParameters.length} de {discoveredParameters.length})
                    </span>
                    <div className="inline-flex border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)]">
                      {(['ALL', 'Folha', 'Vista', 'Projeto', 'Sistema'] as const).map((scope, idx) => (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => setParamScopeFilter(scope)}
                          className={`px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                            idx > 0 ? 'border-l border-[var(--ink-faint)]' : ''
                          } ${
                            paramScopeFilter === scope
                              ? 'bg-[var(--accent)] text-white'
                              : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {scope === 'ALL' ? 'Todos' : scope}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[var(--ink-medium)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={paramSearchQuery}
                        onChange={(e) => setParamSearchQuery(e.target.value)}
                        placeholder="Buscar parâmetro..."
                        className="h-8 pl-8 pr-2.5 w-48 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                      />
                    </div>

                    <div className="inline-flex items-center gap-1">
                      <input
                        type="text"
                        value={customTextToken}
                        onChange={(e) => setCustomTextToken(e.target.value)}
                        placeholder="Texto fixo..."
                        className="h-8 px-2.5 w-28 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!customTextToken.trim()) return;
                          addToken('text', 'Texto Fixo', customTextToken.trim());
                          setCustomTextToken('');
                        }}
                        className="h-8 px-3 font-mono text-[11px] font-bold uppercase bg-[var(--ink)] text-[var(--bg)] border-[1.5px] border-[var(--ink)] hover:opacity-90 cursor-pointer"
                      >
                        + Texto
                      </button>
                    </div>
                  </div>
                </div>

                {/* Lista vertical de parâmetros */}
                <div className="border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)]">
                  <div className="grid grid-cols-[minmax(0,1.4fr)_100px_minmax(0,1fr)_108px] gap-3 px-3.5 py-2.5 bg-[var(--surface)] border-b-[1.5px] border-[var(--ink)] font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-medium)]">
                    <span>Parâmetro</span>
                    <span>Escopo</span>
                    <span>Exemplo</span>
                    <span className="text-right">Ação</span>
                  </div>
                  <div className="min-h-[260px] max-h-80 overflow-y-auto divide-y divide-[var(--ink-faint)]">
                    {filteredProjectParameters.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[var(--ink-medium)]">
                        Nenhum parâmetro encontrado para &ldquo;{paramSearchQuery}&rdquo;.
                      </div>
                    ) : (
                      filteredProjectParameters.map((param) => (
                        <div
                          key={`${param.scope}:${param.name}`}
                          className="grid grid-cols-[minmax(0,1.4fr)_100px_minmax(0,1fr)_108px] items-center gap-3 px-3.5 py-2.5 hover:bg-[var(--selection-bg)] transition-colors"
                        >
                          <span className="text-[13px] font-semibold text-[var(--ink)] truncate">
                            {param.name}
                          </span>
                          <div>
                            <span className="inline-block font-mono text-[11px] uppercase px-2 py-0.5 border border-[var(--ink-faint)] text-[var(--ink-medium)] bg-[var(--bg)]">
                              {param.scope}
                            </span>
                          </div>
                          <span className="font-mono text-xs text-[var(--ink-medium)] truncate">
                            {param.sampleValue || '—'}
                          </span>
                          <div className="text-right">
                            <button
                              type="button"
                              onClick={() => addProjectParameterToken(param)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[11px] font-bold uppercase border-[1.5px] border-[var(--ink)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Adicionar
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Opções de formatação */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4 border-t-[1.5px] border-[var(--ink-faint)]">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                    Código do Projeto
                  </label>
                  <input
                    type="text"
                    value={projectCode}
                    onChange={(e) => onUpdateProjectCode(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs font-mono bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                    Separador
                  </label>
                  <select
                    value={namingConfig.separator}
                    onChange={(e) =>
                      onUpdateNamingConfig({ ...namingConfig, separator: e.target.value })
                    }
                    className="w-full h-8 px-2.5 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                  >
                    <option value="-">Hífen (-)</option>
                    <option value="_">Sublinhado (_)</option>
                    <option value=" - ">Espaço + Hífen ( - )</option>
                    <option value=".">Ponto (.)</option>
                    <option value="">Sem separador</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                    Capitalização
                  </label>
                  <select
                    value={namingConfig.caseMode}
                    onChange={(e) =>
                      onUpdateNamingConfig({
                        ...namingConfig,
                        caseMode: e.target.value as NamingCaseMode,
                      })
                    }
                    className="w-full h-8 px-2.5 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                  >
                    <option value="upper">MAIÚSCULAS</option>
                    <option value="original">Original do Revit</option>
                    <option value="title">Primeira Maiúscula</option>
                    <option value="lower">minúsculas</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-medium)] mb-1">
                    Substituir texto
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={namingConfig.replaceFrom}
                      onChange={(e) =>
                        onUpdateNamingConfig({ ...namingConfig, replaceFrom: e.target.value })
                      }
                      placeholder="De"
                      className="w-1/2 h-8 px-2 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                    />
                    <input
                      type="text"
                      value={namingConfig.replaceTo}
                      onChange={(e) =>
                        onUpdateNamingConfig({ ...namingConfig, replaceTo: e.target.value })
                      }
                      placeholder="Para"
                      className="w-1/2 h-8 px-2 text-xs bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                    />
                  </div>
                </div>

                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={namingConfig.sanitizeChars}
                      onChange={(e) =>
                        onUpdateNamingConfig({ ...namingConfig, sanitizeChars: e.target.checked })
                      }
                      className="w-3.5 h-3.5"
                    />
                    Limpar inválidos (\ / : *)
                  </label>
                </div>
              </div>
            </div>

            {/* Rodapé do Pop-up com Prévia + Botão Concluir */}
            <div className="px-6 py-4 border-t-2 border-[var(--ink)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3 shrink-0">
              {sampleItem ? (
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink-medium)]">
                    Exemplo gerado:
                  </span>
                  <span className="font-mono text-[15px] font-bold text-[var(--accent)] truncate">
                    {resolveFileName(sampleItem, namingConfig, projectCode, 'PDF')}
                    {previewExt}
                  </span>
                </div>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => setShowNamingDrawer(false)}
                className="px-5 py-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
