"use client";

import { useState, useCallback, useEffect } from 'react';
import ReactFlow, { 
  Node, 
  Edge, 
  Background, 
  Controls, 
  MiniMap,
  ReactFlowProvider,
  useReactFlow,
  Panel,
  applyNodeChanges,
  NodeChange,
  Connection
} from 'reactflow';
import 'reactflow/dist/style.css';

import FolderNode from './nodes/FolderNode';
import LinkNode from './nodes/LinkNode';
import { BookmarkNode } from '@/lib/types';
import { parseChromeBookmarks } from '@/lib/parser';
import { deduplicateBookmarks } from '@/lib/dedupe';
import { layoutNodes } from '@/lib/graph';

const nodeTypes = {
  folderNode: FolderNode,
  linkNode: LinkNode,
};

function FlowApp() {
  const { getIntersectingNodes, fitView } = useReactFlow();
  
  const [tree, setTree] = useState<BookmarkNode | null>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [setNodes]
  );

  const findNodeInTree = (root: BookmarkNode, id: string): BookmarkNode | null => {
    if (root.id === id) return root;
    if (root.children) {
      for (const child of root.children) {
        const found = findNodeInTree(child, id);
        if (found) return found;
      }
    }
    return null;
  };

  const updateGraph = useCallback((newTree: BookmarkNode) => {
    const { nodes: newNodes, edges: newEdges } = layoutNodes(newTree, 'LR');
    setTree(newTree);
    setNodes(newNodes);
    setEdges(newEdges);
    setTimeout(() => fitView({ duration: 800 }), 50);
  }, [fitView]);

  useEffect(() => {
    const handler = (e: any) => {
      const { id, newName } = e.detail;
      setTree(prev => {
        if (!prev) return prev;
        const newTree = JSON.parse(JSON.stringify(prev));
        const target = findNodeInTree(newTree, id);
        if (target) {
          target.title = newName;
          setTimeout(() => updateGraph(newTree), 0);
        }
        return newTree;
      });
    };
    window.addEventListener('nodeRename', handler);
    return () => window.removeEventListener('nodeRename', handler);
  }, [updateGraph]);

  const removeNodeFromTree = (root: BookmarkNode, id: string): boolean => {
    if (!root.children) return false;
    const index = root.children.findIndex(c => c.id === id);
    if (index !== -1) {
      root.children.splice(index, 1);
      return true;
    }
    for (const child of root.children) {
      if (removeNodeFromTree(child, id)) return true;
    }
    return false;
  };


  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    try {
      const root = parseChromeBookmarks(text);
      updateGraph(root);
    } catch (e) {
      alert("Failed to parse bookmarks file.");
      console.error(e);
    }
  };

  const handleDedupe = () => {
    if (!tree) return;
    const clone = JSON.parse(JSON.stringify(tree));
    const { dedupedTree, removedCount } = deduplicateBookmarks(clone);
    updateGraph(dedupedTree);
    alert(`Removed ${removedCount} duplicate links.`);
  };

  const onNodeDragStop = useCallback((_: React.MouseEvent, dragNode: Node) => {
    const intersections = getIntersectingNodes(dragNode).filter(n => n.type === 'folderNode');
    
    if (intersections.length && tree) {
      const targetFolder = intersections[0];
      
      if (targetFolder.id === dragNode.id) {
         updateGraph(tree);
         return; 
      }
      
      const newTree = JSON.parse(JSON.stringify(tree)) as BookmarkNode;
      const nodeToMove = findNodeInTree(newTree, dragNode.id);
      const newParent = findNodeInTree(newTree, targetFolder.id);
      
      if (nodeToMove && newParent && newParent.type === 'folder') {
        const oldParentId = nodeToMove.parentId;
        if (oldParentId === newParent.id) {
           updateGraph(newTree);
           return;
        }

        const isDescendant = (parent: BookmarkNode, idToFind: string): boolean => {
           if (parent.id === idToFind) return true;
           if (!parent.children) return false;
           return parent.children.some(c => isDescendant(c, idToFind));
        };

        if (isDescendant(nodeToMove, newParent.id)) {
           alert("Cannot move a folder into its own children!");
           updateGraph(tree);
           return;
        }

        removeNodeFromTree(newTree, nodeToMove.id);
        
        nodeToMove.parentId = newParent.id;
        newParent.children = newParent.children || [];
        newParent.children.push(nodeToMove);
        
        updateGraph(newTree);
        return;
      }
    }
    
    if (tree) updateGraph(tree);
  }, [getIntersectingNodes, tree, updateGraph]);

  const onConnect = useCallback((params: Connection) => {
    if (!tree || !params.source || !params.target) return;
    
    // params.source is the right handle (new parent)
    // params.target is the left handle (child being moved)
    const newParentId = params.source;
    const childId = params.target;

    const newTree = JSON.parse(JSON.stringify(tree)) as BookmarkNode;
    const nodeToMove = findNodeInTree(newTree, childId);
    const newParent = findNodeInTree(newTree, newParentId);

    if (nodeToMove && newParent && newParent.type === 'folder') {
      const oldParentId = nodeToMove.parentId;
      if (oldParentId === newParent.id) return; // Already there

      const isDescendant = (parent: BookmarkNode, idToFind: string): boolean => {
         if (parent.id === idToFind) return true;
         if (!parent.children) return false;
         return parent.children.some(c => isDescendant(c, idToFind));
      };

      if (isDescendant(nodeToMove, newParent.id)) {
         alert("Cannot move a folder into its own children!");
         return;
      }

      removeNodeFromTree(newTree, nodeToMove.id);
      
      nodeToMove.parentId = newParent.id;
      newParent.children = newParent.children || [];
      newParent.children.push(nodeToMove);
      
      updateGraph(newTree);
    }
  }, [tree, updateGraph]);

  return (
    <div className="w-full h-screen bg-slate-50 font-sans">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        onNodeDragStop={onNodeDragStop}
        fitView
      >
        <Background color="#ccc" gap={16} />
        <Controls />
        <MiniMap zoomable pannable />
        
        <Panel position="top-left" className="bg-white/80 backdrop-blur-md p-5 rounded-2xl shadow-xl border border-slate-200 w-72">
          <h1 className="text-2xl font-black text-slate-800 tracking-tight mb-2">BookForest</h1>
          <p className="text-sm text-slate-500 mb-6">Visual bookmark organizer</p>
          
          <div className="flex flex-col gap-3">
            <label className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl cursor-pointer text-sm font-semibold transition-all shadow-md shadow-blue-600/20 text-center w-full block">
              Load Chrome Bookmarks
              <input type="file" accept=".html" className="hidden" onChange={handleFileUpload} />
            </label>
            
            <button 
               onClick={handleDedupe}
               disabled={!tree}
               className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-md shadow-emerald-600/20 w-full"
            >
              Merge Exact Duplicates
            </button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export default function BookmarkForest() {
  return (
    <ReactFlowProvider>
      <FlowApp />
    </ReactFlowProvider>
  );
}
