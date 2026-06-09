import { r as reactExports, j as jsxRuntimeExports } from "../_libs/react.mjs";
import { F as FileSpreadsheet, L as LoaderCircle, C as CircleCheck, D as Download, R as RotateCcw, a as CircleX, U as Upload } from "../_libs/lucide-react.mjs";
const CONFIG = {
  label: "Report Consolidator",
  subtitle: "Merge Tally reports (Profit & Loss, Debtors, Stock Valuation, or Slurry) into one clean workbook.",
  endpoint: "http://localhost:5000/api/process",
  defaultFilename: "Processed.xlsx",
  accent: {
    gradient: "from-indigo-500 to-blue-500",
    ring: "ring-indigo-400/60",
    border: "border-indigo-400/60",
    bg: "bg-indigo-500/10",
    text: "text-indigo-300",
    button: "bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-400 hover:to-blue-400",
    glow: "shadow-[0_0_40px_-10px_rgba(99,102,241,0.6)]"
  }
};
function extractFilename(header, fallback) {
  if (!header) return fallback;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8?.[1]) return decodeURIComponent(utf8[1]);
  const plain = /filename="?([^"]+)"?/i.exec(header);
  return plain?.[1] ?? fallback;
}
function Index() {
  const [status, setStatus] = reactExports.useState("idle");
  const [file, setFile] = reactExports.useState(null);
  const [errorMessage, setErrorMessage] = reactExports.useState("");
  const [downloadUrl, setDownloadUrl] = reactExports.useState("");
  const [downloadName, setDownloadName] = reactExports.useState("");
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const inputRef = reactExports.useRef(null);
  const config = CONFIG;
  const reset = reactExports.useCallback(() => {
    if (downloadUrl) window.URL.revokeObjectURL(downloadUrl);
    setStatus("idle");
    setFile(null);
    setErrorMessage("");
    setDownloadUrl("");
    setDownloadName("");
    if (inputRef.current) inputRef.current.value = "";
  }, [downloadUrl]);
  const triggerDownload = (url, name) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  const processFile = reactExports.useCallback(async (selected) => {
    setFile(selected);
    setStatus("processing");
    setErrorMessage("");
    try {
      const form = new FormData();
      form.append("file", selected);
      const res = await fetch(config.endpoint, {
        method: "POST",
        body: form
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
        }
        throw new Error(msg);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const name = extractFilename(res.headers.get("content-disposition"), config.defaultFilename);
      setDownloadUrl(url);
      setDownloadName(name);
      triggerDownload(url, name);
      setStatus("success");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setErrorMessage(message);
      setStatus("error");
    }
  }, [config.endpoint, config.defaultFilename]);
  const onFiles = (files) => {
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
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-slate-100", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pointer-events-none absolute inset-0 overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-10 sm:py-16", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "mb-10 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs uppercase tracking-widest text-slate-300 backdrop-blur", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileSpreadsheet, { className: "h-3.5 w-3.5" }),
          "Tally Toolkit"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl", children: "Tally Automation Suite" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base", children: "Consolidate reports with one elegant workflow." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `relative overflow-hidden rounded-2xl border border-white/10 bg-slate-800/50 p-6 shadow-2xl backdrop-blur-xl transition-all duration-500 sm:p-10 ${config.accent.glow}`, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `absolute inset-x-0 top-0 h-px bg-gradient-to-r ${config.accent.gradient}` }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-2xl font-semibold text-white", children: config.label }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-slate-400", children: config.subtitle })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[320px] transition-all duration-300", children: [
          status === "idle" && /* @__PURE__ */ jsxRuntimeExports.jsx(UploadArea, { accent: config.accent, isDragging, onDragOver: (e) => {
            e.preventDefault();
            setIsDragging(true);
          }, onDragLeave: () => setIsDragging(false), onDrop: (e) => {
            e.preventDefault();
            setIsDragging(false);
            onFiles(e.dataTransfer.files);
          }, onClick: () => inputRef.current?.click() }),
          status === "processing" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-center gap-4 py-16 animate-in fade-in duration-500", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: `h-16 w-16 animate-spin ${config.accent.text}` }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-medium text-slate-200", children: "Processing File..." }),
            file && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-slate-400", children: file.name })
          ] }),
          status === "success" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-center gap-4 py-12 animate-in fade-in duration-500", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: `h-20 w-20 animate-bounce ${config.accent.text}` }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-medium text-slate-100", children: "Success!" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-full truncate text-sm text-slate-400", children: downloadName }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex flex-wrap items-center justify-center gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { onClick: () => downloadUrl && triggerDownload(downloadUrl, downloadName), className: `inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-all ${config.accent.button}`, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4" }),
                "Download Again"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { onClick: reset, className: "inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-200 transition-all hover:bg-white/10", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { className: "h-4 w-4" }),
                "Process Another"
              ] })
            ] })
          ] }),
          status === "error" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-center gap-4 py-12 animate-in fade-in duration-500", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "h-20 w-20 text-red-400" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-medium text-slate-100", children: "Something went wrong" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-md text-center text-sm text-red-300", children: errorMessage }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { onClick: reset, className: `mt-2 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-all ${config.accent.button}`, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { className: "h-4 w-4" }),
              "Try Again"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("input", { ref: inputRef, type: "file", accept: ".xlsx, .xls", className: "hidden", onChange: (e) => onFiles(e.target.files) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("footer", { className: "mt-8 text-center text-xs text-slate-500", children: [
        "Endpoint:",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "rounded bg-white/5 px-2 py-0.5 text-slate-400", children: config.endpoint })
      ] })
    ] })
  ] });
}
function UploadArea({
  accent,
  isDragging,
  onDragOver,
  onDragLeave,
  onDrop,
  onClick
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { type: "button", onClick, onDragOver, onDragLeave, onDrop, className: `group flex w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed py-16 px-6 text-center transition-all duration-300 ${isDragging ? `${accent.border} ${accent.bg} ring-4 ${accent.ring} scale-[1.01]` : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]"}`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `flex h-16 w-16 items-center justify-center rounded-2xl ${accent.bg} ${accent.text} transition-transform group-hover:scale-110`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { className: "h-8 w-8" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base font-medium text-slate-100", children: "Drop your Excel file here" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-slate-400", children: "or click to browse from your computer" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500", children: "Supports Excel files (.xlsx, .xls)" })
  ] });
}
export {
  Index as component
};
