import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import {
  Upload,
  Loader2,
  CheckCircle2,
  XCircle,
  Download,
  RotateCcw,
  FileSpreadsheet,
  Layers,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tally Automation Suite" },
      {
        name: "description",
        content:
          "Consolidate Tally reports and clean spreadsheets in one sleek dashboard.",
      },
    ],
  }),
  component: Index,
});

type Tab = "consolidator" | "cleaner";
type Status = "idle" | "processing" | "success" | "error";

const TABS: Record<
  Tab,
  {
    label: string;
    subtitle: string;
    endpoint: string;
    defaultFilename: string;
    icon: typeof Layers;
    accent: {
      gradient: string;
      ring: string;
      border: string;
      bg: string;
      text: string;
      button: string;
      glow: string;
    };
  }
> = {
  consolidator: {
    label: "Report Consolidator",
    subtitle: "Merge Tally reports (Profit & Loss, Debtors, Stock Valuation, or Slurry) into one clean workbook.",
    endpoint: "http://localhost:5000/api/process",
    defaultFilename: "Processed.xlsx",
    icon: Layers,
    accent: {
      gradient: "from-indigo-500 to-blue-500",
      ring: "ring-indigo-400/60",
      border: "border-indigo-400/60",
      bg: "bg-indigo-500/10",
      text: "text-indigo-300",
      button:
        "bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-400 hover:to-blue-400",
      glow: "shadow-[0_0_40px_-10px_rgba(99,102,241,0.6)]",
    },
  },
  cleaner: {
    label: "Data Cleaner",
    subtitle: "Strip noise and standardize messy spreadsheets in seconds.",
    endpoint: "http://localhost:5000/api/clean",
    defaultFilename: "Cleaned.xlsx",
    icon: Sparkles,
    accent: {
      gradient: "from-emerald-500 to-green-500",
      ring: "ring-emerald-400/60",
      border: "border-emerald-400/60",
      bg: "bg-emerald-500/10",
      text: "text-emerald-300",
      button:
        "bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400",
      glow: "shadow-[0_0_40px_-10px_rgba(16,185,129,0.6)]",
    },
  },
};

function extractFilename(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8?.[1]) return decodeURIComponent(utf8[1]);
  const plain = /filename="?([^"]+)"?/i.exec(header);
  return plain?.[1] ?? fallback;
}

function Index() {
  const [activeTab, setActiveTab] = useState<Tab>("consolidator");
  const [status, setStatus] = useState<Status>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [downloadUrl, setDownloadUrl] = useState<string>("");
  const [downloadName, setDownloadName] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const config = TABS[activeTab];

  const reset = useCallback(() => {
    if (downloadUrl) window.URL.revokeObjectURL(downloadUrl);
    setStatus("idle");
    setFile(null);
    setErrorMessage("");
    setDownloadUrl("");
    setDownloadName("");
    if (inputRef.current) inputRef.current.value = "";
  }, [downloadUrl]);

  const switchTab = (tab: Tab) => {
    if (tab === activeTab) return;
    reset();
    setActiveTab(tab);
  };

  const triggerDownload = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const processFile = useCallback(
    async (selected: File) => {
      setFile(selected);
      setStatus("processing");
      setErrorMessage("");

      try {
        const form = new FormData();
        form.append("file", selected);

        const res = await fetch(config.endpoint, {
          method: "POST",
          body: form,
        });

        if (!res.ok) {
          let msg = `Request failed (${res.status})`;
          try {
            const text = await res.text();
            if (text) {
              try {
                const j = JSON.parse(text);
                msg = j.error || j.message || text;
              } catch {
                msg = text;
              }
            }
          } catch {
            // ignore
          }
          throw new Error(msg);
        }

        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const name = extractFilename(
          res.headers.get("content-disposition"),
          config.defaultFilename,
        );
        setDownloadUrl(url);
        setDownloadName(name);
        triggerDownload(url, name);
        setStatus("success");
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.";
        setErrorMessage(message);
        setStatus("error");
      }
    },
    [config.endpoint, config.defaultFilename],
  );

  const onFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const f = files[0];
    if (!/\.xlsx?$/i.test(f.name)) {
      setFile(f);
      setErrorMessage("Only Excel files (.xlsx, .xls) are supported.");
      setStatus("error");
      return;
    }
    processFile(f);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-slate-100">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-10 sm:py-16">
        {/* Header */}
        <header className="mb-10 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs uppercase tracking-widest text-slate-300 backdrop-blur">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Tally Toolkit
          </div>
          <h1 className="bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
            Tally Automation Suite
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
            Consolidate reports and clean data with one elegant workflow.
          </p>
        </header>

        {/* Tabs */}
        <div className="mx-auto mb-8 grid w-full max-w-md grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-slate-800/50 p-1.5 backdrop-blur-xl">
          {(Object.keys(TABS) as Tab[]).map((tab) => {
            const t = TABS[tab];
            const Icon = t.icon;
            const active = tab === activeTab;
            return (
              <button
                key={tab}
                onClick={() => switchTab(tab)}
                className={`relative flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-300 ${
                  active
                    ? `bg-gradient-to-r ${t.accent.gradient} text-white shadow-lg ${t.accent.glow}`
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Main Card */}
        <div
          className={`relative overflow-hidden rounded-2xl border border-white/10 bg-slate-800/50 p-6 shadow-2xl backdrop-blur-xl transition-all duration-500 sm:p-10 ${config.accent.glow}`}
        >
          <div
            className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${config.accent.gradient}`}
          />

          <div className="mb-6 text-center">
            <h2 className="text-2xl font-semibold text-white">{config.label}</h2>
            <p className="mt-1 text-sm text-slate-400">{config.subtitle}</p>
          </div>

          <div className="min-h-[320px] transition-all duration-300">
            {status === "idle" && (
              <UploadArea
                accent={config.accent}
                isDragging={isDragging}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  onFiles(e.dataTransfer.files);
                }}
                onClick={() => inputRef.current?.click()}
              />
            )}

            {status === "processing" && (
              <div className="flex flex-col items-center justify-center gap-4 py-16 animate-in fade-in duration-500">
                <Loader2
                  className={`h-16 w-16 animate-spin ${config.accent.text}`}
                />
                <p className="text-lg font-medium text-slate-200">
                  Processing File...
                </p>
                {file && (
                  <p className="text-sm text-slate-400">{file.name}</p>
                )}
              </div>
            )}

            {status === "success" && (
              <div className="flex flex-col items-center justify-center gap-4 py-12 animate-in fade-in duration-500">
                <CheckCircle2
                  className={`h-20 w-20 animate-bounce ${config.accent.text}`}
                />
                <p className="text-lg font-medium text-slate-100">
                  Success!
                </p>
                <p className="max-w-full truncate text-sm text-slate-400">
                  {downloadName}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() =>
                      downloadUrl && triggerDownload(downloadUrl, downloadName)
                    }
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-all ${config.accent.button}`}
                  >
                    <Download className="h-4 w-4" />
                    Download Again
                  </button>
                  <button
                    onClick={reset}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-200 transition-all hover:bg-white/10"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Process Another
                  </button>
                </div>
              </div>
            )}

            {status === "error" && (
              <div className="flex flex-col items-center justify-center gap-4 py-12 animate-in fade-in duration-500">
                <XCircle className="h-20 w-20 text-red-400" />
                <p className="text-lg font-medium text-slate-100">
                  Something went wrong
                </p>
                <p className="max-w-md text-center text-sm text-red-300">
                  {errorMessage}
                </p>
                <button
                  onClick={reset}
                  className={`mt-2 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-all ${config.accent.button}`}
                >
                  <RotateCcw className="h-4 w-4" />
                  Try Again
                </button>
              </div>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx, .xls"
            className="hidden"
            onChange={(e) => onFiles(e.target.files)}
          />
        </div>

        <footer className="mt-8 text-center text-xs text-slate-500">
          Endpoint:{" "}
          <code className="rounded bg-white/5 px-2 py-0.5 text-slate-400">
            {config.endpoint}
          </code>
        </footer>
      </div>
    </div>
  );
}

function UploadArea({
  accent,
  isDragging,
  onDragOver,
  onDragLeave,
  onDrop,
  onClick,
}: {
  accent: (typeof TABS)[Tab]["accent"];
  isDragging: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`group flex w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed py-16 px-6 text-center transition-all duration-300 ${
        isDragging
          ? `${accent.border} ${accent.bg} ring-4 ${accent.ring} scale-[1.01]`
          : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]"
      }`}
    >
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-2xl ${accent.bg} ${accent.text} transition-transform group-hover:scale-110`}
      >
        <Upload className="h-8 w-8" />
      </div>
      <div>
        <p className="text-base font-medium text-slate-100">
          Drop your Excel file here
        </p>
        <p className="mt-1 text-sm text-slate-400">
          or click to browse from your computer
        </p>
      </div>
      <p className="text-xs text-slate-500">Supports Excel files (.xlsx, .xls)</p>
    </button>
  );
}
