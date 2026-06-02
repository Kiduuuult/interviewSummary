import { BrowserRouter, Routes, Route, Link } from "react-router-dom"
import { Dashboard } from "./pages/Dashboard"
import { InterviewDetail } from "./pages/InterviewDetail"
import { AggregatePredict } from "./pages/AggregatePredict"
import { LayoutDashboard, BarChart3 } from "lucide-react"

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex h-screen bg-background text-foreground overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 border-r border-border bg-card flex flex-col">
          <div className="p-6 border-b border-border">
            <h1 className="text-xl font-bold glow-text tracking-wider">AI PM Agent</h1>
            <p className="text-xs text-muted-foreground mt-1">Intelligent Review</p>
          </div>
          <nav className="flex-1 p-4 space-y-2">
            <Link to="/" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-secondary transition-colors text-sm font-medium">
              <LayoutDashboard size={18} /> 工作台 (Dashboard)
            </Link>
            <Link to="/aggregate" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-secondary transition-colors text-sm font-medium">
              <BarChart3 size={18} /> 态势与预测 (Predict)
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 bg-background relative flex flex-col overflow-hidden">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/interview/:id" element={<InterviewDetail />} />
            <Route path="/aggregate" element={<AggregatePredict />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
