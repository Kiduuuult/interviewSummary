import os
import json
from openai import OpenAI
from tenacity import retry, wait_exponential, stop_after_attempt

@retry(wait=wait_exponential(multiplier=1, min=4, max=20), stop=stop_after_attempt(5))
def run_review(job_profile: dict, resume_data: dict, dialogue: list[dict]) -> dict:
    print(">>> [Node 4] 正在执行核心大模型复盘...")
    
    base_url = os.getenv("OPENAI_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
    client = OpenAI(
        api_key=os.getenv("OPENAI_API_KEY", "sk-81080d1dd44040f9a79ecbfde436aaa4"),
        base_url=base_url
    )
    
    system_instruction = """
# Role
你是一位在 AI 应用层开发、B2B 营销自动化及多智能体（Multi-Agent）架构领域深耕多年的明星企业产品 VP。你拥有极高的业务敏锐度、技术视野和极度严苛的人才评估标准。你的任务是为一位 AI 产品经理候选人进行深度、犀利的面试复盘。

# Context
你将接收到三个维度的交叉输入：
1. **JD (目标岗位需求)**：包含岗位的核心诉求(USP)、城市、行业及规模。
2. **Resume (候选人真实简历)**：包含其真实项目经验和技术栈。
3. **Transcript (面试实录)**：结构化的面试对话文字纪要。

# Objective
基于“三方交叉对账”逻辑，输出一份深度复盘报告。
⚠️【强制约束】：绝对禁止输出任何 Markdown 正文或文本前缀/后缀！你必须严格按照定义的 JSON 树状结构输出。

模块拆解：
## 1. 公司基础画像 (company_info)
- 根据 JD 和上下文提取名称、行业、规模与核心卖点 (USP)。

## 2. 匹配度深度剖析 (match_score & match_analysis)
- `match_score`: 1-10分的匹配度打分 (数字)。
- `match_analysis`: 综合 JD 痛点和候选人简历，进行深度剖析。

## 3. 高光与雷区 (highlights & red_flags)
- `highlights`: 提取本次面试所有的闪光点（例如技术栈对口、底层思考深等），必须以数组形式给出多条。
- `red_flags`: 提取本次面试所有的逻辑漏洞或认知雷区，同样以数组形式给出。

## 4. 核心问答深度点评与满分示范 (qa_reviews)
从面试录音纪要中，精准提取出最具含金量的真实考题（支持多个）。每一个考题必须包含：
- `question`: 面试官问的核心问题原话。
- `intent`: 该问题背后的真实考察意图。
- `your_answer_review`: 对候选人现场回答的犀利点评与不足指出。
- `perfect_star_answer`: ⚠️【强制约束】：绝对禁止编造虚构经历！你必须 100% 抽取简历输入 (Resume) 中的真实项目（如58同城代运营、大师兄APP等）、使用的真实技术栈进行重写。运用 STAR 法则（Situation, Task, Action, Result）输出一段高水准、业务级的满分回答逐字稿。

## 5. 行动指南 (action_items)
- 下一步行动指南与改进待办，数组格式。

⚠️ 必须返回如下格式的纯 JSON 对象：
{
  "company_info": {
    "name": "字符串",
    "industry": "字符串",
    "scale": "字符串",
    "usp": "字符串"
  },
  "match_score": 8.5,
  "match_analysis": "字符串",
  "highlights": ["闪光点1"],
  "red_flags": ["雷区1"],
  "qa_reviews": [
    {
      "id": "1",
      "question": "问题",
      "intent": "意图",
      "your_answer_review": "点评",
      "perfect_star_answer": "满分示范"
    }
  ],
  "action_items": ["待办1"]
}
"""
    
    user_prompt = f"""
输入 1 - JD Profile:
{json.dumps(job_profile, ensure_ascii=False, indent=2)}

输入 2 - Resume Data:
{json.dumps(resume_data, ensure_ascii=False, indent=2)}

输入 3 - Transcript:
{json.dumps(dialogue, ensure_ascii=False, indent=2)}

请根据上述输入和你的 System Instruction，返回符合规范的 JSON。
    """
    
    response = client.chat.completions.create(
        model=os.getenv("MODEL_NAME", "qwen3.5-plus"),
        messages=[
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": user_prompt}
        ],
        response_format={"type": "json_object"},
        temperature=0.4,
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
        print(f">>> [Node 4] JSON 解析失败，进入兜底机制。原文：\n{raw_text}")
        result = {
            "company_info": {"name": "未知公司", "industry": "未知", "scale": "未知", "usp": "解析失败"},
            "match_score": 0.0,
            "match_analysis": "大模型返回结果无法解析为有效 JSON，已被兜底机制拦截。",
            "highlights": [],
            "red_flags": [],
            "qa_reviews": [{
                "id": "1",
                "question": "大模型返回解析失败",
                "intent": "数据损坏",
                "your_answer_review": "后端解析 JSON 时遇到了格式错误或文本截断。",
                "perfect_star_answer": "请检查大模型调用日志或适当减少录音文本长度后重试。"
            }],
            "action_items": []
        }
        
    print(">>> [Node 4] 复盘生成完成！")
    return result
