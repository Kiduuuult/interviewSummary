import os
import tempfile
import json
import hashlib
from fastapi import FastAPI, Depends, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Optional
import uvicorn
from dotenv import load_dotenv

from database import engine, SessionLocal, get_db, init_db
from models import JobApplication, InterviewStage, ResumeCache

from nodes.jd_analyzer import analyze_jd
from nodes.resume_extractor import extract_resume
from nodes.transcript_cleaner import clean_transcript
from nodes.review_engine import run_review

load_dotenv()
app = FastAPI(title="AI PM Interview Backend - Multi-Stage")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    init_db()
    db = SessionLocal()
    try:
        db.execute(text("ALTER TABLE job_applications ADD COLUMN next_prediction_json JSON;"))
        db.commit()
    except:
        pass
    try:
        db.execute(text("ALTER TABLE job_applications ADD COLUMN special_prediction_json JSON;"))
        db.commit()
    except:
        pass
    db.close()

@app.post("/api/upload_interview")
async def upload_interview(
    company_name: Optional[str] = Form(None),
    role_name: Optional[str] = Form(None),
    application_id: Optional[int] = Form(None),
    stage_type: str = Form("一面"),
    jd_images: List[UploadFile] = File([]),
    resume_file: Optional[UploadFile] = File(None),
    transcript_file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    try:
        with tempfile.TemporaryDirectory() as tmpdirname:
            jd_paths = []
            for img in jd_images:
                if img and img.filename:
                    jd_path = os.path.join(tmpdirname, img.filename)
                    with open(jd_path, "wb") as f:
                        f.write(await img.read())
                    jd_paths.append(jd_path)
            
            # extract resume
            resume_data = {}
            if resume_file and resume_file.filename:
                file_bytes = await resume_file.read()
                file_hash = hashlib.md5(file_bytes).hexdigest()
                cached = db.query(ResumeCache).filter(ResumeCache.file_hash == file_hash).first()
                if cached:
                    print(f">>> 命中简历缓存: {file_hash}")
                    resume_data = cached.parsed_data_json
                else:
                    resume_path = os.path.join(tmpdirname, resume_file.filename)
                    with open(resume_path, "wb") as f:
                        f.write(file_bytes)
                    resume_data = extract_resume(resume_path)
                    new_cache = ResumeCache(file_hash=file_hash, parsed_data_json=resume_data)
                    db.add(new_cache)
                    db.commit()
            
            # analyze JD
            if jd_paths:
                job_profile = analyze_jd(jd_paths)
            else:
                job_profile = {"Role_Keywords": []}
            
            # handle application
            if application_id:
                app_record = db.query(JobApplication).filter(JobApplication.id == application_id).first()
                if not app_record:
                    raise HTTPException(status_code=404, detail="Application not found")
            else:
                usp_str = json.dumps(job_profile.get("Role_Keywords", []), ensure_ascii=False)
                app_record = JobApplication(
                    company_name=company_name or "未知公司",
                    role_name=role_name or "未指定",
                    industry=job_profile.get("Industry", ""),
                    scale=job_profile.get("Scale", ""),
                    usp=usp_str,
                    current_stage=stage_type
                )
                db.add(app_record)
                db.commit()
                db.refresh(app_record)
                
            # If transcript is provided, we run the review
            review_result = None
            raw_transcript = ""
            if transcript_file and transcript_file.filename:
                transcript_path = os.path.join(tmpdirname, transcript_file.filename)
                with open(transcript_path, "wb") as f:
                    f.write(await transcript_file.read())
                
                dialogue = clean_transcript(transcript_path)
                with open(transcript_path, "r", encoding="utf-8") as f:
                    raw_transcript = f.read()
                
                if not jd_paths and app_record.usp:
                    job_profile["Role_Keywords"] = json.loads(app_record.usp)
                    
                review_result = run_review(job_profile, resume_data, dialogue)
            
            stage = InterviewStage(
                application_id=app_record.id,
                stage_type=stage_type,
                raw_transcript=raw_transcript,
                review_report_json=review_result
            )
            app_record.current_stage = stage_type
            db.add(stage)
            db.commit()
            
        return {"message": "Upload successful", "application_id": app_record.id}
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"error": str(e)}

@app.get("/api/applications")
async def get_applications(db: Session = Depends(get_db)):
    apps = db.query(JobApplication).order_by(JobApplication.id.desc()).all()
    return [{
        "id": a.id,
        "company_name": a.company_name,
        "role_name": a.role_name,
        "industry": a.industry,
        "current_stage": a.current_stage,
        "created_at": a.created_at
    } for a in apps]

@app.get("/api/application/{app_id}")
async def get_application_detail(app_id: int, db: Session = Depends(get_db)):
    app_record = db.query(JobApplication).filter(JobApplication.id == app_id).first()
    if not app_record:
        return {"error": "Not found"}
    return {
        "id": app_record.id,
        "company_name": app_record.company_name,
        "role_name": app_record.role_name,
        "industry": app_record.industry,
        "scale": app_record.scale,
        "usp": json.loads(app_record.usp) if app_record.usp else [],
        "current_stage": app_record.current_stage,
        "next_prediction_json": app_record.next_prediction_json,
        "special_prediction_json": app_record.special_prediction_json,
        "stages": [{
            "id": s.id,
            "stage_type": s.stage_type,
            "created_at": s.created_at,
            "review_report": s.review_report_json
        } for s in app_record.stages]
    }

from openai import OpenAI

def get_openai_client():
    base_url = os.getenv("OPENAI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
    return OpenAI(
        api_key=os.getenv("OPENAI_API_KEY", "sk-81080d1dd44040f9a79ecbfde436aaa4"),
        base_url=base_url
    )

@app.post("/api/predict/next_stage")
async def predict_next_stage(
    application_id: int = Form(...),
    resume_file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    app_record = db.query(JobApplication).filter(JobApplication.id == application_id).first()
    if not app_record:
        return {"error": "Not found"}
        
    client = get_openai_client()
    
    # Collect previous stages info
    history_context = []
    for s in app_record.stages:
        if s.review_report_json:
            history_context.append({
                "stage": s.stage_type,
                "red_flags": s.review_report_json.get("red_flags", [])
            })
            
    with tempfile.TemporaryDirectory() as tmpdirname:
        file_bytes = await resume_file.read()
        file_hash = hashlib.md5(file_bytes).hexdigest()
        cached = db.query(ResumeCache).filter(ResumeCache.file_hash == file_hash).first()
        if cached:
            print(f">>> 命中简历缓存: {file_hash}")
            resume_data = cached.parsed_data_json
        else:
            resume_path = os.path.join(tmpdirname, resume_file.filename)
            with open(resume_path, "wb") as f:
                f.write(file_bytes)
            resume_data = extract_resume(resume_path)
            new_cache = ResumeCache(file_hash=file_hash, parsed_data_json=resume_data)
            db.add(new_cache)
            db.commit()
    
    prompt = f"""
    你是一位顶级的 AI 产品经理面试辅导专家。你的候选人即将参加公司 {app_record.company_name} 的下一轮面试。
    下面是候选人的简历信息：
    {json.dumps(resume_data, ensure_ascii=False)}
    
    下面是该候选人在该公司的前置轮次面试复盘中暴露出的不足(雷区)：
    {json.dumps(history_context, ensure_ascii=False)}
    
    任务：
    1. 请结合上述雷区，预测下一轮面试官（通常为更高级别的业务负责人）会如何“穷追猛打”？
    2. 生成 3 道针对性极强的预测面试题。
    3. 给出满分应对策略。
    
    请输出纯 JSON 格式：
    {{
      "predictions": [
        {{
          "question": "预测题目",
          "intent": "背后意图",
          "perfect_answer": "满分应对策略(STAR法则)"
        }}
      ]
    }}
    """
    
    try:
        response = client.chat.completions.create(
            model=os.getenv("MODEL_NAME", "qwen3.5-plus"),
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0.7,
        )
        content = response.choices[0].message.content.strip()
        if content.startswith("```json"): content = content[7:]
        if content.startswith("```"): content = content[3:]
        if content.endswith("```"): content = content[:-3]
        parsed = json.loads(content.strip())
        app_record.next_prediction_json = parsed
        db.commit()
        return parsed
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/predict/special_stage")
async def predict_special_stage(
    application_id: int = Form(...),
    db: Session = Depends(get_db)
):
    app_record = db.query(JobApplication).filter(JobApplication.id == application_id).first()
    if not app_record:
        return {"error": "Not found"}
        
    client = get_openai_client()
    
    prompt = f"""
    你是一位顶级的 AI 产品经理面试辅导专家。你的候选人即将参加 {app_record.company_name} 的 加试/现场黑灯测试 (Live Coding / Agent 编排实战)。
    
    候选人常用工具栈：Antigravity, Cursor 等大模型辅助开发工具。
    
    任务：
    请结合上述背景，模拟出一道现场共享屏幕的实战考题，并给出高分通关的标准动作流。
    
    请输出纯 JSON 格式：
    {{
      "special_stage": {{
        "scenario": "模拟考题场景描述",
        "task_requirements": ["任务要求1", "任务要求2"],
        "live_coding_advice": ["实战操作指南1", "实战操作指南2"],
        "bonus_points": ["加分项1"]
      }}
    }}
    """
    
    try:
        response = client.chat.completions.create(
            model=os.getenv("MODEL_NAME", "qwen3.5-plus"),
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            temperature=0.7,
        )
        content = response.choices[0].message.content.strip()
        if content.startswith("```json"): content = content[7:]
        if content.startswith("```"): content = content[3:]
        if content.endswith("```"): content = content[:-3]
        parsed = json.loads(content.strip())
        app_record.special_prediction_json = parsed
        db.commit()
        return parsed
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    uvicorn.run("api:app", host="127.0.0.1", port=8000, reload=True)
