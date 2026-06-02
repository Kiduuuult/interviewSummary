import os
import json
from datetime import datetime

def save_to_db(company_info: dict, questions: list[dict], db_path: str = "data/db/knowledge_base.json"):
    print(">>> [Node 5] 正在持久化考题数据到数据库...")
    
    record = {
        "company_profile": company_info,
        "frequent_real_questions": questions,
        "record_timestamp": datetime.now().isoformat()
    }
    
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    
    data = []
    if os.path.exists(db_path):
        with open(db_path, "r", encoding="utf-8") as f:
            try:
                data = json.load(f)
            except json.JSONDecodeError:
                pass
                
    data.append(record)
    
    with open(db_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=4)
        
    print(f">>> [Node 5] 数据已保存至 {db_path}！")
