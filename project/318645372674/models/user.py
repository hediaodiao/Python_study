from app import db
from datetime import datetime
import uuid

class User(db.Model):
    """用户模型"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), nullable=False, unique=True, index=True)  # 用户名
    email = db.Column(db.String(100), nullable=True, unique=True, index=True)  # 邮箱
    phone = db.Column(db.String(20), nullable=True, unique=True, index=True)  # 手机号
    password_hash = db.Column(db.String(128), nullable=False)  # 密码哈希
    role = db.Column(db.String(20), nullable=False, default='viewer')  # 角色：admin/admin/operator/viewer
    created_at = db.Column(db.DateTime, default=datetime.now)  # 创建时间
    last_login = db.Column(db.DateTime, nullable=True)  # 最后登录时间
    
    # 关系
    operation_logs = db.relationship('OperationLog', backref='user', lazy=True)
    
    def to_dict(self):
        """转换为字典格式"""
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'phone': self.phone,
            'role': self.role,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'last_login': self.last_login.strftime('%Y-%m-%d %H:%M:%S') if self.last_login else None
        }

class OperationLog(db.Model):
    """操作日志模型"""
    __tablename__ = 'operation_logs'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)  # 用户ID
    action = db.Column(db.String(100), nullable=False)  # 操作类型
    target = db.Column(db.String(200), nullable=False)  # 操作目标
    details = db.Column(db.Text, nullable=True)  # 操作详情
    timestamp = db.Column(db.DateTime, default=datetime.now, index=True)  # 操作时间
    ip_address = db.Column(db.String(50), nullable=True)  # IP地址
    
    def to_dict(self):
        """转换为字典格式"""
        return {
            'id': self.id,
            'user_id': self.user_id,
            'username': self.user.username if self.user else None,
            'action': self.action,
            'target': self.target,
            'details': self.details,
            'timestamp': self.timestamp.strftime('%Y-%m-%d %H:%M:%S'),
            'ip_address': self.ip_address
        }

class ScheduledTask(db.Model):
    """定时任务模型"""
    __tablename__ = 'scheduled_tasks'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True, index=True)  # 任务名称
    trigger_type = db.Column(db.String(20), nullable=False)  # 触发器类型
    expression = db.Column(db.String(100), nullable=False)  # 触发表达式
    status = db.Column(db.Boolean, default=True)  # 任务状态
    last_run = db.Column(db.DateTime, nullable=True)  # 上次运行时间
    next_run = db.Column(db.DateTime, nullable=True)  # 下次运行时间
    created_at = db.Column(db.DateTime, default=datetime.now)  # 创建时间
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)  # 更新时间
    
    def to_dict(self):
        """转换为字典格式"""
        return {
            'id': self.id,
            'name': self.name,
            'trigger_type': self.trigger_type,
            'expression': self.expression,
            'status': self.status,
            'last_run': self.last_run.strftime('%Y-%m-%d %H:%M:%S') if self.last_run else None,
            'next_run': self.next_run.strftime('%Y-%m-%d %H:%M:%S') if self.next_run else None,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S')
        }