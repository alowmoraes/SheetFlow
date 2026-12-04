import {
  DwgExportSettings,
  ExportDestinationSettings,
  ExportFormatSelection,
  ExportProfile,
  NamingConfig,
  NamingProfile,
  PdfExportSettings,
  ProjectParameterInfo,
  SheetOrViewItem,
} from '../types/revit';

export const PROJECT_INFO_PARAMS: Record<string, string> = {
  'Número do Projeto': '202305-VEU2',
  'Nome do Projeto': 'Village Europa 2',
  'Nome do Cliente': 'SAGA Incorporadora',
  'Fase do Projeto': 'Executivo',
  'Organização': 'RD Arquitetura',
  'Responsável Técnico': 'Arq. Lucas Moraes',
  'Status BIM': 'LOD 350 - Emissão',
};

export const INITIAL_SHEETS_AND_VIEWS: SheetOrViewItem[] = [
  {
    id: 'sh-000',
    kind: 'sheet',
    number: '000',
    name: 'MEMORIAL DE ÁREAS',
    revision: 'R01',
    size: 'PS_840x420',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:100',
    isActive: true,
    customParams: {
      'Subdisciplina': 'GERAL',
      'Torre / Bloco': 'GERAL',
      'Data da Emissão': '2026-11-16',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-001a',
    kind: 'sheet',
    number: '001',
    name: 'PLANTA BAIXA DE IMPLANTAÇÃO, MACROLOCALIZAÇÃO',
    revision: 'R02',
    size: 'A0',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:250',
    isActive: true,
    customParams: {
      'Subdisciplina': 'IMPLANTAÇÃO',
      'Torre / Bloco': 'GERAL',
      'Data da Emissão': '2026-11-16',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-001b',
    kind: 'sheet',
    number: '001-V',
    name: 'VAGAS',
    revision: 'R01',
    size: 'PS_1189x590',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Aprovação Prefeitura',
    scale: '1:125',
    isActive: true,
    customParams: {
      'Subdisciplina': 'SUBSOLO',
      'Torre / Bloco': 'EMBASAMENTO',
      'Data da Emissão': '2026-11-15',
      'Aprovado por': 'R. Duarte',
    },
  },
  {
    id: 'sh-002a',
    kind: 'sheet',
    number: '002',
    name: 'PLANTAS AMPLIADAS',
    revision: 'R02',
    size: 'A1',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:50',
    isActive: true,
    customParams: {
      'Subdisciplina': 'DETALHAMENTO',
      'Torre / Bloco': 'TORRE 1',
      'Data da Emissão': '2026-11-16',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-002b',
    kind: 'sheet',
    number: '002-C',
    name: 'CORTE ESQUEMÁTICO',
    revision: 'R00',
    size: 'A3',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Aprovação Prefeitura',
    scale: '1:100',
    isActive: false,
    customParams: {
      'Subdisciplina': 'PREFEITURA',
      'Torre / Bloco': 'GERAL',
      'Data da Emissão': '2026-11-10',
      'Aprovado por': 'R. Duarte',
    },
  },
  {
    id: 'sh-003',
    kind: 'sheet',
    number: '003',
    name: 'PLANTA DO PAVIMENTO 02 - LAZER, PAVIMENTO SUPERIOR CLUBE',
    revision: 'R03',
    size: 'PS_1189x590',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:75',
    isActive: true,
    customParams: {
      'Subdisciplina': 'LAZER',
      'Torre / Bloco': 'EMBASAMENTO',
      'Data da Emissão': '2026-11-16',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-004',
    kind: 'sheet',
    number: '004',
    name: 'PLANTA DO PAVIMENTO-TIPO (03 A 10), PAVIMENTOS 11 E 12, MAPA DE VÃOS',
    revision: 'R02',
    size: 'A0',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:75',
    isActive: true,
    customParams: {
      'Subdisciplina': 'TIPO',
      'Torre / Bloco': 'TORRE 1',
      'Data da Emissão': '2026-11-16',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-005',
    kind: 'sheet',
    number: '005',
    name: 'PLANTA DE COBERTURA',
    revision: 'R01',
    size: 'A1',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:100',
    isActive: true,
    customParams: {
      'Subdisciplina': 'COBERTURA',
      'Torre / Bloco': 'TORRE 1',
      'Data da Emissão': '2026-11-14',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-006',
    kind: 'sheet',
    number: '006',
    name: 'CORTES',
    revision: 'R02',
    size: 'PS_1743x840',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Compatibilização BIM',
    scale: '1:75',
    isActive: true,
    customParams: {
      'Subdisciplina': 'CORTES',
      'Torre / Bloco': 'GERAL',
      'Data da Emissão': '2026-11-16',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-007',
    kind: 'sheet',
    number: '007',
    name: 'FACHADAS',
    revision: 'R01',
    size: 'A0',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Compatibilização BIM',
    scale: '1:100',
    isActive: true,
    customParams: {
      'Subdisciplina': 'FACHADAS',
      'Torre / Bloco': 'GERAL',
      'Data da Emissão': '2026-11-15',
      'Aprovado por': 'L. Moraes',
    },
  },
  {
    id: 'sh-008',
    kind: 'sheet',
    number: '008',
    name: 'PERSPECTIVA',
    revision: 'R00',
    size: 'PS_840x420',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Folha',
    viewSheetSet: 'Entregável Obra',
    scale: '-',
    isActive: false,
    customParams: {
      'Subdisciplina': 'APRESENTAÇÃO',
      'Torre / Bloco': 'GERAL',
      'Data da Emissão': '2026-11-10',
      'Aprovado por': 'R. Duarte',
    },
  },
  {
    id: 'vw-101',
    kind: 'view',
    number: 'PL-01',
    name: 'PLANTA DE PISO - PAVIMENTO TÉRREO',
    revision: 'R02',
    size: 'A0',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Planta de Piso',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:100',
    isActive: true,
    customParams: {
      'Nível Associado': 'PAV. TÉRREO',
      'Subdisciplina': 'PLANTAS',
      'Torre / Bloco': 'EMBASAMENTO',
    },
  },
  {
    id: 'vw-102',
    kind: 'view',
    number: 'PL-02',
    name: 'PLANTA DE PISO - PAVIMENTO TIPO',
    revision: 'R02',
    size: 'A0',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Planta de Piso',
    viewSheetSet: 'Conjunto Executivo',
    scale: '1:75',
    isActive: true,
    customParams: {
      'Nível Associado': 'PAV. TIPO',
      'Subdisciplina': 'PLANTAS',
      'Torre / Bloco': 'TORRE 1',
    },
  },
  {
    id: 'vw-103',
    kind: 'view',
    number: 'PF-01',
    name: 'PLANTA DE FORRO - CLUBE E LAZER',
    revision: 'R01',
    size: 'A1',
    orientation: 'Landscape',
    discipline: 'INT',
    viewType: 'Planta de Forro',
    viewSheetSet: 'Compatibilização BIM',
    scale: '1:50',
    isActive: true,
    customParams: {
      'Nível Associado': 'PAV. 02 LAZER',
      'Subdisciplina': 'FORROS',
      'Torre / Bloco': 'EMBASAMENTO',
    },
  },
  {
    id: 'vw-104',
    kind: 'view',
    number: 'CT-AA',
    name: 'CORTE LONGITUDINAL AA - TORRE',
    revision: 'R02',
    size: 'A1',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Corte',
    viewSheetSet: 'Compatibilização BIM',
    scale: '1:100',
    isActive: true,
    customParams: {
      'Subdisciplina': 'CORTES',
      'Torre / Bloco': 'TORRE 1',
    },
  },
  {
    id: 'vw-105',
    kind: 'view',
    number: 'CT-BB',
    name: 'CORTE TRANSVERSAL BB - SUBSOLO E EMBASAMENTO',
    revision: 'R01',
    size: 'A1',
    orientation: 'Landscape',
    discipline: 'EST',
    viewType: 'Corte',
    viewSheetSet: 'Compatibilização BIM',
    scale: '1:100',
    isActive: false,
    customParams: {
      'Subdisciplina': 'CORTES',
      'Torre / Bloco': 'EMBASAMENTO',
    },
  },
  {
    id: 'vw-106',
    kind: 'view',
    number: 'EL-N',
    name: 'ELEVAÇÃO NORTE - FACHADA PRINCIPAL',
    revision: 'R01',
    size: 'A0',
    orientation: 'Landscape',
    discipline: 'ARQ',
    viewType: 'Elevação',
    viewSheetSet: 'Aprovação Prefeitura',
    scale: '1:100',
    isActive: true,
    customParams: {
      'Subdisciplina': 'FACHADAS',
      'Torre / Bloco': 'GERAL',
    },
  },
  {
    id: 'vw-107',
    kind: 'view',
    number: '3D-01',
    name: 'VISTA 3D - ISOMÉTRICA COORDENAÇÃO BIM',
    revision: 'R00',
    size: 'A3',
    orientation: 'Landscape',
    discipline: 'BIM',
    viewType: 'Vista 3D',
    viewSheetSet: 'Entregável Obra',
    scale: '-',
    isActive: true,
    customParams: {
      'Subdisciplina': 'COORDENAÇÃO',
      'Torre / Bloco': 'GERAL',
    },
  },
];

export function buildProjectParametersCatalog(
  items: SheetOrViewItem[],
  projectCode: string
): ProjectParameterInfo[] {
  const catalog: ProjectParameterInfo[] = [];
  const seen = new Set<string>();

  const register = (info: ProjectParameterInfo) => {
    const key = `${info.scope}:${info.name.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    catalog.push(info);
  };

  // Parâmetros nativos de Folha (ViewSheet)
  const firstSheet = items.find((i) => i.kind === 'sheet') ?? items[0];
  register({ name: 'Número da Folha', scope: 'Folha', sampleValue: firstSheet?.number || '001' });
  register({ name: 'Nome da Folha', scope: 'Folha', sampleValue: firstSheet?.name || 'PLANTA BAIXA' });
  register({ name: 'Revisão Atual', scope: 'Folha', sampleValue: firstSheet?.revision || 'R00' });
  register({ name: 'Tamanho de Papel', scope: 'Folha', sampleValue: firstSheet?.size || 'A0' });
  register({ name: 'Disciplina', scope: 'Folha', sampleValue: firstSheet?.discipline || 'ARQ' });
  register({ name: 'Conjunto (V/S Set)', scope: 'Folha', sampleValue: firstSheet?.viewSheetSet || 'Conjunto Executivo' });

  // Parâmetros nativos de Vista (View)
  const firstView = items.find((i) => i.kind === 'view') ?? items[0];
  register({ name: 'Tipo de Vista', scope: 'Vista', sampleValue: firstView?.viewType || 'Planta de Piso' });
  register({ name: 'Escala', scope: 'Vista', sampleValue: firstView?.scale || '1:100' });

  // Varredura automática dos parâmetros compartilhados/de projeto encontrados nos elementos
  for (const item of items) {
    if (!item.customParams) continue;
    const scope = item.kind === 'sheet' ? 'Folha' : 'Vista';
    for (const [paramName, paramVal] of Object.entries(item.customParams)) {
      register({
        name: paramName,
        scope,
        sampleValue: paramVal,
      });
    }
  }

  // Parâmetros de ProjectInformation (Informações do Projeto no Revit)
  for (const [paramName, paramVal] of Object.entries(PROJECT_INFO_PARAMS)) {
    register({
      name: paramName,
      scope: 'Projeto',
      sampleValue: paramVal,
    });
  }

  // Parâmetros de Sistema / Exportação
  register({ name: 'Código do Projeto', scope: 'Sistema', sampleValue: projectCode || '202305-VEU2' });
  register({ name: 'Data (YYYYMMDD)', scope: 'Sistema', sampleValue: new Date().toISOString().slice(0, 10).replace(/-/g, '') });
  register({ name: 'Formato', scope: 'Sistema', sampleValue: 'PDF' });

  return catalog;
}

export const DEFAULT_PDF_SETTINGS: PdfExportSettings = {
  paperPlacement: 'Center',
  marginPreset: 'NoMargin',
  offsetXmm: 0,
  offsetYmm: 0,
  zoomMode: 'Zoom',
  zoomPercent: 100,
  engine: 'Revit2025Native',
  hiddenLineProcessing: 'Vector',
  rasterQuality: 'High',
  colorDepth: 'Color',
  viewLinksInBlue: true,
  hideRefWorkPlanes: true,
  hideUnreferencedViewTags: true,
  hideScopeBoxes: true,
  hideCropBoundaries: true,
  replaceHalftoneWithThinLines: false,
  regionEdgesMaskCoincidentLines: false,
  fileMode: 'separate',
  groupByParam: 'Coleção de folhas',
  keepPaperSizeAndOrientation: false,
  combinedFileName: '202305-VEU2-Executivo-Completo',
};

export const DEFAULT_DWG_SETTINGS: DwgExportSettings = {
  presetName: 'ISO 13567 - Produção BIM',
  acadVersion: 'AutoCAD 2018',
  layerStandard: 'ISO 13567',
  coordinateBase: 'ProjectBasePoint',
  units: 'Millimeters',
  colorMode: 'IndexColor',
  exportViewsOnSheetsAsXrefs: false,
  mergedViews: true,
  hideScopeBoxes: true,
  hideRefWorkPlanes: true,
};

export const DEFAULT_NAMING_CONFIG: NamingConfig = {
  tokens: [
    { id: 't1', type: 'projectCode', label: 'Código do Projeto', scope: 'Sistema' },
    { id: 't2', type: 'discipline', label: 'Disciplina', scope: 'Folha' },
    { id: 't3', type: 'number', label: 'Número', scope: 'Folha' },
    { id: 't4', type: 'name', label: 'Nome', scope: 'Folha' },
    { id: 't5', type: 'revision', label: 'Revisão', scope: 'Folha' },
  ],
  separator: '-',
  caseMode: 'upper',
  sanitizeChars: true,
  replaceFrom: ', ',
  replaceTo: '_',
  prefix: '',
  suffix: '',
};

export const DEFAULT_FORMATS: ExportFormatSelection = {
  pdf: true,
  dwg: true,
};

export const DEFAULT_DESTINATION: ExportDestinationSettings = {
  folderPath: 'D:\\RD Arquitetura\\Produção\\SAGA\\202305 - Village Europa 2\\04_Entregas',
  splitByFormat: true,
  overwritePolicy: 'overwrite',
  reportFormat: 'csv',
  openFolderOnFinish: true,
};

export const DEFAULT_NAMING_PROFILES: NamingProfile[] = [
  {
    id: 'nprof-rdr2',
    name: 'RD RV 2',
    updatedAt: '2026-11-16T08:00:00Z',
    namingConfig: DEFAULT_NAMING_CONFIG,
  },
  {
    id: 'nprof-pref',
    name: 'Prefeitura (Número + Nome)',
    updatedAt: '2026-11-15T14:30:00Z',
    namingConfig: {
      ...DEFAULT_NAMING_CONFIG,
      tokens: [
        { id: 'tp1', type: 'number', label: 'Número' },
        { id: 'tp2', type: 'name', label: 'Nome' },
      ],
      separator: ' - ',
      caseMode: 'upper',
    },
  },
  {
    id: 'nprof-bim',
    name: 'Compatibilização BIM (Com Data)',
    updatedAt: '2026-11-14T10:00:00Z',
    namingConfig: {
      ...DEFAULT_NAMING_CONFIG,
      tokens: [
        { id: 'tb1', type: 'projectCode', label: 'Código do Projeto' },
        { id: 'tb2', type: 'discipline', label: 'Disciplina' },
        { id: 'tb3', type: 'number', label: 'Número' },
        { id: 'tb4', type: 'revision', label: 'Revisão' },
        { id: 'tb5', type: 'date', label: 'Data (YYYYMMDD)' },
      ],
      separator: '_',
      caseMode: 'upper',
    },
  },
];

export const DEFAULT_PROFILES: ExportProfile[] = [
  {
    id: 'prof-rdr2',
    name: 'RD RV 2',
    projectCode: '202305-VEU2',
    formats: DEFAULT_FORMATS,
    pdfSettings: DEFAULT_PDF_SETTINGS,
    dwgSettings: DEFAULT_DWG_SETTINGS,
    namingConfig: DEFAULT_NAMING_CONFIG,
    destination: DEFAULT_DESTINATION,
  },
];

export const VIEW_SHEET_SETS = [
  'Todos os Itens',
  'Conjunto Executivo',
  'Aprovação Prefeitura',
  'Compatibilização BIM',
  'Entregável Obra',
];

export const PAPER_SIZES = [
  'A0',
  'A1',
  'A2',
  'A3',
  'A4',
  'PS_840x420',
  'PS_1189x590',
  'PS_1743x840',
];
