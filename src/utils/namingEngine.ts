import { PROJECT_INFO_PARAMS } from '../data/revitProjectData';
import { NamingConfig, NamingTokenType, SheetOrViewItem } from '../types/revit';

export const AVAILABLE_NAMING_TOKENS: Array<{ type: NamingTokenType; label: string; sample: string }> = [
  { type: 'projectCode', label: 'Código do Projeto', sample: '202305-VEU2' },
  { type: 'discipline', label: 'Disciplina', sample: 'ARQ' },
  { type: 'number', label: 'Número', sample: '001' },
  { type: 'name', label: 'Nome', sample: 'PLANTA BAIXA' },
  { type: 'revision', label: 'Revisão', sample: 'R02' },
  { type: 'viewType', label: 'Tipo de Vista', sample: 'Folha' },
  { type: 'size', label: 'Tamanho de Papel', sample: 'A0' },
  { type: 'date', label: 'Data (YYYYMMDD)', sample: '20261116' },
  { type: 'format', label: 'Formato', sample: 'PDF' },
];

export function sanitizeWindowsFilename(input: string): string {
  return input
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
}

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function resolveDynamicProjectParameter(
  paramName: string,
  item: SheetOrViewItem,
  projectCode: string,
  formatLabel: 'PDF' | 'DWG' | 'PDF/DWG',
  today: string
): string {
  if (!paramName) return '';
  if (item.customParams && paramName in item.customParams) {
    return item.customParams[paramName] ?? '';
  }

  switch (paramName) {
    case 'Número da Folha':
      return item.number;
    case 'Nome da Folha':
      return item.name;
    case 'Revisão Atual':
      return item.revision || 'R00';
    case 'Tamanho de Papel':
      return item.size;
    case 'Disciplina':
      return item.discipline || 'ARQ';
    case 'Conjunto (V/S Set)':
      return item.viewSheetSet;
    case 'Tipo de Vista':
      return item.viewType;
    case 'Escala':
      return item.scale;
    case 'Código do Projeto':
      return projectCode;
    case 'Data (YYYYMMDD)':
      return today;
    case 'Formato':
      return formatLabel;
    default:
      return PROJECT_INFO_PARAMS[paramName] ?? '';
  }
}

export function resolveFileName(
  item: SheetOrViewItem,
  config: NamingConfig,
  projectCode: string,
  formatLabel: 'PDF' | 'DWG' | 'PDF/DWG' = 'PDF'
): string {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');

  const parts = config.tokens
    .map((token) => {
      switch (token.type) {
        case 'param':
          return resolveDynamicProjectParameter(
            token.parameterName || token.label,
            item,
            projectCode,
            formatLabel,
            today
          );
        case 'projectCode':
          return projectCode;
        case 'number':
          return item.number;
        case 'name':
          return item.name;
        case 'revision':
          return item.revision || 'R00';
        case 'discipline':
          return item.discipline || 'ARQ';
        case 'viewType':
          return item.viewType;
        case 'size':
          return item.size;
        case 'date':
          return today;
        case 'format':
          return formatLabel;
        case 'text':
          return token.customText ?? '';
        default:
          return '';
      }
    })
    .filter((part) => part.trim().length > 0);

  let combined = `${config.prefix}${parts.join(config.separator)}${config.suffix}`;

  if (config.replaceFrom) {
    combined = combined.split(config.replaceFrom).join(config.replaceTo);
  }

  if (config.caseMode === 'upper') {
    combined = combined.toUpperCase();
  } else if (config.caseMode === 'lower') {
    combined = combined.toLowerCase();
  } else if (config.caseMode === 'title') {
    combined = toTitleCase(combined);
  }

  if (config.sanitizeChars) {
    combined = sanitizeWindowsFilename(combined);
  }

  return combined || `${item.number}-${item.name}`;
}
