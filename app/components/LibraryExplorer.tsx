"use client";

import { useState, useMemo, Fragment } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Folder,
  FileText,
  Eye,
  Download,
  Search,
  X,
  ExternalLink,
  Loader2,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import EmptyState from "./EmptyState";
import {
  type LibraryNode,
  getDisplayFileName,
  formatFileSize,
  searchLibraryFiles,
} from "@/lib/bibliotheque";

interface LibraryExplorerProps {
  items: LibraryNode[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  externalSearchQuery?: string;
}

const MAX_SEARCH_RESULTS = 100;

export default function LibraryExplorer({
  items,
  isLoading,
  error,
  onRetry,
  externalSearchQuery = "",
}: LibraryExplorerProps) {
  const [localSearch, setLocalSearch] = useState("");
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => new Set());
  const [previewNode, setPreviewNode] = useState<LibraryNode | null>(null);
  const [downloadingPath, setDownloadingPath] = useState<string | null>(null);

  const effectiveQuery = (localSearch || externalSearchQuery).trim();

  const searchMatches = useMemo(() => {
    if (!effectiveQuery) return [];
    return searchLibraryFiles(items, effectiveQuery);
  }, [items, effectiveQuery]);

  const toggleDirectory = (path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const handleDownload = async (node: LibraryNode) => {
    if (!node.url || downloadingPath === node.path) return;

    setDownloadingPath(node.path);
    try {
      const res = await fetch(node.url);
      if (!res.ok) throw new Error("Téléchargement impossible");

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = node.name.toLowerCase().endsWith(".pdf")
        ? node.name
        : `${node.name}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      toast.success("Téléchargement démarré");
    } catch {
      // Repli propre si le navigateur ou le réseau bloque le téléchargement direct en blob
      window.open(node.url, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingPath(null);
    }
  };

  const renderFileRow = (
    node: LibraryNode,
    depth: number,
    subtitle?: string
  ) => {
    const displayName = getDisplayFileName(node.name);
    const isDownloading = downloadingPath === node.path;

    return (
      <div
        key={node.path}
        style={{ paddingLeft: `${14 + Math.min(depth, 4) * 20}px` }}
        className="flex items-center justify-between gap-2 sm:gap-3 pr-3 sm:pr-4 py-2.5 hover:bg-primary/5 transition-colors group"
      >
        <button
          type="button"
          onClick={() => node.url && setPreviewNode(node)}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer focus:outline-none"
          title={displayName}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-error/10 text-error">
            <FileText className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-medium text-base-content truncate group-hover:text-primary transition-colors">
              {displayName}
            </p>
            {subtitle && (
              <p className="text-[11px] text-base-content/50 truncate">
                {subtitle}
              </p>
            )}
          </div>
        </button>

        {node.url && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewNode(node)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition cursor-pointer"
              title="Visualiser le document"
              aria-label={`Visualiser ${displayName}`}
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleDownload(node)}
              disabled={isDownloading}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-base-200/80 text-base-content/70 hover:bg-base-300 hover:text-base-content transition cursor-pointer disabled:opacity-60"
              title="Télécharger le PDF"
              aria-label={`Télécharger ${displayName}`}
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderTreeNodes = (nodes: LibraryNode[], depth = 0): React.ReactNode => {
    return nodes.map((node) => {
      if (node.type === "file") {
        return renderFileRow(node, depth);
      }

      const isExpanded = expandedPaths.has(node.path);

      return (
        <Fragment key={node.path}>
          <button
            type="button"
            onClick={() => toggleDirectory(node.path)}
            style={{ paddingLeft: `${12 + Math.min(depth, 4) * 20}px` }}
            className={`w-full flex items-center gap-2 pr-4 py-2.5 text-left transition-colors cursor-pointer ${
              isExpanded ? "bg-primary/[0.03]" : ""
            } hover:bg-primary/5`}
            aria-expanded={isExpanded}
          >
            {isExpanded ? (
              <ArrowDownRight className="h-3.5 w-3.5 text-base-content/55 shrink-0" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5 text-base-content/40 shrink-0" />
            )}
            <Folder className="h-4 w-4 text-amber-500 fill-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-base-content truncate">
              {node.name}
            </span>
            <span className="text-xs text-base-content/50 font-medium shrink-0">
              ({node.children.length})
            </span>
          </button>

          {isExpanded && node.children.length > 0 && renderTreeNodes(node.children, depth + 1)}
        </Fragment>
      );
    });
  };

  return (
    <div className="space-y-4">
      {/* Barre de recherche dédiée aux documents */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Rechercher un document..."
            className="input input-bordered w-full pl-10 pr-9 rounded-xl bg-base-100 text-sm focus:border-primary focus:outline-none shadow-2xs"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => setLocalSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content p-1 rounded-full hover:bg-base-200 cursor-pointer"
              aria-label="Effacer la recherche de document"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {effectiveQuery && !isLoading && !error && (
          <p className="text-xs text-base-content/60">
            {searchMatches.length} document{searchMatches.length > 1 ? "s" : ""} trouvé
            {searchMatches.length > 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* État de chargement */}
      {isLoading ? (
        <div className="rounded-2xl border border-base-300 bg-base-100 p-8 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="text-sm text-base-content/70 font-medium">
            Chargement de la bibliothèque...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-base-300 bg-base-100 p-8 text-center space-y-3">
          <p className="text-sm text-base-content/75">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="btn btn-sm btn-primary rounded-xl gap-1.5 font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Réessayer</span>
          </button>
        </div>
      ) : effectiveQuery ? (
        searchMatches.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-7 w-7" />}
            title="Aucun document trouvé"
            description={`Aucun document ne correspond à « ${effectiveQuery} ».`}
          />
        ) : (
          <div className="rounded-2xl border border-base-300 bg-base-100 shadow-xs overflow-hidden divide-y divide-base-200/80">
            {searchMatches.slice(0, MAX_SEARCH_RESULTS).map((match) =>
              renderFileRow(match.node, 0, match.folderLabel || "Racine")
            )}
            {searchMatches.length > MAX_SEARCH_RESULTS && (
              <div className="px-4 py-2.5 text-xs text-base-content/60 bg-base-200/40 text-center">
                Affichage des {MAX_SEARCH_RESULTS} premiers résultats sur {searchMatches.length} — affinez votre recherche.
              </div>
            )}
          </div>
        )
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-7 w-7" />}
          title="Bibliothèque vide"
          description="Aucun document disponible pour le moment."
        />
      ) : (
        <div className="rounded-2xl border border-base-300 bg-base-100 shadow-xs overflow-hidden divide-y divide-base-200/80">
          {renderTreeNodes(items)}
        </div>
      )}

      {/* Modal de prévisualisation PDF */}
      {previewNode && previewNode.url && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewNode(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div className="relative flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl">
            {/* Barre supérieure */}
            <div className="flex items-center justify-between gap-2 border-b border-base-300 bg-base-200 px-3 sm:px-4 py-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-error/10 text-error">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-base-content truncate">
                    {getDisplayFileName(previewNode.name)}
                  </h4>
                  {previewNode.size && (
                    <p className="text-[11px] text-base-content/60">
                      PDF · {formatFileSize(previewNode.size)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload(previewNode)}
                  disabled={downloadingPath === previewNode.path}
                  className="btn btn-xs sm:btn-sm btn-primary rounded-xl gap-1.5 font-bold"
                >
                  {downloadingPath === previewNode.path ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">Télécharger</span>
                </button>

                <a
                  href={previewNode.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-xs sm:btn-sm btn-ghost rounded-xl gap-1 font-semibold"
                  title="Ouvrir dans un nouvel onglet"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Ouvrir</span>
                </a>

                <button
                  type="button"
                  onClick={() => setPreviewNode(null)}
                  className="btn btn-circle btn-ghost btn-xs sm:btn-sm"
                  aria-label="Fermer l'aperçu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Rappel mobile si le navigateur ne rend pas les PDF en iframe */}
            <div className="sm:hidden flex items-center justify-between gap-2 bg-base-200/60 border-b border-base-300 px-3 py-2 text-xs text-base-content/75">
              <span>Problème d&apos;affichage sur mobile ?</span>
              <a
                href={previewNode.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Ouvrir le PDF</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {/* Visionneuse */}
            <div className="flex-1 bg-base-200 overflow-hidden">
              <iframe
                src={previewNode.url}
                title={getDisplayFileName(previewNode.name)}
                className="h-full w-full border-0 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
