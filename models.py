from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class JobApplication(Base):
    __tablename__ = "job_applications"
    
    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String, index=True, nullable=True)
    role_name = Column(String, index=True, nullable=True)
    industry = Column(String, nullable=True)
    scale = Column(String, nullable=True)
    usp = Column(String, nullable=True)
    current_stage = Column(String, default="预面准备")
    jd_text = Column(Text, nullable=True)
    next_prediction_json = Column(JSON, nullable=True)
    special_prediction_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    stages = relationship("InterviewStage", back_populates="application", cascade="all, delete-orphan", order_by="InterviewStage.created_at")

class InterviewStage(Base):
    __tablename__ = "interview_stages"
    
    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("job_applications.id"), nullable=False)
    stage_type = Column(String, nullable=False)
    raw_transcript = Column(Text, nullable=True)
    review_report_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    application = relationship("JobApplication", back_populates="stages")

class ResumeCache(Base):
    __tablename__ = "resume_cache"
    
    file_hash = Column(String, primary_key=True, index=True)
    parsed_data_json = Column(JSON, nullable=False)
