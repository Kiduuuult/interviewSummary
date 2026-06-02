import os
import json
import base64
from openai import OpenAI
from tenacity import retry, wait_exponential, stop_after_attempt

def encode_image(image_path):
    with open(image_path, "rb") as image_file:
        return base64.b64encode(image_file.read()).decode('utf-8')

@retry(wait=wait_exponential(multiplier=1, min=4, max=20), stop=stop_after_attempt(5))
def analyze_jd(image_paths: list[str]) -> dict:
    print(">>> [Node 1] 正在分析 JD 截图...")
    
    # 支持自定义 Base URL (例如 DashScope 或中转站)
    base_url = os.getenv("OPENAI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
    client = OpenAI(
        api_key=os.getenv("OPENAI_API_KEY", "sk-81080d1dd44040f9a79ecbfde436aaa4"),
        base_url=base_url
    )
    
    content = [{"type": "text", "text": "请解析提供的Boss直聘岗位截图，提取出城市、所属行业、公司规模以及该岗位的核心诉求/关键词(Role_Keywords)。\n\n请严格返回以下格式的 JSON 对象：\n{\n  \"City\": \"字符串\",\n  \"Industry\": \"字符串\",\n  \"Scale\": \"字符串\",\n  \"Role_Keywords\": [\"关键词1\", \"关键词2\"]\n}"}]
    
    for path in image_paths:
        if os.path.exists(path):
            base64_image = encode_image(path)
            content.append({
                "type": "image_url",
                "image_url": {
                    "url": f"data:image/jpeg;base64,{base64_image}"
                }
            })
            
    if len(content) == 1:
        print(">>> [Node 1] 警告：没有找到有效的 JD 截图。")
        return {"City": "Unknown", "Industry": "Unknown", "Scale": "Unknown", "Role_Keywords": []}
            
    response = client.chat.completions.create(
        model=os.getenv("MODEL_NAME", "qwen3.5-plus"),
        messages=[{"role": "user", "content": content}],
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
        print(f">>> [Node 1] JSON 解析失败，进入兜底机制。原文：\n{raw_text}")
        result = {"City": "Unknown", "Industry": "Unknown", "Scale": "Unknown", "Role_Keywords": []}
        
    print(">>> [Node 1] JD 分析完成！")
    return result
