export type NodeType = 'folder' | 'link';

export interface BookmarkNode {
  id: string;
  type: NodeType;
  title: string;
  url?: string;
  icon?: string;
  parentId: string | null;
  children?: BookmarkNode[];
  dateAdded?: string;
}
