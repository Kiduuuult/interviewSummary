import os
import glob
from dotenv import load_dotenv

from nodes.jd_analyzer import analyze_jd
from nodes.resume_extractor import extract_resume
from nodes.transcript_cleaner import clean_transcript
from nodes.review_engine import run_review
from nodes.database_output import save_to_db

def main():
    print("========== AI PM Interview Agent ==========")
    load_dotenv()
    
    if not os.getenv("GEMINI_API_KEY"):
        print("❌ 错误：请在 .env 文件中设置 GEMINI_API_KEY")
        return

    # 1. 准备输入资源
    input_dir = "data/inputs"
    output_dir = "data/outputs"
    os.makedirs(input_dir, exist_ok=True)
    os.makedirs(output_dir, exist_ok=True)
    
    jd_images = []
    for ext in ['*.jpg', '*.jpeg', '*.png', '*.JPG', '*.JPEG', '*.PNG']:
        jd_images.extend(glob.glob(f"{input_dir}/{ext}"))
    resume_pdfs = glob.glob(f"{input_dir}/*.pdf")
    transcripts = glob.glob(f"{input_dir}/*.txt") + glob.glob(f"{input_dir}/*.md")
    
    if not resume_pdfs or not transcripts:
        print("❌ 错误：请确保 data/inputs 目录下至少包含一份 PDF 简历 (.pdf) 和一份录音文本 (.txt)。")
        return
        
    resume_path = resume_pdfs[0]
    transcript_path = transcripts[0]
    
    print(f"找到简历: {resume_path}")
    print(f"找到录音: {transcript_path}")
    print(f"找到 JD 截图: {len(jd_images)} 张")
    
    # 2. 执行节点工作流
    # Node 1: JD 分析
    job_profile = analyze_jd(jd_images)
    
    # Node 2: 简历解析
    resume_data = extract_resume(resume_path)
    
    # Node 3: 录音清洗
    dialogue = clean_transcript(transcript_path)
    
    if not dialogue:
        print("❌ 错误：未能在录音文件中提取到有效对话。")
        return
        
    # Node 4: 核心复盘
    review_result = run_review(job_profile, resume_data, dialogue)
    
    # Node 5: 持久化数据库
    save_to_db(job_profile, review_result.get("extracted_questions", []))
    
    # 3. 输出复盘报告
    report_md = review_result.get("report_markdown", "")
    output_report_path = os.path.join(output_dir, "review_report.md")
    with open(output_report_path, "w", encoding="utf-8") as f:
        f.write(report_md)
        
    print(f"✅ 任务完成！复盘报告已生成: {output_report_path}")

if __name__ == "__main__":
    main()
