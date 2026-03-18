import * as cheerio from 'cheerio';
import { BookmarkNode } from './types';

export function parseChromeBookmarks(html: string): BookmarkNode {
  const $ = cheerio.load(html);
  
  const rootNode: BookmarkNode = {
    id: 'root',
    type: 'folder',
    title: 'Bookmarks',
    parentId: null,
    children: []
  };

  // Find the first DL which contains the root bookmarks wrapper
  const rootDl = $('DL').first();
  if (rootDl.length === 0) {
    throw new Error('Invalid bookmark file structure.');
  }

  function parseDl(dlElement: any, parentId: string): BookmarkNode[] {
    const children: BookmarkNode[] = [];
    const childrenNodes = $(dlElement).children();
    let currentFolder: BookmarkNode | null = null;

    childrenNodes.each((_, child) => {
      const $child = $(child);
      // Cheerio tag names are typically lowercase, but let's be safe
      const tagName = (child as any).tagName ? (child as any).tagName.toUpperCase() : '';

      if (tagName === 'DT') {
        const h3 = $child.children('H3, h3').first();
        const a = $child.children('A, a').first();
        const nestedDl = $child.children('DL, dl').first(); // Sometimes nested inside DT

        if (h3.length > 0) {
          const folderId = crypto.randomUUID();
          currentFolder = {
            id: folderId,
            type: 'folder',
            title: h3.text(),
            dateAdded: h3.attr('add_date') || h3.attr('ADD_DATE'),
            parentId,
            children: []
          };
          children.push(currentFolder);

          // If the DL is heavily nested due to forgiving HTML parsing
          if (nestedDl.length > 0) {
            currentFolder.children = parseDl(nestedDl, folderId);
            currentFolder = null;
          }
        } else if (a.length > 0) {
          children.push({
            id: crypto.randomUUID(),
            type: 'link',
            title: a.text(),
            url: a.attr('href') || a.attr('HREF'),
            icon: a.attr('icon') || a.attr('ICON'),
            dateAdded: a.attr('add_date') || a.attr('ADD_DATE'),
            parentId
          });
        }
      } else if (tagName === 'DL' && currentFolder) {
        // If the HTML parser made DL a sibling of DT, we populate the current active folder
        currentFolder.children = parseDl($child, currentFolder.id);
        currentFolder = null;
      }
    });

    return children;
  }

  rootNode.children = parseDl(rootDl, 'root');
  return rootNode;
}
