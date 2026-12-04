import { ExportProfile } from '../types/revit';

export interface PluginSourceFile {
  path: string;
  language: 'csharp' | 'xml' | 'json' | 'markdown' | 'powershell' | 'batch' | 'inno';
  summary: string;
  content: string;
}

export const REVIT_PLUGIN_FONT_FILES: readonly string[] = [
  'PlusJakartaSans-Regular.ttf',
  'PlusJakartaSans-SemiBold.ttf',
  'PlusJakartaSans-Bold.ttf',
  'RobotoMono-Regular.ttf',
  'RobotoMono-Bold.ttf',
  'Syne-Bold.ttf',
  'Syne-ExtraBold.ttf',
];

export function buildRevitPluginFiles(activeProfile: ExportProfile): PluginSourceFile[] {
  const profileJson = JSON.stringify(activeProfile, null, 2);

  return [
    {
      path: 'SheetFlow.csproj',
      language: 'xml',
      summary: 'Projeto .NET 10.0-windows (Revit 2025.5+ / 2026+) com WPF, fontes embutidas e referências à Revit API (x64).',
      content: `<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net10.0-windows</TargetFramework>
    <UseWPF>true</UseWPF>
    <PlatformTarget>x64</PlatformTarget>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <EnableDynamicLoading>true</EnableDynamicLoading>
    <NoWarn>$(NoWarn);MSB3277</NoWarn>
    <RevitVersion Condition="'$(RevitVersion)' == ''">2025</RevitVersion>
    <SkipRevitPostBuild Condition="'$(SkipRevitPostBuild)' == ''">false</SkipRevitPostBuild>
    <AssemblyName>SheetFlow</AssemblyName>
    <RootNamespace>SheetFlow</RootNamespace>
    <Version>1.0.0</Version>
    <Authors>SheetFlow BIM</Authors>
  </PropertyGroup>

  <!-- Referências nativas do Autodesk Revit 2025+ (.NET 8 / .NET 10) -->
  <ItemGroup>
    <Reference Include="RevitAPI">
      <HintPath>C:\\Program Files\\Autodesk\\Revit $(RevitVersion)\\RevitAPI.dll</HintPath>
      <Private>false</Private>
    </Reference>
    <Reference Include="RevitAPIUI">
      <HintPath>C:\\Program Files\\Autodesk\\Revit $(RevitVersion)\\RevitAPIUI.dll</HintPath>
      <Private>false</Private>
    </Reference>
  </ItemGroup>

  <!-- Fontes Syne, Roboto Mono e Plus Jakarta Sans embutidas na DLL (preserva o design em qualquer máquina) -->
  <ItemGroup>
    <Resource Include="Assets\\Fonts\\*.ttf" Condition="Exists('Assets\\Fonts\\Syne-Bold.ttf')" />
    <None Update="Assets\\Fonts\\*.ttf" Condition="Exists('Assets\\Fonts\\Syne-Bold.ttf')">
      <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
    </None>
    <None Update="SheetFlow.addin">
      <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
    </None>
    <None Update="default-profile.json">
      <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
    </None>
  </ItemGroup>

  <!-- Copia automática após compilação para a pasta de Add-ins do Revit (pode ser desativada via -p:SkipRevitPostBuild=true) -->
  <Target Name="PostBuild" AfterTargets="PostBuildEvent" Condition="'$(SkipRevitPostBuild)' != 'true'">
    <PropertyGroup>
      <RevitAddinsDir>$(ProgramData)\\Autodesk\\Revit\\Addins\\$(RevitVersion)\\SheetFlow</RevitAddinsDir>
    </PropertyGroup>
    <MakeDir Directories="$(RevitAddinsDir)" />
    <Copy SourceFiles="$(TargetDir)SheetFlow.dll;$(TargetDir)SheetFlow.deps.json;$(TargetDir)default-profile.json" DestinationFolder="$(RevitAddinsDir)" />
    <Copy SourceFiles="$(TargetDir)SheetFlow.addin" DestinationFolder="$(ProgramData)\\Autodesk\\Revit\\Addins\\$(RevitVersion)\\" />
  </Target>

</Project>`,
    },
    {
      path: 'SheetFlow.addin',
      language: 'xml',
      summary: 'Manifesto do Revit Add-in para carregamento automático no Revit 2025+.',
      content: `<?xml version="1.0" encoding="utf-8"?>
<RevitAddIns>
  <AddIn Type="Application">
    <Name>SheetFlow Batch Exporter</Name>
    <Assembly>SheetFlow\\SheetFlow.dll</Assembly>
    <AddInId>A9E41F20-8B3D-4E7A-9C12-7D8F304B2025</AddInId>
    <FullClassName>SheetFlow.App</FullClassName>
    <VendorId>SHEETFLOW</VendorId>
    <VendorDescription>SheetFlow - Exportação em lote de PDF e DWG para Revit 2025+</VendorDescription>
  </AddIn>
</RevitAddIns>`,
    },
    {
      path: 'App.cs',
      language: 'csharp',
      summary: 'Ponto de entrada IExternalApplication que registra a aba SheetFlow, o painel Exportar e o botão SheetFlow com ícone minimalista na Ribbon do Revit.',
      content: `using System;
using System.IO;
using System.Reflection;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Autodesk.Revit.UI;

namespace SheetFlow
{
    public class App : IExternalApplication
    {
        public const string TabName = "SheetFlow";
        public const string PanelName = "Exportar";

        public Result OnStartup(UIControlledApplication application)
        {
            try
            {
                application.CreateRibbonTab(TabName);
            }
            catch
            {
                // A aba já pode existir caso outro comando tenha sido registrado
            }

            RibbonPanel panel = application.CreateRibbonPanel(TabName, PanelName);
            string assemblyPath = Assembly.GetExecutingAssembly().Location;

            PushButtonData buttonData = new PushButtonData(
                name: "cmdSheetFlowExporter",
                text: "SheetFlow",
                assemblyName: assemblyPath,
                className: "SheetFlow.Commands.OpenExporterCommand")
            {
                ToolTip = "Abre o painel SheetFlow para exportação em lote de PDF e DWG com renomeação automática.",
                LongDescription = "Suporta Revit 2025+ (.NET 8 / .NET 10) com motor nativo PDFExportOptions e DWGExportOptions.",
                LargeImage = CreateSheetFlowIcon(32),
                Image = CreateSheetFlowIcon(16)
            };

            panel.AddItem(buttonData);
            return Result.Succeeded;
        }

        public Result OnShutdown(UIControlledApplication application)
        {
            return Result.Succeeded;
        }

        public static ImageSource CreateSheetFlowIcon(int size)
        {
            var visual = new DrawingVisual();
            using (DrawingContext dc = visual.RenderOpen())
            {
                double scale = size / 32.0;
                dc.PushTransform(new ScaleTransform(scale, scale));

                var bgBrush = new SolidColorBrush(Color.FromRgb(255, 77, 0));
                bgBrush.Freeze();
                dc.DrawRectangle(bgBrush, null, new Rect(2, 2, 28, 28));

                var sheetGeo = new StreamGeometry();
                using (StreamGeometryContext ctx = sheetGeo.Open())
                {
                    ctx.BeginFigure(new Point(9, 7), isFilled: true, isClosed: true);
                    ctx.LineTo(new Point(18, 7), isStroked: false, isSmoothJoin: false);
                    ctx.LineTo(new Point(23, 12), isStroked: false, isSmoothJoin: false);
                    ctx.LineTo(new Point(23, 25), isStroked: false, isSmoothJoin: false);
                    ctx.LineTo(new Point(9, 25), isStroked: false, isSmoothJoin: false);
                }
                sheetGeo.Freeze();
                dc.DrawGeometry(Brushes.White, null, sheetGeo);

                var foldBrush = new SolidColorBrush(Color.FromRgb(242, 239, 235));
                foldBrush.Freeze();
                var foldGeo = new StreamGeometry();
                using (StreamGeometryContext ctx = foldGeo.Open())
                {
                    ctx.BeginFigure(new Point(18, 7), isFilled: true, isClosed: true);
                    ctx.LineTo(new Point(23, 12), isStroked: false, isSmoothJoin: false);
                    ctx.LineTo(new Point(18, 12), isStroked: false, isSmoothJoin: false);
                }
                foldGeo.Freeze();
                dc.DrawGeometry(foldBrush, null, foldGeo);

                var linePen = new Pen(new SolidColorBrush(Color.FromRgb(26, 26, 26)), 1.8)
                {
                    StartLineCap = PenLineCap.Flat,
                    EndLineCap = PenLineCap.Flat
                };
                linePen.Freeze();
                dc.DrawLine(linePen, new Point(12, 16.5), new Point(20, 16.5));
                dc.DrawLine(linePen, new Point(12, 20.5), new Point(17.5, 20.5));

                dc.Pop();
            }

            var rtb = new RenderTargetBitmap(size, size, 96, 96, PixelFormats.Pbgra32);
            rtb.Render(visual);

            var encoder = new PngBitmapEncoder();
            encoder.Frames.Add(BitmapFrame.Create(rtb));
            using var ms = new MemoryStream();
            encoder.Save(ms);
            ms.Position = 0;

            var bmp = new BitmapImage();
            bmp.BeginInit();
            bmp.CacheOption = BitmapCacheOption.OnLoad;
            bmp.StreamSource = ms;
            bmp.EndInit();
            bmp.Freeze();
            return bmp;
        }
    }
}`,
    },
    {
      path: 'Commands/OpenExporterCommand.cs',
      language: 'csharp',
      summary: 'IExternalCommand que coleta Folhas, Vistas, ViewSheetSets e presets DWG do modelo ativo e abre o painel.',
      content: `using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows.Interop;
using Autodesk.Revit.Attributes;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;
using SheetFlow.Models;
using SheetFlow.Services;
using SheetFlow.ViewModels;
using SheetFlow.Views;

namespace SheetFlow.Commands
{
    [Transaction(TransactionMode.Manual)]
    public class OpenExporterCommand : IExternalCommand
    {
        public Result Execute(ExternalCommandData commandData, ref string message, ElementSet elements)
        {
            try
            {
                UIApplication uiApp = commandData.Application;
                UIDocument uiDoc = uiApp.ActiveUIDocument;

                if (uiDoc == null || uiDoc.Document == null)
                {
                    TaskDialog.Show("SheetFlow", "Abra um projeto do Revit antes de iniciar o exportador.");
                    return Result.Cancelled;
                }

                Document doc = uiDoc.Document;
                var paramCatalog = new Dictionary<string, ProjectParameterInfo>(StringComparer.OrdinalIgnoreCase);
                var projectInfoParams = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

                if (doc.ProjectInformation != null)
                {
                    ExtractElementParameters(doc.ProjectInformation, "Projeto", projectInfoParams, paramCatalog);
                }

                var (viewSheetSets, membership) = CollectViewSheetSets(doc);
                List<SheetViewItem> collectedItems = CollectSheetsAndViews(doc, membership, paramCatalog);
                List<string> dwgSetups = BaseExportOptions.GetPredefinedSetupNames(doc).ToList();

                string projectNumber = doc.ProjectInformation?.Number ?? "PRJ";
                RegisterVirtualParameter(paramCatalog, "Código do Projeto", "Sistema", projectNumber);
                RegisterVirtualParameter(paramCatalog, "Tamanho do Papel", "Sistema", "A1");
                RegisterVirtualParameter(paramCatalog, "Data (YYYYMMDD)", "Sistema", DateTime.Now.ToString("yyyyMMdd", CultureInfo.InvariantCulture));
                RegisterVirtualParameter(paramCatalog, "Formato", "Sistema", "PDF");

                List<ProjectParameterInfo> discoveredParameters = paramCatalog.Values
                    .OrderBy(p => p.Scope, StringComparer.OrdinalIgnoreCase)
                    .ThenBy(p => p.Name, StringComparer.OrdinalIgnoreCase)
                    .ToList();

                var exportHandler = new RevitBatchExportHandler(uiApp);
                ExternalEvent externalEvent = ExternalEvent.Create(exportHandler);

                var viewModel = new ExporterViewModel(
                    docTitle: doc.Title,
                    projectNumber: projectNumber,
                    items: collectedItems,
                    viewSheetSets: viewSheetSets,
                    dwgSetups: dwgSetups,
                    projectInfoParams: projectInfoParams,
                    discoveredParameters: discoveredParameters,
                    exportHandler: exportHandler,
                    externalEvent: externalEvent);

                var window = new MainWindow(viewModel)
                {
                    Icon = SheetFlow.App.CreateSheetFlowIcon(32)
                };
                new WindowInteropHelper(window).Owner = uiApp.MainWindowHandle;
                window.Show();

                return Result.Succeeded;
            }
            catch (Exception ex)
            {
                message = ex.Message;
                return Result.Failed;
            }
        }

        private static List<SheetViewItem> CollectSheetsAndViews(
            Document doc,
            Dictionary<long, List<string>> membership,
            Dictionary<string, ProjectParameterInfo> paramCatalog)
        {
            var results = new List<SheetViewItem>();

            // 1. Coletar todas as Folhas (ViewSheet) e todos os seus parâmetros existentes
            var sheets = new FilteredElementCollector(doc)
                .OfClass(typeof(ViewSheet))
                .Cast<ViewSheet>()
                .Where(s => !s.IsPlaceholder)
                .OrderBy(s => s.SheetNumber, StringComparer.OrdinalIgnoreCase);

            foreach (ViewSheet sheet in sheets)
            {
                string revision = sheet.get_Parameter(BuiltInParameter.SHEET_CURRENT_REVISION)?.AsString() ?? "R00";
                string discipline = sheet.LookupParameter("Disciplina")?.AsString() ?? "ARQ";
                string sheetSize = ResolveSheetPaperSize(doc, sheet);
                membership.TryGetValue(sheet.Id.Value, out var sets);

                var paramValues = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                ExtractElementParameters(sheet, "Folha", paramValues, paramCatalog);

                results.Add(new SheetViewItem
                {
                    ElementIdValue = sheet.Id.Value,
                    Kind = ExportItemKind.Sheet,
                    Number = sheet.SheetNumber,
                    Name = sheet.Name,
                    Revision = string.IsNullOrWhiteSpace(revision) ? "R00" : revision,
                    Discipline = discipline,
                    ViewType = "Folha",
                    PaperSize = sheetSize,
                    Orientation = "Landscape",
                    ViewSheetSets = sets ?? new List<string>(),
                    ParameterValues = paramValues
                });
            }

            // 2. Coletar Vistas imprimíveis e todos os seus parâmetros existentes
            var views = new FilteredElementCollector(doc)
                .OfClass(typeof(View))
                .Cast<View>()
                .Where(v => !v.IsTemplate && v.CanBePrinted && v.ViewType != ViewType.DrawingSheet)
                .OrderBy(v => v.Name, StringComparer.OrdinalIgnoreCase);

            foreach (View view in views)
            {
                string discipline = view.get_Parameter(BuiltInParameter.VIEW_DISCIPLINE)?.AsValueString() ?? "ARQ";
                membership.TryGetValue(view.Id.Value, out var sets);

                var paramValues = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                ExtractElementParameters(view, "Vista", paramValues, paramCatalog);

                results.Add(new SheetViewItem
                {
                    ElementIdValue = view.Id.Value,
                    Kind = ExportItemKind.View,
                    Number = view.Id.Value.ToString(),
                    Name = view.Name,
                    Revision = "R00",
                    Discipline = discipline,
                    ViewType = view.ViewType.ToString(),
                    PaperSize = "A1",
                    Orientation = "Landscape",
                    ViewSheetSets = sets ?? new List<string>(),
                    ParameterValues = paramValues
                });
            }

            return results;
        }

        private static void ExtractElementParameters(
            Element elem,
            string scope,
            Dictionary<string, string> targetValues,
            Dictionary<string, ProjectParameterInfo> catalog)
        {
            foreach (Parameter param in elem.Parameters)
            {
                string? paramName = param?.Definition?.Name;
                if (string.IsNullOrWhiteSpace(paramName)) continue;

                string value = ReadParameterValue(param!);
                if (!targetValues.ContainsKey(paramName) || string.IsNullOrEmpty(targetValues[paramName]))
                {
                    targetValues[paramName] = value;
                }

                string key = $"{scope}:{paramName}";
                if (!catalog.TryGetValue(key, out var existing))
                {
                    catalog[key] = new ProjectParameterInfo
                    {
                        Name = paramName,
                        Scope = scope,
                        SampleValue = value
                    };
                }
                else if (string.IsNullOrWhiteSpace(existing.SampleValue) && !string.IsNullOrWhiteSpace(value))
                {
                    existing.SampleValue = value;
                }
            }
        }

        private static void RegisterVirtualParameter(
            Dictionary<string, ProjectParameterInfo> catalog,
            string name,
            string scope,
            string sample)
        {
            string key = $"{scope}:{name}";
            catalog[key] = new ProjectParameterInfo
            {
                Name = name,
                Scope = scope,
                SampleValue = sample
            };
        }

        private static string ReadParameterValue(Parameter param)
        {
            if (!param.HasValue) return string.Empty;

            return param.StorageType switch
            {
                StorageType.String => param.AsString() ?? string.Empty,
                StorageType.Integer => param.AsValueString() ?? param.AsInteger().ToString(CultureInfo.InvariantCulture),
                StorageType.Double => param.AsValueString() ?? param.AsDouble().ToString("0.##", CultureInfo.InvariantCulture),
                StorageType.ElementId => param.AsValueString() ?? string.Empty,
                _ => param.AsValueString() ?? string.Empty
            };
        }

        private static (List<string> SetNames, Dictionary<long, List<string>> Membership) CollectViewSheetSets(Document doc)
        {
            var membership = new Dictionary<long, List<string>>();
            var sets = new FilteredElementCollector(doc)
                .OfClass(typeof(ViewSheetSet))
                .Cast<ViewSheetSet>()
                .OrderBy(s => s.Name, StringComparer.OrdinalIgnoreCase)
                .ToList();

            var names = new List<string> { "Todos os Itens" };
            foreach (ViewSheetSet set in sets)
            {
                names.Add(set.Name);
                foreach (View v in set.Views)
                {
                    if (!membership.TryGetValue(v.Id.Value, out var list))
                    {
                        list = new List<string>();
                        membership[v.Id.Value] = list;
                    }
                    list.Add(set.Name);
                }
            }

            return (names, membership);
        }

        private static string ResolveSheetPaperSize(Document doc, ViewSheet sheet)
        {
            Element? titleBlock = new FilteredElementCollector(doc, sheet.Id)
                .OfCategory(BuiltInCategory.OST_TitleBlocks)
                .FirstElement();

            if (titleBlock == null) return "A1";

            double widthMm = (titleBlock.get_Parameter(BuiltInParameter.SHEET_WIDTH)?.AsDouble() ?? 0) * 304.8;
            double heightMm = (titleBlock.get_Parameter(BuiltInParameter.SHEET_HEIGHT)?.AsDouble() ?? 0) * 304.8;

            if (widthMm >= 1180) return "A0";
            if (widthMm >= 835) return "A1";
            if (widthMm >= 590) return "A2";
            if (widthMm >= 415) return "A3";
            return $"PS_{Math.Round(widthMm)}x{Math.Round(heightMm)}";
        }
    }
}`,
    },
    {
      path: 'Models/ExportModels.cs',
      language: 'csharp',
      summary: 'Modelos observáveis (INotifyPropertyChanged) para itens, perfis de nomeação, regras PDF/DWG e fila.',
      content: `using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Runtime.CompilerServices;
using System.Text.Json.Serialization;

namespace SheetFlow.Models
{
    public enum ExportItemKind { Sheet, View }
    public enum ExportTargetFormat { PDF, DWG }
    public enum QueueJobStatus { Queued, Exporting, Completed, Paused, Error }
    public enum InterfaceThemeMode { Light, Dark, Auto }

    public class ProjectParameterInfo
    {
        public string Name { get; set; } = string.Empty;
        public string Scope { get; set; } = "Folha";
        public string SampleValue { get; set; } = string.Empty;
        public string DisplaySample => string.IsNullOrWhiteSpace(SampleValue) ? "—" : $"ex.: {SampleValue}";
    }

    public class SheetViewItem : INotifyPropertyChanged
    {
        private bool _isSelected;
        private string _previewFileName = string.Empty;

        public long ElementIdValue { get; set; }
        public ExportItemKind Kind { get; set; }
        public string KindDisplay => Kind == ExportItemKind.Sheet ? "Folha" : "Vista";
        public string Number { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Revision { get; set; } = "R00";
        public string Discipline { get; set; } = "ARQ";
        public string ViewType { get; set; } = "Folha";
        public string PaperSize { get; set; } = "A1";
        public string Orientation { get; set; } = "Landscape";
        public List<string> ViewSheetSets { get; set; } = new();
        public Dictionary<string, string> ParameterValues { get; set; } = new(StringComparer.OrdinalIgnoreCase);

        public bool IsSelected
        {
            get => _isSelected;
            set { _isSelected = value; OnPropertyChanged(); }
        }

        public string PreviewFileName
        {
            get => _previewFileName;
            set { _previewFileName = value; OnPropertyChanged(); }
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged([CallerMemberName] string? name = null)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }

    public class NamingToken
    {
        public string Type { get; set; } = "number";
        public string Label { get; set; } = "Número";
        public string ParameterName { get; set; } = string.Empty;
        public string Scope { get; set; } = string.Empty;
        public string CustomText { get; set; } = string.Empty;
        public string DisplayChip => Type == "text"
            ? $"[\\"{CustomText}\\"]"
            : $"[{(!string.IsNullOrWhiteSpace(Label) ? Label : Type)}]";
    }

    public class NamingConfig : INotifyPropertyChanged
    {
        private string _separator = "-";
        private string _caseMode = "upper";
        private bool _sanitizeChars = true;
        private string _replaceFrom = string.Empty;
        private string _replaceTo = string.Empty;
        private string _prefix = string.Empty;
        private string _suffix = string.Empty;

        public List<NamingToken> Tokens { get; set; } = new()
        {
            new NamingToken { Type = "projectCode", Label = "Código do Projeto" },
            new NamingToken { Type = "discipline", Label = "Disciplina" },
            new NamingToken { Type = "number", Label = "Número" },
            new NamingToken { Type = "name", Label = "Nome" },
            new NamingToken { Type = "revision", Label = "Revisão" }
        };

        public string Separator
        {
            get => _separator;
            set { _separator = value ?? string.Empty; OnPropertyChanged(); }
        }

        public string CaseMode
        {
            get => _caseMode;
            set { _caseMode = value ?? "upper"; OnPropertyChanged(); }
        }

        public bool SanitizeChars
        {
            get => _sanitizeChars;
            set { _sanitizeChars = value; OnPropertyChanged(); }
        }

        public string ReplaceFrom
        {
            get => _replaceFrom;
            set { _replaceFrom = value ?? string.Empty; OnPropertyChanged(); }
        }

        public string ReplaceTo
        {
            get => _replaceTo;
            set { _replaceTo = value ?? string.Empty; OnPropertyChanged(); }
        }

        public string Prefix
        {
            get => _prefix;
            set { _prefix = value ?? string.Empty; OnPropertyChanged(); }
        }

        public string Suffix
        {
            get => _suffix;
            set { _suffix = value ?? string.Empty; OnPropertyChanged(); }
        }

        public NamingConfig Clone() => new()
        {
            Separator = Separator,
            CaseMode = CaseMode,
            SanitizeChars = SanitizeChars,
            ReplaceFrom = ReplaceFrom,
            ReplaceTo = ReplaceTo,
            Prefix = Prefix,
            Suffix = Suffix,
            Tokens = Tokens.ConvertAll(t => new NamingToken
            {
                Type = t.Type,
                Label = t.Label,
                ParameterName = t.ParameterName,
                Scope = t.Scope,
                CustomText = t.CustomText
            })
        };

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged([CallerMemberName] string? name = null)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }

    public class NamingProfile
    {
        public string Id { get; set; } = Guid.NewGuid().ToString("N");
        public string Name { get; set; } = "Padrão RD RV 2";
        public NamingConfig Naming { get; set; } = new();
    }

    public class PdfSettingsConfig : INotifyPropertyChanged
    {
        private string _paperPlacement = "Center";
        private bool _vectorProcessing = true;
        private bool _fitToPage = false;
        private bool _combineIntoSingleFile = false;

        public string PaperPlacement
        {
            get => _paperPlacement;
            set
            {
                _paperPlacement = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(IsPaperPlacementCenter));
                OnPropertyChanged(nameof(IsPaperPlacementOffset));
            }
        }

        [JsonIgnore]
        public bool IsPaperPlacementCenter
        {
            get => PaperPlacement == "Center";
            set { if (value) PaperPlacement = "Center"; }
        }

        [JsonIgnore]
        public bool IsPaperPlacementOffset
        {
            get => PaperPlacement == "OffsetFromCorner";
            set { if (value) PaperPlacement = "OffsetFromCorner"; }
        }

        public string MarginPreset { get; set; } = "NoMargin";
        public double OffsetXmm { get; set; } = 0;
        public double OffsetYmm { get; set; } = 0;
        public string Engine { get; set; } = "Revit2025Native";

        public bool VectorProcessing
        {
            get => _vectorProcessing;
            set
            {
                _vectorProcessing = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(IsRasterProcessing));
            }
        }

        [JsonIgnore]
        public bool IsRasterProcessing
        {
            get => !VectorProcessing;
            set => VectorProcessing = !value;
        }

        public bool FitToPage
        {
            get => _fitToPage;
            set
            {
                _fitToPage = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(IsCustomZoom));
            }
        }

        [JsonIgnore]
        public bool IsCustomZoom
        {
            get => !FitToPage;
            set => FitToPage = !value;
        }

        public int ZoomPercent { get; set; } = 100;

        public bool CombineIntoSingleFile
        {
            get => _combineIntoSingleFile;
            set
            {
                _combineIntoSingleFile = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(IsSeparateFiles));
            }
        }

        [JsonIgnore]
        public bool IsSeparateFiles
        {
            get => !CombineIntoSingleFile;
            set => CombineIntoSingleFile = !value;
        }

        public string CombinedFileName { get; set; } = "Pacote-Executivo";
        public string ColorDepth { get; set; } = "Color";
        public string RasterQuality { get; set; } = "High";
        public bool ViewLinksInBlue { get; set; } = true;
        public bool HideRefWorkPlanes { get; set; } = true;
        public bool HideUnreferencedViewTags { get; set; } = true;
        public bool HideScopeBoxes { get; set; } = true;
        public bool HideCropBoundaries { get; set; } = true;
        public bool ReplaceHalftoneWithThinLines { get; set; } = false;
        public bool MaskCoincidentLines { get; set; } = false;

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged([CallerMemberName] string? name = null)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }

    public class DwgSettingsConfig : INotifyPropertyChanged
    {
        private bool _mergedViews = true;

        public string PresetName { get; set; } = "ISO 13567";
        public string AcadVersion { get; set; } = "AutoCAD 2018";
        public string LayerStandard { get; set; } = "ISO 13567";
        public string CoordinateBase { get; set; } = "InternalOrigin";
        public string Units { get; set; } = "Millimeters";
        public string ColorMode { get; set; } = "IndexColor";
        public bool SharedCoordinates { get; set; } = false;

        public bool MergedViews
        {
            get => _mergedViews;
            set
            {
                _mergedViews = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(ExportAsXrefs));
            }
        }

        [JsonIgnore]
        public bool ExportAsXrefs
        {
            get => !MergedViews;
            set => MergedViews = !value;
        }

        public bool HideScopeBoxes { get; set; } = true;
        public bool HideRefWorkPlanes { get; set; } = true;

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged([CallerMemberName] string? name = null)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }

    public class ExportProfile : INotifyPropertyChanged
    {
        private string _projectCode = "PRJ";
        private string _outputFolder = Environment.GetFolderPath(Environment.SpecialFolder.Desktop);
        private bool _exportPdf = true;
        private bool _exportDwg = true;
        private bool _splitByFormat = true;

        public string Name { get; set; } = "RD RV 2";
        public string ProjectCode
        {
            get => _projectCode;
            set { _projectCode = value; OnPropertyChanged(); }
        }
        public bool ExportPdf
        {
            get => _exportPdf;
            set { _exportPdf = value; OnPropertyChanged(); }
        }
        public bool ExportDwg
        {
            get => _exportDwg;
            set { _exportDwg = value; OnPropertyChanged(); }
        }
        public string OutputFolder
        {
            get => _outputFolder;
            set { _outputFolder = value; OnPropertyChanged(); }
        }
        public bool SplitByFormat
        {
            get => _splitByFormat;
            set
            {
                _splitByFormat = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(SaveInSameFolder));
            }
        }

        [JsonIgnore]
        public bool SaveInSameFolder
        {
            get => !SplitByFormat;
            set => SplitByFormat = !value;
        }

        public bool SaveCsvReport { get; set; } = true;
        public bool OpenFolderOnFinish { get; set; } = true;
        public InterfaceThemeMode ThemeMode { get; set; } = InterfaceThemeMode.Auto;
        public NamingConfig Naming { get; set; } = new();
        public PdfSettingsConfig Pdf { get; set; } = new();
        public DwgSettingsConfig Dwg { get; set; } = new();

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged([CallerMemberName] string? name = null)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }

    public class ExportQueueJob : INotifyPropertyChanged
    {
        private QueueJobStatus _status = QueueJobStatus.Queued;
        private int _progress;
        private long _elapsedMs;
        private string _errorMessage = string.Empty;

        public string Id { get; set; } = Guid.NewGuid().ToString("N");
        public long ElementIdValue { get; set; }
        public string ItemKindLabel { get; set; } = "Folha";
        public string Number { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public ExportTargetFormat Format { get; set; }
        public string PaperSize { get; set; } = "A1";
        public string Orientation { get; set; } = "Landscape";
        public string OutputFileName { get; set; } = string.Empty;
        public string TargetFolder { get; set; } = string.Empty;

        public QueueJobStatus Status
        {
            get => _status;
            set { _status = value; OnPropertyChanged(); OnPropertyChanged(nameof(StatusLabel)); }
        }

        public int Progress
        {
            get => _progress;
            set { _progress = value; OnPropertyChanged(); }
        }

        public long ElapsedMs
        {
            get => _elapsedMs;
            set { _elapsedMs = value; OnPropertyChanged(); }
        }

        public string ErrorMessage
        {
            get => _errorMessage;
            set { _errorMessage = value; OnPropertyChanged(); }
        }

        public string StatusLabel => Status switch
        {
            QueueJobStatus.Completed => $"Concluído ({ElapsedMs / 1000.0:F1}s)",
            QueueJobStatus.Exporting => $"Exportando {Progress}%",
            QueueJobStatus.Paused => "Pausado",
            QueueJobStatus.Error => "Falha",
            _ => "Na fila"
        };

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged([CallerMemberName] string? name = null)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}`,
    },
    {
      path: 'Services/NamingEngine.cs',
      language: 'csharp',
      summary: 'Motor de nomenclatura automática com tokens parametrizados, sequência legível e sanitização Windows.',
      content: `using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using SheetFlow.Models;

namespace SheetFlow.Services
{
    public static class NamingEngine
    {
        public static string FormatTokenSequence(NamingConfig config)
        {
            if (config.Tokens.Count == 0) return "Sem parâmetros";
            return string.Join(config.Separator, config.Tokens.Select(t =>
                t.Type == "text" ? $"[{t.CustomText}]" : $"[{(string.IsNullOrWhiteSpace(t.Label) ? t.Type : t.Label)}]"));
        }

        public static string ResolveFileName(
            SheetViewItem item,
            NamingConfig config,
            string projectCode,
            ExportTargetFormat format,
            Dictionary<string, string>? projectInfoParams = null)
        {
            string today = DateTime.Now.ToString("yyyyMMdd", CultureInfo.InvariantCulture);
            var segments = new List<string>();

            foreach (NamingToken token in config.Tokens)
            {
                string value = token.Type switch
                {
                    "param" => ResolveProjectParameterValue(
                        !string.IsNullOrWhiteSpace(token.ParameterName) ? token.ParameterName : token.Label,
                        item,
                        projectCode,
                        format,
                        today,
                        projectInfoParams),
                    "projectCode" => projectCode,
                    "number" => item.Number,
                    "name" => item.Name,
                    "revision" => item.Revision,
                    "discipline" => item.Discipline,
                    "viewType" => item.ViewType,
                    "size" => item.PaperSize,
                    "date" => today,
                    "format" => format.ToString(),
                    "text" => token.CustomText,
                    _ => string.Empty
                };

                if (!string.IsNullOrWhiteSpace(value))
                {
                    segments.Add(value.Trim());
                }
            }

            string raw = $"{config.Prefix}{string.Join(config.Separator, segments)}{config.Suffix}";

            if (!string.IsNullOrEmpty(config.ReplaceFrom))
            {
                raw = raw.Replace(config.ReplaceFrom, config.ReplaceTo ?? string.Empty, StringComparison.OrdinalIgnoreCase);
            }

            raw = config.CaseMode switch
            {
                "upper" => raw.ToUpperInvariant(),
                "lower" => raw.ToLowerInvariant(),
                "title" => CultureInfo.CurrentCulture.TextInfo.ToTitleCase(raw.ToLowerInvariant()),
                _ => raw
            };

            if (config.SanitizeChars)
            {
                raw = SanitizeFileName(raw);
            }

            return string.IsNullOrWhiteSpace(raw) ? $"{item.Number}-{item.Name}" : raw;
        }

        private static string ResolveProjectParameterValue(
            string paramName,
            SheetViewItem item,
            string projectCode,
            ExportTargetFormat format,
            string today,
            Dictionary<string, string>? projectInfoParams)
        {
            if (string.IsNullOrWhiteSpace(paramName)) return string.Empty;

            if (item.ParameterValues != null &&
                item.ParameterValues.TryGetValue(paramName, out string? itemVal) &&
                !string.IsNullOrWhiteSpace(itemVal))
            {
                return itemVal;
            }

            if (projectInfoParams != null &&
                projectInfoParams.TryGetValue(paramName, out string? projVal) &&
                !string.IsNullOrWhiteSpace(projVal))
            {
                return projVal;
            }

            return paramName switch
            {
                "Código do Projeto" => projectCode,
                "Tamanho do Papel" => item.PaperSize,
                "Data (YYYYMMDD)" => today,
                "Formato" => format.ToString(),
                _ => string.Empty
            };
        }

        public static string SanitizeFileName(string input)
        {
            char[] invalidChars = Path.GetInvalidFileNameChars();
            string cleaned = new string(input.Select(c => invalidChars.Contains(c) ? '_' : c).ToArray());
            return Regex.Replace(cleaned, @"\\s+", " ").Trim();
        }
    }
}`,
    },
    {
      path: 'Services/RevitBatchExportHandler.cs',
      language: 'csharp',
      summary: 'Execução nativa Revit 2025+ via ExternalEvent com PDFExportOptions, DWGExportOptions, relatório CSV e abertura automática da pasta.',
      content: `using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;
using SheetFlow.Models;

namespace SheetFlow.Services
{
    public class RevitBatchExportHandler : IExternalEventHandler
    {
        private readonly UIApplication _uiApp;
        private readonly Queue<ExportQueueJob> _pendingJobs = new();
        private ExportProfile _profile = new();
        private bool _isPaused;
        private bool _isCancelled;

        public event Action<ExportQueueJob>? JobUpdated;
        public event Action<int, int>? BatchCompleted;

        public RevitBatchExportHandler(UIApplication uiApp)
        {
            _uiApp = uiApp;
        }

        public void EnqueueBatch(IEnumerable<ExportQueueJob> jobs, ExportProfile profile)
        {
            _pendingJobs.Clear();
            foreach (ExportQueueJob job in jobs)
            {
                _pendingJobs.Enqueue(job);
            }
            _profile = profile;
            _isPaused = false;
            _isCancelled = false;
        }

        public void Pause() => _isPaused = true;
        public void Resume() => _isPaused = false;
        public void Cancel() => _isCancelled = true;

        public void Execute(UIApplication app)
        {
            Document? doc = app.ActiveUIDocument?.Document;
            if (doc == null) return;

            int completed = 0;
            int failed = 0;
            var executedJobs = new List<ExportQueueJob>();

            if (_profile.ExportPdf && _profile.Pdf.CombineIntoSingleFile)
            {
                var pdfJobs = _pendingJobs.Where(j => j.Format == ExportTargetFormat.PDF).ToList();
                if (pdfJobs.Count > 0)
                {
                    ExportCombinedPdf(doc, pdfJobs, ref completed, ref failed);
                    executedJobs.AddRange(pdfJobs);
                }
            }

            while (_pendingJobs.Count > 0)
            {
                if (_isCancelled) break;
                if (_isPaused)
                {
                    System.Threading.Thread.Sleep(200);
                    continue;
                }

                ExportQueueJob job = _pendingJobs.Dequeue();
                if (job.Format == ExportTargetFormat.PDF && _profile.Pdf.CombineIntoSingleFile)
                {
                    continue;
                }

                var sw = Stopwatch.StartNew();
                job.Status = QueueJobStatus.Exporting;
                job.Progress = 25;
                JobUpdated?.Invoke(job);

                try
                {
                    Directory.CreateDirectory(job.TargetFolder);
                    var viewIds = new List<ElementId> { new ElementId(job.ElementIdValue) };

                    if (job.Format == ExportTargetFormat.PDF)
                    {
                        PDFExportOptions pdfOpts = BuildPdfOptions(job.OutputFileName, _profile.Pdf);
                        bool ok = doc.Export(job.TargetFolder, viewIds, pdfOpts);
                        if (!ok) throw new InvalidOperationException("Falha retornada pelo motor nativo PDFExportOptions.");
                    }
                    else
                    {
                        DWGExportOptions dwgOpts = BuildDwgOptions(doc, _profile.Dwg);
                        bool ok = doc.Export(job.TargetFolder, job.OutputFileName, viewIds, dwgOpts);
                        if (!ok) throw new InvalidOperationException("Falha retornada pelo motor DWGExportOptions.");
                    }

                    sw.Stop();
                    job.ElapsedMs = sw.ElapsedMilliseconds;
                    job.Progress = 100;
                    job.Status = QueueJobStatus.Completed;
                    completed++;
                }
                catch (Exception ex)
                {
                    sw.Stop();
                    job.ElapsedMs = sw.ElapsedMilliseconds;
                    job.Progress = 0;
                    job.Status = QueueJobStatus.Error;
                    job.ErrorMessage = ex.Message;
                    failed++;
                }

                executedJobs.Add(job);
                JobUpdated?.Invoke(job);
            }

            if (_profile.SaveCsvReport && executedJobs.Count > 0)
            {
                WriteCsvReport(_profile.OutputFolder, executedJobs);
            }

            if (_profile.OpenFolderOnFinish && completed > 0 && Directory.Exists(_profile.OutputFolder))
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = "explorer.exe",
                    Arguments = $"\\"{_profile.OutputFolder}\\"",
                    UseShellExecute = true
                });
            }

            BatchCompleted?.Invoke(completed, failed);
        }

        private void ExportCombinedPdf(Document doc, List<ExportQueueJob> pdfJobs, ref int completed, ref int failed)
        {
            var sw = Stopwatch.StartNew();
            string targetFolder = pdfJobs[0].TargetFolder;
            Directory.CreateDirectory(targetFolder);

            var viewIds = pdfJobs.Select(j => new ElementId(j.ElementIdValue)).ToList();
            PDFExportOptions opts = BuildPdfOptions(_profile.Pdf.CombinedFileName, _profile.Pdf);
            opts.Combine = true;

            try
            {
                bool ok = doc.Export(targetFolder, viewIds, opts);
                sw.Stop();
                foreach (var job in pdfJobs)
                {
                    job.Status = ok ? QueueJobStatus.Completed : QueueJobStatus.Error;
                    job.Progress = ok ? 100 : 0;
                    job.ElapsedMs = sw.ElapsedMilliseconds;
                    JobUpdated?.Invoke(job);
                }
                if (ok) completed += pdfJobs.Count;
                else failed += pdfJobs.Count;
            }
            catch (Exception ex)
            {
                sw.Stop();
                foreach (var job in pdfJobs)
                {
                    job.Status = QueueJobStatus.Error;
                    job.ErrorMessage = ex.Message;
                    JobUpdated?.Invoke(job);
                }
                failed += pdfJobs.Count;
            }
        }

        private static PDFExportOptions BuildPdfOptions(string fileName, PdfSettingsConfig cfg)
        {
            string cleanName = fileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase)
                ? fileName[..^4]
                : fileName;

            var opts = new PDFExportOptions
            {
                FileName = cleanName,
                // Na Revit API, FileName só é respeitado quando Combine = true.
                // Ao exportar 1 folha/vista por vez, Combine = true gera o PDF separado com o nome configurado.
                Combine = true,
                AlwaysUseRaster = !cfg.VectorProcessing,
                ZoomType = cfg.FitToPage ? ZoomType.FitToPage : ZoomType.Zoom,
                ZoomPercentage = cfg.ZoomPercent,
                ViewLinksInBlue = cfg.ViewLinksInBlue,
                HideReferencePlane = cfg.HideRefWorkPlanes,
                HideUnreferencedViewTags = cfg.HideUnreferencedViewTags,
                HideScopeBoxes = cfg.HideScopeBoxes,
                HideCropBoundaries = cfg.HideCropBoundaries,
                ReplaceHalftoneWithThinLines = cfg.ReplaceHalftoneWithThinLines,
                MaskCoincidentLines = cfg.MaskCoincidentLines,
                ColorDepth = cfg.ColorDepth switch
                {
                    "BlackLines" => ColorDepthType.BlackLine,
                    "Grayscale" => ColorDepthType.GrayScale,
                    _ => ColorDepthType.Color
                },
                RasterQuality = cfg.RasterQuality switch
                {
                    "Low" => RasterQualityType.Low,
                    "Medium" => RasterQualityType.Medium,
                    "Presentation" => RasterQualityType.Presentation,
                    _ => RasterQualityType.High
                }
            };
            return opts;
        }

        private static DWGExportOptions BuildDwgOptions(Document doc, DwgSettingsConfig cfg)
        {
            IList<string> setupNames = BaseExportOptions.GetPredefinedSetupNames(doc);
            DWGExportOptions opts = setupNames.Contains(cfg.PresetName)
                ? DWGExportOptions.GetPredefinedOptions(doc, cfg.PresetName) ?? new DWGExportOptions()
                : new DWGExportOptions();
            opts.SharedCoords = cfg.SharedCoordinates;
            opts.MergedViews = cfg.MergedViews;
            opts.HideScopeBox = cfg.HideScopeBoxes;
            opts.HideReferencePlane = cfg.HideRefWorkPlanes;
            opts.FileVersion = cfg.AcadVersion switch
            {
                "AutoCAD 2013" => ACADVersion.R2013,
                "AutoCAD 2010" => ACADVersion.R2010,
                "AutoCAD 2007" => ACADVersion.R2007,
                _ => ACADVersion.R2018
            };
            return opts;
        }

        private static void WriteCsvReport(string outputFolder, List<ExportQueueJob> jobs)
        {
            Directory.CreateDirectory(outputFolder);
            string reportPath = Path.Combine(outputFolder, $"SheetFlow_Relatorio_{DateTime.Now:yyyyMMdd_HHmmss}.csv");
            var sb = new StringBuilder();
            sb.AppendLine("Numero;Nome;Formato;Arquivo;Pasta;Status;TempoMs;Erro");

            foreach (var job in jobs)
            {
                sb.AppendLine($"{job.Number};\\"{job.Name}\\";{job.Format};{job.OutputFileName};\\"{job.TargetFolder}\\";{job.Status};{job.ElapsedMs};\\"{job.ErrorMessage}\\"");
            }

            File.WriteAllText(reportPath, sb.ToString(), Encoding.UTF8);
        }

        public string GetName() => "SheetFlow Revit 2025 Batch PDF/DWG Exporter";
    }
}`,
    },
    {
      path: 'ViewModels/ExporterViewModel.cs',
      language: 'csharp',
      summary: 'ViewModel MVVM completo com filtros de Folhas/Vistas, perfis de nomeação, configurador de tokens, fila e atualização em tempo real.',
      content: `using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.IO;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Text.Json;
using System.Windows;
using System.Windows.Threading;
using Autodesk.Revit.UI;
using SheetFlow.Models;
using SheetFlow.Services;

namespace SheetFlow.ViewModels
{
    public class ExporterViewModel : INotifyPropertyChanged
    {
        private readonly RevitBatchExportHandler _exportHandler;
        private readonly ExternalEvent _externalEvent;
        private readonly Dispatcher _uiDispatcher;
        private readonly string _profilesPath;
        private readonly string _namingProfilesPath;
        private readonly List<SheetViewItem> _allItems;
        private readonly Dictionary<string, string> _projectInfoParams;
        private readonly List<ProjectParameterInfo> _allParameters;

        public ObservableCollection<SheetViewItem> FilteredItems { get; } = new();
        public ObservableCollection<ExportQueueJob> QueueJobs { get; } = new();
        public ObservableCollection<ExportQueueJob> FilteredQueueJobs { get; } = new();
        public ObservableCollection<string> ViewSheetSets { get; } = new();
        public ObservableCollection<string> DwgSetups { get; } = new();
        public ObservableCollection<NamingProfile> NamingProfiles { get; } = new();
        public ObservableCollection<NamingToken> ActiveTokens { get; } = new();
        public ObservableCollection<ProjectParameterInfo> FilteredParameters { get; } = new();

        public ExportProfile ActiveProfile { get; set; } = new();

        private NamingProfile? _selectedNamingProfile;
        public NamingProfile? SelectedNamingProfile
        {
            get => _selectedNamingProfile;
            set
            {
                if (value == null || _selectedNamingProfile == value) return;
                _selectedNamingProfile = value;
                ActiveProfile.Naming = value.Naming.Clone();
                ActiveProfile.Name = value.Name;
                SyncActiveTokensFromConfig();
                RefreshPreviews();
                OnPropertyChanged();
                OnPropertyChanged(nameof(ActiveSequenceText));
            }
        }

        private string _kindFilter = "sheet";
        public string KindFilter
        {
            get => _kindFilter;
            set { _kindFilter = value; OnPropertyChanged(); ApplyItemFilter(); }
        }

        private string _selectedViewSheetSet = "Todos os Itens";
        public string SelectedViewSheetSet
        {
            get => _selectedViewSheetSet;
            set { _selectedViewSheetSet = value; OnPropertyChanged(); ApplyItemFilter(); }
        }

        private string _searchQuery = string.Empty;
        public string SearchQuery
        {
            get => _searchQuery;
            set { _searchQuery = value; OnPropertyChanged(); ApplyItemFilter(); }
        }

        private string _parameterScopeFilter = "ALL";
        public string ParameterScopeFilter
        {
            get => _parameterScopeFilter;
            set { _parameterScopeFilter = value; OnPropertyChanged(); ApplyParameterFilter(); }
        }

        private string _parameterSearchQuery = string.Empty;
        public string ParameterSearchQuery
        {
            get => _parameterSearchQuery;
            set { _parameterSearchQuery = value; OnPropertyChanged(); ApplyParameterFilter(); }
        }

        public string ParameterCountText => $"{FilteredParameters.Count} de {_allParameters.Count} parâmetros";

        private string _queueFormatFilter = "ALL";
        public string QueueFormatFilter
        {
            get => _queueFormatFilter;
            set { _queueFormatFilter = value; OnPropertyChanged(); ApplyQueueFilter(); }
        }

        private int _overallProgress;
        public int OverallProgress
        {
            get => _overallProgress;
            set
            {
                _overallProgress = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(ProgressPercentText));
                OnPropertyChanged(nameof(QueueButtonLabel));
            }
        }

        public string ProgressPercentText => $"Concluído {OverallProgress}%";

        private string _statusMessage = "Pronto para seleção de folhas e vistas.";
        public string StatusMessage
        {
            get => _statusMessage;
            set { _statusMessage = value; OnPropertyChanged(); }
        }

        private bool _isExportRunning;
        public bool IsExportRunning
        {
            get => _isExportRunning;
            set
            {
                _isExportRunning = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(QueueButtonLabel));
            }
        }

        private bool _isExportPaused;
        public bool IsExportPaused
        {
            get => _isExportPaused;
            set { _isExportPaused = value; OnPropertyChanged(); OnPropertyChanged(nameof(PauseButtonText)); }
        }

        public string PauseButtonText => IsExportPaused ? "Retomar" : "Pausar";

        public int SelectedCount => _allItems.Count(i => i.IsSelected);

        public bool AreAllVisibleSelected => FilteredItems.Count > 0 && FilteredItems.All(i => i.IsSelected);

        public bool CanExport => SelectedCount > 0 && (ActiveProfile.ExportPdf || ActiveProfile.ExportDwg);

        public string QueueButtonLabel => IsExportRunning
            ? $"PAINEL DE FILAS ({OverallProgress}%)"
            : (QueueJobs.Count > 0 ? $"PAINEL DE FILAS ({QueueJobs.Count})" : "PAINEL DE FILAS");

        public string RevitDetectedThemeLabel => UIThemeManager.CurrentTheme == UITheme.Dark
            ? "Revit: Escuro (UITheme.Dark)"
            : "Revit: Claro (UITheme.Light)";

        public string ActiveSequenceText => NamingEngine.FormatTokenSequence(ActiveProfile.Naming);

        public string SelectedSummaryText
        {
            get
            {
                int sheets = _allItems.Count(i => i.Kind == ExportItemKind.Sheet && i.IsSelected);
                int views = _allItems.Count(i => i.Kind == ExportItemKind.View && i.IsSelected);
                return $"{sheets} folha(s) · {views} vista(s) selecionadas (Total: {sheets + views})";
            }
        }

        public string QueueSummaryText
        {
            get
            {
                int done = QueueJobs.Count(j => j.Status == QueueJobStatus.Completed);
                int failed = QueueJobs.Count(j => j.Status == QueueJobStatus.Error);
                return $"{done}/{QueueJobs.Count} arquivos{(failed > 0 ? $" · {failed} falhas" : string.Empty)}";
            }
        }

        public string SamplePreviewText
        {
            get
            {
                var sample = FilteredItems.FirstOrDefault() ?? _allItems.FirstOrDefault();
                if (sample == null) return "—";
                return NamingEngine.ResolveFileName(sample, ActiveProfile.Naming, ActiveProfile.ProjectCode, ExportTargetFormat.PDF, _projectInfoParams);
            }
        }

        public ExporterViewModel(
            string docTitle,
            string projectNumber,
            List<SheetViewItem> items,
            List<string> viewSheetSets,
            List<string> dwgSetups,
            Dictionary<string, string> projectInfoParams,
            List<ProjectParameterInfo> discoveredParameters,
            RevitBatchExportHandler exportHandler,
            ExternalEvent externalEvent)
        {
            _allItems = items;
            _projectInfoParams = projectInfoParams;
            _allParameters = discoveredParameters;
            _exportHandler = exportHandler;
            _externalEvent = externalEvent;
            _uiDispatcher = Dispatcher.CurrentDispatcher;

            string appData = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "SheetFlow");
            Directory.CreateDirectory(appData);
            _profilesPath = Path.Combine(appData, "default-profile.json");
            _namingProfilesPath = Path.Combine(appData, "naming-profiles.json");

            ActiveProfile.ProjectCode = projectNumber;
            LoadDefaultProfileIfExists();
            LoadNamingProfiles();

            foreach (var set in viewSheetSets) ViewSheetSets.Add(set);
            if (dwgSetups.Count == 0) DwgSetups.Add("ISO 13567");
            else foreach (var s in dwgSetups) DwgSetups.Add(s);

            if (!DwgSetups.Contains(ActiveProfile.Dwg.PresetName) && DwgSetups.Count > 0)
            {
                ActiveProfile.Dwg.PresetName = DwgSetups[0];
            }

            SyncActiveTokensFromConfig();
            ApplyParameterFilter();
            RefreshPreviews();
            ApplyItemFilter();

            _exportHandler.JobUpdated += OnJobUpdated;
            _exportHandler.BatchCompleted += OnBatchCompleted;
        }

        public void ApplyParameterFilter()
        {
            FilteredParameters.Clear();
            string q = ParameterSearchQuery.Trim().ToLowerInvariant();

            foreach (var param in _allParameters)
            {
                if (ParameterScopeFilter != "ALL" &&
                    !string.Equals(param.Scope, ParameterScopeFilter, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }
                if (!string.IsNullOrEmpty(q))
                {
                    string hay = $"{param.Name} {param.Scope} {param.SampleValue}".ToLowerInvariant();
                    if (!hay.Contains(q)) continue;
                }
                FilteredParameters.Add(param);
            }
            OnPropertyChanged(nameof(ParameterCountText));
        }

        public void ApplyItemFilter()
        {
            FilteredItems.Clear();
            string q = SearchQuery.Trim().ToLowerInvariant();

            foreach (var item in _allItems)
            {
                if (KindFilter == "sheet" && item.Kind != ExportItemKind.Sheet) continue;
                if (KindFilter == "view" && item.Kind != ExportItemKind.View) continue;
                if (SelectedViewSheetSet != "Todos os Itens" && !item.ViewSheetSets.Contains(SelectedViewSheetSet)) continue;
                if (!string.IsNullOrEmpty(q))
                {
                    string hay = $"{item.Number} {item.Name} {item.Discipline} {item.PaperSize}".ToLowerInvariant();
                    if (!hay.Contains(q)) continue;
                }
                FilteredItems.Add(item);
            }
            OnPropertyChanged(nameof(AreAllVisibleSelected));
            OnPropertyChanged(nameof(SamplePreviewText));
        }

        public void ToggleSelectAllVisible()
        {
            bool target = !AreAllVisibleSelected;
            foreach (var item in FilteredItems) item.IsSelected = target;
            NotifySelectionChanged();
        }

        public void SelectAllVisible()
        {
            foreach (var item in FilteredItems) item.IsSelected = true;
            NotifySelectionChanged();
        }

        public void InvertVisible()
        {
            foreach (var item in FilteredItems) item.IsSelected = !item.IsSelected;
            NotifySelectionChanged();
        }

        public void ClearSelection()
        {
            foreach (var item in _allItems) item.IsSelected = false;
            NotifySelectionChanged();
        }

        public void NotifySelectionChanged()
        {
            OnPropertyChanged(nameof(SelectedCount));
            OnPropertyChanged(nameof(AreAllVisibleSelected));
            OnPropertyChanged(nameof(SelectedSummaryText));
            OnPropertyChanged(nameof(CanExport));
        }

        public void NotifyCanExportChanged()
        {
            OnPropertyChanged(nameof(CanExport));
        }

        public void RefreshPreviews()
        {
            foreach (var item in _allItems)
            {
                item.PreviewFileName = NamingEngine.ResolveFileName(item, ActiveProfile.Naming, ActiveProfile.ProjectCode, ExportTargetFormat.PDF, _projectInfoParams);
            }
            OnPropertyChanged(nameof(ActiveSequenceText));
            OnPropertyChanged(nameof(SamplePreviewText));
        }

        public void AddProjectParameterToken(ProjectParameterInfo param)
        {
            AddNamingToken("param", param.Name, customText: "", parameterName: param.Name, scope: param.Scope);
        }

        public void AddNamingToken(string type, string label, string customText = "", string parameterName = "", string scope = "")
        {
            ActiveProfile.Naming.Tokens.Add(new NamingToken
            {
                Type = type,
                Label = label,
                ParameterName = parameterName,
                Scope = scope,
                CustomText = customText
            });
            SyncActiveTokensFromConfig();
            RefreshPreviews();
        }

        public void RemoveNamingToken(NamingToken token)
        {
            ActiveProfile.Naming.Tokens.Remove(token);
            SyncActiveTokensFromConfig();
            RefreshPreviews();
        }

        public void MoveNamingToken(NamingToken token, int direction)
        {
            int idx = ActiveProfile.Naming.Tokens.IndexOf(token);
            int target = idx + direction;
            if (idx < 0 || target < 0 || target >= ActiveProfile.Naming.Tokens.Count) return;
            ActiveProfile.Naming.Tokens.RemoveAt(idx);
            ActiveProfile.Naming.Tokens.Insert(target, token);
            SyncActiveTokensFromConfig();
            RefreshPreviews();
        }

        public bool HasActiveTokens => ActiveProfile.Naming.Tokens.Count > 0;

        public void ClearNamingTokens()
        {
            ActiveProfile.Naming.Tokens.Clear();
            SyncActiveTokensFromConfig();
            RefreshPreviews();
        }

        private void SyncActiveTokensFromConfig()
        {
            ActiveTokens.Clear();
            foreach (var t in ActiveProfile.Naming.Tokens) ActiveTokens.Add(t);
            OnPropertyChanged(nameof(HasActiveTokens));
        }

        public void SaveActiveNamingProfile()
        {
            if (SelectedNamingProfile == null) return;
            SelectedNamingProfile.Naming = ActiveProfile.Naming.Clone();
            SaveNamingProfilesToDisk();
            SaveDefaultProfile();
            StatusMessage = $"Perfil de nome \\"{SelectedNamingProfile.Name}\\" salvo ({ActiveProfile.Naming.Tokens.Count} parâmetros).";
        }

        public void CreateNamingProfile(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return;
            var created = new NamingProfile
            {
                Name = name.Trim(),
                Naming = ActiveProfile.Naming.Clone()
            };
            NamingProfiles.Add(created);
            SelectedNamingProfile = created;
            SaveNamingProfilesToDisk();
            SaveDefaultProfile();
            StatusMessage = $"Novo perfil \\"{created.Name}\\" criado e salvo.";
        }

        public void DeleteActiveNamingProfile()
        {
            if (NamingProfiles.Count <= 1 || SelectedNamingProfile == null)
            {
                StatusMessage = "Mantenha pelo menos 1 perfil de nomeação salvo.";
                return;
            }
            string removedName = SelectedNamingProfile.Name;
            NamingProfiles.Remove(SelectedNamingProfile);
            SelectedNamingProfile = NamingProfiles[0];
            SaveNamingProfilesToDisk();
            StatusMessage = $"Perfil \\"{removedName}\\" removido.";
        }

        public void BuildQueueFromSelection()
        {
            QueueJobs.Clear();
            var selected = _allItems.Where(i => i.IsSelected).ToList();

            foreach (var item in selected)
            {
                if (ActiveProfile.ExportPdf) QueueJobs.Add(CreateJob(item, ExportTargetFormat.PDF));
                if (ActiveProfile.ExportDwg) QueueJobs.Add(CreateJob(item, ExportTargetFormat.DWG));
            }

            OverallProgress = 0;
            ApplyQueueFilter();
            OnPropertyChanged(nameof(QueueSummaryText));
            OnPropertyChanged(nameof(QueueButtonLabel));
            StatusMessage = $"{QueueJobs.Count} tarefa(s) pronta(s) na fila de exportação.";
        }

        public void ApplyQueueFilter()
        {
            FilteredQueueJobs.Clear();
            foreach (var job in QueueJobs)
            {
                if (QueueFormatFilter == "PDF" && job.Format != ExportTargetFormat.PDF) continue;
                if (QueueFormatFilter == "DWG" && job.Format != ExportTargetFormat.DWG) continue;
                FilteredQueueJobs.Add(job);
            }
        }

        private ExportQueueJob CreateJob(SheetViewItem item, ExportTargetFormat format)
        {
            string fileName = NamingEngine.ResolveFileName(item, ActiveProfile.Naming, ActiveProfile.ProjectCode, format, _projectInfoParams);
            string targetFolder = ActiveProfile.SplitByFormat
                ? Path.Combine(ActiveProfile.OutputFolder, format.ToString())
                : ActiveProfile.OutputFolder;

            return new ExportQueueJob
            {
                ElementIdValue = item.ElementIdValue,
                ItemKindLabel = item.KindDisplay,
                Number = item.Number,
                Name = item.Name,
                Format = format,
                PaperSize = item.PaperSize,
                Orientation = format == ExportTargetFormat.DWG ? "-" : item.Orientation,
                OutputFileName = fileName,
                TargetFolder = targetFolder
            };
        }

        public void QuickExport()
        {
            var lastSaved = NamingProfiles.LastOrDefault();
            if (lastSaved != null) SelectedNamingProfile = lastSaved;
            BuildQueueFromSelection();
            if (QueueJobs.Count == 0)
            {
                StatusMessage = "Selecione ao menos 1 folha ou vista para usar a Exportação Rápida.";
                return;
            }
            StartBatchExport();
        }

        public void StartBatchExport()
        {
            if (QueueJobs.Count == 0) BuildQueueFromSelection();
            if (QueueJobs.Count == 0)
            {
                StatusMessage = "Nenhuma folha ou vista selecionada para exportar.";
                return;
            }

            SaveDefaultProfile();
            IsExportRunning = true;
            _exportHandler.EnqueueBatch(QueueJobs, ActiveProfile);
            _externalEvent.Raise();
            StatusMessage = $"Exportando em Background (Revit): {QueueJobs.Count} item(ns)...";
        }

        public void TogglePauseExport()
        {
            if (IsExportPaused)
            {
                IsExportPaused = false;
                _exportHandler.Resume();
                StatusMessage = "Exportação retomada.";
            }
            else
            {
                IsExportPaused = true;
                _exportHandler.Pause();
                StatusMessage = "Exportação pausada.";
            }
        }

        public void CancelExport()
        {
            _exportHandler.Cancel();
            IsExportPaused = false;
            IsExportRunning = false;
            StatusMessage = "Exportação cancelada pelo usuário.";
        }

        private void OnJobUpdated(ExportQueueJob updatedJob)
        {
            _uiDispatcher.BeginInvoke(() =>
            {
                int completed = QueueJobs.Count(j => j.Status == QueueJobStatus.Completed || j.Status == QueueJobStatus.Error);
                OverallProgress = QueueJobs.Count > 0 ? (int)Math.Round((double)completed / QueueJobs.Count * 100) : 0;
                OnPropertyChanged(nameof(QueueSummaryText));
            });
        }

        private void OnBatchCompleted(int completed, int failed)
        {
            _uiDispatcher.BeginInvoke(() =>
            {
                OverallProgress = 100;
                IsExportPaused = false;
                IsExportRunning = false;
                OnPropertyChanged(nameof(QueueSummaryText));
                OnPropertyChanged(nameof(QueueButtonLabel));
                StatusMessage = $"Exportação concluída: {completed} arquivo(s) gerados, {failed} falha(s).";
            });
        }

        private void LoadNamingProfiles()
        {
            NamingProfiles.Clear();
            if (File.Exists(_namingProfilesPath))
            {
                try
                {
                    var loaded = JsonSerializer.Deserialize<List<NamingProfile>>(File.ReadAllText(_namingProfilesPath));
                    if (loaded != null)
                    {
                        foreach (var p in loaded) NamingProfiles.Add(p);
                    }
                }
                catch { }
            }

            if (NamingProfiles.Count == 0)
            {
                NamingProfiles.Add(new NamingProfile
                {
                    Name = "RD RV 2",
                    Naming = ActiveProfile.Naming.Clone()
                });
                NamingProfiles.Add(new NamingProfile
                {
                    Name = "Prefeitura (Número + Nome)",
                    Naming = new NamingConfig
                    {
                        Separator = " - ",
                        CaseMode = "upper",
                        Tokens = new List<NamingToken>
                        {
                            new NamingToken { Type = "number", Label = "Número" },
                            new NamingToken { Type = "name", Label = "Nome" }
                        }
                    }
                });
            }

            _selectedNamingProfile = NamingProfiles[0];
            ActiveProfile.Naming = _selectedNamingProfile.Naming.Clone();
        }

        private void SaveNamingProfilesToDisk()
        {
            string json = JsonSerializer.Serialize(NamingProfiles, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(_namingProfilesPath, json);
        }

        private void LoadDefaultProfileIfExists()
        {
            if (File.Exists(_profilesPath))
            {
                try
                {
                    string json = File.ReadAllText(_profilesPath);
                    var loaded = JsonSerializer.Deserialize<ExportProfile>(json);
                    if (loaded != null) ActiveProfile = loaded;
                }
                catch { }
            }
        }

        public void SaveDefaultProfile()
        {
            string json = JsonSerializer.Serialize(ActiveProfile, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(_profilesPath, json);
        }

        public event PropertyChangedEventHandler? PropertyChanged;
        protected void OnPropertyChanged([CallerMemberName] string? name = null)
            => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
    }
}`,
    },
    {
      path: 'Views/MainWindow.xaml',
      language: 'xml',
      summary: 'Interface WPF editorial arquitetônica (Variation 2) fiel ao preview Web, usando fontes Syne, Roboto Mono e Plus Jakarta Sans, controles customizados 0px, barra lateral retrátil e cabeçalho de etapa.',
      content: `<Window x:Class="SheetFlow.Views.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="SheetFlow — Exportador em Lote PDF &amp; DWG"
        Height="880" Width="1340" MinHeight="740" MinWidth="1040"
        WindowStartupLocation="CenterScreen"
        WindowStyle="SingleBorderWindow"
        ResizeMode="CanResize"
        BorderThickness="0"
        UseLayoutRounding="True"
        SnapsToDevicePixels="True"
        RenderOptions.BitmapScalingMode="HighQuality"
        TextOptions.TextFormattingMode="Display"
        TextOptions.TextRenderingMode="ClearType"
        FontFamily="pack://application:,,,/SheetFlow;component/Assets/Fonts/#Plus Jakarta Sans, Plus Jakarta Sans, Segoe UI" FontSize="13"
        Background="{DynamicResource AppBgBrush}"
        Foreground="{DynamicResource TextPrimaryBrush}">
    <WindowChrome.WindowChrome>
        <WindowChrome CaptionHeight="68"
                      ResizeBorderThickness="6"
                      CornerRadius="0"
                      GlassFrameThickness="0"
                      UseAeroCaptionButtons="False"/>
    </WindowChrome.WindowChrome>
    <Window.Resources>
        <!-- Fontes Embutidas no Assembly (preserva Syne, Roboto Mono e Plus Jakarta Sans em qualquer máquina) -->
        <FontFamily x:Key="DisplayFont">pack://application:,,,/SheetFlow;component/Assets/Fonts/#Syne, Syne, Segoe UI</FontFamily>
        <FontFamily x:Key="MonoFont">pack://application:,,,/SheetFlow;component/Assets/Fonts/#Roboto Mono, Roboto Mono, Consolas, Segoe UI Symbol</FontFamily>
        <FontFamily x:Key="SansFont">pack://application:,,,/SheetFlow;component/Assets/Fonts/#Plus Jakarta Sans, Plus Jakarta Sans, Segoe UI</FontFamily>

        <!-- Paleta Dinâmica Variation 2 (atualizada via ApplyInterfaceTheme) -->
        <SolidColorBrush x:Key="AppBgBrush" Color="#F2EFEB"/>
        <SolidColorBrush x:Key="SurfaceBrush" Color="#FAF8F5"/>
        <SolidColorBrush x:Key="SurfaceAltBrush" Color="#FFFFFF"/>
        <SolidColorBrush x:Key="BorderBrush" Color="#1A1A1A"/>
        <SolidColorBrush x:Key="BorderLightBrush" Color="#DCD7D0"/>
        <SolidColorBrush x:Key="TextPrimaryBrush" Color="#1A1A1A"/>
        <SolidColorBrush x:Key="TextSecondaryBrush" Color="#5C5852"/>
        <SolidColorBrush x:Key="InputBgBrush" Color="#FFFFFF"/>
        <SolidColorBrush x:Key="HoverBgBrush" Color="#E7E2DC"/>
        <SolidColorBrush x:Key="SelectedBgBrush" Color="#FCE4DA"/>
        <SolidColorBrush x:Key="AccentBrush" Color="#FF4D00"/>

        <!-- Botão Primário Vermelhão -->
        <Style x:Key="PrimaryButton" TargetType="Button">
            <Setter Property="Background" Value="#FF4D00"/>
            <Setter Property="Foreground" Value="#FFFFFF"/>
            <Setter Property="BorderBrush" Value="#FF4D00"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="16,8"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="UseLayoutRounding" Value="True"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="0" Padding="{TemplateBinding Padding}" SnapsToDevicePixels="True" UseLayoutRounding="True">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#E04400"/>
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#E04400"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.4"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Botão Secundário Editorial Plano (0px) -->
        <Style x:Key="SecondaryButton" TargetType="Button">
            <Setter Property="Background" Value="{DynamicResource SurfaceAltBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="12,7"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="UseLayoutRounding" Value="True"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="0" Padding="{TemplateBinding Padding}" SnapsToDevicePixels="True" UseLayoutRounding="True">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="{DynamicResource BorderBrush}"/>
                                <Setter Property="Foreground" Value="{DynamicResource AppBgBrush}"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.4"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Botão Segmentado (0px) -->
        <Style x:Key="SegmentButton" TargetType="Button">
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/>
            <Setter Property="BorderThickness" Value="0"/>
            <Setter Property="Padding" Value="13,7"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="UseLayoutRounding" Value="True"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" CornerRadius="0" Padding="{TemplateBinding Padding}" SnapsToDevicePixels="True" UseLayoutRounding="True">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.88"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Botão Link Monoespaçado (Ações rápidas) -->
        <Style x:Key="LinkMonoButton" TargetType="Button">
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="BorderThickness" Value="0"/>
            <Setter Property="Padding" Value="2,2"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter Property="Foreground" Value="#FF4D00"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Botão Ícone Fantasma (sem caixa/borda, usado para fechar painéis) -->
        <Style x:Key="IconGhostButton" TargetType="Button">
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/>
            <Setter Property="BorderThickness" Value="0"/>
            <Setter Property="Padding" Value="6"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border Background="Transparent" Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter Property="Foreground" Value="#FF4D00"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- TextBox Reto Editorial (com suporte a placeholder via Tag) -->
        <Style TargetType="TextBox">
            <Setter Property="Background" Value="{DynamicResource SurfaceAltBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="CaretBrush" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="10,5"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="TextBox">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="0" SnapsToDevicePixels="True" UseLayoutRounding="True">
                            <Grid>
                                <TextBlock x:Name="PlaceholderText"
                                           Text="{TemplateBinding Tag}"
                                           Foreground="{DynamicResource TextSecondaryBrush}"
                                           FontFamily="{TemplateBinding FontFamily}"
                                           FontSize="{TemplateBinding FontSize}"
                                           Margin="12,0,10,0"
                                           VerticalAlignment="{TemplateBinding VerticalContentAlignment}"
                                           TextTrimming="CharacterEllipsis"
                                           IsHitTestVisible="False"
                                           Visibility="Collapsed"/>
                                <ScrollViewer x:Name="PART_ContentHost" Margin="0" VerticalAlignment="{TemplateBinding VerticalContentAlignment}"/>
                            </Grid>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="Text" Value="">
                                <Setter TargetName="PlaceholderText" Property="Visibility" Value="Visible"/>
                            </Trigger>
                            <Trigger Property="IsFocused" Value="True">
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#FF4D00"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.45"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Barra de Busca Editorial (réplica fiel da versão Web: lupa + Plus Jakarta Sans) -->
        <Style x:Key="SearchTextBoxStyle" TargetType="TextBox">
            <Setter Property="Background" Value="{DynamicResource SurfaceAltBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="CaretBrush" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="FontFamily" Value="{StaticResource SansFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="Padding" Value="0,5,10,5"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="TextBox">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="0" SnapsToDevicePixels="True" UseLayoutRounding="True">
                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="34"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <Viewbox Grid.Column="0" Width="14" Height="14" Stretch="Uniform" Margin="2,0,0,0" HorizontalAlignment="Center" VerticalAlignment="Center" IsHitTestVisible="False">
                                    <Canvas Width="24" Height="24">
                                        <Ellipse Canvas.Left="3" Canvas.Top="3" Width="16" Height="16" Stroke="{DynamicResource TextSecondaryBrush}" StrokeThickness="2"/>
                                        <Path Stroke="{DynamicResource TextSecondaryBrush}" StrokeThickness="2" StrokeStartLineCap="Round" StrokeEndLineCap="Round" Data="M 21,21 L 16.65,16.65"/>
                                    </Canvas>
                                </Viewbox>
                                <Grid Grid.Column="1">
                                    <TextBlock x:Name="PlaceholderText"
                                               Text="{TemplateBinding Tag}"
                                               Foreground="{DynamicResource TextSecondaryBrush}"
                                               FontFamily="{TemplateBinding FontFamily}"
                                               FontSize="{TemplateBinding FontSize}"
                                               Margin="2,0,10,0"
                                               VerticalAlignment="Center"
                                               TextTrimming="CharacterEllipsis"
                                               IsHitTestVisible="False"
                                               Visibility="Collapsed"/>
                                    <ScrollViewer x:Name="PART_ContentHost" Margin="0" VerticalAlignment="{TemplateBinding VerticalContentAlignment}"/>
                                </Grid>
                            </Grid>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="Text" Value="">
                                <Setter TargetName="PlaceholderText" Property="Visibility" Value="Visible"/>
                            </Trigger>
                            <Trigger Property="IsFocused" Value="True">
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#FF4D00"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.45"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- ComboBox Reto Editorial -->
        <Style TargetType="ComboBoxItem">
            <Setter Property="Background" Value="{DynamicResource SurfaceAltBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="Padding" Value="10,7"/>
            <Setter Property="BorderThickness" Value="0"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Style.Triggers>
                <Trigger Property="IsHighlighted" Value="True">
                    <Setter Property="Background" Value="{DynamicResource HoverBgBrush}"/>
                </Trigger>
                <Trigger Property="IsSelected" Value="True">
                    <Setter Property="Background" Value="{DynamicResource SelectedBgBrush}"/>
                </Trigger>
            </Style.Triggers>
        </Style>
        <Style TargetType="ComboBox">
            <Setter Property="Background" Value="{DynamicResource SurfaceAltBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="Padding" Value="10,4"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ComboBox">
                        <Grid>
                            <ToggleButton x:Name="ToggleButton"
                                          Focusable="False"
                                          IsChecked="{Binding IsDropDownOpen, Mode=TwoWay, RelativeSource={RelativeSource TemplatedParent}}"
                                          ClickMode="Press"
                                          Background="{TemplateBinding Background}"
                                          BorderBrush="{TemplateBinding BorderBrush}"
                                          BorderThickness="{TemplateBinding BorderThickness}">
                                <ToggleButton.Template>
                                    <ControlTemplate TargetType="ToggleButton">
                                        <Border Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="0" SnapsToDevicePixels="True" UseLayoutRounding="True">
                                            <Grid>
                                                <Grid.ColumnDefinitions>
                                                    <ColumnDefinition Width="*"/>
                                                    <ColumnDefinition Width="26"/>
                                                </Grid.ColumnDefinitions>
                                                <Path Grid.Column="1" HorizontalAlignment="Center" VerticalAlignment="Center" Fill="{DynamicResource TextPrimaryBrush}" Data="M 0 0 L 4 4 L 8 0 Z"/>
                                            </Grid>
                                        </Border>
                                    </ControlTemplate>
                                </ToggleButton.Template>
                            </ToggleButton>
                            <ContentPresenter x:Name="ContentSite"
                                              IsHitTestVisible="False"
                                              Content="{TemplateBinding SelectionBoxItem}"
                                              ContentTemplate="{TemplateBinding SelectionBoxItemTemplate}"
                                              ContentTemplateSelector="{TemplateBinding ItemTemplateSelector}"
                                              ContentStringFormat="{TemplateBinding SelectionBoxItemStringFormat}"
                                              Margin="10,0,28,0"
                                              VerticalAlignment="Center"
                                              HorizontalAlignment="Left"/>
                            <Popup x:Name="PART_Popup" Placement="Bottom" IsOpen="{TemplateBinding IsDropDownOpen}" AllowsTransparency="True" Focusable="False" PopupAnimation="Slide">
                                <Grid MinWidth="{TemplateBinding ActualWidth}" MaxHeight="{TemplateBinding MaxDropDownHeight}" Margin="0,2,0,0">
                                    <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" CornerRadius="0" Padding="2" SnapsToDevicePixels="True">
                                        <ScrollViewer SnapsToDevicePixels="True" CanContentScroll="False">
                                            <StackPanel IsItemsHost="True" KeyboardNavigation.DirectionalNavigation="Contained"/>
                                        </ScrollViewer>
                                    </Border>
                                </Grid>
                            </Popup>
                        </Grid>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- CheckBox Quadrado Nítido (#FF4D00) -->
        <Style TargetType="CheckBox">
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="FontSize" Value="13"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="CheckBox">
                        <Grid Background="Transparent">
                            <Grid.ColumnDefinitions>
                                <ColumnDefinition Width="Auto"/>
                                <ColumnDefinition Width="*"/>
                            </Grid.ColumnDefinitions>
                            <Border x:Name="Box"
                                    Grid.Column="0"
                                    Width="15" Height="15"
                                    Background="{DynamicResource InputBgBrush}"
                                    BorderBrush="{DynamicResource BorderBrush}"
                                    BorderThickness="1"
                                    CornerRadius="0"
                                    SnapsToDevicePixels="True"
                                    VerticalAlignment="Center">
                                <Path x:Name="CheckMark"
                                      Data="M 2.5,6.2 L 5.4,9.2 L 10.5,3.2"
                                      Stroke="#FFFFFF"
                                      StrokeThickness="2"
                                      StrokeStartLineCap="Square"
                                      StrokeEndLineCap="Square"
                                      Visibility="Collapsed"
                                      SnapsToDevicePixels="True"/>
                            </Border>
                            <ContentPresenter x:Name="PART_Content"
                                              Grid.Column="1"
                                              Margin="8,0,0,0"
                                              VerticalAlignment="{TemplateBinding VerticalContentAlignment}"
                                              RecognizesAccessKey="True"/>
                        </Grid>
                        <ControlTemplate.Triggers>
                            <Trigger Property="HasContent" Value="False">
                                <Setter TargetName="PART_Content" Property="Margin" Value="0"/>
                            </Trigger>
                            <Trigger Property="IsChecked" Value="True">
                                <Setter TargetName="Box" Property="Background" Value="#FF4D00"/>
                                <Setter TargetName="Box" Property="BorderBrush" Value="#FF4D00"/>
                                <Setter TargetName="CheckMark" Property="Visibility" Value="Visible"/>
                            </Trigger>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Box" Property="BorderBrush" Value="#FF4D00"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter Property="Opacity" Value="0.45"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- RadioButton Nítido (#FF4D00) -->
        <Style TargetType="RadioButton">
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="FontSize" Value="13"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="RadioButton">
                        <Grid Background="Transparent">
                            <Grid.ColumnDefinitions>
                                <ColumnDefinition Width="Auto"/>
                                <ColumnDefinition Width="*"/>
                            </Grid.ColumnDefinitions>
                            <Border x:Name="Ring"
                                    Grid.Column="0"
                                    Width="15" Height="15"
                                    Background="{DynamicResource InputBgBrush}"
                                    BorderBrush="{DynamicResource BorderBrush}"
                                    BorderThickness="1"
                                    CornerRadius="8"
                                    SnapsToDevicePixels="True"
                                    VerticalAlignment="Center">
                                <Ellipse x:Name="Dot"
                                         Width="7" Height="7"
                                         Fill="#FF4D00"
                                         HorizontalAlignment="Center"
                                         VerticalAlignment="Center"
                                         Visibility="Collapsed"/>
                            </Border>
                            <ContentPresenter Grid.Column="1"
                                              Margin="8,0,0,0"
                                              VerticalAlignment="{TemplateBinding VerticalContentAlignment}"
                                              RecognizesAccessKey="True"/>
                        </Grid>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsChecked" Value="True">
                                <Setter TargetName="Ring" Property="BorderBrush" Value="#FF4D00"/>
                                <Setter TargetName="Dot" Property="Visibility" Value="Visible"/>
                            </Trigger>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Ring" Property="BorderBrush" Value="#FF4D00"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter Property="Opacity" Value="0.45"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- ProgressBar Editorial Nítido (0px) -->
        <Style TargetType="ProgressBar">
            <Setter Property="Background" Value="{DynamicResource SurfaceBrush}"/>
            <Setter Property="Foreground" Value="#FF4D00"/>
            <Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ProgressBar">
                        <Grid x:Name="TemplateRoot">
                            <Border Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="0" SnapsToDevicePixels="True">
                                <Grid>
                                    <Rectangle x:Name="PART_Track" Fill="Transparent"/>
                                    <Border x:Name="PART_Indicator" HorizontalAlignment="Left" Background="{TemplateBinding Foreground}" CornerRadius="0"/>
                                </Grid>
                            </Border>
                        </Grid>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- ScrollBar Editorial Reto (0px, sem setas do Windows) -->
        <Style x:Key="EditorialScrollBarPageButton" TargetType="RepeatButton">
            <Setter Property="OverridesDefaultStyle" Value="True"/>
            <Setter Property="IsTabStop" Value="False"/>
            <Setter Property="Focusable" Value="False"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="RepeatButton">
                        <Border Background="Transparent"/>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
        <Style x:Key="EditorialScrollBarThumb" TargetType="Thumb">
            <Setter Property="OverridesDefaultStyle" Value="True"/>
            <Setter Property="IsTabStop" Value="False"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Thumb">
                        <Border x:Name="ThumbBd"
                                Background="{DynamicResource TextSecondaryBrush}"
                                BorderThickness="0"
                                CornerRadius="0"
                                Margin="2"
                                SnapsToDevicePixels="True"
                                UseLayoutRounding="True"/>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="ThumbBd" Property="Background" Value="#FF4D00"/>
                            </Trigger>
                            <Trigger Property="IsDragging" Value="True">
                                <Setter TargetName="ThumbBd" Property="Background" Value="#E04400"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
        <Style TargetType="ScrollBar">
            <Setter Property="OverridesDefaultStyle" Value="True"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="Width" Value="10"/>
            <Setter Property="MinWidth" Value="10"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ScrollBar">
                        <Border Background="{DynamicResource SurfaceBrush}"
                                BorderBrush="{DynamicResource BorderLightBrush}"
                                BorderThickness="1,0,0,0"
                                SnapsToDevicePixels="True"
                                UseLayoutRounding="True">
                            <Track x:Name="PART_Track" Orientation="Vertical" IsDirectionReversed="True">
                                <Track.DecreaseRepeatButton>
                                    <RepeatButton Command="ScrollBar.PageUpCommand" Style="{StaticResource EditorialScrollBarPageButton}"/>
                                </Track.DecreaseRepeatButton>
                                <Track.Thumb>
                                    <Thumb Style="{StaticResource EditorialScrollBarThumb}"/>
                                </Track.Thumb>
                                <Track.IncreaseRepeatButton>
                                    <RepeatButton Command="ScrollBar.PageDownCommand" Style="{StaticResource EditorialScrollBarPageButton}"/>
                                </Track.IncreaseRepeatButton>
                            </Track>
                        </Border>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
            <Style.Triggers>
                <Trigger Property="Orientation" Value="Horizontal">
                    <Setter Property="Width" Value="Auto"/>
                    <Setter Property="MinWidth" Value="0"/>
                    <Setter Property="Height" Value="10"/>
                    <Setter Property="MinHeight" Value="10"/>
                    <Setter Property="Template">
                        <Setter.Value>
                            <ControlTemplate TargetType="ScrollBar">
                                <Border Background="{DynamicResource SurfaceBrush}"
                                        BorderBrush="{DynamicResource BorderLightBrush}"
                                        BorderThickness="0,1,0,0"
                                        SnapsToDevicePixels="True"
                                        UseLayoutRounding="True">
                                    <Track x:Name="PART_Track" Orientation="Horizontal" IsDirectionReversed="False">
                                        <Track.DecreaseRepeatButton>
                                            <RepeatButton Command="ScrollBar.PageLeftCommand" Style="{StaticResource EditorialScrollBarPageButton}"/>
                                        </Track.DecreaseRepeatButton>
                                        <Track.Thumb>
                                            <Thumb Style="{StaticResource EditorialScrollBarThumb}"/>
                                        </Track.Thumb>
                                        <Track.IncreaseRepeatButton>
                                            <RepeatButton Command="ScrollBar.PageRightCommand" Style="{StaticResource EditorialScrollBarPageButton}"/>
                                        </Track.IncreaseRepeatButton>
                                    </Track>
                                </Border>
                            </ControlTemplate>
                        </Setter.Value>
                    </Setter>
                </Trigger>
            </Style.Triggers>
        </Style>

        <!-- DataGrid Editorial (rolagem suave por pixel e barra de rolagem abaixo dos títulos) -->
        <Style TargetType="DataGrid">
            <Setter Property="Background" Value="{DynamicResource SurfaceBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="RowBackground" Value="{DynamicResource SurfaceAltBrush}"/>
            <Setter Property="AlternatingRowBackground" Value="{DynamicResource SurfaceBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/>
            <Setter Property="BorderThickness" Value="2"/>
            <Setter Property="GridLinesVisibility" Value="All"/>
            <Setter Property="HorizontalGridLinesBrush" Value="{DynamicResource BorderLightBrush}"/>
            <Setter Property="VerticalGridLinesBrush" Value="{DynamicResource BorderLightBrush}"/>
            <Setter Property="HeadersVisibility" Value="Column"/>
            <Setter Property="RowHeight" Value="40"/>
            <Setter Property="CanUserAddRows" Value="False"/>
            <Setter Property="CanUserResizeRows" Value="False"/>
            <Setter Property="CanUserResizeColumns" Value="False"/>
            <Setter Property="ScrollViewer.CanContentScroll" Value="False"/>
            <Setter Property="VirtualizingPanel.ScrollUnit" Value="Pixel"/>
            <Setter Property="ScrollViewer.HorizontalScrollBarVisibility" Value="Auto"/>
            <Setter Property="ScrollViewer.VerticalScrollBarVisibility" Value="Auto"/>
            <Setter Property="SelectionMode" Value="Single"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="DataGrid">
                        <Border Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                Padding="{TemplateBinding Padding}"
                                SnapsToDevicePixels="True">
                            <ScrollViewer x:Name="DG_ScrollViewer" Focusable="False" CanContentScroll="False">
                                <ScrollViewer.Template>
                                    <ControlTemplate TargetType="ScrollViewer">
                                        <Grid>
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="Auto"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="Auto"/>
                                            </Grid.ColumnDefinitions>
                                            <Grid.RowDefinitions>
                                                <RowDefinition Height="Auto"/>
                                                <RowDefinition Height="*"/>
                                                <RowDefinition Height="Auto"/>
                                            </Grid.RowDefinitions>
                                            <Button Focusable="False"
                                                    Command="{x:Static DataGrid.SelectAllCommand}"
                                                    Width="{Binding CellsPanelHorizontalOffset, RelativeSource={RelativeSource AncestorType={x:Type DataGrid}}}"
                                                    Visibility="{Binding HeadersVisibility, ConverterParameter={x:Static DataGridHeadersVisibility.All}, Converter={x:Static DataGrid.HeadersVisibilityConverter}, RelativeSource={RelativeSource AncestorType={x:Type DataGrid}}}"/>
                                            <DataGridColumnHeadersPresenter x:Name="PART_ColumnHeadersPresenter"
                                                                            Grid.Row="0" Grid.Column="1"
                                                                            Visibility="{Binding HeadersVisibility, ConverterParameter={x:Static DataGridHeadersVisibility.Column}, Converter={x:Static DataGrid.HeadersVisibilityConverter}, RelativeSource={RelativeSource AncestorType={x:Type DataGrid}}}"/>
                                            <Border Grid.Row="0" Grid.Column="2"
                                                    Background="{DynamicResource SurfaceBrush}"
                                                    BorderBrush="{DynamicResource BorderBrush}"
                                                    BorderThickness="0,0,0,2"
                                                    Visibility="{Binding ComputedVerticalScrollBarVisibility, RelativeSource={RelativeSource TemplatedParent}}"
                                                    SnapsToDevicePixels="True"/>
                                            <ScrollContentPresenter x:Name="PART_ScrollContentPresenter"
                                                                    Grid.Row="1" Grid.ColumnSpan="2"
                                                                    CanContentScroll="{TemplateBinding CanContentScroll}"/>
                                            <ScrollBar x:Name="PART_VerticalScrollBar"
                                                       Grid.Row="1" Grid.Column="2"
                                                       Orientation="Vertical"
                                                       ViewportSize="{TemplateBinding ViewportHeight}"
                                                       Maximum="{TemplateBinding ScrollableHeight}"
                                                       Visibility="{TemplateBinding ComputedVerticalScrollBarVisibility}"
                                                       Value="{Binding VerticalOffset, Mode=OneWay, RelativeSource={RelativeSource TemplatedParent}}"/>
                                            <Grid Grid.Row="2" Grid.Column="1">
                                                <Grid.ColumnDefinitions>
                                                    <ColumnDefinition Width="{Binding NonFrozenColumnsViewportHorizontalOffset, RelativeSource={RelativeSource AncestorType={x:Type DataGrid}}}"/>
                                                    <ColumnDefinition Width="*"/>
                                                </Grid.ColumnDefinitions>
                                                <ScrollBar x:Name="PART_HorizontalScrollBar"
                                                           Grid.Column="1"
                                                           Orientation="Horizontal"
                                                           ViewportSize="{TemplateBinding ViewportWidth}"
                                                           Maximum="{TemplateBinding ScrollableWidth}"
                                                           Visibility="{TemplateBinding ComputedHorizontalScrollBarVisibility}"
                                                           Value="{Binding HorizontalOffset, Mode=OneWay, RelativeSource={RelativeSource TemplatedParent}}"/>
                                            </Grid>
                                            <Border Grid.Row="2" Grid.Column="2"
                                                    Background="{DynamicResource SurfaceBrush}"
                                                    BorderBrush="{DynamicResource BorderLightBrush}"
                                                    BorderThickness="1,1,0,0"
                                                    Visibility="{Binding ComputedHorizontalScrollBarVisibility, RelativeSource={RelativeSource TemplatedParent}}"
                                                    SnapsToDevicePixels="True"/>
                                        </Grid>
                                    </ControlTemplate>
                                </ScrollViewer.Template>
                                <ItemsPresenter SnapsToDevicePixels="{TemplateBinding SnapsToDevicePixels}"/>
                            </ScrollViewer>
                        </Border>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
        <ControlTemplate x:Key="EditorialColumnHeaderTemplate" TargetType="DataGridColumnHeader">
            <Grid>
                <Border Background="{TemplateBinding Background}"
                        BorderBrush="{DynamicResource BorderBrush}"
                        BorderThickness="0,0,0,2">
                    <Border BorderBrush="{DynamicResource BorderLightBrush}"
                            BorderThickness="0,0,1,0"
                            Padding="{TemplateBinding Padding}">
                        <ContentPresenter HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}"
                                          VerticalAlignment="{TemplateBinding VerticalContentAlignment}"
                                          SnapsToDevicePixels="{TemplateBinding SnapsToDevicePixels}"/>
                    </Border>
                </Border>
                <Thumb x:Name="PART_ColResizeGripper"
                       HorizontalAlignment="Right"
                       Width="6"
                       Cursor="SizeWE"
                       Panel.ZIndex="10">
                    <Thumb.Template>
                        <ControlTemplate TargetType="Thumb">
                            <Grid Background="Transparent">
                                <Border x:Name="GripBar"
                                        Width="2"
                                        HorizontalAlignment="Right"
                                        Background="Transparent"/>
                            </Grid>
                            <ControlTemplate.Triggers>
                                <Trigger Property="IsMouseOver" Value="True">
                                    <Setter TargetName="GripBar" Property="Background" Value="#FF4D00"/>
                                </Trigger>
                                <Trigger Property="IsDragging" Value="True">
                                    <Setter TargetName="GripBar" Property="Background" Value="#FF4D00"/>
                                </Trigger>
                            </ControlTemplate.Triggers>
                        </ControlTemplate>
                    </Thumb.Template>
                </Thumb>
            </Grid>
        </ControlTemplate>
        <Style TargetType="DataGridColumnHeader">
            <Setter Property="Background" Value="{DynamicResource SurfaceBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="FontSize" Value="11"/>
            <Setter Property="Padding" Value="10,10"/>
            <Setter Property="HorizontalContentAlignment" Value="Center"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Template" Value="{StaticResource EditorialColumnHeaderTemplate}"/>
        </Style>
        <Style TargetType="DataGridCell">
            <Setter Property="Padding" Value="8,4"/>
            <Setter Property="BorderThickness" Value="0"/>
            <Setter Property="HorizontalContentAlignment" Value="Center"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Style.Triggers>
                <Trigger Property="IsSelected" Value="True">
                    <Setter Property="Background" Value="{DynamicResource SelectedBgBrush}"/>
                    <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
                </Trigger>
            </Style.Triggers>
        </Style>
        <Style x:Key="CenteredCellTextStyle" TargetType="TextBlock">
            <Setter Property="HorizontalAlignment" Value="Stretch"/>
            <Setter Property="VerticalAlignment" Value="Center"/>
            <Setter Property="TextAlignment" Value="Center"/>
            <Setter Property="TextTrimming" Value="CharacterEllipsis"/>
        </Style>
        <Style x:Key="LeftCellTextStyle" TargetType="TextBlock">
            <Setter Property="HorizontalAlignment" Value="Stretch"/>
            <Setter Property="VerticalAlignment" Value="Center"/>
            <Setter Property="TextAlignment" Value="Left"/>
            <Setter Property="Padding" Value="4,0,4,0"/>
            <Setter Property="TextTrimming" Value="CharacterEllipsis"/>
        </Style>
        <Style x:Key="LeftColumnHeaderStyle" TargetType="DataGridColumnHeader">
            <Setter Property="Background" Value="{DynamicResource SurfaceBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/>
            <Setter Property="FontFamily" Value="{StaticResource MonoFont}"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="FontSize" Value="11"/>
            <Setter Property="Padding" Value="12,10,10,10"/>
            <Setter Property="HorizontalContentAlignment" Value="Left"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Template" Value="{StaticResource EditorialColumnHeaderTemplate}"/>
        </Style>

        <!-- Botões da Barra de Título Integrada -->
        <Style x:Key="CaptionButtonStyle" TargetType="Button">
            <Setter Property="Width" Value="36"/>
            <Setter Property="Height" Value="32"/>
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/>
            <Setter Property="BorderThickness" Value="0"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="WindowChrome.IsHitTestVisibleInChrome" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" CornerRadius="0">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="{DynamicResource HoverBgBrush}"/>
                                <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
        <Style x:Key="CloseCaptionButtonStyle" TargetType="Button" BasedOn="{StaticResource CaptionButtonStyle}">
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" CornerRadius="0">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#DC2626"/>
                                <Setter Property="Foreground" Value="#FFFFFF"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
    </Window.Resources>

    <Border x:Name="RootFrame" Background="{DynamicResource AppBgBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" SnapsToDevicePixels="True">
        <Grid>
            <Grid.RowDefinitions>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="*"/>
            </Grid.RowDefinitions>

            <!-- Barra de Título + Cabeçalho Editorial Integrado (fiel à TopBar Web) -->
            <Border Grid.Row="0" Height="68" Background="{DynamicResource AppBgBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="0,0,0,2" Padding="28,0,14,0">
                <DockPanel LastChildFill="False">
                    <StackPanel Orientation="Horizontal" DockPanel.Dock="Left" VerticalAlignment="Center">
                        <TextBlock Text="SHEETFLOW" FontFamily="{StaticResource DisplayFont}" FontSize="24" FontWeight="ExtraBold" Foreground="{DynamicResource TextPrimaryBrush}" TextOptions.TextFormattingMode="Ideal" TextOptions.TextRenderingMode="Auto" VerticalAlignment="Center"/>
                    </StackPanel>

                    <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center" WindowChrome.IsHitTestVisibleInChrome="True">
                        <Button x:Name="BtnOpenQueueOverlay" Content="{Binding QueueButtonLabel}" Style="{StaticResource SecondaryButton}" Click="OpenQueueOverlay_Click" WindowChrome.IsHitTestVisibleInChrome="True" Margin="0,0,8,0" ToolTip="Monitorar fila de exportação em tempo real"/>
                        <Button Content="⚡ EXPORTAÇÃO RÁPIDA" Style="{StaticResource PrimaryButton}" Click="QuickExport_Click" WindowChrome.IsHitTestVisibleInChrome="True" ToolTip="Exporta imediatamente a seleção atual com o último perfil de nome salvo"/>

                        <Border Width="1" Height="24" Background="{DynamicResource BorderBrush}" Margin="16,0,8,0" SnapsToDevicePixels="True"/>

                        <Button Content="—" Style="{StaticResource CaptionButtonStyle}" Click="MinimizeWindow_Click" ToolTip="Minimizar" Margin="0,0,2,0"/>
                        <Button x:Name="BtnMaximizeRestore" Content="□" Style="{StaticResource CaptionButtonStyle}" Click="MaximizeRestoreWindow_Click" ToolTip="Maximizar" Margin="0,0,2,0"/>
                        <Button Content="✕" Style="{StaticResource CloseCaptionButtonStyle}" Click="CloseWindow_Click" ToolTip="Fechar"/>
                    </StackPanel>
                </DockPanel>
            </Border>

            <!-- Corpo Principal + Configurações Lateral Flutuante Sobreposta -->
            <Grid Grid.Row="1" ClipToBounds="True">
                <!-- Área de Trabalho Principal (sem efeito Blur pesado; apenas scrim suave quando Configurações está aberto) -->
                <Grid x:Name="MainWorkspaceContainer" Margin="28,22,28,22">
                    <!-- Conteúdo Principal Único: Filtros + Tabela + Barra de Destino/Formatos/Exportar -->
                    <Grid>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="*"/>
                            <RowDefinition Height="Auto"/>
                        </Grid.RowDefinitions>

                        <!-- Toolbar de Filtros -->
                        <Border Grid.Row="0" BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="0,0,0,1" Padding="0,0,0,14" Margin="0,0,0,12" SnapsToDevicePixels="True">
                            <DockPanel LastChildFill="False">
                                <Border DockPanel.Dock="Left" Background="{DynamicResource SurfaceBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" VerticalAlignment="Center" SnapsToDevicePixels="True">
                                    <StackPanel Orientation="Horizontal">
                                        <Button x:Name="BtnFilterSheet" Content="FOLHAS" Style="{StaticResource SegmentButton}" Click="FilterKind_Click" Tag="sheet"/>
                                        <Border Width="1" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                        <Button x:Name="BtnFilterView" Content="VISTAS" Style="{StaticResource SegmentButton}" Click="FilterKind_Click" Tag="view"/>
                                        <Border Width="1" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                        <Button x:Name="BtnFilterAll" Content="TODAS" Style="{StaticResource SegmentButton}" Click="FilterKind_Click" Tag="all"/>
                                    </StackPanel>
                                </Border>

                                <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center">
                                    <TextBox Style="{StaticResource SearchTextBoxStyle}" Text="{Binding SearchQuery, UpdateSourceTrigger=PropertyChanged}" Width="265" Margin="0,0,10,0" Tag="Buscar número, nome, disciplina..." ToolTip="Buscar número, nome ou disciplina..."/>
                                    <Button x:Name="BtnNamingDrawer" Content="PERSONALIZAR NOME" Style="{StaticResource SecondaryButton}" Height="34" Padding="12,0" VerticalAlignment="Center" Click="OpenNamingOverlay_Click"/>
                                    <Button x:Name="BtnExpandSidebar" Style="{StaticResource SecondaryButton}" Width="34" Height="34" Padding="0" Margin="8,0,0,0" VerticalAlignment="Center" Click="OpenSidebar_Click" ToolTip="Configurações (Geral, PDF, DWG e Tema)">
                                        <Viewbox Width="16" Height="16" Stretch="Uniform">
                                            <Canvas Width="24" Height="24">
                                                <Rectangle Canvas.Left="3" Canvas.Top="3" Width="18" Height="18" RadiusX="2" RadiusY="2"
                                                           Stroke="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" StrokeThickness="2"/>
                                                <Path Stroke="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" StrokeThickness="2"
                                                      Data="M15,3 L15,21"/>
                                                <Path Stroke="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" StrokeThickness="2"
                                                      StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round"
                                                      Data="M10,15 L7,12 L10,9"/>
                                            </Canvas>
                                        </Viewbox>
                                    </Button>
                                </StackPanel>
                            </DockPanel>
                        </Border>

                        <!-- Ações de Seleção em Massa -->
                        <DockPanel Grid.Row="1" Margin="0,0,0,10" LastChildFill="False">
                            <StackPanel Orientation="Horizontal" DockPanel.Dock="Left" VerticalAlignment="Center">
                                <Button Content="☑ SELECIONAR TODOS VISÍVEIS" Style="{StaticResource LinkMonoButton}" Click="SelectAll_Click"/>
                                <TextBlock Text="/" FontFamily="{StaticResource MonoFont}" Foreground="{DynamicResource BorderLightBrush}" Margin="10,0" VerticalAlignment="Center"/>
                                <Button Content="↺ INVERTER SELEÇÃO" Style="{StaticResource LinkMonoButton}" Click="InvertSelection_Click"/>
                                <TextBlock Text="/" FontFamily="{StaticResource MonoFont}" Foreground="{DynamicResource BorderLightBrush}" Margin="10,0" VerticalAlignment="Center"/>
                                <Button Content="LIMPAR TUDO" Style="{StaticResource LinkMonoButton}" Click="ClearSelection_Click"/>
                            </StackPanel>
                            <TextBlock Text="{Binding SelectedSummaryText}" DockPanel.Dock="Right" VerticalAlignment="Center" FontFamily="{StaticResource MonoFont}" FontSize="12" Foreground="{DynamicResource TextSecondaryBrush}"/>
                        </DockPanel>

                        <!-- Tabela de Folhas e Vistas -->
                        <DataGrid x:Name="MainSheetsGrid" Grid.Row="2" ItemsSource="{Binding FilteredItems}" AutoGenerateColumns="False">
                            <DataGrid.Columns>
                                <DataGridTemplateColumn Width="0.48*" MinWidth="44">
                                    <DataGridTemplateColumn.HeaderTemplate>
                                        <DataTemplate>
                                            <CheckBox IsChecked="{Binding DataContext.AreAllVisibleSelected, RelativeSource={RelativeSource AncestorType=DataGrid}, Mode=OneWay}"
                                                      Click="HeaderSelectAll_Click"
                                                      HorizontalAlignment="Center"
                                                      VerticalAlignment="Center"
                                                      ToolTip="Selecionar ou desmarcar todas as folhas e vistas visíveis"/>
                                        </DataTemplate>
                                    </DataGridTemplateColumn.HeaderTemplate>
                                    <DataGridTemplateColumn.CellTemplate>
                                        <DataTemplate>
                                            <CheckBox IsChecked="{Binding IsSelected, UpdateSourceTrigger=PropertyChanged}" HorizontalAlignment="Center" VerticalAlignment="Center" Click="ItemCheckBox_Click"/>
                                        </DataTemplate>
                                    </DataGridTemplateColumn.CellTemplate>
                                </DataGridTemplateColumn>
                                <DataGridTextColumn Header="NÚMERO" Binding="{Binding Number}" Width="0.95*" MinWidth="70" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="NOME DA FOLHA / VISTA" Binding="{Binding Name}" Width="3.25*" MinWidth="140" IsReadOnly="True" HeaderStyle="{StaticResource LeftColumnHeaderStyle}" ElementStyle="{StaticResource LeftCellTextStyle}"/>
                                <DataGridTextColumn Header="TIPO" Binding="{Binding KindDisplay}" Width="0.85*" MinWidth="68" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="TAMANHO" Binding="{Binding PaperSize}" Width="0.95*" MinWidth="76" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="NOME DO ARQUIVO" Binding="{Binding PreviewFileName}" Width="3.52*" MinWidth="150" IsReadOnly="True" HeaderStyle="{StaticResource LeftColumnHeaderStyle}" ElementStyle="{StaticResource LeftCellTextStyle}"/>
                            </DataGrid.Columns>
                        </DataGrid>

                        <!-- Barra Integrada de Saída: Pasta de Destino + Caixas PDF/DWG + Exportar -->
                        <Border Grid.Row="3" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="0,2,0,0" Padding="0,14,0,0" Margin="0,14,0,0">
                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="14"/>
                                    <ColumnDefinition Width="Auto"/>
                                    <ColumnDefinition Width="14"/>
                                    <ColumnDefinition Width="Auto"/>
                                </Grid.ColumnDefinitions>

                                <!-- Campo Pasta de Destino -->
                                <StackPanel Grid.Column="0">
                                    <TextBlock Text="PASTA DE DESTINO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                    <DockPanel>
                                        <Button Content="PROCURAR..." Style="{StaticResource SecondaryButton}" Click="BrowseFolder_Click" DockPanel.Dock="Right" Margin="8,0,0,0" Height="34" Padding="12,0"/>
                                        <TextBox Text="{Binding ActiveProfile.OutputFolder, UpdateSourceTrigger=PropertyChanged}"/>
                                    </DockPanel>
                                </StackPanel>

                                <!-- Caixas de Seleção PDF e DWG -->
                                <StackPanel Grid.Column="2" VerticalAlignment="Bottom">
                                    <TextBlock Text="FORMATOS" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                    <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Height="34" Padding="12,0" SnapsToDevicePixels="True">
                                        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                                            <CheckBox Content="PDF" IsChecked="{Binding ActiveProfile.ExportPdf}" Click="FormatCheckbox_Click" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" Margin="0,0,14,0"/>
                                            <CheckBox Content="DWG" IsChecked="{Binding ActiveProfile.ExportDwg}" Click="FormatCheckbox_Click" FontFamily="{StaticResource MonoFont}" FontWeight="Bold"/>
                                        </StackPanel>
                                    </Border>
                                </StackPanel>

                                <!-- Botão Exportar -->
                                <StackPanel Grid.Column="4" VerticalAlignment="Bottom">
                                    <Button Content="▶ EXPORTAR" Style="{StaticResource PrimaryButton}" IsEnabled="{Binding CanExport}" Click="ExportFromMain_Click" Height="34" Padding="24,0"/>
                                </StackPanel>
                            </Grid>
                        </Border>
                    </Grid>
                </Grid>

                <!-- Configurações Lateral Flutuante (Recolhido por padrão, desliza suavemente com abas Geral | PDF | DWG) -->
                <Grid x:Name="SidebarOverlayHost" Visibility="Collapsed">
                    <Border x:Name="SidebarBackdrop" Background="#66141312" Opacity="0" MouseLeftButtonDown="CloseSidebarBackdrop_Click"/>

                    <Border x:Name="SidebarPanel" Width="380" HorizontalAlignment="Right" Background="{DynamicResource AppBgBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="2,0,0,0" Padding="22,20" SnapsToDevicePixels="True">
                        <Border.RenderTransform>
                            <TranslateTransform x:Name="SidebarTransform" X="380"/>
                        </Border.RenderTransform>
                        <DockPanel LastChildFill="True">
                            <!-- Cabeçalho + Abas Internas: Geral | PDF | DWG -->
                            <StackPanel DockPanel.Dock="Top" Margin="0,0,0,14">
                                <DockPanel Margin="0,0,0,12" LastChildFill="False">
                                    <TextBlock Text="CONFIGURAÇÕES" FontFamily="{StaticResource MonoFont}" FontSize="12" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" DockPanel.Dock="Left"/>
                                    <Button Style="{StaticResource IconGhostButton}" Click="CloseSidebar_Click" ToolTip="Fechar configurações" DockPanel.Dock="Right" VerticalAlignment="Center">
                                        <Viewbox Width="14" Height="14" Stretch="Uniform">
                                            <Canvas Width="24" Height="24">
                                                <Path Stroke="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" StrokeThickness="2.2" StrokeStartLineCap="Square" StrokeEndLineCap="Square" Data="M 18,6 L 6,18 M 6,6 L 18,18"/>
                                            </Canvas>
                                        </Viewbox>
                                    </Button>
                                </DockPanel>

                                <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" SnapsToDevicePixels="True">
                                    <Grid>
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="1"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="1"/>
                                            <ColumnDefinition Width="*"/>
                                        </Grid.ColumnDefinitions>
                                        <Button x:Name="BtnAuxTabGeneral" Grid.Column="0" Content="GERAL" Style="{StaticResource SegmentButton}" Click="AuxTab_Click" Tag="general" Padding="8,8"/>
                                        <Border Grid.Column="1" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                        <Button x:Name="BtnAuxTabPdf" Grid.Column="2" Content="PDF" Style="{StaticResource SegmentButton}" Click="AuxTab_Click" Tag="pdf" Padding="8,8"/>
                                        <Border Grid.Column="3" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                        <Button x:Name="BtnAuxTabDwg" Grid.Column="4" Content="DWG" Style="{StaticResource SegmentButton}" Click="AuxTab_Click" Tag="dwg" Padding="8,8"/>
                                    </Grid>
                                </Border>
                            </StackPanel>

                            <ScrollViewer VerticalScrollBarVisibility="Auto" Padding="0,0,4,0">
                                <Grid>
                                    <!-- ABA GERAL: Perfil de Nome + Opções de Destino + Tema -->
                                    <StackPanel x:Name="AuxGeneralPanel" Visibility="Visible">
                                        <Border BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="0,1,0,0" Padding="0,14,0,0" Margin="0,0,0,16" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="PERFIL DE NOMENCLATURA" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,6"/>
                                                <ComboBox ItemsSource="{Binding NamingProfiles}" SelectedItem="{Binding SelectedNamingProfile}" DisplayMemberPath="Name" Margin="0,0,0,8"/>
                                                <UniformGrid Columns="3" Margin="0,0,0,10">
                                                    <Button Content="NOVO" Style="{StaticResource SecondaryButton}" Click="NewProfile_Click" Margin="0,0,3,0" Padding="4,6" FontSize="11"/>
                                                    <Button Content="SALVAR" Style="{StaticResource SecondaryButton}" Click="SaveProfile_Click" Margin="2,0" Padding="4,6" FontSize="11"/>
                                                    <Button Content="EXCLUIR" Style="{StaticResource SecondaryButton}" Click="DeleteProfile_Click" Margin="3,0,0,0" Padding="4,6" FontSize="11"/>
                                                </UniformGrid>
                                                <Border Background="{DynamicResource SurfaceBrush}" BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="1" Padding="10" SnapsToDevicePixels="True">
                                                    <StackPanel>
                                                        <TextBlock Text="SEQUÊNCIA ATIVA" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                                        <TextBlock Text="{Binding ActiveSequenceText}" FontFamily="{StaticResource MonoFont}" FontSize="12" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                                                    </StackPanel>
                                                </Border>
                                            </StackPanel>
                                        </Border>

                                        <Border BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="0,1,0,0" Padding="0,14,0,0" Margin="0,0,0,16" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="DESTINO &amp; SAÍDA" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,8"/>
                                                <RadioButton GroupName="AuxSplitDir" Content="Salvar tudo na mesma pasta" IsChecked="{Binding ActiveProfile.SaveInSameFolder}" Margin="0,0,0,6"/>
                                                <RadioButton GroupName="AuxSplitDir" Content="Separar subpastas (/PDF e /DWG)" IsChecked="{Binding ActiveProfile.SplitByFormat}" Margin="0,0,0,10"/>
                                                <CheckBox Content="Abrir pasta ao concluir" IsChecked="{Binding ActiveProfile.OpenFolderOnFinish}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Salvar relatório CSV após conclusão" IsChecked="{Binding ActiveProfile.SaveCsvReport}"/>
                                            </StackPanel>
                                        </Border>

                                        <Border BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="0,1,0,0" Padding="0,14,0,0" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="TEMA DA INTERFACE" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,8"/>
                                                <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" SnapsToDevicePixels="True">
                                                    <Grid>
                                                        <Grid.ColumnDefinitions>
                                                            <ColumnDefinition Width="*"/>
                                                            <ColumnDefinition Width="1"/>
                                                            <ColumnDefinition Width="*"/>
                                                            <ColumnDefinition Width="1"/>
                                                            <ColumnDefinition Width="*"/>
                                                        </Grid.ColumnDefinitions>
                                                        <Button x:Name="BtnThemeLight" Grid.Column="0" Content="CLARO" Style="{StaticResource SegmentButton}" Click="ThemeButton_Click" Tag="Light" Padding="6,7" FontSize="11"/>
                                                        <Border Grid.Column="1" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                                        <Button x:Name="BtnThemeDark" Grid.Column="2" Content="ESCURO" Style="{StaticResource SegmentButton}" Click="ThemeButton_Click" Tag="Dark" Padding="6,7" FontSize="11"/>
                                                        <Border Grid.Column="3" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                                        <Button x:Name="BtnThemeAuto" Grid.Column="4" Content="AUTO" Style="{StaticResource SegmentButton}" Click="ThemeButton_Click" Tag="Auto" Padding="6,7" FontSize="11"/>
                                                    </Grid>
                                                </Border>
                                                <TextBlock x:Name="AutoThemeRevitHint" Text="{Binding RevitDetectedThemeLabel}" FontFamily="{StaticResource MonoFont}" FontSize="11" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,7,0,0" Visibility="Collapsed"/>
                                            </StackPanel>
                                        </Border>
                                    </StackPanel>

                                    <!-- ABA PDF: Opções nativas PDFExportOptions -->
                                    <StackPanel x:Name="AuxPdfPanel" Visibility="Collapsed">
                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" Margin="0,0,0,12" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="POSICIONAMENTO DO PAPEL" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11" Margin="0,0,0,10"/>
                                                <RadioButton GroupName="AuxPaperPlace" Content="Centralizado (Center)" IsChecked="{Binding ActiveProfile.Pdf.IsPaperPlacementCenter}" Margin="0,0,0,6"/>
                                                <RadioButton GroupName="AuxPaperPlace" Content="Deslocamento do canto" IsChecked="{Binding ActiveProfile.Pdf.IsPaperPlacementOffset}" Margin="0,0,0,8"/>
                                                <StackPanel Orientation="Horizontal" IsEnabled="{Binding ActiveProfile.Pdf.IsPaperPlacementOffset}">
                                                    <TextBlock Text="X:" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" Margin="0,0,4,0"/>
                                                    <TextBox Text="{Binding ActiveProfile.Pdf.OffsetXmm}" Width="58" Margin="0,0,10,0"/>
                                                    <TextBlock Text="Y:" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" Margin="0,0,4,0"/>
                                                    <TextBox Text="{Binding ActiveProfile.Pdf.OffsetYmm}" Width="58"/>
                                                    <TextBlock Text="mm" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" Margin="4,0,0,0"/>
                                                </StackPanel>
                                            </StackPanel>
                                        </Border>

                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" Margin="0,0,0,12" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="ZOOM &amp; MOTOR" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11" Margin="0,0,0,10"/>
                                                <RadioButton GroupName="AuxPdfZoom" Content="Ajustar à página (Fit to Page)" IsChecked="{Binding ActiveProfile.Pdf.FitToPage}" Margin="0,0,0,6"/>
                                                <StackPanel Orientation="Horizontal" Margin="0,0,0,10">
                                                    <RadioButton GroupName="AuxPdfZoom" Content="Zoom" IsChecked="{Binding ActiveProfile.Pdf.IsCustomZoom}" VerticalAlignment="Center" Margin="0,0,8,0"/>
                                                    <TextBox Text="{Binding ActiveProfile.Pdf.ZoomPercent}" IsEnabled="{Binding ActiveProfile.Pdf.IsCustomZoom}" Width="66" Margin="0,0,6,0"/>
                                                    <TextBlock Text="% do tamanho" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center"/>
                                                </StackPanel>
                                                <TextBlock Text="Motor Nativo (PDFExportOptions)" FontFamily="{StaticResource MonoFont}" FontSize="11" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap"/>
                                            </StackPanel>
                                        </Border>

                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" Margin="0,0,0,12" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="LINHA OCULTA &amp; APARÊNCIA" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11" Margin="0,0,0,10"/>
                                                <RadioButton GroupName="AuxHiddenLine" Content="Processamento Vetorial (Vector)" IsChecked="{Binding ActiveProfile.Pdf.VectorProcessing}" Margin="0,0,0,6"/>
                                                <RadioButton GroupName="AuxHiddenLine" Content="Processamento Raster (Raster)" IsChecked="{Binding ActiveProfile.Pdf.IsRasterProcessing}" Margin="0,0,0,10"/>
                                                <TextBlock Text="Qualidade Raster:" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                                <ComboBox SelectedValuePath="Tag" SelectedValue="{Binding ActiveProfile.Pdf.RasterQuality}" Margin="0,0,0,10">
                                                    <ComboBoxItem Content="Baixa (72 DPI)" Tag="Low"/>
                                                    <ComboBoxItem Content="Média (150 DPI)" Tag="Medium"/>
                                                    <ComboBoxItem Content="Alta (300 DPI)" Tag="High"/>
                                                    <ComboBoxItem Content="Apresentação (600 DPI)" Tag="Presentation"/>
                                                </ComboBox>
                                                <TextBlock Text="Cores:" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                                <ComboBox SelectedValuePath="Tag" SelectedValue="{Binding ActiveProfile.Pdf.ColorDepth}">
                                                    <ComboBoxItem Content="Colorido (Color)" Tag="Color"/>
                                                    <ComboBoxItem Content="Linhas Pretas (Black Lines)" Tag="BlackLines"/>
                                                    <ComboBoxItem Content="Escala de Cinza (Grayscale)" Tag="Grayscale"/>
                                                </ComboBox>
                                            </StackPanel>
                                        </Border>

                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" Margin="0,0,0,12" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="OPÇÕES DE VISIBILIDADE" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11" Margin="0,0,0,10"/>
                                                <CheckBox Content="Vínculos de vista em azul" IsChecked="{Binding ActiveProfile.Pdf.ViewLinksInBlue}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Ocultar planos de referência" IsChecked="{Binding ActiveProfile.Pdf.HideRefWorkPlanes}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Ocultar identificadores soltos" IsChecked="{Binding ActiveProfile.Pdf.HideUnreferencedViewTags}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Ocultar caixas de escopo" IsChecked="{Binding ActiveProfile.Pdf.HideScopeBoxes}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Ocultar limites de recorte" IsChecked="{Binding ActiveProfile.Pdf.HideCropBoundaries}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Meio-tom por linhas finas" IsChecked="{Binding ActiveProfile.Pdf.ReplaceHalftoneWithThinLines}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Regiões mascaram coincidentes" IsChecked="{Binding ActiveProfile.Pdf.MaskCoincidentLines}"/>
                                            </StackPanel>
                                        </Border>

                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="ARQUIVO PDF" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11" Margin="0,0,0,10"/>
                                                <RadioButton GroupName="AuxPdfFileMode" Content="Arquivos separados (1 por folha)" IsChecked="{Binding ActiveProfile.Pdf.IsSeparateFiles}" Margin="0,0,0,6"/>
                                                <RadioButton GroupName="AuxPdfFileMode" Content="Combinar em um único PDF" IsChecked="{Binding ActiveProfile.Pdf.CombineIntoSingleFile}" Margin="0,0,0,8"/>
                                                <StackPanel IsEnabled="{Binding ActiveProfile.Pdf.CombineIntoSingleFile}">
                                                    <TextBlock Text="NOME DO ARQUIVO COMBINADO:" FontFamily="{StaticResource MonoFont}" FontSize="11" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                                    <TextBox Text="{Binding ActiveProfile.Pdf.CombinedFileName}"/>
                                                </StackPanel>
                                            </StackPanel>
                                        </Border>
                                    </StackPanel>

                                    <!-- ABA DWG: Opções nativas DWGExportOptions -->
                                    <StackPanel x:Name="AuxDwgPanel" Visibility="Collapsed">
                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" Margin="0,0,0,12" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="PADRÃO DE EXPORTAÇÃO DWG" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11" Margin="0,0,0,10"/>
                                                <TextBlock Text="Preset / Camadas do Revit:" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                                <ComboBox ItemsSource="{Binding DwgSetups}" SelectedItem="{Binding ActiveProfile.Dwg.PresetName}" Margin="0,0,0,10"/>
                                                <TextBlock Text="Versão AutoCAD:" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                                <ComboBox SelectedValuePath="Content" SelectedValue="{Binding ActiveProfile.Dwg.AcadVersion}" Margin="0,0,0,10">
                                                    <ComboBoxItem Content="AutoCAD 2018"/>
                                                    <ComboBoxItem Content="AutoCAD 2013"/>
                                                    <ComboBoxItem Content="AutoCAD 2010"/>
                                                    <ComboBoxItem Content="AutoCAD 2007"/>
                                                </ComboBox>
                                                <TextBlock Text="Padrão de Layers:" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                                <ComboBox SelectedValuePath="Content" SelectedValue="{Binding ActiveProfile.Dwg.LayerStandard}">
                                                    <ComboBoxItem Content="ISO 13567"/>
                                                    <ComboBoxItem Content="AIA"/>
                                                    <ComboBoxItem Content="BS1192"/>
                                                    <ComboBoxItem Content="CP83"/>
                                                </ComboBox>
                                            </StackPanel>
                                        </Border>

                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" SnapsToDevicePixels="True">
                                            <StackPanel>
                                                <TextBlock Text="COORDENADAS &amp; VÍNCULOS XREF" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11" Margin="0,0,0,10"/>
                                                <CheckBox Content="Usar Coordenadas Compartilhadas" IsChecked="{Binding ActiveProfile.Dwg.SharedCoordinates}" Margin="0,0,0,10"/>
                                                <RadioButton GroupName="AuxDwgXrefMode" Content="Unir vistas em único DWG (sem Xrefs)" IsChecked="{Binding ActiveProfile.Dwg.MergedViews}" Margin="0,0,0,6"/>
                                                <RadioButton GroupName="AuxDwgXrefMode" Content="Exportar vistas como Xrefs externos" IsChecked="{Binding ActiveProfile.Dwg.ExportAsXrefs}" Margin="0,0,0,10"/>
                                                <CheckBox Content="Ocultar caixas de escopo (Scope Boxes)" IsChecked="{Binding ActiveProfile.Dwg.HideScopeBoxes}" Margin="0,0,0,6"/>
                                                <CheckBox Content="Ocultar planos de referência" IsChecked="{Binding ActiveProfile.Dwg.HideRefWorkPlanes}"/>
                                            </StackPanel>
                                        </Border>
                                    </StackPanel>
                                </Grid>
                            </ScrollViewer>
                        </DockPanel>
                    </Border>
                </Grid>
            </Grid>

            <!-- Overlay Modal: Painel de Filas em Tempo Real -->
            <Border x:Name="QueueOverlay" Grid.RowSpan="2" Background="#99141312" Visibility="Collapsed" MouseLeftButtonDown="QueueOverlayBackdrop_Click">
                <Border Background="{DynamicResource AppBgBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="2" Width="880" MaxHeight="620" Padding="24" HorizontalAlignment="Center" VerticalAlignment="Center" MouseLeftButtonDown="QueueOverlayCard_Click" SnapsToDevicePixels="True">
                    <Grid>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="*"/>
                            <RowDefinition Height="Auto"/>
                        </Grid.RowDefinitions>

                        <DockPanel Grid.Row="0" Margin="0,0,0,14" LastChildFill="False">
                            <StackPanel DockPanel.Dock="Left">
                                <TextBlock Text="MONITORAMENTO EM TEMPO REAL" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="#FF4D00" Margin="0,0,0,2"/>
                                <TextBlock Text="Painel de Filas &amp; Progresso" FontFamily="{StaticResource DisplayFont}" FontSize="22" FontWeight="ExtraBold" Foreground="{DynamicResource TextPrimaryBrush}" TextOptions.TextFormattingMode="Ideal" TextOptions.TextRenderingMode="Auto"/>
                            </StackPanel>
                            <Button Content="✕ FECHAR" Style="{StaticResource SecondaryButton}" Click="CloseQueueOverlay_Click" DockPanel.Dock="Right" VerticalAlignment="Top"/>
                        </DockPanel>

                        <Border Grid.Row="1" Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="14" Margin="0,0,0,12" SnapsToDevicePixels="True">
                            <StackPanel>
                                <DockPanel Margin="0,0,0,8">
                                    <TextBlock Text="{Binding StatusMessage}" FontFamily="{StaticResource MonoFont}" FontSize="12" Foreground="{DynamicResource TextSecondaryBrush}" DockPanel.Dock="Left" VerticalAlignment="Center"/>
                                    <TextBlock Text="{Binding ProgressPercentText}" FontFamily="{StaticResource MonoFont}" FontSize="13" FontWeight="Bold" DockPanel.Dock="Right" HorizontalAlignment="Right"/>
                                </DockPanel>
                                <ProgressBar Value="{Binding OverallProgress}" Minimum="0" Maximum="100" Height="12" Margin="0,0,0,8"/>
                                <TextBlock Text="{Binding QueueSummaryText}" FontFamily="{StaticResource MonoFont}" FontSize="11" Foreground="{DynamicResource TextSecondaryBrush}"/>
                            </StackPanel>
                        </Border>

                        <DockPanel Grid.Row="2" Margin="0,0,0,10" LastChildFill="False">
                            <Button Content="↻ SINCRONIZAR SELEÇÃO" Style="{StaticResource SecondaryButton}" Click="BuildQueue_Click" DockPanel.Dock="Left"/>
                            <Border Background="{DynamicResource SurfaceBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" DockPanel.Dock="Right" SnapsToDevicePixels="True">
                                <StackPanel Orientation="Horizontal">
                                    <Button x:Name="BtnQueueAll" Content="TODOS" Style="{StaticResource SegmentButton}" Click="QueueFilter_Click" Tag="ALL"/>
                                    <Border Width="1" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                    <Button x:Name="BtnQueuePdf" Content="PDF" Style="{StaticResource SegmentButton}" Click="QueueFilter_Click" Tag="PDF"/>
                                    <Border Width="1" Background="{DynamicResource BorderBrush}" SnapsToDevicePixels="True"/>
                                    <Button x:Name="BtnQueueDwg" Content="DWG" Style="{StaticResource SegmentButton}" Click="QueueFilter_Click" Tag="DWG"/>
                                </StackPanel>
                            </Border>
                        </DockPanel>

                        <DataGrid x:Name="QueueJobsGrid" Grid.Row="3" ItemsSource="{Binding FilteredQueueJobs}" AutoGenerateColumns="False" MinHeight="220">
                            <DataGrid.Columns>
                                <DataGridTextColumn Header="TIPO" Binding="{Binding ItemKindLabel}" Width="65" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="NÚMERO" Binding="{Binding Number}" Width="85" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="NOME" Binding="{Binding Name}" Width="*" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="FORMATO" Binding="{Binding Format}" Width="70" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="ARQUIVO FINAL" Binding="{Binding OutputFileName}" Width="210" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="STATUS" Binding="{Binding StatusLabel}" Width="125" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                                <DataGridTextColumn Header="PROGRESSO %" Binding="{Binding Progress}" Width="85" IsReadOnly="True" ElementStyle="{StaticResource CenteredCellTextStyle}"/>
                            </DataGrid.Columns>
                        </DataGrid>

                        <Border Grid.Row="4" BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="0,1,0,0" Padding="0,12,0,0" Margin="0,12,0,0" SnapsToDevicePixels="True">
                            <DockPanel LastChildFill="False">
                                <Button Content="ABRIR PASTA" Style="{StaticResource SecondaryButton}" Click="OpenFolder_Click" DockPanel.Dock="Left"/>
                                <StackPanel Orientation="Horizontal" DockPanel.Dock="Right">
                                    <Button Content="{Binding PauseButtonText}" Style="{StaticResource SecondaryButton}" Click="PauseExport_Click" Margin="0,0,8,0"/>
                                    <Button Content="CANCELAR" Style="{StaticResource SecondaryButton}" Click="CancelExport_Click" Margin="0,0,10,0"/>
                                    <Button Content="▶ INICIAR EXPORTAÇÃO" Style="{StaticResource PrimaryButton}" Click="StartExport_Click"/>
                                </StackPanel>
                            </DockPanel>
                        </Border>
                    </Grid>
                </Border>
            </Border>

            <!-- Overlay Modal: Personalizar Nome -->
            <Border x:Name="NamingOverlay" Grid.RowSpan="2" Background="#99141312" Visibility="Collapsed" MouseLeftButtonDown="NamingOverlayBackdrop_Click">
                <Border Background="{DynamicResource AppBgBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="2" Width="940" MaxHeight="800" Margin="20" Padding="24" HorizontalAlignment="Center" VerticalAlignment="Center" MouseLeftButtonDown="NamingOverlayCard_Click">
                    <Grid>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="*"/>
                            <RowDefinition Height="Auto"/>
                        </Grid.RowDefinitions>

                        <DockPanel Grid.Row="0" Margin="0,0,0,14" LastChildFill="False">
                            <TextBlock Text="Personalizar Nome" FontFamily="{StaticResource DisplayFont}" FontSize="22" FontWeight="ExtraBold" Foreground="{DynamicResource TextPrimaryBrush}" TextOptions.TextFormattingMode="Ideal" TextOptions.TextRenderingMode="Auto" VerticalAlignment="Center" DockPanel.Dock="Left"/>
                            <Button Content="✕ FECHAR" Style="{StaticResource SecondaryButton}" Click="CloseNamingOverlay_Click" DockPanel.Dock="Right" VerticalAlignment="Center"/>
                        </DockPanel>

                        <ScrollViewer Grid.Row="1" VerticalScrollBarVisibility="Auto" Padding="0,0,4,0">
                            <StackPanel>
                                <DockPanel Margin="0,0,0,8" LastChildFill="False">
                                    <TextBlock Text="SEQUÊNCIA DE COMPOSIÇÃO" FontFamily="{StaticResource MonoFont}" FontSize="12" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" DockPanel.Dock="Left"/>
                                    <Button Content="LIMPAR PARÂMETROS" Style="{StaticResource SecondaryButton}" IsEnabled="{Binding HasActiveTokens}" Click="ClearTokens_Click" Padding="10,5" FontSize="11" DockPanel.Dock="Right"/>
                                </DockPanel>
                                <ItemsControl ItemsSource="{Binding ActiveTokens}" Margin="0,0,0,12">
                                    <ItemsControl.ItemsPanel>
                                        <ItemsPanelTemplate>
                                            <WrapPanel/>
                                        </ItemsPanelTemplate>
                                    </ItemsControl.ItemsPanel>
                                    <ItemsControl.ItemTemplate>
                                        <DataTemplate>
                                            <Border Background="{DynamicResource SurfaceBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Padding="10,5" Margin="0,0,6,6" SnapsToDevicePixels="True">
                                                <StackPanel Orientation="Horizontal">
                                                    <Button Content="‹" Tag="{Binding}" Click="MoveTokenLeft_Click" Padding="4,0" Margin="0,0,4,0" BorderThickness="0" Background="Transparent" Foreground="{DynamicResource TextSecondaryBrush}" FontSize="13" FontWeight="Bold" Cursor="Hand"/>
                                                    <TextBlock Text="{Binding DisplayChip}" FontFamily="{StaticResource SansFont}" FontSize="13" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                                                    <Button Content="›" Tag="{Binding}" Click="MoveTokenRight_Click" Padding="4,0" Margin="4,0,4,0" BorderThickness="0" Background="Transparent" Foreground="{DynamicResource TextSecondaryBrush}" FontSize="13" FontWeight="Bold" Cursor="Hand"/>
                                                    <Button Content="×" Tag="{Binding}" Click="RemoveToken_Click" Padding="4,0" Foreground="#DC2626" FontSize="13" FontWeight="Bold" BorderThickness="0" Background="Transparent" Cursor="Hand"/>
                                                </StackPanel>
                                            </Border>
                                        </DataTemplate>
                                    </ItemsControl.ItemTemplate>
                                </ItemsControl>

                                <DockPanel Margin="0,0,0,8" LastChildFill="False">
                                    <StackPanel Orientation="Horizontal" DockPanel.Dock="Left" VerticalAlignment="Center">
                                        <TextBlock Text="{Binding ParameterCountText}" FontFamily="{StaticResource MonoFont}" FontSize="11" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" Margin="0,0,10,0"/>
                                        <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" SnapsToDevicePixels="True">
                                            <StackPanel Orientation="Horizontal">
                                                <Button x:Name="BtnParamScopeAll" Content="TODOS" Style="{StaticResource SegmentButton}" Click="ParamScope_Click" Tag="ALL" Padding="9,5" FontSize="11"/>
                                                <Button x:Name="BtnParamScopeSheet" Content="FOLHA" Style="{StaticResource SegmentButton}" Click="ParamScope_Click" Tag="Folha" Padding="9,5" FontSize="11"/>
                                                <Button x:Name="BtnParamScopeView" Content="VISTA" Style="{StaticResource SegmentButton}" Click="ParamScope_Click" Tag="Vista" Padding="9,5" FontSize="11"/>
                                                <Button x:Name="BtnParamScopeProject" Content="PROJETO" Style="{StaticResource SegmentButton}" Click="ParamScope_Click" Tag="Projeto" Padding="9,5" FontSize="11"/>
                                                <Button x:Name="BtnParamScopeSystem" Content="SISTEMA" Style="{StaticResource SegmentButton}" Click="ParamScope_Click" Tag="Sistema" Padding="9,5" FontSize="11"/>
                                            </StackPanel>
                                        </Border>
                                    </StackPanel>

                                    <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center">
                                        <TextBox Style="{StaticResource SearchTextBoxStyle}" Text="{Binding ParameterSearchQuery, UpdateSourceTrigger=PropertyChanged}" Width="210" Margin="0,0,8,0" Tag="Buscar parâmetro..." ToolTip="Buscar parâmetro existente no projeto"/>
                                        <TextBox x:Name="CustomTextTokenBox" Width="115" Margin="0,0,4,0" FontFamily="{StaticResource SansFont}" Tag="Texto fixo..." ToolTip="Texto fixo"/>
                                        <Button Content="+ TEXTO" Style="{StaticResource SecondaryButton}" Click="AddCustomTextToken_Click" Height="34" Padding="10,0" FontSize="11"/>
                                    </StackPanel>
                                </DockPanel>

                                <!-- Lista Vertical Estruturada de Parâmetros do Projeto -->
                                <Border Background="{DynamicResource SurfaceAltBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="1" Margin="0,0,0,14" SnapsToDevicePixels="True">
                                    <Grid>
                                        <Grid.RowDefinitions>
                                            <RowDefinition Height="Auto"/>
                                            <RowDefinition Height="*"/>
                                        </Grid.RowDefinitions>

                                        <Border Grid.Row="0" Background="{DynamicResource SurfaceBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="0,0,0,1" Padding="12,8" SnapsToDevicePixels="True">
                                            <Grid>
                                                <Grid.ColumnDefinitions>
                                                    <ColumnDefinition Width="240"/>
                                                    <ColumnDefinition Width="95"/>
                                                    <ColumnDefinition Width="*"/>
                                                    <ColumnDefinition Width="106"/>
                                                </Grid.ColumnDefinitions>
                                                <TextBlock Grid.Column="0" Text="PARÂMETRO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}"/>
                                                <TextBlock Grid.Column="1" Text="ESCOPO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}"/>
                                                <TextBlock Grid.Column="2" Text="EXEMPLO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="8,0"/>
                                                <TextBlock Grid.Column="3" Text="AÇÃO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" HorizontalAlignment="Right"/>
                                            </Grid>
                                        </Border>

                                        <ListBox Grid.Row="1" ItemsSource="{Binding FilteredParameters}" Height="290" Background="Transparent" BorderThickness="0" ScrollViewer.CanContentScroll="False" VirtualizingPanel.ScrollUnit="Pixel" ScrollViewer.HorizontalScrollBarVisibility="Disabled">
                                            <ListBox.ItemContainerStyle>
                                                <Style TargetType="ListBoxItem">
                                                    <Setter Property="HorizontalContentAlignment" Value="Stretch"/>
                                                    <Setter Property="Padding" Value="0"/>
                                                    <Setter Property="Margin" Value="0"/>
                                                    <Setter Property="Background" Value="Transparent"/>
                                                </Style>
                                            </ListBox.ItemContainerStyle>
                                            <ListBox.ItemTemplate>
                                                <DataTemplate>
                                                    <Border Background="{DynamicResource AppBgBrush}" BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="0,0,0,1" Padding="12,8">
                                                        <Grid>
                                                            <Grid.ColumnDefinitions>
                                                                <ColumnDefinition Width="240"/>
                                                                <ColumnDefinition Width="95"/>
                                                                <ColumnDefinition Width="*"/>
                                                                <ColumnDefinition Width="106"/>
                                                            </Grid.ColumnDefinitions>
                                                            <TextBlock Grid.Column="0" Text="{Binding Name}" FontSize="13" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center" TextTrimming="CharacterEllipsis"/>
                                                            <Border Grid.Column="1" BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="1" Padding="6,2" HorizontalAlignment="Left" VerticalAlignment="Center">
                                                                <TextBlock Text="{Binding Scope}" FontSize="11" FontFamily="{StaticResource MonoFont}" Foreground="{DynamicResource TextSecondaryBrush}"/>
                                                            </Border>
                                                            <TextBlock Grid.Column="2" Text="{Binding DisplaySample}" FontFamily="{StaticResource MonoFont}" FontSize="12" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextTrimming="CharacterEllipsis" Margin="8,0"/>
                                                            <Button Grid.Column="3" Content="+ ADICIONAR" Tag="{Binding}" Style="{StaticResource SecondaryButton}" Click="AddProjectParameter_Click" Padding="8,4" FontSize="11" HorizontalAlignment="Right"/>
                                                        </Grid>
                                                    </Border>
                                                </DataTemplate>
                                            </ListBox.ItemTemplate>
                                        </ListBox>
                                    </Grid>
                                </Border>

                                <!-- Opções de Formatação -->
                                <Grid Margin="0,0,0,6">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="140"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="140"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="160"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="165"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock Text="CÓDIGO DO PROJETO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                        <TextBox Text="{Binding ActiveProfile.ProjectCode, UpdateSourceTrigger=PropertyChanged}" TextChanged="ProjectCode_TextChanged" FontWeight="Bold"/>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock Text="SEPARADOR" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                        <ComboBox SelectedValuePath="Tag" SelectedValue="{Binding ActiveProfile.Naming.Separator}" SelectionChanged="NamingCombo_Changed">
                                            <ComboBoxItem Content="Hífen (-)" Tag="-"/>
                                            <ComboBoxItem Content="Sublinhado (_)" Tag="_"/>
                                            <ComboBoxItem Content="Espaço + Hífen ( - )" Tag=" - "/>
                                            <ComboBoxItem Content="Ponto (.)" Tag="."/>
                                            <ComboBoxItem Content="Sem separador" Tag=""/>
                                        </ComboBox>
                                    </StackPanel>
                                    <StackPanel Grid.Column="4">
                                        <TextBlock Text="CAPITALIZAÇÃO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                        <ComboBox SelectedValuePath="Tag" SelectedValue="{Binding ActiveProfile.Naming.CaseMode}" SelectionChanged="NamingCombo_Changed">
                                            <ComboBoxItem Content="MAIÚSCULAS" Tag="upper"/>
                                            <ComboBoxItem Content="Original do Revit" Tag="original"/>
                                            <ComboBoxItem Content="Primeira Maiúscula" Tag="title"/>
                                            <ComboBoxItem Content="minúsculas" Tag="lower"/>
                                        </ComboBox>
                                    </StackPanel>
                                    <StackPanel Grid.Column="6">
                                        <TextBlock Text="SUBSTITUIR TEXTO" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                        <Grid>
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="*"/>
                                            </Grid.ColumnDefinitions>
                                            <TextBox Grid.Column="0" Text="{Binding ActiveProfile.Naming.ReplaceFrom, UpdateSourceTrigger=PropertyChanged}" TextChanged="NamingSetting_Changed" FontFamily="{StaticResource SansFont}" Tag="De" ToolTip="Texto original (De)"/>
                                            <TextBox Grid.Column="2" Text="{Binding ActiveProfile.Naming.ReplaceTo, UpdateSourceTrigger=PropertyChanged}" TextChanged="NamingSetting_Changed" FontFamily="{StaticResource SansFont}" Tag="Para" ToolTip="Substituir por (Para)"/>
                                        </Grid>
                                    </StackPanel>
                                    <CheckBox Grid.Column="8" Content="Limpar inválidos (\ / : *)" IsChecked="{Binding ActiveProfile.Naming.SanitizeChars}" Click="NamingCheck_Click" VerticalAlignment="Bottom" Margin="4,0,0,8"/>
                                </Grid>
                            </StackPanel>
                        </ScrollViewer>

                        <Border Grid.Row="2" BorderBrush="{DynamicResource BorderLightBrush}" BorderThickness="0,1,0,0" Padding="0,14,0,0" Margin="0,12,0,0" SnapsToDevicePixels="True">
                            <DockPanel LastChildFill="False">
                                <StackPanel Orientation="Horizontal" DockPanel.Dock="Left" VerticalAlignment="Center">
                                    <TextBlock Text="EXEMPLO GERADO:" FontFamily="{StaticResource MonoFont}" FontSize="12" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,10,0" VerticalAlignment="Center"/>
                                    <TextBlock Text="{Binding SamplePreviewText, StringFormat='{}{0}.pdf'}" FontFamily="{StaticResource MonoFont}" FontSize="15" FontWeight="Bold" Foreground="#FF4D00" MaxWidth="650" TextTrimming="CharacterEllipsis" VerticalAlignment="Center"/>
                                </StackPanel>
                                <Button Content="CONCLUIR" Style="{StaticResource PrimaryButton}" Click="CloseNamingOverlay_Click" DockPanel.Dock="Right"/>
                            </DockPanel>
                        </Border>
                    </Grid>
                </Border>
            </Border>

            <!-- Overlay Modal: Novo Perfil de Nomeação -->
            <Border x:Name="NewProfileOverlay" Grid.RowSpan="2" Background="#99141312" Visibility="Collapsed">
                <Border Background="{DynamicResource AppBgBrush}" BorderBrush="{DynamicResource BorderBrush}" BorderThickness="2" Width="430" Padding="24" HorizontalAlignment="Center" VerticalAlignment="Center">
                    <StackPanel>
                        <TextBlock Text="NOVO PERFIL DE NOMENCLATURA" FontFamily="{StaticResource DisplayFont}" FontSize="17" FontWeight="ExtraBold" TextOptions.TextFormattingMode="Ideal" TextOptions.TextRenderingMode="Auto" Margin="0,0,0,12"/>
                        <TextBlock Text="SEQUÊNCIA ATUAL:" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                        <TextBlock Text="{Binding ActiveSequenceText}" FontFamily="{StaticResource MonoFont}" FontSize="12" TextWrapping="Wrap" Margin="0,0,0,14"/>
                        <TextBlock Text="NOME DO PERFIL:" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                        <TextBox x:Name="NewProfileNameBox" Margin="0,0,0,18"/>
                        <StackPanel Orientation="Horizontal" HorizontalAlignment="Right">
                            <Button Content="CANCELAR" Style="{StaticResource SecondaryButton}" Click="CancelNewProfile_Click" Margin="0,0,8,0"/>
                            <Button Content="SALVAR PERFIL" Style="{StaticResource PrimaryButton}" Click="ConfirmNewProfile_Click"/>
                        </StackPanel>
                    </StackPanel>
                </Border>
            </Border>
        </Grid>
    </Border>
</Window>`,
    },
    {
      path: 'Views/MainWindow.xaml.cs',
      language: 'csharp',
      summary: 'Code-behind da janela WPF conectando painel único de exportação, Configurações flutuante (Geral | PDF | DWG), modal Personalizar Nome, modal Painel de Filas e seletor de tema segmentado.',
      content: `using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using Autodesk.Revit.UI;
using Microsoft.Win32;
using SheetFlow.Models;
using SheetFlow.ViewModels;

namespace SheetFlow.Views
{
    public partial class MainWindow : Window
    {
        private readonly ExporterViewModel _viewModel;
        private bool _isSidebarOpen;
        private string _activeAuxTab = "general";
        private DoubleAnimation? _activeSidebarAnim;
        private DataGrid? _resizingGrid;
        private int _resizingLeftColIndex = -1;
        private double _resizeStartMouseX;
        private double _resizeInitialLeftPx;
        private readonly Dictionary<ScrollViewer, double> _smoothTargetOffsets = new();
        private readonly List<ScrollViewer> _smoothFinishedCache = new();
        private bool _isSmoothRenderingHooked;
        private bool _isApplyingSmoothOffset;

        public MainWindow(ExporterViewModel viewModel)
        {
            InitializeComponent();
            _viewModel = viewModel;
            DataContext = _viewModel;

            ApplyInterfaceTheme(_viewModel.ActiveProfile.ThemeMode);
            UpdateAuxiliaryTab("general");
            UpdateKindFilterHighlight("sheet");
            UpdateQueueFilterHighlight("ALL");
            UpdateParamScopeHighlight("ALL");

            foreach (var grid in new[] { MainSheetsGrid, QueueJobsGrid })
            {
                grid.AddHandler(Thumb.DragStartedEvent, new DragStartedEventHandler(ColumnResizeGripper_DragStarted));
                grid.AddHandler(Thumb.DragDeltaEvent, new DragDeltaEventHandler(ColumnResizeGripper_DragDelta));
                grid.AddHandler(Thumb.DragCompletedEvent, new DragCompletedEventHandler(ColumnResizeGripper_DragCompleted));
                grid.Loaded += (_, _) => HideLastColumnResizeGripper(grid);
            }

            AddHandler(UIElement.PreviewMouseWheelEvent, new MouseWheelEventHandler(Window_PreviewMouseWheel), true);
            AddHandler(ScrollViewer.ScrollChangedEvent, new ScrollChangedEventHandler(Window_ScrollChanged), true);
            Closed += (_, _) =>
            {
                if (_isSmoothRenderingHooked)
                {
                    CompositionTarget.Rendering -= SmoothScroll_Rendering;
                    _isSmoothRenderingHooked = false;
                }
            };

            StateChanged += MainWindow_StateChanged;
            PreviewKeyDown += MainWindow_PreviewKeyDown;
        }

        private void MainWindow_PreviewKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Escape)
            {
                if (NewProfileOverlay.Visibility == Visibility.Visible)
                {
                    NewProfileOverlay.Visibility = Visibility.Collapsed;
                    e.Handled = true;
                }
                else if (NamingOverlay.Visibility == Visibility.Visible)
                {
                    NamingOverlay.Visibility = Visibility.Collapsed;
                    e.Handled = true;
                }
                else if (QueueOverlay.Visibility == Visibility.Visible)
                {
                    QueueOverlay.Visibility = Visibility.Collapsed;
                    e.Handled = true;
                }
                else if (_isSidebarOpen)
                {
                    SetSidebarOpen(false);
                    e.Handled = true;
                }
            }
        }

        private void OpenSidebar_Click(object sender, RoutedEventArgs e)
            => SetSidebarOpen(!_isSidebarOpen);

        private void CloseSidebar_Click(object sender, RoutedEventArgs e)
            => SetSidebarOpen(false);

        private void CloseSidebarBackdrop_Click(object sender, MouseButtonEventArgs e)
            => SetSidebarOpen(false);

        private void SetSidebarOpen(bool open)
        {
            if (_isSidebarOpen == open) return;
            _isSidebarOpen = open;
            MainWorkspaceContainer.IsHitTestVisible = !open;

            if (open)
            {
                SidebarOverlayHost.Visibility = Visibility.Visible;
            }

            // Cache GPU temporário apenas durante o movimento para eliminar lag de renderização no Revit
            SidebarPanel.CacheMode = new BitmapCache { EnableClearType = true };

            var duration = TimeSpan.FromMilliseconds(open ? 300 : 260);
            var easing = new QuarticEase { EasingMode = open ? EasingMode.EaseOut : EasingMode.EaseInOut };

            var slideAnim = new DoubleAnimation(SidebarTransform.X, open ? 0 : 380, duration)
            {
                EasingFunction = easing
            };
            Timeline.SetDesiredFrameRate(slideAnim, 60);
            _activeSidebarAnim = slideAnim;

            slideAnim.Completed += (_, _) =>
            {
                if (!ReferenceEquals(_activeSidebarAnim, slideAnim)) return;
                SidebarPanel.CacheMode = null;
                if (!_isSidebarOpen)
                {
                    SidebarOverlayHost.Visibility = Visibility.Collapsed;
                }
            };
            SidebarTransform.BeginAnimation(TranslateTransform.XProperty, slideAnim);

            var backdropAnim = new DoubleAnimation(SidebarBackdrop.Opacity, open ? 1 : 0, duration)
            {
                EasingFunction = easing
            };
            Timeline.SetDesiredFrameRate(backdropAnim, 60);
            SidebarBackdrop.BeginAnimation(UIElement.OpacityProperty, backdropAnim);
        }

        private void MainWindow_StateChanged(object? sender, EventArgs e)
        {
            bool isMax = WindowState == WindowState.Maximized;
            RootFrame.Margin = isMax ? new Thickness(7) : new Thickness(0);
            RootFrame.BorderThickness = isMax ? new Thickness(0) : new Thickness(1);
            BtnMaximizeRestore.Content = isMax ? "❐" : "□";
            BtnMaximizeRestore.ToolTip = isMax ? "Restaurar" : "Maximizar";
        }

        private void MinimizeWindow_Click(object sender, RoutedEventArgs e)
            => WindowState = WindowState.Minimized;

        private void MaximizeRestoreWindow_Click(object sender, RoutedEventArgs e)
            => WindowState = WindowState == WindowState.Maximized ? WindowState.Normal : WindowState.Maximized;

        private void CloseWindow_Click(object sender, RoutedEventArgs e)
            => Close();

        private void ThemeButton_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is string tag &&
                Enum.TryParse<InterfaceThemeMode>(tag, out var mode))
            {
                _viewModel.ActiveProfile.ThemeMode = mode;
                _viewModel.SaveDefaultProfile();
                ApplyInterfaceTheme(mode);
            }
        }

        private void ApplyInterfaceTheme(InterfaceThemeMode mode)
        {
            bool useDark = mode switch
            {
                InterfaceThemeMode.Dark => true,
                InterfaceThemeMode.Light => false,
                _ => UIThemeManager.CurrentTheme == UITheme.Dark
            };

            Resources["AppBgBrush"] = BrushFromHex(useDark ? "#141312" : "#F2EFEB");
            Resources["SurfaceBrush"] = BrushFromHex(useDark ? "#1C1A18" : "#FAF8F5");
            Resources["SurfaceAltBrush"] = BrushFromHex(useDark ? "#23201D" : "#FFFFFF");
            Resources["BorderBrush"] = BrushFromHex(useDark ? "#F2EFEB" : "#1A1A1A");
            Resources["BorderLightBrush"] = BrushFromHex(useDark ? "#383430" : "#DCD7D0");
            Resources["TextPrimaryBrush"] = BrushFromHex(useDark ? "#F2EFEB" : "#1A1A1A");
            Resources["TextSecondaryBrush"] = BrushFromHex(useDark ? "#A8A29B" : "#5C5852");
            Resources["InputBgBrush"] = BrushFromHex(useDark ? "#1C1A18" : "#FFFFFF");
            Resources["HoverBgBrush"] = BrushFromHex(useDark ? "#2A2723" : "#E7E2DC");
            Resources["SelectedBgBrush"] = BrushFromHex(useDark ? "#422014" : "#FCE4DA");

            AutoThemeRevitHint.Visibility = mode == InterfaceThemeMode.Auto ? Visibility.Visible : Visibility.Collapsed;

            UpdateThemeButtonsHighlight(mode);
            UpdateAuxiliaryTab(_activeAuxTab);
            UpdateKindFilterHighlight(_viewModel.KindFilter);
            UpdateQueueFilterHighlight(_viewModel.QueueFormatFilter);
            UpdateParamScopeHighlight(_viewModel.ParameterScopeFilter);
        }

        private void UpdateThemeButtonsHighlight(InterfaceThemeMode mode)
        {
            var ink = (Brush)Resources["BorderBrush"];
            var bg = (Brush)Resources["AppBgBrush"];
            var secondary = (Brush)Resources["TextSecondaryBrush"];

            BtnThemeLight.Background = mode == InterfaceThemeMode.Light ? ink : Brushes.Transparent;
            BtnThemeLight.Foreground = mode == InterfaceThemeMode.Light ? bg : secondary;
            BtnThemeDark.Background = mode == InterfaceThemeMode.Dark ? ink : Brushes.Transparent;
            BtnThemeDark.Foreground = mode == InterfaceThemeMode.Dark ? bg : secondary;
            BtnThemeAuto.Background = mode == InterfaceThemeMode.Auto ? ink : Brushes.Transparent;
            BtnThemeAuto.Foreground = mode == InterfaceThemeMode.Auto ? bg : secondary;
        }

        private void AuxTab_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is string tab)
            {
                UpdateAuxiliaryTab(tab);
            }
        }

        private void UpdateAuxiliaryTab(string tab)
        {
            _activeAuxTab = tab;
            AuxGeneralPanel.Visibility = tab == "general" ? Visibility.Visible : Visibility.Collapsed;
            AuxPdfPanel.Visibility = tab == "pdf" ? Visibility.Visible : Visibility.Collapsed;
            AuxDwgPanel.Visibility = tab == "dwg" ? Visibility.Visible : Visibility.Collapsed;

            var activeBg = BrushFromHex("#FF4D00");
            var white = Brushes.White;
            var secondary = (Brush)Resources["TextSecondaryBrush"];

            BtnAuxTabGeneral.Background = tab == "general" ? activeBg : Brushes.Transparent;
            BtnAuxTabGeneral.Foreground = tab == "general" ? white : secondary;
            BtnAuxTabPdf.Background = tab == "pdf" ? activeBg : Brushes.Transparent;
            BtnAuxTabPdf.Foreground = tab == "pdf" ? white : secondary;
            BtnAuxTabDwg.Background = tab == "dwg" ? activeBg : Brushes.Transparent;
            BtnAuxTabDwg.Foreground = tab == "dwg" ? white : secondary;
        }

        private void FormatCheckbox_Click(object sender, RoutedEventArgs e)
        {
            _viewModel.NotifyCanExportChanged();
            _viewModel.SaveDefaultProfile();
        }

        private static SolidColorBrush BrushFromHex(string hex)
            => new((Color)ColorConverter.ConvertFromString(hex));

        private void FilterKind_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is string kind)
            {
                _viewModel.KindFilter = kind;
                UpdateKindFilterHighlight(kind);
            }
        }

        private void UpdateKindFilterHighlight(string activeKind)
        {
            var ink = (Brush)Resources["BorderBrush"];
            var bg = (Brush)Resources["AppBgBrush"];
            var secondary = (Brush)Resources["TextSecondaryBrush"];

            BtnFilterSheet.Background = activeKind == "sheet" ? ink : Brushes.Transparent;
            BtnFilterSheet.Foreground = activeKind == "sheet" ? bg : secondary;
            BtnFilterView.Background = activeKind == "view" ? ink : Brushes.Transparent;
            BtnFilterView.Foreground = activeKind == "view" ? bg : secondary;
            BtnFilterAll.Background = activeKind == "all" ? ink : Brushes.Transparent;
            BtnFilterAll.Foreground = activeKind == "all" ? bg : secondary;
        }

        private void UpdateQueueFilterHighlight(string activeFmt)
        {
            var ink = (Brush)Resources["BorderBrush"];
            var bg = (Brush)Resources["AppBgBrush"];
            var secondary = (Brush)Resources["TextSecondaryBrush"];

            BtnQueueAll.Background = activeFmt == "ALL" ? ink : Brushes.Transparent;
            BtnQueueAll.Foreground = activeFmt == "ALL" ? bg : secondary;
            BtnQueuePdf.Background = activeFmt == "PDF" ? ink : Brushes.Transparent;
            BtnQueuePdf.Foreground = activeFmt == "PDF" ? bg : secondary;
            BtnQueueDwg.Background = activeFmt == "DWG" ? ink : Brushes.Transparent;
            BtnQueueDwg.Foreground = activeFmt == "DWG" ? bg : secondary;
        }

        private void ParamScope_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is string scope)
            {
                _viewModel.ParameterScopeFilter = scope;
                UpdateParamScopeHighlight(scope);
            }
        }

        private void UpdateParamScopeHighlight(string activeScope)
        {
            var activeBg = BrushFromHex("#FF4D00");
            var transparent = Brushes.Transparent;
            var white = Brushes.White;
            var secondary = (Brush)Resources["TextSecondaryBrush"];

            BtnParamScopeAll.Background = activeScope == "ALL" ? activeBg : transparent;
            BtnParamScopeAll.Foreground = activeScope == "ALL" ? white : secondary;
            BtnParamScopeSheet.Background = activeScope == "Folha" ? activeBg : transparent;
            BtnParamScopeSheet.Foreground = activeScope == "Folha" ? white : secondary;
            BtnParamScopeView.Background = activeScope == "Vista" ? activeBg : transparent;
            BtnParamScopeView.Foreground = activeScope == "Vista" ? white : secondary;
            BtnParamScopeProject.Background = activeScope == "Projeto" ? activeBg : transparent;
            BtnParamScopeProject.Foreground = activeScope == "Projeto" ? white : secondary;
            BtnParamScopeSystem.Background = activeScope == "Sistema" ? activeBg : transparent;
            BtnParamScopeSystem.Foreground = activeScope == "Sistema" ? white : secondary;
        }

        private void OpenNamingOverlay_Click(object sender, RoutedEventArgs e)
            => NamingOverlay.Visibility = Visibility.Visible;

        private void CloseNamingOverlay_Click(object sender, RoutedEventArgs e)
            => NamingOverlay.Visibility = Visibility.Collapsed;

        private void NamingOverlayBackdrop_Click(object sender, MouseButtonEventArgs e)
            => NamingOverlay.Visibility = Visibility.Collapsed;

        private void NamingOverlayCard_Click(object sender, MouseButtonEventArgs e)
            => e.Handled = true;

        private void ClearTokens_Click(object sender, RoutedEventArgs e)
            => _viewModel.ClearNamingTokens();

        private void AddProjectParameter_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is ProjectParameterInfo param)
            {
                _viewModel.AddProjectParameterToken(param);
            }
        }

        private void AddCustomTextToken_Click(object sender, RoutedEventArgs e)
        {
            string text = CustomTextTokenBox.Text.Trim();
            if (string.IsNullOrEmpty(text)) return;
            _viewModel.AddNamingToken("text", "Texto Fixo", customText: text);
            CustomTextTokenBox.Text = string.Empty;
        }

        private void MoveTokenLeft_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is NamingToken token) _viewModel.MoveNamingToken(token, -1);
        }

        private void MoveTokenRight_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is NamingToken token) _viewModel.MoveNamingToken(token, 1);
        }

        private void RemoveToken_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is NamingToken token) _viewModel.RemoveNamingToken(token);
        }

        private void ProjectCode_TextChanged(object sender, TextChangedEventArgs e)
            => _viewModel?.RefreshPreviews();

        private void NamingSetting_Changed(object sender, TextChangedEventArgs e)
            => _viewModel?.RefreshPreviews();

        private void NamingCombo_Changed(object sender, SelectionChangedEventArgs e)
            => _viewModel?.RefreshPreviews();

        private void NamingCheck_Click(object sender, RoutedEventArgs e)
            => _viewModel?.RefreshPreviews();

        private void HeaderSelectAll_Click(object sender, RoutedEventArgs e) => _viewModel.ToggleSelectAllVisible();
        private void SelectAll_Click(object sender, RoutedEventArgs e) => _viewModel.SelectAllVisible();
        private void InvertSelection_Click(object sender, RoutedEventArgs e) => _viewModel.InvertVisible();
        private void ClearSelection_Click(object sender, RoutedEventArgs e) => _viewModel.ClearSelection();
        private void ItemCheckBox_Click(object sender, RoutedEventArgs e) => _viewModel.NotifySelectionChanged();

        private void Window_PreviewMouseWheel(object sender, MouseWheelEventArgs e)
        {
            if (e.Delta == 0) return;

            DependencyObject? current = e.OriginalSource as DependencyObject;
            ScrollViewer? targetSv = null;

            while (current != null)
            {
                if (current is ScrollViewer sv && sv.ScrollableHeight > 0.5)
                {
                    double currentTarget = _smoothTargetOffsets.TryGetValue(sv, out double existing)
                        ? existing
                        : sv.VerticalOffset;
                    bool canScrollUp = e.Delta > 0 && currentTarget > 0.5;
                    bool canScrollDown = e.Delta < 0 && currentTarget < sv.ScrollableHeight - 0.5;
                    if (canScrollUp || canScrollDown)
                    {
                        targetSv = sv;
                        break;
                    }
                }
                current = current is Visual || current is System.Windows.Media.Media3D.Visual3D
                    ? VisualTreeHelper.GetParent(current)
                    : LogicalTreeHelper.GetParent(current);
            }

            if (targetSv == null) return;

            double baseOffset = _smoothTargetOffsets.TryGetValue(targetSv, out double activeTarget)
                ? activeTarget
                : targetSv.VerticalOffset;
            double nextTarget = Math.Max(0, Math.Min(targetSv.ScrollableHeight, baseOffset - e.Delta * 0.6));
            _smoothTargetOffsets[targetSv] = nextTarget;

            if (!_isSmoothRenderingHooked)
            {
                _isSmoothRenderingHooked = true;
                CompositionTarget.Rendering += SmoothScroll_Rendering;
            }
            e.Handled = true;
        }

        private void Window_ScrollChanged(object sender, ScrollChangedEventArgs e)
        {
            if (!_isApplyingSmoothOffset && e.VerticalChange != 0 && e.OriginalSource is ScrollViewer sv)
            {
                _smoothTargetOffsets.Remove(sv);
            }
        }

        private void SmoothScroll_Rendering(object? sender, EventArgs e)
        {
            if (_smoothTargetOffsets.Count == 0)
            {
                CompositionTarget.Rendering -= SmoothScroll_Rendering;
                _isSmoothRenderingHooked = false;
                return;
            }

            _isApplyingSmoothOffset = true;
            try
            {
                _smoothFinishedCache.Clear();
                foreach (var kvp in _smoothTargetOffsets)
                {
                    var sv = kvp.Key;
                    double target = Math.Max(0, Math.Min(sv.ScrollableHeight, kvp.Value));
                    double current = sv.VerticalOffset;
                    double diff = target - current;
                    if (Math.Abs(diff) <= 0.6)
                    {
                        sv.ScrollToVerticalOffset(target);
                        _smoothFinishedCache.Add(sv);
                    }
                    else
                    {
                        sv.ScrollToVerticalOffset(current + diff * 0.25);
                    }
                }

                foreach (var done in _smoothFinishedCache)
                {
                    _smoothTargetOffsets.Remove(done);
                }
            }
            finally
            {
                _isApplyingSmoothOffset = false;
            }
        }

        private void ColumnResizeGripper_DragStarted(object sender, DragStartedEventArgs e)
        {
            if (e.OriginalSource is not Thumb thumb || thumb.Name != "PART_ColResizeGripper") return;
            var header = FindVisualParent<DataGridColumnHeader>(thumb);
            var grid = FindVisualParent<DataGrid>(thumb);
            if (header?.Column == null || grid == null) return;

            int idx = grid.Columns.IndexOf(header.Column);
            if (idx < 0 || idx >= grid.Columns.Count - 1) return;

            // Trava todas as colunas em pixels exatos: redimensionar uma coluna move as colunas à direita sem alterar seus tamanhos
            foreach (var col in grid.Columns)
            {
                if (!col.Width.IsAbsolute)
                {
                    double w = col.ActualWidth > 0 ? col.ActualWidth : Math.Max(42, col.MinWidth);
                    col.Width = new DataGridLength(w, DataGridLengthUnitType.Pixel);
                }
            }

            _resizingGrid = grid;
            _resizingLeftColIndex = idx;
            _resizeStartMouseX = Mouse.GetPosition(grid).X;
            _resizeInitialLeftPx = grid.Columns[idx].ActualWidth;
            e.Handled = true;
        }

        private void ColumnResizeGripper_DragDelta(object sender, DragDeltaEventArgs e)
        {
            if (_resizingGrid == null || _resizingLeftColIndex < 0 || _resizingLeftColIndex >= _resizingGrid.Columns.Count - 1)
                return;

            var leftCol = _resizingGrid.Columns[_resizingLeftColIndex];
            double minLeft = Math.Max(42, leftCol.MinWidth);

            double deltaPx = Mouse.GetPosition(_resizingGrid).X - _resizeStartMouseX;
            double newLeftPx = Math.Max(minLeft, _resizeInitialLeftPx + deltaPx);

            leftCol.Width = new DataGridLength(newLeftPx, DataGridLengthUnitType.Pixel);
            e.Handled = true;
        }

        private void ColumnResizeGripper_DragCompleted(object sender, DragCompletedEventArgs e)
        {
            _resizingGrid = null;
            _resizingLeftColIndex = -1;
        }

        private static void HideLastColumnResizeGripper(DataGrid grid)
        {
            int lastDisplayIndex = grid.Columns.Count - 1;
            HideLastGripperRecursive(grid, lastDisplayIndex);
        }

        private static void HideLastGripperRecursive(DependencyObject parent, int lastDisplayIndex)
        {
            int count = VisualTreeHelper.GetChildrenCount(parent);
            for (int i = 0; i < count; i++)
            {
                DependencyObject child = VisualTreeHelper.GetChild(parent, i);
                if (child is DataGridColumnHeader header && header.DisplayIndex == lastDisplayIndex)
                {
                    if (header.Template?.FindName("PART_ColResizeGripper", header) is Thumb gripper)
                    {
                        gripper.Visibility = Visibility.Collapsed;
                    }
                    continue;
                }
                HideLastGripperRecursive(child, lastDisplayIndex);
            }
        }

        private static T? FindVisualParent<T>(DependencyObject? child) where T : DependencyObject
        {
            while (child != null)
            {
                if (child is T target) return target;
                child = VisualTreeHelper.GetParent(child);
            }
            return null;
        }

        private void NewProfile_Click(object sender, RoutedEventArgs e)
        {
            NewProfileNameBox.Text = string.Empty;
            NewProfileOverlay.Visibility = Visibility.Visible;
            NewProfileNameBox.Focus();
        }

        private void CancelNewProfile_Click(object sender, RoutedEventArgs e)
            => NewProfileOverlay.Visibility = Visibility.Collapsed;

        private void ConfirmNewProfile_Click(object sender, RoutedEventArgs e)
        {
            _viewModel.CreateNamingProfile(NewProfileNameBox.Text);
            NewProfileOverlay.Visibility = Visibility.Collapsed;
        }

        private void SaveProfile_Click(object sender, RoutedEventArgs e) => _viewModel.SaveActiveNamingProfile();
        private void DeleteProfile_Click(object sender, RoutedEventArgs e) => _viewModel.DeleteActiveNamingProfile();

        private void OpenQueueOverlay_Click(object sender, RoutedEventArgs e)
        {
            if (_viewModel.QueueJobs.Count == 0) _viewModel.BuildQueueFromSelection();
            QueueOverlay.Visibility = Visibility.Visible;
        }

        private void CloseQueueOverlay_Click(object sender, RoutedEventArgs e)
            => QueueOverlay.Visibility = Visibility.Collapsed;

        private void QueueOverlayBackdrop_Click(object sender, MouseButtonEventArgs e)
            => QueueOverlay.Visibility = Visibility.Collapsed;

        private void QueueOverlayCard_Click(object sender, MouseButtonEventArgs e)
            => e.Handled = true;

        private void BrowseFolder_Click(object sender, RoutedEventArgs e)
        {
            var dialog = new OpenFolderDialog
            {
                Title = "Selecionar Pasta de Exportação",
                InitialDirectory = Directory.Exists(_viewModel.ActiveProfile.OutputFolder)
                    ? _viewModel.ActiveProfile.OutputFolder
                    : Environment.GetFolderPath(Environment.SpecialFolder.Desktop)
            };

            if (dialog.ShowDialog() == true)
            {
                _viewModel.ActiveProfile.OutputFolder = dialog.FolderName;
                _viewModel.SaveDefaultProfile();
                _viewModel.BuildQueueFromSelection();
            }
        }

        private void OpenFolder_Click(object sender, RoutedEventArgs e)
        {
            string folder = _viewModel.ActiveProfile.OutputFolder;
            if (Directory.Exists(folder))
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = "explorer.exe",
                    Arguments = $"\\"{folder}\\"",
                    UseShellExecute = true
                });
            }
            else
            {
                _viewModel.StatusMessage = $"Pasta ainda não existe: {folder}";
            }
        }

        private void QueueFilter_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is string fmt)
            {
                _viewModel.QueueFormatFilter = fmt;
                UpdateQueueFilterHighlight(fmt);
            }
        }

        private void ExportFromMain_Click(object sender, RoutedEventArgs e)
        {
            _viewModel.BuildQueueFromSelection();
            _viewModel.StartBatchExport();
        }

        private void QuickExport_Click(object sender, RoutedEventArgs e)
        {
            _viewModel.QuickExport();
            QueueOverlay.Visibility = Visibility.Visible;
        }

        private void BuildQueue_Click(object sender, RoutedEventArgs e) => _viewModel.BuildQueueFromSelection();
        private void StartExport_Click(object sender, RoutedEventArgs e) => _viewModel.StartBatchExport();
        private void PauseExport_Click(object sender, RoutedEventArgs e) => _viewModel.TogglePauseExport();
        private void CancelExport_Click(object sender, RoutedEventArgs e) => _viewModel.CancelExport();
    }
}`,
    },
    {
      path: 'Installer/Gerar-Instalador.bat',
      language: 'batch',
      summary: 'Atalho com 1 clique para compilar o plugin, gerar o Instalador Portátil e (se Inno Setup 6 estiver instalado) criar o executável SheetFlow-Setup-v1.0.0.exe.',
      content: `@echo off
setlocal
title SheetFlow - Gerador de Instalador para Revit 2025+
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Gerar-Instalador.ps1"
if errorlevel 1 (
  echo.
  echo [ERRO] Falha ao gerar o instalador. Verifique as mensagens acima.
  pause
  exit /b 1
)
echo.
pause`,
    },
    {
      path: 'Installer/Gerar-Instalador.ps1',
      language: 'powershell',
      summary: 'Script PowerShell que detecta Revit 2025/2026 (.NET 8 ou .NET 10), compila em Release x64 com fontes embutidas e gera o pacote portátil + SheetFlow-Setup-v1.0.0.exe.',
      content: `$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$CsprojPath = Join-Path $RootDir "SheetFlow.csproj"
$DistDir = Join-Path $RootDir "Dist"
$PortableDir = Join-Path $DistDir "SheetFlow-Instalador-Portatil"
$PayloadDir = Join-Path $PortableDir "Payload"
$FontsDestDir = Join-Path $PortableDir "Fonts"
$FontsSourceDir = Join-Path $RootDir "Assets\\Fonts"

Write-Host "============================================================" -ForegroundColor DarkGray
Write-Host "  SHEETFLOW - GERADOR DE INSTALADOR (REVIT 2025 / 2026)" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor DarkGray

if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    throw "SDK do .NET nao encontrado. Instale o .NET 8/10 SDK na maquina de compilacao."
}

# Detecta automaticamente Revit 2025 ou 2026 e o TargetFramework correspondente
$RevitVersion = $null
$TargetFramework = "net10.0-windows"

foreach ($ver in @("2026", "2025")) {
    $revitApi = "C:\\Program Files\\Autodesk\\Revit $ver\\RevitAPI.dll"
    if (Test-Path $revitApi) {
        $RevitVersion = $ver
        $runtimeCfg = "C:\\Program Files\\Autodesk\\Revit $ver\\Revit.runtimeconfig.json"
        if (Test-Path $runtimeCfg) {
            $cfgText = Get-Content $runtimeCfg -Raw
            if ($cfgText -match "net8\\.0") {
                $TargetFramework = "net8.0-windows"
            } elseif ($cfgText -match "net10\\.0") {
                $TargetFramework = "net10.0-windows"
            }
        } elseif ($ver -eq "2025") {
            # Revit 2025.0-2025.4 usa net8; se .NET 10 nao estiver disponivel, usa net8
            $sdks = & dotnet --list-sdks 2>$null | Out-String
            if ($sdks -notmatch "10\\.0\\.") {
                $TargetFramework = "net8.0-windows"
            }
        }
        break
    }
}

if (-not $RevitVersion) {
    throw "Nenhuma instalacao do Autodesk Revit 2025 ou 2026 encontrada em C:\\Program Files\\Autodesk\\ para referenciar RevitAPI.dll na compilacao."
}

Write-Host "Revit de referencia: $RevitVersion ($TargetFramework)" -ForegroundColor Cyan
Write-Host "Compilando SheetFlow em Release | x64..." -ForegroundColor Cyan

& dotnet build $CsprojPath -c Release -p:RevitVersion=$RevitVersion -p:TargetFramework=$TargetFramework -p:SkipRevitPostBuild=true
if ($LASTEXITCODE -ne 0) {
    throw "Falha na compilacao dotnet build."
}

$BuildOutDir = Join-Path $RootDir "bin\\Release\\$TargetFramework"
if (-not (Test-Path (Join-Path $BuildOutDir "SheetFlow.dll"))) {
    throw "SheetFlow.dll nao encontrada em $BuildOutDir"
}

Write-Host "Montando Instalador Portatil em: $PortableDir" -ForegroundColor Cyan
if (Test-Path $PortableDir) { Remove-Item $PortableDir -Recurse -Force }
New-Item -ItemType Directory -Path $PayloadDir -Force | Out-Null
New-Item -ItemType Directory -Path $FontsDestDir -Force | Out-Null

Copy-Item (Join-Path $BuildOutDir "SheetFlow.dll") $PayloadDir -Force
Copy-Item (Join-Path $BuildOutDir "SheetFlow.deps.json") $PayloadDir -Force
Copy-Item (Join-Path $RootDir "default-profile.json") $PayloadDir -Force
Copy-Item (Join-Path $RootDir "SheetFlow.addin") $PortableDir -Force

if (Test-Path $FontsSourceDir) {
    Copy-Item (Join-Path $FontsSourceDir "*.ttf") $FontsDestDir -Force
}

Copy-Item (Join-Path $PSScriptRoot "Instalar-Nesta-Maquina.ps1") (Join-Path $PortableDir "Instalar-Nesta-Maquina.ps1") -Force

$installBat = @'
@echo off
setlocal
title Instalar SheetFlow no Revit
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Instalar-Nesta-Maquina.ps1"
pause
'@
Set-Content -Path (Join-Path $PortableDir "INSTALAR.bat") -Value $installBat -Encoding ASCII

$uninstallBat = @'
@echo off
setlocal
title Desinstalar SheetFlow do Revit
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Instalar-Nesta-Maquina.ps1" -Uninstall
pause
'@
Set-Content -Path (Join-Path $PortableDir "DESINSTALAR.bat") -Value $uninstallBat -Encoding ASCII

Write-Host "[OK] Instalador Portatil criado em: $PortableDir" -ForegroundColor Green
Write-Host "     -> Copie essa pasta para qualquer outro PC e execute INSTALAR.bat." -ForegroundColor Gray

# Tenta compilar instalador .EXE unico via Inno Setup 6 (se instalado)
$IsccCandidates = @(
    "\${env:ProgramFiles(x86)}\\Inno Setup 6\\ISCC.exe",
    "$env:ProgramFiles\\Inno Setup 6\\ISCC.exe",
    "$env:LOCALAPPDATA\\Programs\\Inno Setup 6\\ISCC.exe"
)
$IsccPath = $IsccCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if ($IsccPath) {
    Write-Host "Inno Setup 6 encontrado! Gerando executavel unico..." -ForegroundColor Cyan
    $IssFile = Join-Path $PSScriptRoot "SheetFlowInstaller.iss"
    & $IsccPath "/DPayloadDir=$PortableDir" "/DOutputDir=$DistDir" $IssFile
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Instalador .EXE gerado com sucesso em: $DistDir\\SheetFlow-Setup-v1.0.0.exe" -ForegroundColor Green
    } else {
        Write-Warning "ISCC retornou erro ao gerar o .EXE. O Instalador Portatil continua pronto em $PortableDir."
    }
} else {
    Write-Host ""
    Write-Host "[INFO] Inno Setup 6 nao encontrado neste PC." -ForegroundColor Yellow
    Write-Host "       1) Voce ja pode usar a pasta 'Dist\\SheetFlow-Instalador-Portatil' em qualquer outra maquina (basta rodar INSTALAR.bat)." -ForegroundColor Yellow
    Write-Host "       2) Se preferir um arquivo .EXE unico, instale o Inno Setup 6 (jrsoftware.org) e rode Gerar-Instalador.bat novamente." -ForegroundColor Yellow
}
`,
    },
    {
      path: 'Installer/Instalar-Nesta-Maquina.ps1',
      language: 'powershell',
      summary: 'Instalador portátil para executar em qualquer outra máquina Windows (não exige Visual Studio nem .NET SDK). Instala fontes Syne, Roboto Mono e Plus Jakarta Sans + Add-in no Revit 2025/2026.',
      content: `param(
    [switch]$Uninstall
)

$ErrorActionPreference = "Stop"

# Garante elevacao como Administrador (necessario para ProgramData e Fontes do Windows)
$currentIdentity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($currentIdentity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Solicitando permissao de Administrador..." -ForegroundColor Yellow
    $argList = "-NoProfile -ExecutionPolicy Bypass -File \`"$PSCommandPath\`""
    if ($Uninstall) { $argList += " -Uninstall" }
    Start-Process powershell.exe -Verb RunAs -ArgumentList $argList -Wait
    exit
}

# Verifica se o Revit esta aberto
$revitProc = Get-Process -Name "Revit" -ErrorAction SilentlyContinue
if ($revitProc) {
    Write-Warning "Feche o Autodesk Revit antes de continuar e execute novamente."
    exit 1
}

$TargetVersions = @("2025", "2026")
$InstalledTargets = @()

foreach ($ver in $TargetVersions) {
    $progFilesPath = "C:\\Program Files\\Autodesk\\Revit $ver"
    $addinsRoot = Join-Path $env:ProgramData "Autodesk\\Revit\\Addins\\$ver"
    if ((Test-Path $progFilesPath) -or (Test-Path $addinsRoot)) {
        $InstalledTargets += $ver
    }
}

if ($InstalledTargets.Count -eq 0) {
    $InstalledTargets = @("2025")
}

if ($Uninstall) {
    foreach ($ver in $TargetVersions) {
        $addinsRoot = Join-Path $env:ProgramData "Autodesk\\Revit\\Addins\\$ver"
        $addinFile = Join-Path $addinsRoot "SheetFlow.addin"
        $pluginDir = Join-Path $addinsRoot "SheetFlow"
        if (Test-Path $addinFile) { Remove-Item $addinFile -Force }
        if (Test-Path $pluginDir) { Remove-Item $pluginDir -Recurse -Force }
    }
    Write-Host "[OK] SheetFlow removido de todas as versoes do Revit." -ForegroundColor Green
    exit 0
}

# 1. Instala e registra as fontes TrueType no Windows (backup alem das embutidas na DLL)
$FontsSource = Join-Path $PSScriptRoot "Fonts"
if (Test-Path $FontsSource) {
    Write-Host "Instalando fontes Syne, Roboto Mono e Plus Jakarta Sans..." -ForegroundColor Cyan
    $shellApp = New-Object -ComObject Shell.Application
    $fontsNamespace = $shellApp.Namespace(0x14)
    $winFontsDir = Join-Path $env:WINDIR "Fonts"
    foreach ($fontFile in Get-ChildItem -Path $FontsSource -Filter "*.ttf") {
        $destFont = Join-Path $winFontsDir $fontFile.Name
        if (-not (Test-Path $destFont)) {
            $fontsNamespace.CopyHere($fontFile.FullName, 0x14)
        }
    }
}

# 2. Copia o plugin e o manifesto .addin para cada Revit detectado
$PayloadDir = Join-Path $PSScriptRoot "Payload"
$AddinSource = Join-Path $PSScriptRoot "SheetFlow.addin"

foreach ($ver in $InstalledTargets) {
    $addinsRoot = Join-Path $env:ProgramData "Autodesk\\Revit\\Addins\\$ver"
    $pluginDir = Join-Path $addinsRoot "SheetFlow"
    New-Item -ItemType Directory -Path $pluginDir -Force | Out-Null

    Copy-Item (Join-Path $PayloadDir "*") $pluginDir -Force
    Copy-Item $AddinSource (Join-Path $addinsRoot "SheetFlow.addin") -Force

    Write-Host "[OK] SheetFlow instalado para Autodesk Revit $ver em $pluginDir" -ForegroundColor Green
}

Write-Host ""
Write-Host "Instalacao concluida! Abra o Revit e acesse a aba SheetFlow > Exportar > SheetFlow." -ForegroundColor Yellow
`,
    },
    {
      path: 'Installer/SheetFlowInstaller.iss',
      language: 'inno',
      summary: 'Script oficial do Inno Setup 6 para gerar o instalador executável único SheetFlow-Setup-v1.0.0.exe com detecção automática de Revit 2025/2026 e instalação das fontes.',
      content: `; SheetFlow — Instalador Windows (Inno Setup 6)
; Compilado automaticamente via Installer\\Gerar-Instalador.bat

#ifndef PayloadDir
  #define PayloadDir "..\\Dist\\SheetFlow-Instalador-Portatil"
#endif
#ifndef OutputDir
  #define OutputDir "..\\Dist"
#endif

[Setup]
AppId={{A9E41F20-8B3D-4E7A-9C12-7D8F304B2025}
AppName=SheetFlow para Autodesk Revit
AppVersion=1.0.0
AppPublisher=SheetFlow BIM
DefaultDirName={commonappdata}\\Autodesk\\Revit\\Addins
DisableDirPage=yes
DisableProgramGroupPage=yes
OutputDir={#OutputDir}
OutputBaseFilename=SheetFlow-Setup-v1.0.0
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayName=SheetFlow — Exportador em Lote para Revit 2025+
CloseApplications=yes

[Languages]
Name: "portuguese"; MessagesFile: "compiler:Languages\\BrazilianPortuguese.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Types]
Name: "custom"; Description: "Selecionar versões do Autodesk Revit"; Flags: iscustom

[Components]
Name: "revit2025"; Description: "Autodesk Revit 2025"; Types: custom; Check: HasRevitVersion('2025')
Name: "revit2026"; Description: "Autodesk Revit 2026"; Types: custom; Check: HasRevitVersion('2026')
Name: "fonts"; Description: "Fontes tipográficas (Syne, Roboto Mono, Plus Jakarta Sans)"; Types: custom; Flags: fixed

[Files]
; Binários do Plugin — Revit 2025
Source: "{#PayloadDir}\\SheetFlow.addin"; DestDir: "{commonappdata}\\Autodesk\\Revit\\Addins\\2025"; Components: revit2025; Flags: ignoreversion
Source: "{#PayloadDir}\\Payload\\*"; DestDir: "{commonappdata}\\Autodesk\\Revit\\Addins\\2025\\SheetFlow"; Components: revit2025; Flags: ignoreversion recursesubdirs createallsubdirs

; Binários do Plugin — Revit 2026
Source: "{#PayloadDir}\\SheetFlow.addin"; DestDir: "{commonappdata}\\Autodesk\\Revit\\Addins\\2026"; Components: revit2026; Flags: ignoreversion
Source: "{#PayloadDir}\\Payload\\*"; DestDir: "{commonappdata}\\Autodesk\\Revit\\Addins\\2026\\SheetFlow"; Components: revit2026; Flags: ignoreversion recursesubdirs createallsubdirs

; Fontes TrueType registradas no Windows (além de já irem embutidas na DLL)
Source: "{#PayloadDir}\\Fonts\\PlusJakartaSans-Regular.ttf"; DestDir: "{autofonts}"; Components: fonts; FontInstall: "Plus Jakarta Sans"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "{#PayloadDir}\\Fonts\\PlusJakartaSans-SemiBold.ttf"; DestDir: "{autofonts}"; Components: fonts; FontInstall: "Plus Jakarta Sans SemiBold"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "{#PayloadDir}\\Fonts\\PlusJakartaSans-Bold.ttf"; DestDir: "{autofonts}"; Components: fonts; FontInstall: "Plus Jakarta Sans Bold"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "{#PayloadDir}\\Fonts\\RobotoMono-Regular.ttf"; DestDir: "{autofonts}"; Components: fonts; FontInstall: "Roboto Mono"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "{#PayloadDir}\\Fonts\\RobotoMono-Bold.ttf"; DestDir: "{autofonts}"; Components: fonts; FontInstall: "Roboto Mono Bold"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "{#PayloadDir}\\Fonts\\Syne-Bold.ttf"; DestDir: "{autofonts}"; Components: fonts; FontInstall: "Syne Bold"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "{#PayloadDir}\\Fonts\\Syne-ExtraBold.ttf"; DestDir: "{autofonts}"; Components: fonts; FontInstall: "Syne ExtraBold"; Flags: onlyifdoesntexist uninsneveruninstall

[Code]
function HasRevitVersion(Version: string): Boolean;
begin
  Result := DirExists(ExpandConstant('{pf}\\Autodesk\\Revit ' + Version))
         or DirExists(ExpandConstant('{commonappdata}\\Autodesk\\Revit\\Addins\\' + Version));
end;

function InitializeSetup(): Boolean;
var
  ErrorCode: Integer;
begin
  Result := True;
  if not HasRevitVersion('2025') and not HasRevitVersion('2026') then
  begin
    if MsgBox('Autodesk Revit 2025 ou 2026 não foi detectado automaticamente neste computador. Deseja instalar os arquivos mesmo assim?', mbConfirmation, MB_YESNO) = IDNO then
      Result := False;
  end;
end;
`,
    },
    {
      path: 'default-profile.json',
      language: 'json',
      summary: 'Perfil ativo exportado diretamente da sua configuração atual no painel web.',
      content: profileJson,
    },
    {
      path: 'README.md',
      language: 'markdown',
      summary: 'Guia completo de geração do instalador (.exe ou portátil), preservação das fontes e instalação em outras máquinas.',
      content: `# SheetFlow — Plugin de Exportação em Lote (PDF & DWG) para Revit 2025+

Plugin nativo em **C# (.NET 10.0-windows / .NET 8 / WPF)** projetado para **Autodesk Revit 2025+ e 2026+**, com tipografia (**Syne**, **Roboto Mono** e **Plus Jakarta Sans**) embutida diretamente na DLL para preservar 100% do design em qualquer computador.

## Como Gerar o Instalador para Outra Máquina

1. Baixe e extraia o \`.zip\` em uma máquina que tenha o **Revit 2025 ou 2026** e o **.NET SDK** instalados.
2. Execute **\`Installer\\Gerar-Instalador.bat\`** (duplo clique).
3. O script compila o projeto em modo \`Release | x64\` com as fontes embutidas e gera automaticamente na pasta \`Dist\\\`:
   - **Opção A — Instalador Único (\`.exe\`)**: Se o **Inno Setup 6** (\`jrsoftware.org\`) estiver instalado, gera **\`Dist\\SheetFlow-Setup-v1.0.0.exe\`**. Basta copiar esse único arquivo \`.exe\` para qualquer outro computador e executar.
   - **Opção B — Instalador Portátil (sem depender de Inno Setup)**: Sempre gera a pasta **\`Dist\\SheetFlow-Instalador-Portatil\\\`**. Copie essa pasta inteira para o outro computador (não precisa de Visual Studio nem .NET SDK lá) e dê duplo clique em **\`INSTALAR.bat\`**.

> Ambos os métodos instalam os binários em \`%ProgramData%\\Autodesk\\Revit\\Addins\\2025|2026\\\`, preservam seu \`default-profile.json\` e registram as fontes TrueType no Windows (além de elas já irem embutidas dentro da própria \`SheetFlow.dll\`).

## Compilação Manual (Opcional)
\`\`\`bash
dotnet build SheetFlow.csproj -c Release
\`\`\`
- Para **Revit 2026**: \`dotnet build SheetFlow.csproj -c Release -p:RevitVersion=2026\`
- Para **Revit 2025.0–2025.4 (.NET 8)**: \`dotnet build SheetFlow.csproj -c Release -p:TargetFramework=net8.0-windows\`
`,
    },
  ];
}
