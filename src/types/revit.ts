export type InterfaceThemeMode = 'light' | 'dark' | 'auto';

export type ItemKind = 'sheet' | 'view';

export type PaperOrientation = 'Landscape' | 'Portrait' | '-';

export type ParameterScope = 'Folha' | 'Vista' | 'Projeto' | 'Sistema';

export interface ProjectParameterInfo {
  name: string;
  scope: ParameterScope;
  sampleValue: string;
}

export interface SheetOrViewItem {
  id: string;
  kind: ItemKind;
  number: string;
  name: string;
  revision: string;
  size: string;
  orientation: PaperOrientation;
  discipline: string;
  viewType: string;
  viewSheetSet: string;
  scale: string;
  isActive: boolean;
  customParams?: Record<string, string>;
}

export type NamingTokenType =
  | 'param'
  | 'projectCode'
  | 'number'
  | 'name'
  | 'revision'
  | 'discipline'
  | 'viewType'
  | 'size'
  | 'date'
  | 'format'
  | 'text';

export interface NamingToken {
  id: string;
  type: NamingTokenType;
  label: string;
  parameterName?: string;
  scope?: ParameterScope;
  customText?: string;
}

export type NamingCaseMode = 'original' | 'upper' | 'lower' | 'title';

export interface NamingConfig {
  tokens: NamingToken[];
  separator: string;
  caseMode: NamingCaseMode;
  sanitizeChars: boolean;
  replaceFrom: string;
  replaceTo: string;
  prefix: string;
  suffix: string;
}

export interface PdfExportSettings {
  paperPlacement: 'Center' | 'OffsetFromCorner';
  marginPreset: 'NoMargin' | 'PrinterLimit' | 'UserDefined';
  offsetXmm: number;
  offsetYmm: number;
  zoomMode: 'FitToPage' | 'Zoom';
  zoomPercent: number;
  engine: 'Revit2025Native' | 'PDF24' | 'AdobePDF';
  hiddenLineProcessing: 'Vector' | 'Raster';
  rasterQuality: 'Low' | 'Medium' | 'High' | 'Presentation';
  colorDepth: 'Color' | 'Grayscale' | 'BlackLines';
  viewLinksInBlue: boolean;
  hideRefWorkPlanes: boolean;
  hideUnreferencedViewTags: boolean;
  hideScopeBoxes: boolean;
  hideCropBoundaries: boolean;
  replaceHalftoneWithThinLines: boolean;
  regionEdgesMaskCoincidentLines: boolean;
  fileMode: 'separate' | 'combineSingle' | 'combineMultiple';
  groupByParam: 'Coleção de folhas' | 'Disciplina' | 'Tamanho de Folha' | 'Revisão';
  keepPaperSizeAndOrientation: boolean;
  combinedFileName: string;
}

export interface DwgExportSettings {
  presetName: string;
  acadVersion: 'AutoCAD 2018' | 'AutoCAD 2013' | 'AutoCAD 2010' | 'AutoCAD 2007';
  layerStandard: 'ISO 13567' | 'AIA' | 'BS1192' | 'CP83';
  coordinateBase: 'InternalOrigin' | 'ProjectBasePoint' | 'SurveyPoint';
  units: 'Millimeters' | 'Centimeters' | 'Meters';
  colorMode: 'IndexColor' | 'TrueColor';
  exportViewsOnSheetsAsXrefs: boolean;
  mergedViews: boolean;
  hideScopeBoxes: boolean;
  hideRefWorkPlanes: boolean;
}

export interface ExportFormatSelection {
  pdf: boolean;
  dwg: boolean;
}

export interface ExportDestinationSettings {
  folderPath: string;
  splitByFormat: boolean;
  overwritePolicy: 'overwrite' | 'skip' | 'suffix';
  reportFormat: 'none' | 'csv' | 'json';
  openFolderOnFinish: boolean;
}

export interface ScheduleSettings {
  enabled: boolean;
  startDate: string;
  startTime: string;
  repeatMode: 'none' | 'daily' | 'weekly';
  daysOfWeek: string[];
}

export interface NamingProfile {
  id: string;
  name: string;
  namingConfig: NamingConfig;
  updatedAt: string;
}

export interface ExportProfile {
  id: string;
  name: string;
  projectCode: string;
  formats: ExportFormatSelection;
  pdfSettings: PdfExportSettings;
  dwgSettings: DwgExportSettings;
  namingConfig: NamingConfig;
  destination: ExportDestinationSettings;
}

export type QueueJobStatus = 'queued' | 'exporting' | 'completed' | 'paused' | 'error';

export interface ExportQueueJob {
  id: string;
  batchId: string;
  itemId: string;
  itemKind: ItemKind;
  number: string;
  name: string;
  format: 'PDF' | 'DWG';
  size: string;
  orientation: PaperOrientation;
  outputFileName: string;
  outputPath: string;
  status: QueueJobStatus;
  progress: number;
  durationMs: number;
  estimatedMs: number;
  fileSizeKb: number;
  errorMessage?: string;
  createdAt: string;
}

export interface ExportBatch {
  id: string;
  name: string;
  profileName: string;
  destinationPath: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'scheduled';
  scheduledFor?: string;
  totalCount: number;
  completedCount: number;
  failedCount: number;
}
