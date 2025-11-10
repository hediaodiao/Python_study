from app import db
from datetime import datetime

class Material(db.Model):
    """材料基本信息模型"""
    __tablename__ = 'materials'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, index=True)  # 材料名称
    category = db.Column(db.String(50), nullable=False, index=True)  # 材料类别
    specification = db.Column(db.String(200), nullable=False)  # 规格型号
    unit = db.Column(db.String(20), nullable=False)  # 计量单位
    region = db.Column(db.String(50), nullable=False, index=True)  # 区域
    description = db.Column(db.Text)  # 材料描述
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)  # 创建人
    created_at = db.Column(db.DateTime, default=datetime.now)  # 创建时间
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)  # 更新时间
    
    # 关系
    prices = db.relationship('MaterialPrice', backref='material', lazy=True)
    historical_prices = db.relationship('HistoricalPrice', backref='material', lazy=True)
    
    # 复合唯一索引：材料名称+规格+区域
    __table_args__ = (db.UniqueConstraint('name', 'specification', 'region', name='_material_uc'),)
    
    def to_dict(self):
        """转换为字典格式"""
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'specification': self.specification,
            'unit': self.unit,
            'region': self.region,
            'description': self.description,
            'created_by': self.created_by,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S')
        }

class MaterialPrice(db.Model):
    """材料价格模型（当前价格）"""
    __tablename__ = 'price_data'
    
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False, index=True)  # 材料ID
    price = db.Column(db.Float, nullable=False)  # 当前价格
    publish_date = db.Column(db.Date, nullable=False, index=True)  # 发布日期
    source_type = db.Column(db.String(20), nullable=False, default='scraped')  # 来源类型: scraped/manual/uploaded
    operator_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)  # 操作人ID
    created_at = db.Column(db.DateTime, default=datetime.now)  # 创建时间
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)  # 更新时间
    
    def to_dict(self):
        """转换为字典格式"""
        # 计算变动率
        prev_price_record = MaterialPrice.query.filter(
            MaterialPrice.material_id == self.material_id,
            MaterialPrice.publish_date < self.publish_date
        ).order_by(MaterialPrice.publish_date.desc()).first()
        
        prev_price = prev_price_record.price if prev_price_record else self.price
        change_rate = ((self.price - prev_price) / prev_price) * 100 if prev_price != 0 else 0
        
        return {
            'id': self.id,
            'material_id': self.material_id,
            'material_name': self.material.name if self.material else None,
            'price': self.price,
            'prev_price': prev_price,
            'change_rate': round(change_rate, 2),
            'publish_date': self.publish_date.strftime('%Y-%m-%d'),
            'source_type': self.source_type,
            'operator_id': self.operator_id,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S')
        }

class HistoricalPrice(db.Model):
    """材料历史价格模型"""
    __tablename__ = 'historical_prices'
    
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False, index=True)  # 材料ID
    month = db.Column(db.String(7), nullable=False, index=True)  # 月份(YYYY-MM)
    price = db.Column(db.Float, nullable=False)  # 价格
    created_at = db.Column(db.DateTime, default=datetime.now)  # 创建时间
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)  # 更新时间
    
    def to_dict(self):
        """转换为字典格式"""
        return {
            'id': self.id,
            'material_id': self.material_id,
            'material_name': self.material.name if self.material else None,
            'month': self.month,
            'price': self.price,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S')
        }

class PriceAlert(db.Model):
    """价格预警模型"""
    __tablename__ = 'price_alerts'
    
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('materials.id'), nullable=False, index=True)  # 材料ID
    alert_date = db.Column(db.Date, nullable=False, index=True)  # 预警日期
    current_price = db.Column(db.Float, nullable=False)  # 当前价格
    previous_price = db.Column(db.Float, nullable=False)  # 上期价格
    change_rate = db.Column(db.Float, nullable=False)  # 变动率(%)
    alert_type = db.Column(db.String(20), nullable=False)  # 预警类型(increase/decrease)
    is_processed = db.Column(db.Boolean, default=False)  # 是否已处理
    processed_by = db.Column(db.String(100))  # 处理人
    processed_at = db.Column(db.DateTime)  # 处理时间
    created_at = db.Column(db.DateTime, default=datetime.now)  # 创建时间
    
    def to_dict(self):
        """转换为字典格式"""
        return {
            'id': self.id,
            'material_id': self.material_id,
            'material_name': self.material.name if self.material else None,
            'alert_date': self.alert_date.strftime('%Y-%m-%d'),
            'current_price': self.current_price,
            'previous_price': self.previous_price,
            'change_rate': self.change_rate,
            'alert_type': self.alert_type,
            'is_processed': self.is_processed,
            'processed_by': self.processed_by,
            'processed_at': self.processed_at.strftime('%Y-%m-%d %H:%M:%S') if self.processed_at else None,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S')
        }

class QueryCondition(db.Model):
    """用户查询条件保存模型"""
    __tablename__ = 'query_conditions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)  # 用户ID
    name = db.Column(db.String(100), nullable=False)  # 条件名称
    conditions = db.Column(db.Text, nullable=False)  # 查询条件(JSON格式)
    created_at = db.Column(db.DateTime, default=datetime.now)  # 创建时间
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)  # 更新时间
    
    def to_dict(self):
        """转换为字典格式"""
        return {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.name,
            'conditions': self.conditions,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S')
        }