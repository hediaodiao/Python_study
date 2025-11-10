import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Empty component
export function Empty() {
  return (
    <div className={cn("flex h-full items-center justify-center")} onClick={() => toast('暂无数据')}>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 mb-4">
          <i className="fa fa-search w-8 h-8 text-slate-400"></i>
        </div>
        <p className="text-slate-500 dark:text-slate-400">暂无数据</p>
      </div>
    </div>
  );
}