import { BookmarkNode } from './types';

export interface DedupeResult {
  dedupedTree: BookmarkNode;
  removedCount: number;
}

export function deduplicateBookmarks(root: BookmarkNode): DedupeResult {
  const seenUrls = new Set<string>();
  let removedCount = 0;

  function processNode(node: BookmarkNode): BookmarkNode | null {
    if (node.type === 'folder') {
      const newChildren: BookmarkNode[] = [];
      for (const child of node.children || []) {
        const processed = processNode(child);
        if (processed) {
          newChildren.push(processed);
        }
      }
      return { ...node, children: newChildren };
    } else {
      // It's a link
      if (!node.url) return node;
      
      let finalUrl = node.url;
      try {
        finalUrl = new URL(node.url).href; // Normalize the URL
      } catch (e) {
        // Invalid URL, just use raw string
      }

      if (seenUrls.has(finalUrl)) {
        removedCount++;
        return null; // Remove this node by returning null
      } else {
        seenUrls.add(finalUrl);
        return node;
      }
    }
  }

  // Treat root as a folder
  const dedupedTree = processNode(root) as BookmarkNode;
  
  return { dedupedTree, removedCount };
}
