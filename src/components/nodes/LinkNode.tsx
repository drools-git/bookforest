"use client";

import { Handle, Position } from "reactflow";
import { Globe, ExternalLink } from "lucide-react";

export default function LinkNode({ data }: any) {
  return (
    <div 
         className="bg-accent/10 border-2 border-slate-200 bg-white rounded-lg p-2.5 shadow-sm min-w-[200px] max-w-[250px] hover:border-emerald-500 hover:shadow-md transition-all group cursor-pointer"
         onClick={() => window.open(data.url, '_blank')} 
    >
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-emerald-500" />
      
      <div className="flex items-center space-x-2">
        {data.icon ? (
           // eslint-disable-next-line @next/next/no-img-element
           <img src={data.icon} alt="" className="w-4 h-4 object-cover rounded-sm flex-shrink-0" />
        ) : (
           <Globe className="w-4 h-4 text-emerald-500 flex-shrink-0" />
        )}
        <div className="flex-1 font-medium text-xs text-slate-700 truncate" title={data.label + '\n' + data.url}>
          {data.label}
        </div>
        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-emerald-500 flex-shrink-0" />
      </div>
    </div>
  );
}
