import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, FileCode2, FileText } from 'lucide-react';
import {
  DwgExportSettings,
  ExportFormatSelection,
  PdfExportSettings,
} from '../types/revit';

interface FormatStepProps {
  formats: ExportFormatSelection;
  onUpdateFormats: (formats: ExportFormatSelection) => void;
  pdfSettings: PdfExportSettings;
  onUpdatePdfSettings: (settings: PdfExportSettings) => void;
  dwgSettings: DwgExportSettings;
  onUpdateDwgSettings: (settings: DwgExportSettings) => void;
  selectedCount: number;
  onBack: () => void;
  onNext: () => void;
}

export const FormatStep: React.FC<FormatStepProps> = ({
  formats,
  onUpdateFormats,
  pdfSettings,
  onUpdatePdfSettings,
  dwgSettings,
  onUpdateDwgSettings,
  selectedCount,
  onBack,
  onNext,
}) => {
  const [activeConfigTab, setActiveConfigTab] = useState<'pdf' | 'dwg'>(
    formats.pdf ? 'pdf' : 'dwg'
  );

  const toggleFormat = (fmt: 'pdf' | 'dwg') => {
    const next = { ...formats, [fmt]: !formats[fmt] };
    onUpdateFormats(next);
    if (next[fmt]) setActiveConfigTab(fmt);
  };

  const hasAnyFormat = formats.pdf || formats.dwg;

  return (
    <div className="space-y-6">
      {/* Seletor de formatos */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b-[1.5px] border-[var(--ink-faint)]">
        <div className="flex flex-wrap items-center gap-4">
          {/* Card PDF */}
          <div
            className={`flex items-center gap-3 px-4 py-3 border-2 transition-colors ${
              formats.pdf
                ? activeConfigTab === 'pdf'
                  ? 'border-[var(--accent)] bg-[var(--selection-bg)]'
                  : 'border-[var(--ink)] bg-[var(--surface-elevated)]'
                : 'border-[var(--ink-faint)] bg-[var(--surface)] opacity-70'
            }`}
          >
            <input
              type="checkbox"
              checked={formats.pdf}
              onChange={() => toggleFormat('pdf')}
              aria-label="Exportar PDF"
              className="w-4 h-4 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setActiveConfigTab('pdf')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <FileText className="w-5 h-5 text-[var(--accent)]" />
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                  PDF
                </div>
                <div className="text-[11px] text-[var(--ink-medium)]">Revit 2025+ Nativo</div>
              </div>
            </button>
          </div>

          {/* Card DWG */}
          <div
            className={`flex items-center gap-3 px-4 py-3 border-2 transition-colors ${
              formats.dwg
                ? activeConfigTab === 'dwg'
                  ? 'border-[var(--accent)] bg-[var(--selection-bg)]'
                  : 'border-[var(--ink)] bg-[var(--surface-elevated)]'
                : 'border-[var(--ink-faint)] bg-[var(--surface)] opacity-70'
            }`}
          >
            <input
              type="checkbox"
              checked={formats.dwg}
              onChange={() => toggleFormat('dwg')}
              aria-label="Exportar DWG"
              className="w-4 h-4 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setActiveConfigTab('dwg')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <FileCode2 className="w-5 h-5 text-[var(--ink)]" />
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                  DWG
                </div>
                <div className="text-[11px] text-[var(--ink-medium)]">AutoCAD 2018 / ISO</div>
              </div>
            </button>
          </div>
        </div>

        {/* Sub-abas para alternar parâmetros PDF / DWG */}
        <div className="inline-flex border-[1.5px] border-[var(--ink)] bg-[var(--surface)]">
          <button
            type="button"
            onClick={() => setActiveConfigTab('pdf')}
            className={`px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
              activeConfigTab === 'pdf'
                ? 'bg-[var(--ink)] text-[var(--bg)]'
                : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
            }`}
          >
            Parâmetros PDF
          </button>
          <button
            type="button"
            onClick={() => setActiveConfigTab('dwg')}
            className={`px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] border-l-[1.5px] border-[var(--ink)] transition-colors cursor-pointer ${
              activeConfigTab === 'dwg'
                ? 'bg-[var(--ink)] text-[var(--bg)]'
                : 'text-[var(--ink-medium)] hover:text-[var(--ink)]'
            }`}
          >
            Parâmetros DWG
          </button>
        </div>
      </div>

      {/* Painel de Configuração PDF */}
      {activeConfigTab === 'pdf' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Coluna 1: Posicionamento, Zoom e Motor PDF */}
          <div className="space-y-5">
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
              <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Posicionamento do Papel
              </legend>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="paperPlacement"
                  checked={pdfSettings.paperPlacement === 'Center'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, paperPlacement: 'Center' })
                  }
                />
                Centralizado (Center)
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="radio"
                    name="paperPlacement"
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
                  className="h-8 px-2 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)] disabled:opacity-45"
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

            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
              <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Zoom
              </legend>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="zoomMode"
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
                    name="zoomMode"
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

            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-2.5">
              <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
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
          </div>

          {/* Coluna 2: Vistas de Linha Oculta e Aparência */}
          <div className="space-y-5">
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
              <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Vistas de Linha Oculta
              </legend>
              <p className="text-xs text-[var(--ink-medium)]">Remover linhas usando:</p>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="hiddenLine"
                  checked={pdfSettings.hiddenLineProcessing === 'Vector'}
                  onChange={() =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      hiddenLineProcessing: 'Vector',
                    })
                  }
                />
                Processamento Vetorial (Vector Processing)
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="hiddenLine"
                  checked={pdfSettings.hiddenLineProcessing === 'Raster'}
                  onChange={() =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      hiddenLineProcessing: 'Raster',
                    })
                  }
                />
                Processamento Raster (Raster Processing)
              </label>
            </fieldset>

            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-3">
              <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Aparência
              </legend>
              <div className="grid grid-cols-3 items-center gap-2">
                <label className="text-xs text-[var(--ink-medium)]">Qualidade Raster</label>
                <select
                  value={pdfSettings.rasterQuality}
                  onChange={(e) =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      rasterQuality: e.target.value as PdfExportSettings['rasterQuality'],
                    })
                  }
                  className="col-span-2 h-8 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="Low">Baixa (72 DPI)</option>
                  <option value="Medium">Média (150 DPI)</option>
                  <option value="High">Alta (300 DPI)</option>
                  <option value="Presentation">Apresentação (600 DPI)</option>
                </select>
              </div>
              <div className="grid grid-cols-3 items-center gap-2">
                <label className="text-xs text-[var(--ink-medium)]">Cores</label>
                <select
                  value={pdfSettings.colorDepth}
                  onChange={(e) =>
                    onUpdatePdfSettings({
                      ...pdfSettings,
                      colorDepth: e.target.value as PdfExportSettings['colorDepth'],
                    })
                  }
                  className="col-span-2 h-8 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                >
                  <option value="Color">Colorido (Color)</option>
                  <option value="BlackLines">Linhas Pretas (Black Lines)</option>
                  <option value="Grayscale">Escala de Cinza (Grayscale)</option>
                </select>
              </div>
            </fieldset>
          </div>

          {/* Coluna 3: Opções de Visibilidade & Combinação de Arquivo */}
          <div className="space-y-5">
            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-2.5">
              <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Opções
              </legend>
              {(
                [
                  {
                    key: 'viewLinksInBlue',
                    label: 'Exibir vínculos de vista em azul (somente colorido)',
                  },
                  {
                    key: 'hideRefWorkPlanes',
                    label: 'Ocultar planos de referência / trabalho',
                  },
                  {
                    key: 'hideUnreferencedViewTags',
                    label: 'Ocultar identificadores de vista não referenciados',
                  },
                  {
                    key: 'hideScopeBoxes',
                    label: 'Ocultar caixas de escopo (Scope Boxes)',
                  },
                  {
                    key: 'hideCropBoundaries',
                    label: 'Ocultar limites de recorte (Crop Boundaries)',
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
                  className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={pdfSettings[opt.key]}
                    onChange={(e) =>
                      onUpdatePdfSettings({ ...pdfSettings, [opt.key]: e.target.checked })
                    }
                    className="w-3.5 h-3.5"
                  />
                  {opt.label}
                </label>
              ))}
            </fieldset>

            <fieldset className="border-[1.5px] border-[var(--ink)] p-4 bg-[var(--surface-elevated)] space-y-2.5">
              <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                Arquivo
              </legend>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="pdfFileMode"
                  checked={pdfSettings.fileMode === 'separate'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, fileMode: 'separate' })
                  }
                />
                Criar arquivos separados (1 PDF por folha/vista)
              </label>

              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="pdfFileMode"
                  checked={pdfSettings.fileMode === 'combineSingle'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, fileMode: 'combineSingle' })
                  }
                />
                Combinar folhas/vistas em um único arquivo PDF
              </label>

              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="pdfFileMode"
                  checked={pdfSettings.fileMode === 'combineMultiple'}
                  onChange={() =>
                    onUpdatePdfSettings({ ...pdfSettings, fileMode: 'combineMultiple' })
                  }
                />
                Combinar em múltiplos arquivos agrupados por parâmetro
              </label>

              {pdfSettings.fileMode === 'combineSingle' && (
                <div className="pt-1">
                  <label className="block font-mono text-[10px] uppercase text-[var(--ink-medium)] mb-1">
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
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--ink-medium)] whitespace-nowrap">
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
                      className="flex-1 h-8 px-2 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
                    >
                      <option value="Coleção de folhas">Coleção de folhas</option>
                      <option value="Disciplina">Disciplina</option>
                      <option value="Tamanho de Folha">Tamanho de Folha</option>
                      <option value="Revisão">Revisão</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfSettings.keepPaperSizeAndOrientation}
                      onChange={(e) =>
                        onUpdatePdfSettings({
                          ...pdfSettings,
                          keepPaperSizeAndOrientation: e.target.checked,
                        })
                      }
                      className="w-3.5 h-3.5"
                    />
                    Manter tamanho de papel e orientação originais
                  </label>
                </div>
              )}
            </fieldset>
          </div>
        </div>
      ) : (
        /* Painel de Configuração DWG */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <fieldset className="border-[1.5px] border-[var(--ink)] p-5 bg-[var(--surface-elevated)] space-y-4">
            <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
              Padrão de Exportação DWG (DWGExportOptions)
            </legend>

            <div className="grid grid-cols-3 items-center gap-3">
              <label className="text-xs font-medium text-[var(--ink-medium)]">
                Setup / Camadas
              </label>
              <input
                type="text"
                value={dwgSettings.presetName}
                onChange={(e) =>
                  onUpdateDwgSettings({ ...dwgSettings, presetName: e.target.value })
                }
                className="col-span-2 h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              />
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
              <label className="text-xs font-medium text-[var(--ink-medium)]">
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
                className="col-span-2 h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                <option value="AutoCAD 2018">AutoCAD 2018 (DWG R2018)</option>
                <option value="AutoCAD 2013">AutoCAD 2013 (DWG R2013)</option>
                <option value="AutoCAD 2010">AutoCAD 2010 (DWG R2010)</option>
                <option value="AutoCAD 2007">AutoCAD 2007 (DWG R2007)</option>
              </select>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
              <label className="text-xs font-medium text-[var(--ink-medium)]">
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
                className="col-span-2 h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                <option value="ISO 13567">ISO 13567</option>
                <option value="AIA">AIA (American Institute of Architects)</option>
                <option value="BS1192">BS 1192</option>
                <option value="CP83">CP 83</option>
              </select>
            </div>
          </fieldset>

          <fieldset className="border-[1.5px] border-[var(--ink)] p-5 bg-[var(--surface-elevated)] space-y-4">
            <legend className="px-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
              Coordenadas, Unidades e Vínculos Xref
            </legend>

            <div className="grid grid-cols-3 items-center gap-3">
              <label className="text-xs font-medium text-[var(--ink-medium)]">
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
                className="col-span-2 h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                <option value="InternalOrigin">Origem Interna (Internal Origin)</option>
                <option value="ProjectBasePoint">Ponto Base do Projeto (Project Base Point)</option>
                <option value="SurveyPoint">Coordenadas Compartilhadas (Survey Point)</option>
              </select>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
              <label className="text-xs font-medium text-[var(--ink-medium)]">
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
                className="col-span-2 h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                <option value="Millimeters">Milímetros (mm)</option>
                <option value="Centimeters">Centímetros (cm)</option>
                <option value="Meters">Metros (m)</option>
              </select>
            </div>

            <div className="grid grid-cols-3 items-center gap-3">
              <label className="text-xs font-medium text-[var(--ink-medium)]">Cores CAD</label>
              <select
                value={dwgSettings.colorMode}
                onChange={(e) =>
                  onUpdateDwgSettings({
                    ...dwgSettings,
                    colorMode: e.target.value as DwgExportSettings['colorMode'],
                  })
                }
                className="col-span-2 h-9 px-2.5 text-xs bg-[var(--surface)] border-[1.5px] border-[var(--ink)] text-[var(--ink)]"
              >
                <option value="IndexColor">Índice de Cores AutoCAD (255 ACI)</option>
                <option value="TrueColor">True Color (RGB / Valores de Vista)</option>
              </select>
            </div>

            <div className="pt-2 space-y-2">
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dwgSettings.mergedViews}
                  onChange={(e) =>
                    onUpdateDwgSettings({ ...dwgSettings, mergedViews: e.target.checked })
                  }
                  className="w-3.5 h-3.5"
                />
                Unir vistas da folha em um único DWG (sem Xrefs externos)
              </label>

              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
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
                  className="w-3.5 h-3.5"
                />
                Exportar vistas e vínculos como referências externas (Xrefs)
              </label>

              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dwgSettings.hideScopeBoxes}
                  onChange={(e) =>
                    onUpdateDwgSettings({ ...dwgSettings, hideScopeBoxes: e.target.checked })
                  }
                  className="w-3.5 h-3.5"
                />
                Ocultar caixas de escopo (Scope Boxes) e planos de referência
              </label>
            </div>
          </fieldset>
        </div>
      )}

      {/* Rodapé de navegação */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t-[1.5px] border-[var(--ink-faint)]">
        <div className="text-xs text-[var(--ink-medium)] tabular-nums">
          <strong className="font-mono text-[var(--ink)]">{selectedCount}</strong> itens
          selecionados · Formatos ativos:{' '}
          <strong className="font-mono text-[var(--ink)]">
            {[formats.pdf && 'PDF', formats.dwg && 'DWG'].filter(Boolean).join(' + ') || 'Nenhum'}
          </strong>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink)] bg-[var(--surface-elevated)] border-[1.5px] border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Seleção
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!hasAnyFormat}
            className="inline-flex items-center gap-2 px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[1.5px] border-[var(--accent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Avançar para Fila
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
