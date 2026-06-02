import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import { Target, AlertTriangle, Lightbulb } from "lucide-react";

export function InterviewDetail() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("radar");

  useEffect(() => {
    if (id) {
      axios.get(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/interview/${id}`).then((res) => {
        setData(res.data);
      });
    }
  }, [id]);

  if (!data) return <div className="text-center mt-20 text-muted-foreground animate-pulse">加载中...</div>;

  const report = data.review_report?.report_markdown || "";

  // Helper to parse markdown-like text and apply glowing highlight to specific keywords
  const renderHighlightedText = (text: string) => {
    // 假设大模型引用项目时使用了“大师兄”、“Dify”、“小红书”、“Openclaw”等关键词
    const keywords = ["大师兄", "Dify", "小红书", "Openclaw", "Agent", "自动发布"];
    const regex = new RegExp(`(${keywords.join("|")})`, "gi");
    
    const parts = text.split(regex);
    return parts.map((part, i) => {
      if (regex.test(part)) {
        return <span key={i} className="glow-text bg-primary/10 px-1 rounded">{part}</span>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  const radarData = [
    { subject: '业务理解', A: 80, fullMark: 100 },
    { subject: '技术架构', A: 90, fullMark: 100 },
    { subject: '项目Owner', A: 60, fullMark: 100 },
    { subject: '沟通表达', A: 75, fullMark: 100 },
    { subject: 'AI视野', A: 95, fullMark: 100 },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      {/* Top Glassmorphism Card */}
      <div className="relative p-8 rounded-2xl bg-card/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -z-10" />
        <h1 className="text-3xl font-extrabold text-foreground mb-2">{data.company_name}</h1>
        <div className="flex gap-4 text-muted-foreground text-sm font-medium">
          <span className="px-3 py-1 bg-secondary rounded-full border border-border">{data.role_name}</span>
          <span className="px-3 py-1 bg-secondary rounded-full border border-border">AI 核心战略岗</span>
        </div>
      </div>

      {/* Main Interactive Area */}
      <div className="bg-card border border-border rounded-xl shadow-lg overflow-hidden">
        <div className="flex border-b border-border">
          <TabButton active={activeTab === "radar"} onClick={() => setActiveTab("radar")} icon={<Target size={16}/>}>意图雷达</TabButton>
          <TabButton active={activeTab === "highlights"} onClick={() => setActiveTab("highlights")} icon={<AlertTriangle size={16}/>}>高光与雷区</TabButton>
          <TabButton active={activeTab === "perfect"} onClick={() => setActiveTab("perfect")} icon={<Lightbulb size={16}/>}>满分示范</TabButton>
        </div>

        <div className="p-8">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === "radar" && (
              <div className="flex flex-col md:flex-row gap-8 items-center h-[400px]">
                <div className="flex-1 w-full h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke="#333" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#888', fontSize: 12 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="Candidate" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-4">
                  <h3 className="text-xl font-bold">能力维度诊断</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    大模型对本次面试的深层意图进行了向量拆解。您在 <strong className="text-primary">AI 视野</strong> 与 <strong className="text-primary">技术架构</strong> 上表现突出，但在 <strong className="text-destructive">项目Ownership</strong> 层面存在显著的战功漏报现象。
                  </p>
                </div>
              </div>
            )}

            {activeTab === "highlights" && (
              <div className="space-y-6">
                <div className="p-6 bg-red-950/20 border border-red-900/50 rounded-xl">
                  <h3 className="text-red-400 font-bold mb-2 flex items-center gap-2"><AlertTriangle size={18}/> 漏报战功分析 (Missed)</h3>
                  <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                    {report.split("### 2. 满分示范")[0].replace("### 1. 漏报战功分析", "").trim()}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "perfect" && (
              <div className="space-y-6">
                <div className="p-8 bg-black/40 border border-white/5 rounded-xl shadow-inner font-mono text-sm leading-loose">
                  {report.split("### 2. 满分示范逐字稿 (The Perfect STAR Response)")[1]?.split("### 3.")[0].split("\n").map((line: string, i: number) => (
                    <div key={i} className="mb-4">
                      {renderHighlightedText(line)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, children, icon }: any) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-4 px-6 font-medium text-sm transition-all flex items-center justify-center gap-2 ${
        active ? "text-primary border-b-2 border-primary bg-primary/5" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
