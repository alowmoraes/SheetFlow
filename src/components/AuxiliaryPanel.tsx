import React from 'react';
import {
  FolderPlus,
  Monitor,
  Moon,
  Save,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  DwgExportSettings,
  ExportDestinationSettings,
  InterfaceThemeMode,
  NamingProfile,
  PdfExportSettings,
} from '../types/revit';

export type AuxiliaryTab = 'general' | 'pdf' | 'dwg';
export type SimulatedRevitHostTheme = 'system' | 'light' | 'dark';

interface AuxiliaryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: AuxiliaryTab;
  onSelectTab: (tab: AuxiliaryTab) => void;
  namingProfiles: NamingProfile[];
  activeNamingProfileId: string;
  onSelectNamingProfile: (profileId: string) => void;
  onOpenNewProfileModal: () => void;
  onSaveNamingProfile: () => void;
  onDeleteProfile: () => void;
  activeTokenSequenceLabel: string;
  destination: ExportDestinationSettings;
  onUpdateDestination: (dest: ExportDestinationSettings) => void;
  themeMode: InterfaceThemeMode;
  onChangeThemeMode: (mode: InterfaceThemeMode) => void;
  resolvedTheme: 'light' | 'dark';
  revitHostTheme: SimulatedRevitHostTheme;
  onChangeRevitHostTheme: (hostTheme: SimulatedRevitHostTheme) => void;
  systemPrefersDark: boolean;
  pdfSettings: PdfExportSettings;
  onUpdatePdfSettings: (settings: PdfExportSettings) => void;
  dwgSettings: DwgExportSettings;
  onUpdateDwgSettings: (settings: DwgExportSettings) => void;
}

export const AuxiliaryPanel: React.FC<AuxiliaryPanelProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  namingProfiles,
  activeNamingProfileId,
  onSelectNamingProfile,
  onOpenNewProfileModal,
  onSaveNamingProfile,
  onDeleteProfile,
  activeTokenSequenceLabel,
  destination,
  onUpdateDestination,
  themeMode,
  onChangeThemeMode,
  resolvedTheme,
  revitHostTheme,
  onChangeRevitHostTheme,
  systemPrefersDark,
  pdfSettings,
  onUpdatePdfSettings,
  dwgSettings,
  onUpdateDwgSettings,
}) => {
  return (
    <aside
      aria-hidden={!isOpen}
      aria-label="Configurações"
      className={`fixed top-20 bottom-0 right-0 z-40 w-[400px] max-w-[92vw] border-l-2 border-[var(--ink)] bg-[var(--bg)] flex flex-col will-change-transform transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? 'translate-x-0 pointer-events-auto shadow-[-8px_0_0_rgba(26,26,26,0.12)]'
          : 'translate-x-full pointer-events-none'
      }`}
    >
      {/* Cabeçalho de Configurações */}
      <div className="px-6 pt-5 pb-4 border-b-[1.5px] border-[var(--ink-faint)] space-y-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink-medium)]">
            Configurações
          </span>
          <button
            type="button"
            onClick={onClose}
            title="Fechar configurações"
            aria-label="Fechar configurações"
            className="p-1.5 text-[var(--ink-medium)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Abas internas: Geral | PDF | DWG */}
        <div
          role="tablist"
          aria-label="Seções de Configurações"
          className="grid grid-cols-3 border-[1.5px] border-[var(--ink)] bg-[var(--surface)]"
        >
          {(
            [
              { id: 'general', label: 'Geral' },
              { id: 'pdf', label: 'PDF' },
              { id: 'dwg', label: 'DWG' },
            ] as const
          ).map((tab, idx) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(tab.id)}
                className={`h-9 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  idx > 0 ? 'border-l-[1.5px] border-[var(--ink)]' : ''
                } ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--ink-medium)] hover:text-[var(--ink)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo rolável da aba selecionada */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {activeTab === 'general' && (
          <>
            {/* Perfil de Nomenclatura */}
            <div className="space-y-3">
              <label
                htmlFor="profile-select"
                className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-medium)] block"
              >
                Perfil de Nomenclatura
              </label>

              <select
                id="profile-select"
                value={activeNamingProfileId}
                onChange={(e) => onSelectNamingProfile(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono font-bold bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                {namingProfiles.map((prof) => (
                  <option key={prof.id} value={prof.id}>
                    {prof.name}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={onOpenNewProfileModal}
                  title="Salvar sequência atual como novo perfil de nome"
                  className="h-8 inline-flex items-center justify-center gap-1 font-mono text-[11px] font-bold uppercase border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Novo
                </button>
                <button
                  type="button"
                  onClick={onSaveNamingProfile}
                  title="Salvar sequência de parâmetros neste perfil de nome"
                  className="h-8 inline-flex items-center justify-center gap-1 font-mono text-[11px] font-bold uppercase border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={onDeleteProfile}
                  title="Excluir perfil de nome atual"
                  className="h-8 inline-flex items-center justify-center gap-1 font-mono text-[11px] font-bold uppercase border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)] text-[var(--ink-medium)] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir
                </button>
              </div>

              <div className="p-2.5 bg-[var(--surface)] border border-[var(--ink-faint)]">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-medium)] block mb-1">
                  Sequência Ativa
                </span>
                <div
                  className="font-mono text-xs text-[var(--ink)] break-words leading-relaxed"
                  title={activeTokenSequenceLabel}
                >
                  {activeTokenSequenceLabel}
                </div>
              </div>
            </div>

            {/* Opções Complementares de Destino */}
            <div className="space-y-3 pt-5 border-t-[1.5px] border-[var(--ink-faint)]">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-medium)] block">
                Opções de Destino e Saída
              </span>

              <div className="space-y-2">
                <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="radio"
                    name="auxFolderSplit"
                    checked={!destination.splitByFormat}
                    onChange={() =>
                      onUpdateDestination({ ...destination, splitByFormat: false })
                    }
                    className="mt-0.5"
                  />
                  <span>Salvar todos os arquivos na mesma pasta</span>
                </label>

                <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="radio"
                    name="auxFolderSplit"
                    checked={destination.splitByFormat}
                    onChange={() =>
                      onUpdateDestination({ ...destination, splitByFormat: true })
                    }
                    className="mt-0.5"
                  />
                  <span>Separar em subpastas por formato (/PDF e /DWG)</span>
                </label>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--ink-faint)]">
                <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={destination.openFolderOnFinish}
                    onChange={(e) =>
                      onUpdateDestination({
                        ...destination,
                        openFolderOnFinish: e.target.checked,
                      })
                    }
                    className="w-3.5 h-3.5 mt-0.5"
                  />
                  <span>Abrir pasta selecionada ao concluir exportação</span>
                </label>

                <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={destination.reportFormat === 'csv'}
                    onChange={(e) =>
                      onUpdateDestination({
                        ...destination,
                        reportFormat: e.target.checked ? 'csv' : 'none',
                      })
                    }
                    className="w-3.5 h-3.5 mt-0.5"
                  />
                  <span>Salvar relatório CSV após conclusão</span>
                </label>
              </div>
            </div>

            {/* Tema da Interface */}
            <div className="space-y-3 pt-5 border-t-[1.5px] border-[var(--ink-faint)]">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-medium)] block">
                Tema da Interface
              </span>

              <div
                role="group"
                aria-label="Tema da interface"
                className="grid grid-cols-3 border-[1.5px] border-[var(--ink)] bg-[var(--surface-elevated)]"
              >
                {(
                  [
                    { id: 'light', label: 'Claro', icon: Sun },
                    { id: 'dark', label: 'Escuro', icon: Moon },
                    { id: 'auto', label: 'Auto', icon: Monitor },
                  ] as const
                ).map((option, idx) => {
                  const Icon = option.icon;
                  const active = themeMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onChangeThemeMode(option.id)}
                      aria-pressed={active}
                      className={`h-8 inline-flex items-center justify-center gap-1 font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        idx > 0 ? 'border-l-[1.5px] border-[var(--ink)]' : ''
                      } ${
                        active
                          ? 'bg-[var(--ink)] text-[var(--bg)]'
                          : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {themeMode === 'auto' && (
                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] text-[var(--ink-medium)]">
                    Revit:{' '}
                    <strong className="text-[var(--ink)]">
                      {resolvedTheme === 'dark' ? 'Escuro (UITheme.Dark)' : 'Claro (UITheme.Light)'}
                    </strong>
                  </div>
                  <select
                    id="revit-host-sim"
                    aria-label="Simular Tema do Revit"
                    value={revitHostTheme}
                    onChange={(e) =>
                      onChangeRevitHostTheme(e.target.value as SimulatedRevitHostTheme)
                    }
                    className="w-full h-8 px-2 font-mono text-[11px] bg-[var(--surface-elevated)] border border-[var(--ink-faint)] text-[var(--ink)]"
                  >
                    <option value="system">
                      Automático ({systemPrefersDark ? 'Escuro' : 'Claro'})
                    </option>
                    <option value="light">Simular Revit Claro</option>
                    <option value="dark">Simular Revit Escuro</option>
                  </select>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'pdf' && (
          <div className="space-y-5">
            {/* Posicionamento do Papel */}
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Posicionamento do Papel
              </legend>

              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="auxPaperPlacement"
                  checked={pdfSettings.paperPlacement === 'Center'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, paperPlacement: 'Center' })
                  }
                />
                Centralizado (Center)
              </label>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="radio"
                    name="auxPaperPlacement"
                    checked={pdfSettings.paperPlacement === 'OffsetFromCorner'}
                    onChange={() =>
                      onUpdatePdfSettings({
                        ...pdfSettings,
                        paperPlacement: 'OffsetFromCorner',
                      })
                    }
                  />
                  Deslocamento do canto
                </label>

                <select
                  disabled={pdfSettings.paperPlacement === 'Center'}
                  value={pdfSettings.marginPreset}
                  onChange={(e) =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      marginPreset: e.target.value as PdfExportSettings['marginPreset'],
                    })
                  }
                  className="w-full h-8 px-2 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] disabled:opacity-45"
                >
                  <option value="NoMargin">Sem Margem</option>
                  <option value="PrinterLimit">Limite da Impressora</option>
                  <option value="UserDefined">Definido pelo Usuário</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <label className="flex items-center gap-1.5 text-xs text-[var(--ink-medium)]">
                  X:
                  <input
                    type="number"
                    step="0.5"
                    disabled={pdfSettings.paperPlacement === 'Center'}
                    value={pdfSettings.offsetXmm}
                    onChange={(e) =>
                      onUpdatePdfSettings({
                        ...pdfSettings,
                        offsetXmm: Number(e.target.value) || 0,
                      })
                    }
                    className="w-20 h-8 px-2 font-mono text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] disabled:opacity-45"
                  />
                  mm
                </label>
                <label className="flex items-center gap-1.5 text-xs text-[var(--ink-medium)]">
                  Y:
                  <input
                    type="number"
                    step="0.5"
                    disabled={pdfSettings.paperPlacement === 'Center'}
                    value={pdfSettings.offsetYmm}
                    onChange={(e) =>
                      onUpdatePdfSettings({
                        ...pdfSettings,
                        offsetYmm: Number(e.target.value) || 0,
                      })
                    }
                    className="w-20 h-8 px-2 font-mono text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] disabled:opacity-45"
                  />
                  mm
                </label>
              </div>
            </fieldset>

            {/* Zoom */}
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Zoom
              </legend>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="auxZoomMode"
                  checked={pdfSettings.zoomMode === 'FitToPage'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, zoomMode: 'FitToPage' })
                  }
                />
                Ajustar à página (Fit to Page)
              </label>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="radio"
                    name="auxZoomMode"
                    checked={pdfSettings.zoomMode === 'Zoom'}
                    onChange={() =>
                      onUpdatePdfSettings({ ...pdfSettings, zoomMode: 'Zoom' })
                    }
                  />
                  Zoom
                </label>
                <input
                  type="number"
                  min={10}
                  max={400}
                  disabled={pdfSettings.zoomMode !== 'Zoom'}
                  value={pdfSettings.zoomPercent}
                  onChange={(e) =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      zoomPercent: Number(e.target.value) || 100,
                    })
                  }
                  className="w-20 h-8 px-2 font-mono text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] disabled:opacity-45"
                />
                <span className="text-xs text-[var(--ink-medium)]">% do tamanho</span>
              </div>
            </fieldset>

            {/* Motor de Exportação PDF */}
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-2.5">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Motor de Exportação PDF
              </legend>
              <select
                value={pdfSettings.engine}
                onChange={(e) =>
                  onUpdatePdfSettings({
                    ...pdfSettings,
                    engine: e.target.value as PdfExportSettings['engine'],
                  })
                }
                className="w-full h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                <option value="Revit2025Native">
                  Motor Nativo Revit 2025+ (PDFExportOptions)
                </option>
                <option value="PDF24">PDF24 Virtual Printer</option>
                <option value="AdobePDF">Adobe PDF Driver</option>
              </select>
              <p className="text-[11px] text-[var(--ink-medium)] leading-relaxed">
                O motor nativo do Revit 2025+ gera PDFs vetoriais de alta precisão sem depender de drivers externos.
              </p>
            </fieldset>

            {/* Vistas de Linha Oculta */}
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-2.5">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Vistas de Linha Oculta
              </legend>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="auxHiddenLine"
                  checked={pdfSettings.hiddenLineProcessing === 'Vector'}
                  onChange={() =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      hiddenLineProcessing: 'Vector',
                    })
                  }
                />
                Processamento Vetorial (Vector)
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="auxHiddenLine"
                  checked={pdfSettings.hiddenLineProcessing === 'Raster'}
                  onChange={() =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      hiddenLineProcessing: 'Raster',
                    })
                  }
                />
                Processamento Raster (Raster)
              </label>
            </fieldset>

            {/* Aparência */}
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Aparência
              </legend>
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Qualidade Raster
                </label>
                <select
                  value={pdfSettings.rasterQuality}
                  onChange={(e) =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      rasterQuality: e.target.value as PdfExportSettings['rasterQuality'],
                    })
                  }
                  className="w-full h-8 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="Low">Baixa (72 DPI)</option>
                  <option value="Medium">Média (150 DPI)</option>
                  <option value="High">Alta (300 DPI)</option>
                  <option value="Presentation">Apresentação (600 DPI)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Cores
                </label>
                <select
                  value={pdfSettings.colorDepth}
                  onChange={(e) =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      colorDepth: e.target.value as PdfExportSettings['colorDepth'],
                    })
                  }
                  className="w-full h-8 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="Color">Colorido (Color)</option>
                  <option value="BlackLines">Linhas Pretas (Black Lines)</option>
                  <option value="Grayscale">Escala de Cinza (Grayscale)</option>
                </select>
              </div>
            </fieldset>

            {/* Opções de Visibilidade */}
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-2.5">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Opções de Visibilidade
              </legend>
              {(
                [
                  {
                    key: 'viewLinksInBlue',
                    label: 'Exibir vínculos de vista em azul',
                  },
                  {
                    key: 'hideRefWorkPlanes',
                    label: 'Ocultar planos de referência / trabalho',
                  },
                  {
                    key: 'hideUnreferencedViewTags',
                    label: 'Ocultar identificadores não referenciados',
                  },
                  {
                    key: 'hideScopeBoxes',
                    label: 'Ocultar caixas de escopo (Scope Boxes)',
                  },
                  {
                    key: 'hideCropBoundaries',
                    label: 'Ocultar limites de recorte (Crop)',
                  },
                  {
                    key: 'replaceHalftoneWithThinLines',
                    label: 'Substituir meio-tom por linhas finas',
                  },
                  {
                    key: 'regionEdgesMaskCoincidentLines',
                    label: 'Bordas de região mascaram linhas coincidentes',
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={pdfSettings[opt.key]}
                    onChange={(e) =>
                      onUpdatePdfSettings({ ...pdfSettings, [opt.key]: e.target.checked })
                    }
                    className="w-3.5 h-3.5 mt-0.5"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </fieldset>

            {/* Arquivo */}
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-2.5">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Arquivo PDF
              </legend>
              <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="auxPdfFileMode"
                  checked={pdfSettings.fileMode === 'separate'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, fileMode: 'separate' })
                  }
                  className="mt-0.5"
                />
                <span>Criar arquivos separados (1 PDF por folha/vista)</span>
              </label>

              <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="auxPdfFileMode"
                  checked={pdfSettings.fileMode === 'combineSingle'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, fileMode: 'combineSingle' })
                  }
                  className="mt-0.5"
                />
                <span>Combinar em um único arquivo PDF</span>
              </label>

              <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="auxPdfFileMode"
                  checked={pdfSettings.fileMode === 'combineMultiple'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, fileMode: 'combineMultiple' })
                  }
                  className="mt-0.5"
                />
                <span>Combinar em múltiplos arquivos por parâmetro</span>
              </label>

              {pdfSettings.fileMode === 'combineSingle' && (
                <div className="pt-1">
                  <label className="block font-mono text-[11px] uppercase text-[var(--ink-medium)] mb-1">
                    Nome do arquivo combinado:
                  </label>
                  <input
                    type="text"
                    value={pdfSettings.combinedFileName}
                    onChange={(e) =>
                      onUpdatePdfSettings({
                        ...pdfSettings,
                        combinedFileName: e.target.value,
                      })
                    }
                    className="w-full h-8 px-2.5 text-xs font-mono bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                  />
                </div>
              )}

              {pdfSettings.fileMode === 'combineMultiple' && (
                <div className="pt-1 space-y-2">
                  <div className="space-y-1">
                    <span className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                      Agrupar por:
                    </span>
                    <select
                      value={pdfSettings.groupByParam}
                      onChange={(e) =>
                        onUpdatePdfSettings({
                          ...pdfSettings,
                          groupByParam: e.target.value as PdfExportSettings['groupByParam'],
                        })
                      }
                      className="w-full h-8 px-2 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                    >
                      <option value="Coleção de folhas">Coleção de folhas</option>
                      <option value="Disciplina">Disciplina</option>
                      <option value="Tamanho de Folha">Tamanho de Folha</option>
                      <option value="Revisão">Revisão</option>
                    </select>
                  </div>
                  <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfSettings.keepPaperSizeAndOrientation}
                      onChange={(e) =>
                        onUpdatePdfSettings({
                          ...pdfSettings,
                          keepPaperSizeAndOrientation: e.target.checked,
                        })
                      }
                      className="w-3.5 h-3.5 mt-0.5"
                    />
                    <span>Manter tamanho de papel e orientação originais</span>
                  </label>
                </div>
              )}
            </fieldset>
          </div>
        )}

        {activeTab === 'dwg' && (
          <div className="space-y-5">
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3.5">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Padrão de Exportação DWG
              </legend>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Setup / Camadas
                </label>
                <input
                  type="text"
                  value={dwgSettings.presetName}
                  onChange={(e) =>
                    onUpdateDwgSettings({ ...dwgSettings, presetName: e.target.value })
                  }
                  className="w-full h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Versão AutoCAD
                </label>
                <select
                  value={dwgSettings.acadVersion}
                  onChange={(e) =>
                    onUpdateDwgSettings({
                      ...dwgSettings,
                      acadVersion: e.target.value as DwgExportSettings['acadVersion'],
                    })
                  }
                  className="w-full h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="AutoCAD 2018">AutoCAD 2018 (DWG R2018)</option>
                  <option value="AutoCAD 2013">AutoCAD 2013 (DWG R2013)</option>
                  <option value="AutoCAD 2010">AutoCAD 2010 (DWG R2010)</option>
                  <option value="AutoCAD 2007">AutoCAD 2007 (DWG R2007)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Padrão de Layers
                </label>
                <select
                  value={dwgSettings.layerStandard}
                  onChange={(e) =>
                    onUpdateDwgSettings({
                      ...dwgSettings,
                      layerStandard: e.target.value as DwgExportSettings['layerStandard'],
                    })
                  }
                  className="w-full h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="ISO 13567">ISO 13567</option>
                  <option value="AIA">AIA (American Institute of Architects)</option>
                  <option value="BS1192">BS 1192</option>
                  <option value="CP83">CP 83</option>
                </select>
              </div>
            </fieldset>

            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3.5">
              <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Coordenadas, Unidades e Xrefs
              </legend>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Base de Coordenadas
                </label>
                <select
                  value={dwgSettings.coordinateBase}
                  onChange={(e) =>
                    onUpdateDwgSettings({
                      ...dwgSettings,
                      coordinateBase: e.target.value as DwgExportSettings['coordinateBase'],
                    })
                  }
                  className="w-full h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="InternalOrigin">Origem Interna (Internal Origin)</option>
                  <option value="ProjectBasePoint">Ponto Base do Projeto (Project Base Point)</option>
                  <option value="SurveyPoint">Coordenadas Compartilhadas (Survey Point)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Unidades do Arquivo
                </label>
                <select
                  value={dwgSettings.units}
                  onChange={(e) =>
                    onUpdateDwgSettings({
                      ...dwgSettings,
                      units: e.target.value as DwgExportSettings['units'],
                    })
                  }
                  className="w-full h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="Millimeters">Milímetros (mm)</option>
                  <option value="Centimeters">Centímetros (cm)</option>
                  <option value="Meters">Metros (m)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase text-[var(--ink-medium)] block">
                  Cores CAD
                </label>
                <select
                  value={dwgSettings.colorMode}
                  onChange={(e) =>
                    onUpdateDwgSettings({
                      ...dwgSettings,
                      colorMode: e.target.value as DwgExportSettings['colorMode'],
                    })
                  }
                  className="w-full h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="IndexColor">Índice de Cores AutoCAD (255 ACI)</option>
                  <option value="TrueColor">True Color (RGB / Valores de Vista)</option>
                </select>
              </div>

              <div className="pt-2 space-y-2 border-t border-[var(--ink-faint)]">
                <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dwgSettings.mergedViews}
                    onChange={(e) =>
                      onUpdateDwgSettings({
                        ...dwgSettings,
                        mergedViews: e.target.checked,
                        exportViewsOnSheetsAsXrefs: !e.target.checked,
                      })
                    }
                    className="w-3.5 h-3.5 mt-0.5"
                  />
                  <span>Unir vistas da folha em um único DWG (sem Xrefs)</span>
                </label>

                <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dwgSettings.exportViewsOnSheetsAsXrefs}
                    onChange={(e) =>
                      onUpdateDwgSettings({
                        ...dwgSettings,
                        exportViewsOnSheetsAsXrefs: e.target.checked,
                        mergedViews: !e.target.checked,
                      })
                    }
                    className="w-3.5 h-3.5 mt-0.5"
                  />
                  <span>Exportar vistas e vínculos como Xrefs externos</span>
                </label>

                <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dwgSettings.hideScopeBoxes}
                    onChange={(e) =>
                      onUpdateDwgSettings({
                        ...dwgSettings,
                        hideScopeBoxes: e.target.checked,
                      })
                    }
                    className="w-3.5 h-3.5 mt-0.5"
                  />
                  <span>Ocultar caixas de escopo (Scope Boxes) e planos</span>
                </label>
              </div>
            </fieldset>
          </div>
        )}
      </div>
    </aside>
  );
};
