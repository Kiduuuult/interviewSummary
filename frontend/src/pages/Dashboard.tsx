import React, { useState, useEffect, useRef } from "react";
import { CheckCircle, FileText, Image as ImageIcon, X, UploadCloud, FileType2, Terminal, Plus, FileUp, History, ChevronRight, ChevronLeft, Building2, Users, Target, Check, AlertTriangle, Lightbulb, MessageSquare, Crosshair, Star, Zap, Wand2, Calendar, LayoutDashboard, List } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

// --- IndexedDB for Resume ---
const DB_NAME = "AI_PM_DB";
const STORE_NAME = "resume_store";

const initDB = () => {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE_NAME); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const saveResumeToLocal = async (file: File) => {
  try {
    const db = await initDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(file, "saved_resume");
  } catch (e) { console.warn(e); }
};

const getResumeFromLocal = async (): Promise<File | null> => {
  try {
    const db = await initDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).get("saved_resume");
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => resolve(null);
    });
  } catch (e) { return null; }
};

const clearResumeFromLocal = async () => {
  try {
    const db = await initDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete("saved_resume");
  } catch (e) { console.warn(e); }
};

// --- Utils ---
const formatSTARText = (text: string) => {
  let formatted = text.replace(/(Cli|Harness|Agent Loop|58同城|大师兄APP)/gi, '<span class="bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded border border-blue-500/30 font-mono text-sm">$1</span>');
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="text-zinc-100">$1</strong>');
  return <span dangerouslySetInnerHTML={{ __html: formatted }} />;
};

const CircularProgress = ({ value }: { value: number }) => {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (value / 10) * circumference;

  return (
    <div className="relative flex items-center justify-center">
      <svg className="transform -rotate-90 w-16 h-16 drop-shadow-[0_0_10px_rgba(59,130,246,0.3)]">
        <circle cx="32" cy="32" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent" className="text-zinc-800" />
        <motion.circle
          cx="32" cy="32" r={radius} stroke="currentColor" strokeWidth="4" fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
          strokeLinecap="round"
          className="text-blue-500"
        />
      </svg>
      <span className="absolute text-xl font-black text-transparent bg-clip-text bg-gradient-to-br from-blue-400 to-emerald-400">{value}</span>
    </div>
  );
};

const STAGE_COLORS: Record<string, string> = {
  "一面": "border-blue-500/30 text-blue-400 bg-blue-500/10",
  "二面": "border-purple-500/30 text-purple-400 bg-purple-500/10",
  "三面": "border-pink-500/30 text-pink-400 bg-pink-500/10",
  "加试": "border-orange-500/30 text-orange-400 bg-orange-500/10",
  "Offer": "border-emerald-500/30 text-emerald-400 bg-emerald-500/10",
};

// --- Components ---
export function Dashboard() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // App Data
  const [applications, setApplications] = useState<any[]>([]);
  const [activeAppId, setActiveAppId] = useState<number | null>(null);
  const [activeAppDetail, setActiveAppDetail] = useState<any | null>(null);

  // Local Resume
  const [resume, setResume] = useState<File | null>(null);
  const [isResumeLoaded, setIsResumeLoaded] = useState(false);

  // Modals
  const [showNewAppModal, setShowNewAppModal] = useState(false);
  const [showAddStageModal, setShowAddStageModal] = useState(false);
  const [viewingReport, setViewingReport] = useState<any | null>(null);
  const [loadingMsg, setLoadingMsg] = useState("");

  // Loading indicator for global actions
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);

  useEffect(() => {
    getResumeFromLocal().then((savedFile) => {
      if (savedFile) setResume(savedFile);
      setIsResumeLoaded(true);
    });

    fetchApps();
  }, []);

  const fetchApps = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/applications`);
      setApplications(res.data);
    } catch (e) {
      console.warn("Failed to fetch applications", e);
    }
  };

  const loadAppDetail = async (id: number) => {
    try {
      setActiveAppId(id);
      const res = await axios.get(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/application/${id}`);
      setActiveAppDetail(res.data);
    } catch (e: any) {
      console.error("Failed to load detail", e);
      alert("加载复盘详情失败: " + e.message);
    }
  };

  const handlePredictNext = async () => {
    if (!activeAppId || !resume) {
      alert("缺少简历或未选择应用");
      return;
    }
    setLoadingMsg("正在调用 LLM 进行下一轮连环追问预测...");
    setIsGlobalLoading(true);
    try {
      const formData = new FormData();
      formData.append("application_id", activeAppId.toString());
      formData.append("resume_file", resume);
      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/predict/next_stage`, formData);
      if (res.data.error) throw new Error(res.data.error);
      await loadAppDetail(activeAppId);
    } catch (e: any) {
      alert("预测失败: " + e.message);
    } finally {
      setIsGlobalLoading(false);
    }
  };

  const handlePredictSpecial = async () => {
    if (!activeAppId) return;
    setLoadingMsg("正在生成 Live Coding/Agent 编排实战题...");
    setIsGlobalLoading(true);
    try {
      const formData = new FormData();
      formData.append("application_id", activeAppId.toString());
      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/predict/special_stage`, formData);
      if (res.data.error) throw new Error(res.data.error);
      await loadAppDetail(activeAppId);
    } catch (e: any) {
      alert("预测失败: " + e.message);
    } finally {
      setIsGlobalLoading(false);
    }
  };

  if (!isResumeLoaded) return null;

  return (
    <div className="flex h-screen w-full bg-zinc-950 text-zinc-300 overflow-hidden font-sans selection:bg-blue-500/30">

      {/* SIDEBAR */}
      <motion.aside
        initial={{ width: 280 }}
        animate={{ width: isSidebarOpen ? 280 : 0 }}
        className="h-full bg-[#0a0a0c] border-r border-zinc-800 flex flex-col relative z-20 flex-shrink-0 overflow-hidden"
      >
        <div className="p-5 border-b border-zinc-800 flex flex-col min-w-[280px]">
          <div className="flex items-center gap-2 text-zinc-100 font-bold mb-6">
            <LayoutDashboard size={20} className="text-blue-500" />
            <span className="text-lg">全链路面试演进</span>
          </div>

          <button
            onClick={() => setShowNewAppModal(true)}
            className="w-full relative overflow-hidden rounded-xl px-4 py-3 font-bold tracking-wide transition-all duration-300 bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:scale-[1.02]"
          >
            <div className="flex items-center justify-center gap-2">
              <Target size={18} /> 🎯 开始分析
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar min-w-[280px]">
          <div className="text-xs font-bold text-zinc-500 tracking-widest uppercase mb-3 px-2 mt-2">进行中的求职 (Pipeline)</div>
          {applications.length === 0 ? (
            <div className="text-zinc-600 text-sm text-center mt-6">暂无投递记录</div>
          ) : (
            applications.map((app) => (
              <div
                key={app.id}
                onClick={() => loadAppDetail(app.id)}
                className={`p-3 rounded-xl cursor-pointer border transition-all duration-300 ${activeAppId === app.id ? 'bg-zinc-800 border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.15)]' : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900'}`}
              >
                <div className="flex justify-between items-start mb-1">
                  <div className="text-sm font-bold text-zinc-100 truncate">{app.company_name}</div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${STAGE_COLORS[app.current_stage] || "border-zinc-500/30 text-zinc-400 bg-zinc-800"}`}>
                    {app.current_stage}
                  </span>
                </div>
                <div className="text-xs text-zinc-500 truncate">{app.role_name}</div>
              </div>
            ))
          )}
        </div>

        {/* Global Resume Status */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/50 min-w-[280px]">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${resume ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}>
              <FileType2 size={16} />
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-xs font-bold text-zinc-300">全局简历挂载</div>
              <div className="text-[10px] text-zinc-500 truncate">{resume ? resume.name : "未上传简历"}</div>
            </div>
            {!resume && (
              <label className="cursor-pointer bg-zinc-800 hover:bg-zinc-700 p-1.5 rounded-md text-zinc-300">
                <Plus size={14} />
                <input type="file" accept="application/pdf" className="hidden" onChange={(e) => { if (e.target.files?.[0]) { setResume(e.target.files[0]); saveResumeToLocal(e.target.files[0]); } }} />
              </label>
            )}
            {resume && (
              <button onClick={() => { setResume(null); clearResumeFromLocal(); }} className="p-1.5 hover:bg-red-500/20 text-red-400 rounded-md">
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </motion.aside>

      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-30 bg-zinc-800/80 p-1 rounded-r-md border border-l-0 border-zinc-700 text-zinc-400 hover:text-white backdrop-blur shadow-lg"
        style={{ left: isSidebarOpen ? 280 : 0, transition: 'left 0.3s' }}
      >
        {isSidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-y-auto custom-scrollbar relative bg-[#0a0a0c]">
        {activeAppDetail ? (
          <div className="max-w-4xl mx-auto p-8 lg:p-12 pb-32">

            {/* Header: Company Profile */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-12 relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />
              <h1 className="text-4xl font-black text-white mb-3 flex items-center gap-3">
                <Building2 className="text-blue-500" size={32} />
                {activeAppDetail.company_name}
              </h1>
              <div className="flex flex-wrap gap-3 mb-6">
                <span className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-md text-sm font-medium text-zinc-300">岗位: {activeAppDetail.role_name}</span>
                {activeAppDetail.industry && <span className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-300 rounded-md text-sm">{activeAppDetail.industry}</span>}
                {activeAppDetail.scale && <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-md text-sm">{activeAppDetail.scale}</span>}
              </div>
              {activeAppDetail.usp && activeAppDetail.usp.length > 0 && (
                <div className="bg-blue-900/10 border border-blue-900/30 p-4 rounded-xl backdrop-blur-sm">
                  <div className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2 flex items-center gap-2"><Target size={14} /> 核心考察诉求 (USP)</div>
                  <div className="flex flex-wrap gap-2">
                    {activeAppDetail.usp.map((u: string, i: number) => <span key={i} className="bg-blue-500/20 text-blue-200 px-2 py-1 rounded text-xs">{u}</span>)}
                  </div>
                </div>
              )}
            </motion.div>

            {/* Pipeline Timeline */}
            <div className="relative pl-6 md:pl-10 space-y-12 before:absolute before:inset-0 before:ml-[35px] md:before:ml-[51px] before:-translate-x-px md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-blue-500/50 before:via-zinc-800 before:to-transparent">

              <AnimatePresence>
                {activeAppDetail.stages.map((stage: any, index: number) => {
                  const report = stage.review_report;
                  return (
                    <motion.div key={stage.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }} className="relative">
                      {/* Timeline Node */}
                      <div className="absolute -left-10 md:-left-12 w-8 h-8 bg-zinc-950 border-2 border-blue-500 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.3)] z-10">
                        <Check size={14} className="text-blue-400" />
                      </div>

                      {/* Stage Card */}
                      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-700 transition-colors">
                        <div className="bg-zinc-950/50 p-4 border-b border-zinc-800 flex justify-between items-center">
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <span className={`px-2 py-0.5 text-xs rounded border ${STAGE_COLORS[stage.stage_type] || "border-zinc-500/30 text-zinc-400 bg-zinc-800"}`}>{stage.stage_type}</span>
                            {stage.stage_type === "预面准备" ? "备战靶向沙盘" : "复盘报告"}
                          </h3>
                          <div className="text-xs font-mono text-zinc-500">{new Date(stage.created_at).toLocaleString()}</div>
                        </div>

                        {stage.stage_type === "预面准备" ? (
                          <div className="p-6 space-y-6">
                            <div className="flex flex-col md:flex-row gap-6">
                              <div className="flex-shrink-0 flex flex-col items-center justify-center bg-zinc-950/30 p-4 rounded-xl border border-zinc-800/50 w-full md:w-44 text-center">
                                <Target size={32} className="text-blue-500 mb-2 animate-pulse" />
                                <div className="text-xs font-bold text-blue-400 tracking-wider">JD 靶向已锁定</div>
                                <div className="text-[10px] text-zinc-500 mt-1 uppercase">待开启首轮追问</div>
                              </div>

                              <div className="flex-1 space-y-4">
                                <div>
                                  <h4 className="text-sm font-bold text-zinc-200 mb-2 flex items-center gap-1.5">
                                    <Building2 size={14} className="text-blue-400" /> 岗位深度画像分析
                                  </h4>
                                  <p className="text-xs text-zinc-400 leading-relaxed bg-zinc-950/40 p-3 rounded-lg border border-zinc-800/50">
                                    大模型已对目标岗位进行了全方位扫描，识别出该岗位在 <span className="text-white font-bold">{activeAppDetail.company_name}</span> 内部的技术栈偏好与业务场景要求。
                                  </p>
                                </div>

                                {activeAppDetail.usp && activeAppDetail.usp.length > 0 && (
                                  <div>
                                    <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">💡 核心考察诉求 (USP)</h4>
                                    <div className="flex flex-wrap gap-1.5">
                                      {activeAppDetail.usp.map((u: string, i: number) => (
                                        <span key={i} className="bg-blue-500/10 border border-blue-500/20 text-blue-300 px-2 py-0.5 rounded text-[11px] font-medium">{u}</span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="border-t border-zinc-800/50 pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${resume ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`}></div>
                                <span className="text-xs text-zinc-400">
                                  {resume ? (
                                    <>已自动挂载您的全局简历：<span className="text-emerald-400 font-mono font-bold">{resume.name}</span></>
                                  ) : (
                                    <>⚠️ 建议在左侧上传全局简历，以获得高契合度的首轮预测</>
                                  )}
                                </span>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={handlePredictNext}
                                  disabled={isGlobalLoading}
                                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-[0_0_10px_rgba(59,130,246,0.2)] disabled:opacity-50"
                                >
                                  <Wand2 size={12} /> 🔮 预测首轮业务提问
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : report ? (
                          <div className="p-6">
                            <div className="flex flex-col md:flex-row gap-6">
                              {/* Score */}
                              <div className="flex-shrink-0 flex flex-col items-center justify-center bg-zinc-950/30 p-4 rounded-xl border border-zinc-800/50">
                                <div className="text-[10px] text-zinc-500 mb-2 uppercase tracking-widest">综合表现</div>
                                <CircularProgress value={report.match_score} />
                              </div>

                              {/* Summary */}
                              <div className="flex-1 space-y-4">
                                <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-950/30 p-3 rounded-lg">{report.match_analysis}</p>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {report.highlights?.length > 0 && (
                                    <div className="border border-emerald-900/50 bg-[#062417]/20 p-3 rounded-xl">
                                      <div className="text-xs font-bold text-emerald-400 mb-2 flex items-center gap-1"><CheckCircle size={14} /> 表现高光</div>
                                      <ul className="space-y-1.5">
                                        {report.highlights.slice(0, 2).map((h: string, i: number) => (
                                          <li key={i} className="text-xs text-emerald-100/70 line-clamp-2">• <span dangerouslySetInnerHTML={{ __html: h.replace(/\*\*(.*?)\*\*/g, '<strong class="text-emerald-300">$1</strong>') }} /></li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                  {report.red_flags?.length > 0 && (
                                    <div className="border border-red-900/50 bg-[#2a0808]/20 p-3 rounded-xl">
                                      <div className="text-xs font-bold text-red-400 mb-2 flex items-center gap-1"><AlertTriangle size={14} /> 暴露雷区</div>
                                      <ul className="space-y-1.5">
                                        {report.red_flags.slice(0, 2).map((r: string, i: number) => (
                                          <li key={i} className="text-xs text-red-100/70 line-clamp-2">• <span dangerouslySetInnerHTML={{ __html: r.replace(/\*\*(.*?)\*\*/g, '<strong class="text-red-300">$1</strong>') }} /></li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Q&A Snippets */}
                            {report.qa_reviews?.length > 0 && (
                              <div className="mt-6 pt-6 border-t border-zinc-800">
                                <div className="text-xs font-bold text-zinc-400 mb-3 uppercase tracking-widest">核心追问攻防记录</div>
                                <div className="space-y-3">
                                  {report.qa_reviews.slice(0, 2).map((qa: any, i: number) => (
                                    <div key={i} className="bg-zinc-950/50 border border-zinc-800 p-3 rounded-lg">
                                      <div className="text-sm font-bold text-zinc-200 mb-1">Q: {qa.question}</div>
                                      <div className="text-xs text-zinc-500 line-clamp-2">A: {qa.your_answer_review}</div>
                                    </div>
                                  ))}
                                </div>
                                <button
                                  onClick={() => setViewingReport(report)}
                                  className="mt-4 w-full py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors border border-zinc-700 flex items-center justify-center gap-2">
                                  <List className="w-3.5 h-3.5" />
                                  👁️ 查看完整复盘报告
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-6 text-sm text-zinc-500">报告生成中或解析失败...</div>
                        )}
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>

              {/* Action Node / Future Pipeline */}
              <div className="relative pt-4">
                <div className="absolute -left-10 md:-left-12 w-8 h-8 bg-zinc-950 border-2 border-dashed border-zinc-600 rounded-full flex items-center justify-center z-10">
                  <Wand2 size={14} className="text-zinc-500" />
                </div>

                <div className="flex flex-col gap-4">
                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => setShowAddStageModal(true)}
                      className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg"
                    >
                      <Plus size={16} /> 追加复盘录音 (例如二面)
                    </button>

                    <button
                      onClick={handlePredictNext}
                      disabled={isGlobalLoading}
                      className="flex items-center gap-2 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-[0_0_15px_rgba(99,102,241,0.2)] disabled:opacity-50"
                    >
                      <Wand2 size={16} /> 🔮 预测下一轮业务连环追问
                    </button>

                    <button
                      onClick={handlePredictSpecial}
                      disabled={isGlobalLoading}
                      className="flex items-center gap-2 bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-300 px-4 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                    >
                      <Zap size={16} /> ⚡ 申请加试/实战演练预测
                    </button>
                  </div>

                  {/* Dynamic Prediction Renderers */}
                  <AnimatePresence>
                    {activeAppDetail.next_prediction_json && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 overflow-hidden">
                        <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-2xl p-6 relative">
                          <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500 opacity-50"></div>
                          <h3 className="text-lg font-black text-indigo-300 mb-4 flex items-center gap-2"><Wand2 size={20} /> 靶向连环追问预测</h3>
                          <div className="space-y-4">
                            {activeAppDetail.next_prediction_json.predictions?.map((pred: any, i: number) => (
                              <div key={i} className="bg-zinc-950/60 p-4 rounded-xl border border-indigo-500/20">
                                <div className="text-md font-bold text-zinc-100 mb-2">Q{i + 1}: {pred.question}</div>
                                <div className="text-xs text-indigo-400 mb-3 bg-indigo-500/10 p-2 rounded flex items-start gap-2">
                                  <Crosshair size={14} className="mt-0.5 shrink-0" /> {pred.intent}
                                </div>
                                <div className="text-sm leading-relaxed text-zinc-300 border-l-2 border-emerald-500 pl-3">
                                  <span className="text-emerald-400 font-bold block mb-1">满分应对 (STAR):</span>
                                  {pred.perfect_answer}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeAppDetail.special_prediction_json && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 overflow-hidden">
                        <div className="bg-orange-950/30 border border-orange-500/30 rounded-2xl p-6 relative">
                          <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-orange-500 to-red-500 opacity-50"></div>
                          <h3 className="text-lg font-black text-orange-300 mb-4 flex items-center gap-2"><Zap size={20} /> 现场实战考题预测 (Live Coding)</h3>
                          <div className="space-y-4 text-sm text-zinc-300">
                            <div className="bg-zinc-950/60 p-4 rounded-xl border border-orange-500/20">
                              <div className="font-bold text-orange-400 mb-2">模拟场景</div>
                              <p>{activeAppDetail.special_prediction_json.special_stage?.scenario || activeAppDetail.special_prediction_json.scenario}</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="bg-zinc-950/60 p-4 rounded-xl border border-zinc-800">
                                <div className="font-bold text-zinc-200 mb-2 flex items-center gap-2"><Target size={14} /> 任务要求</div>
                                <ul className="list-disc pl-4 space-y-1 text-zinc-400">
                                  {(activeAppDetail.special_prediction_json.special_stage?.task_requirements || activeAppDetail.special_prediction_json.task_requirements)?.map((t: string, i: number) => <li key={i}>{t}</li>)}
                                </ul>
                              </div>
                              <div className="bg-zinc-950/60 p-4 rounded-xl border border-zinc-800">
                                <div className="font-bold text-emerald-400 mb-2 flex items-center gap-2"><Star size={14} /> 通关指南</div>
                                <ul className="list-disc pl-4 space-y-1 text-emerald-100/70">
                                  {(activeAppDetail.special_prediction_json.special_stage?.live_coding_advice || activeAppDetail.special_prediction_json.live_coding_advice)?.map((t: string, i: number) => <li key={i}>{t}</li>)}
                                </ul>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                </div>
              </div>

            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500 p-8">
            <LayoutDashboard size={48} className="mb-4 opacity-20" />
            <h2 className="text-xl font-bold text-zinc-400 mb-2">欢迎来到全链路演进与预测舱</h2>
            <p className="text-sm max-w-md text-center leading-relaxed">在左侧选择一个正在进行中的求职流程，或者点击【🎯 开始分析】建立全新的预测模型档案。</p>
          </div>
        )}
      </main>

      {/* Global Loader Overlay */}
      <AnimatePresence>
        {isGlobalLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center">
            <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4"></div>
            <div className="text-lg font-bold text-zinc-200 tracking-wider">{loadingMsg}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: New Application */}
      <AnimatePresence>
        {/* Report Detail Modal */}
        <AnimatePresence>
          {viewingReport && (
            <div key="report-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl shadow-blue-500/10"
              >
                <div className="p-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Star className="text-emerald-400" />
                    深度复盘报告详情
                  </h3>
                  <button
                    onClick={() => setViewingReport(null)}
                    className="text-zinc-500 hover:text-white transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-8 custom-scrollbar">
                  {/* 评分与总评 */}
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-shrink-0 flex flex-col items-center justify-center bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800">
                      <div className="text-xs text-zinc-500 mb-3 uppercase tracking-widest">综合表现</div>
                      <CircularProgress value={viewingReport.match_score} />
                    </div>
                    <div className="flex-1 bg-zinc-900/30 p-6 rounded-2xl border border-zinc-800/50">
                      <h4 className="text-sm font-bold text-zinc-300 mb-3">面试综合诊断</h4>
                      <p className="text-sm text-zinc-300 leading-relaxed">{viewingReport.match_analysis}</p>
                    </div>
                  </div>

                  {/* 高光与雷区 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {viewingReport.highlights?.length > 0 && (
                      <div className="border border-emerald-900/50 bg-[#062417]/20 p-5 rounded-2xl">
                        <div className="text-sm font-bold text-emerald-400 mb-4 flex items-center gap-2"><CheckCircle size={18} /> 表现高光</div>
                        <ul className="space-y-3">
                          {viewingReport.highlights.map((h: string, i: number) => (
                            <li key={i} className="text-sm text-emerald-100/80 leading-relaxed">• <span dangerouslySetInnerHTML={{ __html: h.replace(/\*\*(.*?)\*\*/g, '<strong class="text-emerald-300">$1</strong>') }} /></li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {viewingReport.red_flags?.length > 0 && (
                      <div className="border border-red-900/50 bg-[#2a0808]/20 p-5 rounded-2xl">
                        <div className="text-sm font-bold text-red-400 mb-4 flex items-center gap-2"><AlertTriangle size={18} /> 暴露雷区</div>
                        <ul className="space-y-3">
                          {viewingReport.red_flags.map((r: string, i: number) => (
                            <li key={i} className="text-sm text-red-100/80 leading-relaxed">• <span dangerouslySetInnerHTML={{ __html: r.replace(/\*\*(.*?)\*\*/g, '<strong class="text-red-300">$1</strong>') }} /></li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* 全量问答记录与满分 STAR 应对 */}
                  {viewingReport.qa_reviews?.length > 0 && (
                    <div className="pt-6 border-t border-zinc-800/50">
                      <h4 className="text-sm font-bold text-zinc-300 mb-6 flex items-center gap-2 uppercase tracking-widest">
                        <Target className="text-blue-400" />
                        核心追问攻防记录 (全量)
                      </h4>
                      <div className="space-y-6">
                        {viewingReport.qa_reviews.map((qa: any, i: number) => (
                          <div key={i} className="bg-zinc-900/50 border border-zinc-800 p-5 rounded-2xl">
                            <div className="text-base font-bold text-zinc-100 mb-3 leading-relaxed tracking-wide">Q: {qa.question}</div>
                            <div className="text-xs text-zinc-400 mb-4 flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div> <span className="font-semibold text-zinc-300">考察意图：</span>{qa.intent}</div>

                            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 mb-4">
                              <div className="text-xs font-bold text-zinc-500 mb-2">你的原回答诊断：</div>
                              <div className="text-sm text-zinc-400 leading-relaxed">{qa.your_answer_review}</div>
                            </div>

                            <div className="bg-emerald-950/20 p-4 rounded-xl border border-emerald-900/50 relative overflow-hidden">
                              <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                              <div className="text-xs font-bold text-emerald-500 mb-2 flex items-center gap-1.5">
                                <Star size={14} /> 高分应对示范 (STAR法则)
                              </div>
                              <div className="text-sm text-emerald-100/80 leading-relaxed">{qa.perfect_star_answer}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {showNewAppModal && (
          <NewAppModal
            key="new-app-modal"
            onClose={() => setShowNewAppModal(false)}
            onSuccess={(id) => {
              setShowNewAppModal(false);
              fetchApps();
              if (id) loadAppDetail(id);
            }}
          />
        )}
        {showAddStageModal && activeAppId && (
          <AddStageModal
            applicationId={activeAppId}
            onClose={() => setShowAddStageModal(false)}
            onSuccess={() => { setShowAddStageModal(false); loadAppDetail(activeAppId); }}
          />
        )}
      </AnimatePresence>

    </div>
  );
}

function NewAppModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: (id?: number) => void }) {
  const [activeTab, setActiveTab] = useState<"predict" | "review">("predict");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jdImages, setJdImages] = useState<File[]>([]);
  const [stageType, setStageType] = useState("一面");
  const [transcriptText, setTranscriptText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!company.trim()) return alert("请填写目标公司名称");

    // 校验通道 A 的必填项
    if (activeTab === "predict" && jdImages.length === 0) {
      return alert("请上传岗位 JD 截图，我们将对岗位进行靶向扫描");
    }

    // 校验通道 B 的必填项
    if (activeTab === "review" && !transcriptText.trim()) {
      return alert("请输入已有的面试录音转写文本，以便我们为您进行深度表现复盘");
    }

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("company_name", company);
      formData.append("role_name", role);

      const savedResume = await getResumeFromLocal();

      if (activeTab === "predict") {
        // 通道 A：预面预测建档
        formData.append("stage_type", "预面准备");
        jdImages.forEach(img => formData.append("jd_images", img));
        if (savedResume) {
          formData.append("resume_file", savedResume);
        }
      } else {
        // 通道 B：总结已有面试
        formData.append("stage_type", stageType);
        jdImages.forEach(img => formData.append("jd_images", img));

        const transcriptFile = new File([transcriptText], "transcript.txt", { type: "text/plain" });
        formData.append("transcript_file", transcriptFile);

        if (savedResume) {
          formData.append("resume_file", savedResume);
        } else {
          alert("请先在左侧上传全局简历！复盘已有面试需要您的简历信息与 JD、面试纪要进行三方交叉对账打分。");
          setIsLoading(false);
          return;
        }
      }

      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/upload_interview`, formData);
      if (res.data.error) throw new Error(res.data.error);

      // 成功后，回传新生成的应用 id
      onSuccess(res.data.application_id);
    } catch (e: any) {
      alert("建档失败: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="p-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/20">
          <h2 className="font-bold text-lg text-white flex items-center gap-2">
            <LayoutDashboard size={20} className="text-blue-500" />
            <span>全新求职建档控制台</span>
          </h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors"><X size={20} /></button>
        </div>

        {/* Tab 切换区 */}
        <div className="flex border-b border-zinc-850 bg-zinc-950/40">
          <button
            type="button"
            onClick={() => { if (!isLoading) setActiveTab("predict"); }}
            className={`flex-1 py-3 text-center text-xs font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 ${activeTab === "predict" ? 'border-blue-500 text-blue-400 bg-blue-500/5' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          >
            <Target size={14} /> 🔮 斩获新面试 (预面准备)
          </button>
          <button
            type="button"
            onClick={() => { if (!isLoading) setActiveTab("review"); }}
            className={`flex-1 py-3 text-center text-xs font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 ${activeTab === "review" ? 'border-blue-500 text-blue-400 bg-blue-500/5' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          >
            <History size={14} /> 📊 总结已有面试 (深度复盘)
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">目标公司名称 <span className="text-red-500">*</span></label>
              <input value={company} onChange={e => setCompany(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-blue-500 text-sm transition-colors" placeholder="eg. 字节跳动" />
            </div>
            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">投递岗位名称</label>
              <input value={role} onChange={e => setRole(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-blue-500 text-sm transition-colors" placeholder="eg. AI产品经理" />
            </div>
          </div>

          {activeTab === "predict" ? (
            // 预面备战表单
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">岗位 JD 截图 (支持多张) <span className="text-red-500">*</span></label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-800 hover:border-blue-500/40 rounded-xl h-32 cursor-pointer bg-zinc-950/30 transition-colors">
                  <UploadCloud size={24} className="text-zinc-500 mb-2 animate-bounce" />
                  <span className="text-xs text-zinc-400">{jdImages.length > 0 ? `已选择 ${jdImages.length} 张图片` : "点击上传 JD 截图图片"}</span>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) setJdImages(Array.from(e.target.files)); }} />
                </label>
              </div>
              <div className="bg-blue-500/5 border border-blue-500/10 p-3 rounded-lg text-xs text-zinc-400 leading-relaxed">
                💡 <span className="text-blue-300 font-bold">工作原理</span>：建档后，核心大模型将立刻扫描岗位 JD 图片，提取出岗位核心考察 USP。您可以配合挂载的简历随时触发连环问题预测！
              </div>
            </div>
          ) : (
            // 总结已有面试表单
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">选择面试轮次</label>
                <div className="flex gap-1.5">
                  {["一面", "二面", "三面", "加试", "HR面"].map(t => (
                    <button type="button" key={t} onClick={() => setStageType(t)} className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${stageType === t ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' : 'bg-zinc-950 border-zinc-850 text-zinc-500 hover:border-zinc-700'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm text-zinc-400 mb-1.5">岗位 JD 截图 (可选)</label>
                <label className="flex flex-col items-center justify-center border border-dashed border-zinc-850 hover:border-zinc-750 rounded-lg h-16 cursor-pointer bg-zinc-950/20 transition-colors">
                  <UploadCloud size={16} className="text-zinc-600 mb-1" />
                  <span className="text-[11px] text-zinc-500">{jdImages.length > 0 ? `已选择 ${jdImages.length} 张图片` : "上传 JD 图（提供后匹配度会加倍精准）"}</span>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) setJdImages(Array.from(e.target.files)); }} />
                </label>
              </div>

              <div>
                <label className="flex items-center justify-between text-sm text-zinc-400 mb-1.5">
                  <span>面试录音转写文本 <span className="text-red-500">*</span></span>
                  <label className="text-blue-400 hover:text-blue-300 cursor-pointer text-xs flex items-center gap-1">
                    <FileUp size={12} /> 读取本地文件
                    <input type="file" accept=".txt,.md" className="hidden" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (ev) => { if (ev.target?.result) setTranscriptText(ev.target.result as string); };
                        reader.readAsText(file);
                      }
                    }} />
                  </label>
                </label>
                <textarea
                  value={transcriptText}
                  onChange={e => setTranscriptText(e.target.value)}
                  className="w-full h-28 bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-300 focus:outline-none focus:border-blue-500 custom-scrollbar resize-none text-xs"
                  placeholder="粘贴或者在此上传您面试完录音转写的原文本纪要..."
                />
              </div>
            </div>
          )}

          <button onClick={handleSubmit} disabled={isLoading} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all hover:shadow-[0_0_15px_rgba(59,130,246,0.3)] disabled:opacity-50 flex justify-center items-center gap-2 text-sm mt-2">
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                {activeTab === "predict" ? "岗位 JD 分析中..." : "深度复盘打分中 (约15秒)..."}
              </>
            ) : (
              activeTab === "predict" ? "立刻建档并前瞻分析 JD" : "生成深度复盘报告"
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function AddStageModal({ applicationId, onClose, onSuccess }: { applicationId: number, onClose: () => void, onSuccess: () => void }) {
  const [stageType, setStageType] = useState("一面");
  const [transcriptText, setTranscriptText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!transcriptText.trim()) return alert("请输入面试纪要");
    setIsLoading(true);
    try {
      // Create a dummy resume file so backend doesn't crash if it expects it
      // Actually we should modify backend to make resume optional if it's appending, but let's just fetch it from IndexedDB or pass a dummy one if empty.
      const savedResume = await getResumeFromLocal();
      if (!savedResume) {
        alert("请先在左侧上传全局简历，复盘需要参考简历数据。");
        setIsLoading(false);
        return;
      }

      const formData = new FormData();
      formData.append("application_id", applicationId.toString());
      formData.append("stage_type", stageType);

      const transcriptFile = new File([transcriptText], "transcript.txt", { type: "text/plain" });
      formData.append("transcript_file", transcriptFile);
      formData.append("resume_file", savedResume);

      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/upload_interview`, formData);
      if (res.data.error) throw new Error(res.data.error);
      onSuccess();
    } catch (e: any) {
      alert("添加失败: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
        <div className="p-5 border-b border-zinc-800 flex justify-between items-center">
          <h2 className="font-bold text-lg text-white">➕ 追加复盘记录</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white"><X size={20} /></button>
        </div>
        <div className="p-6 space-y-5">
          <div>
            <label className="block text-sm text-zinc-400 mb-1.5">选择面试轮次</label>
            <div className="flex gap-2">
              {["一面", "二面", "三面", "加试", "HR面"].map(t => (
                <button key={t} onClick={() => setStageType(t)} className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${stageType === t ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="flex items-center justify-between text-sm text-zinc-400 mb-1.5">
              <span>面试录音转写文本 <span className="text-red-500">*</span></span>
              <label className="text-blue-400 hover:text-blue-300 cursor-pointer text-xs flex items-center gap-1">
                <FileUp size={12} /> 读取本地文件
                <input type="file" accept=".txt,.md" className="hidden" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => { if (ev.target?.result) setTranscriptText(ev.target.result as string); };
                    reader.readAsText(file);
                  }
                }} />
              </label>
            </label>
            <textarea
              value={transcriptText}
              onChange={e => setTranscriptText(e.target.value)}
              className="w-full h-48 bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-zinc-300 focus:outline-none focus:border-blue-500 custom-scrollbar resize-none text-sm"
              placeholder="粘贴面试实录对话..."
            />
          </div>
          <button onClick={handleSubmit} disabled={isLoading} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50 flex justify-center items-center gap-2">
            {isLoading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> 核心引擎复盘中 (约15秒)...</> : "提交复盘分析"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
