import { matchesSearchQuery } from "./search";

export interface LibraryNode {
  name: string;
  path: string;
  type: "directory" | "file";
  url: string | null;
  size: number | null;
  children: LibraryNode[];
}

export interface LibraryPayload {
  items: LibraryNode[];
  totalFiles: number;
}

export interface FlatLibraryFileMatch {
  node: LibraryNode;
  folderLabel: string;
}

/** Supprime l'extension .pdf pour l'affichage dans l'interface. */
export function getDisplayFileName(name: string): string {
  return name.replace(/\.pdf$/i, "");
}

/** Formate la taille d'un fichier en Ko ou Mo. */
export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

/** Retourne tous les fichiers correspondant à une requête textuelle avec leur dossier parent. */
export function searchLibraryFiles(
  nodes: LibraryNode[],
  query: string,
  parentFolders: string[] = []
): FlatLibraryFileMatch[] {
  const results: FlatLibraryFileMatch[] = [];

  for (const node of nodes) {
    if (node.type === "directory") {
      results.push(
        ...searchLibraryFiles(node.children || [], query, [...parentFolders, node.name])
      );
    } else {
      const folderLabel = parentFolders.join(" / ");
      if (matchesSearchQuery(query, getDisplayFileName(node.name), folderLabel)) {
        results.push({ node, folderLabel });
      }
    }
  }

  return results;
}
