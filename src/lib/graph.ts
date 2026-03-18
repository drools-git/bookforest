import dagre from 'dagre';
import { Node, Edge } from 'reactflow';
import { BookmarkNode } from './types';

// We estimate dimensions for Dagre to separate nodes.
// In a real app we might measure DOM elements, but strict sizing here makes tree clean.
const NODE_WIDTH = 300;
const NODE_HEIGHT = 80;

export function countDescendants(node: BookmarkNode): { folders: number, links: number } {
  let folders = 0;
  let links = 0;
  if (!node.children) return { folders, links };

  for (const child of node.children) {
    if (child.type === 'folder') {
      folders++;
      const nested = countDescendants(child);
      folders += nested.folders;
      links += nested.links;
    } else {
      links++;
    }
  }
  return { folders, links };
}

export function layoutNodes(root: BookmarkNode, direction: 'TB' | 'LR' = 'LR'): { nodes: Node[], edges: Edge[] } {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  
  // Rankdir defines layout direction. 'LR' (Left to Right) is usually best for folder trees.
  // Ranksep and Nodesep control spacing between levels and siblings.
  dagreGraph.setGraph({ rankdir: direction, ranksep: 100, nodesep: 50 });

  const nodes: Node[] = [];
  const edges: Edge[] = [];

  function traverse(node: BookmarkNode) {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });

    const layoutNode: Node = {
      id: node.id,
      type: node.type === 'folder' ? 'folderNode' : 'linkNode',
      data: {
        id: node.id,
        label: node.title,
        url: node.url,
        icon: node.icon,
        dateAdded: node.dateAdded,
        descendantsCount: countDescendants(node),
        linksMetadata: (node.children || []).filter(c => c.type === 'link').map(l => ({ title: l.title, url: l.url })).slice(0, 15)
      },
      position: { x: 0, y: 0 }
    };
    nodes.push(layoutNode);

    if (node.parentId) {
      edges.push({
        id: `e-${node.parentId}-${node.id}`,
        source: node.parentId,
        target: node.id,
        // Make edges look organic
        type: 'smoothstep',
        animated: false
      });
      dagreGraph.setEdge(node.parentId, node.id);
    }

    if (node.children) {
      for (const child of node.children) {
        traverse(child);
      }
    }
  }

  traverse(root);
  dagre.layout(dagreGraph);

  // Apply the calculated positioning to our React Flow nodes
  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    // Move coordinate origin from center to top-left
    node.position = {
      x: nodeWithPosition.x - NODE_WIDTH / 2,
      y: nodeWithPosition.y - NODE_HEIGHT / 2
    };
    // React flow requires explicit target/source positions for layout
    node.targetPosition = direction === 'LR' ? ('left' as any) : ('top' as any);
    node.sourcePosition = direction === 'LR' ? ('right' as any) : ('bottom' as any);
    return node;
  });

  return { nodes: layoutedNodes, edges };
}
