import { useState, useEffect } from "react";
import axios from "axios";
import { Sparkles } from "lucide-react";

export function AggregatePredict() {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [analysis, setAnalysis] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios.get(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/interviews`).then((res) => {
      setInterviews(res.data);
    });
  }, []);

  const handlePredict = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/aggregate_analysis?limit=5`);
      setAnalysis(res.data.analysis_report);
    } catch (e) {
      alert("分析失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight glow-text mb-2">全局态势与预测</h2>
        <p className="text-muted-foreground">基于 {interviews.length} 场历史数据，生成面霸趋势预测。</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-xl font-semibold border-b border-border pb-2">历史编年史</h3>
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
            {interviews.map((inv) => (
              <div key={inv.id} className="p-4 rounded-lg bg-card border border-border hover:border-primary transition-colors cursor-pointer shadow-sm">
                <div className="font-bold text-primary">{inv.company_name}</div>
                <div className="text-sm text-muted-foreground mt-1">{inv.role_name} | {inv.industry}</div>
                <div className="text-xs text-muted-foreground/50 mt-2">{new Date(inv.interview_date).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="p-8 rounded-xl bg-card border border-border relative overflow-hidden shadow-lg min-h-[400px]">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2 relative z-10">
              <span className="w-1.5 h-6 bg-primary rounded-full"></span> 趋势洞察引擎
            </h3>
            
            {!analysis ? (
              <div className="flex flex-col items-center justify-center h-64 relative z-10">
                <button
                  onClick={handlePredict}
                  disabled={loading}
                  className="group flex items-center gap-3 px-8 py-4 bg-primary/10 text-primary border border-primary/30 font-bold rounded-lg hover:bg-primary hover:text-primary-foreground transition-all duration-300 shadow-[0_0_20px_rgba(59,130,246,0.2)]"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      量子计算中...
                    </>
                  ) : (
                    <>
                      <Sparkles size={20} className="group-hover:animate-pulse" />
                      生成近期薄弱点趋势报告
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="prose prose-invert max-w-none text-sm relative z-10">
                <div className="p-6 rounded-lg bg-black/40 border border-white/5 shadow-inner leading-relaxed text-gray-300">
                  {analysis.split("\n").map((line, i) => (
                    <span key={i}>
                      {line}
                      <br />
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
