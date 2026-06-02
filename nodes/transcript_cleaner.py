import os
import re

from tenacity import retry, wait_exponential, stop_after_attempt

@retry(wait=wait_exponential(multiplier=1, min=4, max=20), stop=stop_after_attempt(5))
def clean_transcript(text_path: str) -> list[dict]:
    print(">>> [Node 3] 正在清洗录音文本...")
    if not os.path.exists(text_path):
        print(f">>> [Node 3] 警告：录音文件不存在 {text_path}")
        return []
        
    with open(text_path, 'r', encoding='utf-8') as f:
        raw_text = f.read()
        
    # 1. 过滤无意义语气短词
    filler_words = ["嗯", "啊", "那个", "就是说", "然后", "呃", "哦", "对吧"]
    for word in filler_words:
        raw_text = raw_text.replace(word, "")
        
    # 2. 正则切分结构化
    pattern = r"(面试官|我|HR|候选人)[:：]\s*(.*?)(?=(面试官|我|HR|候选人)[:：]|$)"
    matches = re.findall(pattern, raw_text, re.DOTALL)
    
    structured_dialogue = []
    if matches:
        for match in matches:
            speaker = match[0].strip()
            text = match[1].strip()
            
            if speaker in ["面试官", "HR"]:
                speaker = "面试官"
            elif speaker in ["我", "候选人"]:
                speaker = "我"
                
            if len(text) > 3:
                structured_dialogue.append({
                    "speaker": speaker,
                    "text": text
                })
    else:
        # 如果没有前缀，通过换行符切分交替
        paragraphs = [p.strip() for p in raw_text.split('\n') if len(p.strip()) > 3]
        for i, p in enumerate(paragraphs):
            speaker = "面试官" if i % 2 == 0 else "我"
            structured_dialogue.append({
                "speaker": speaker,
                "text": p
            })
            
    print(f">>> [Node 3] 文本清洗完成，共提取 {len(structured_dialogue)} 段有效对话。")
    return structured_dialogue
