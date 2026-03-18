"use client";

import { useState } from "react";
import { Handle, Position } from "reactflow";
import { Folder, Sparkles, Loader2 } from "lucide-react";

export default function FolderNode({ data }: any) {
  const counts = data.descendantsCount || { folders: 0, links: 0 };
  const [isLoading, setIsLoading] = useState(false);
  
  const handleAIRename = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!data.linksMetadata || data.linksMetadata.length === 0) {
      alert("No links in this folder to analyze!");
      return;
    }
    
    setIsLoading(true);
    try {
      const res = await fetch('/api/ollama', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folderName: data.label,
          linksMetadata: data.linksMetadata
        })
      });
      
      if (!res.ok) throw new Error("Failed to connect to Local AI. Make sure Ollama is running.");
      
      const { suggestedName, error } = await res.json();
      if (error) throw new Error(error);
      
      if (suggestedName) {
         window.dispatchEvent(new CustomEvent('nodeRename', { 
           detail: { id: data.id, newName: suggestedName } 
         }));
      }
    } catch (err: any) {
      console.error(err);
      alert("AI Rename Failed: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="group relative bg-white border-2 border-slate-300 rounded-lg p-3 shadow-md min-w-[200px] max-w-[250px] hover:border-blue-500 transition-colors">
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-blue-500" />
      
      <div className="flex items-center space-x-3">
        <Folder className="w-5 h-5 text-blue-500 flex-shrink-0" />
        <div className="flex-1 font-semibold text-sm text-slate-800 truncate" title={data.label}>
          {data.label}
        </div>

        <button 
          onClick={handleAIRename}
          disabled={isLoading}
          className="p-1.5 hover:bg-purple-100 text-purple-600 rounded-md bg-purple-50 border border-purple-200 shadow-sm transition-colors"
          title="Auto-tag with AI (Ollama)"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
        </button>
      </div>
      
      <div className="absolute -top-[50px] left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col bg-slate-900 border border-slate-700 text-white text-xs px-3 py-1.5 rounded-md shadow-xl z-50 whitespace-nowrap">
        <span className="font-semibold mb-1 text-slate-300">Contains:</span>
        <span>{counts.folders} Subfolders</span>
        <span>{counts.links} Bookmarks</span>
      </div>

      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !bg-blue-500" />
    </div>
  );
}
