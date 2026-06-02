import os
import json
import PyPDF2
from openai import OpenAI
from tenacity import retry, wait_exponential, stop_after_attempt

@retry(wait=wait_exponential(multiplier=1, min=4, max=20), stop=stop_after_attempt(5))
def extract_resume(pdf_path: str) -> dict:
    print(">>> [Node 2] 正在解析 PDF 简历...")
    if not os.path.exists(pdf_path):
        print(">>> [Node 2] 警告：简历文件不存在。")
        return {"candidate_name": "Unknown", "core_competencies": [], "project_experiences": [], "tech_stack": []}
        
    text = ""
    try:
        with open(pdf_path, 'rb') as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                text += page.extract_text() + "\n"
    except Exception as e:
        print(f">>> [Node 2] 读取 PDF 失败: {e}")
        return {"candidate_name": "Unknown", "core_competencies": [], "project_experiences": [], "tech_stack": []}
            
    base_url = os.getenv("OPENAI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
    client = OpenAI(
        api_key=os.getenv("OPENAI_API_KEY", "sk-81080d1dd44040f9a79ecbfde436aaa4"),
        base_url=base_url
    )
    
    prompt = f"""
请提取这份简历中的核心信息。
必须返回以下严格的 JSON 对象：
{{
  "candidate_name": "姓名",
  "core_competencies": ["核心能力1", "核心能力2"],
  "project_experiences": ["项目经历1", "项目经历2"],
  "tech_stack": ["技术栈1", "技术栈2"]
}}

简历原文：
{text}
"""
    
    response = client.chat.completions.create(
        model=os.getenv("MODEL_NAME", "qwen3.5-plus"),
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
        temperature=0.2,
    )
    
    # JSON 清洗与兜底机制
    raw_text = response.choices[0].message.content.strip()
    if raw_text.startswith("```json"):
        raw_text = raw_text[7:]
    elif raw_text.startswith("```"):
        raw_text = raw_text[3:]
    if raw_text.endswith("```"):
        raw_text = raw_text[:-3]
    raw_text = raw_text.strip()

    try:
        result = json.loads(raw_text)
    except json.JSONDecodeError as e:
        print(f">>> [Node 2] JSON 解析失败，进入兜底机制。原文：\n{raw_text}")
        result = {"candidate_name": "Unknown", "core_competencies": [], "project_experiences": [], "tech_stack": []}
        
    print(">>> [Node 2] 简历解析完成！")
    return result
