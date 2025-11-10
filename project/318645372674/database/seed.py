from app import app, db
from models.material import Material, MaterialPrice, HistoricalPrice, PriceAlert
from models.user import User, OperationLog, ScheduledTask
from werkzeug.security import generate_password_hash
from datetime import datetime, timedelta
import random
import json

def seed_materials():
    """初始化材料数据"""
    with app.app_context():
        # 检查是否已有数据
        if Material.query.first():
            print("材料数据已存在，跳过初始化")
            return
        
        # 12类建材数据
        materials = [
            {"name": "钢筋", "specification": "HRB400", "category": "钢材", "unit": "吨", "region": "福田区"},
            {"name": "水泥", "specification": "42.5R", "category": "水泥", "unit": "吨", "region": "罗湖区"},
            {"name": "混凝土", "specification": "C30", "category": "混凝土", "unit": "立方米", "region": "南山区"},
            {"name": "沙子", "specification": "中砂", "category": "砂石", "unit": "立方米", "region": "宝安区"},
            {"name": "碎石", "specification": "5-31.5mm", "category": "砂石", "unit": "立方米", "region": "龙岗区"},
            {"name": "木材", "specification": "松木", "category": "木材", "unit": "立方米", "region": "盐田区"},
            {"name": "砖", "specification": "页岩砖", "category": "墙体材料", "unit": "千块", "region": "龙华区"},
            {"name": "玻璃", "specification": "5mm", "category": "装饰材料", "unit": "平方米", "region": "坪山区"},
            {"name": "瓷砖", "specification": "300x300mm", "category": "装饰材料", "unit": "平方米", "region": "光明区"},
            {"name": "铝合金型材", "specification": "6063-T5", "category": "金属材料", "unit": "吨", "region": "大鹏新区"},
            {"name": "PVC管", "specification": "DN50", "category": "管材管件", "unit": "米", "region": "福田区"},
            {"name": "电线", "specification": "BV-2.5mm²", "category": "电气材料", "unit": "米", "region": "罗湖区"}
        ]
        
        # 创建材料记录
        created_materials = []
        for material_data in materials:
            material = Material(
                name=material_data["name"],
                category=material_data["category"],
                specification=material_data["specification"],
                unit=material_data["unit"],
                region=material_data["region"],
                created_by=1  # 默认为管理员创建
            )
            db.session.add(material)
            created_materials.append(material)
        
        db.session.commit()
        print(f"成功初始化{len(created_materials)}条材料数据")
        
        return created_materials

def seed_prices(materials=None):
    """初始化价格数据"""
    with app.app_context():
        if not materials:
            materials = Material.query.all()
            if not materials:
                print("没有材料数据，先初始化材料数据")
                materials = seed_materials()
        
        # 当前日期
        current_date = datetime.now().date()
        
        # 为每个材料生成价格
        for material in materials:
            # 基础价格
            base_price = random.randint(1000, 10000)
            
            # 随机波动价格
            price = base_price * (1 + random.uniform(-0.1, 0.1))
            
            # 创建价格记录
            price_record = MaterialPrice(
                material_id=material.id,
                price=round(price, 2),
                publish_date=current_date,
                source_type='scraped',
                operator_id=None  # 爬虫数据没有操作人
            )
            db.session.add(price_record)
            
            # 生成一些历史价格数据
            for i in range(1, 6):  # 过去5个月
                past_date = current_date - timedelta(days=i*30)
                past_price = base_price * (1 + random.uniform(-0.2, 0.2))
                
                past_price_record = MaterialPrice(
                    material_id=material.id,
                    price=round(past_price, 2),
                    publish_date=past_date,
                    source_type='scraped',
                    operator_id=None
                )
                db.session.add(past_price_record)
        
        db.session.commit()
        print(f"成功初始化{len(materials) * 6}条价格数据（当前+过去5个月）")

def seed_historical_prices(materials=None, months=36):
    """初始化历史价格数据"""
    with app.app_context():
        if not materials:
            materials = Material.query.all()
            if not materials:
                print("没有材料数据，先初始化材料数据")
                materials = seed_materials()
        
        # 当前日期
        now = datetime.now()
        
        # 为每个材料生成历史价格
        for material in materials:
            # 基础价格
            base_price = random.randint(1000, 10000)
            
            # 为每个月生成价格
            for i in range(months):
                # 计算月份
                target_date = now - timedelta(days=i*30)
                month_str = target_date.strftime('%Y-%m')
                
                # 模拟价格波动
                fluctuation = (random.random() * 8 - 4) / 100  # -4% 到 +4% 的波动
                base_price = base_price * (1 + fluctuation)
                
                # 检查记录是否已存在
                existing_record = HistoricalPrice.query.filter_by(
                    material_id=material.id,
                    month=month_str
                ).first()
                
                if not existing_record:
                    # 创建历史价格记录
                    historical_price = HistoricalPrice(
                        material_id=material.id,
                        month=month_str,
                        price=round(base_price, 2)
                    )
                    db.session.add(historical_price)
        
        db.session.commit()
        print(f"成功初始化{len(materials) * months}条历史价格数据")

def seed_alerts(materials=None):
    """初始化价格预警数据"""
    with app.app_context():
        if not materials:
            materials = Material.query.all()
            if not materials:
                print("没有材料数据，先初始化材料数据")
                materials = seed_materials()
        
        # 当前日期
        current_date = datetime.now().date()
        
        # 为部分材料生成价格预警
        for material in materials[:6]:  # 只为前6个材料生成预警
            # 获取最近的两个价格
            prices = MaterialPrice.query.filter_by(material_id=material.id)\
                .order_by(MaterialPrice.publish_date.desc())\
                .limit(2)\
                .all()
            
            if len(prices) >= 2:
                current_price = prices[0]
                prev_price = prices[1]
                
                # 计算变动率
                change_rate = ((current_price.price - prev_price.price) / prev_price.price) * 100
                
                # 生成超过5%的波动
                if abs(change_rate) < 5:
                    # 调整价格使其超过5%的波动
                    if change_rate > 0:
                        current_price.price = prev_price.price * 1.06
                    else:
                        current_price.price = prev_price.price * 0.94
                    change_rate = ((current_price.price - prev_price.price) / prev_price.price) * 100
                
                # 创建预警记录
                alert_type = 'increase' if change_rate > 0 else 'decrease'
                
                alert = PriceAlert(
                    material_id=material.id,
                    alert_date=current_date,
                    current_price=current_price.price,
                    previous_price=prev_price.price,
                    change_rate=change_rate,
                    alert_type=alert_type,
                    is_processed=random.choice([True, False])
                )
                
                db.session.add(alert)
        
        db.session.commit()
        print(f"成功初始化6条价格预警数据")

def seed_users():
    """初始化用户数据"""
    with app.app_context():
        # 检查是否已有数据
        if User.query.first():
            print("用户数据已存在，跳过初始化")
            return
        
        # 创建管理员用户
        admin_user = User(
            username='admin',
            email='admin@example.com',
            password_hash=generate_password_hash('Admin@123'),
            role='admin'
        )
        
        # 创建操作员用户
        operator_user = User(
            username='operator',
            email='operator@example.com',
            password_hash=generate_password_hash('Operator@123'),
            role='operator'
        )
        
        # 创建查看员用户
        viewer_user = User(
            username='viewer',
            email='viewer@example.com',
            password_hash=generate_password_hash('Viewer@123'),
            role='viewer'
        )
        
        db.session.add_all([admin_user, operator_user, viewer_user])
        db.session.commit()
        print("成功初始化3个用户数据（admin/operator/viewer）")
        
        return [admin_user, operator_user, viewer_user]

def seed_scheduled_tasks():
    """初始化定时任务数据"""
    with app.app_context():
        # 检查是否已有数据
        if ScheduledTask.query.first():
            print("定时任务数据已存在，跳过初始化")
            return
        
        # 创建定时任务记录
        daily_refresh_task = ScheduledTask(
            name='daily_data_refresh',
            trigger_type='cron',
            expression='0 2 * * *',  # 每日凌晨2点执行
            status=True,
            last_run=datetime.now() - timedelta(days=1),
            next_run=datetime.now().replace(hour=2, minute=0, second=0, microsecond=0) + timedelta(days=1)
        )
        
        db.session.add(daily_refresh_task)
        db.session.commit()
        print("成功初始化定时任务数据")
        
        return [daily_refresh_task]

def seed_operation_logs(users=None):
    """初始化操作日志数据"""
    with app.app_context():
        if not users:
            users = User.query.all()
            if not users:
                print("没有用户数据，先初始化用户数据")
                users = seed_users()
        
        # 操作类型列表
        actions = ['login', 'logout', 'create_material', 'update_material', 'delete_material', 'get_materials']
        
        # 生成操作日志
        for user in users:
            for i in range(5):  # 每个用户生成5条日志
                log = OperationLog(
                    user_id=user.id,
                    action=random.choice(actions),
                    target=f'target_{i}',
                    details=f'操作详情 {i}',
                    timestamp=datetime.now() - timedelta(days=random.randint(0, 30)),
                    ip_address=f'192.168.1.{random.randint(1, 254)}'
                )
                db.session.add(log)
        
        db.session.commit()
        print(f"成功初始化{len(users) * 5}条操作日志数据")

def seed_query_conditions(users=None):
    """初始化查询条件数据"""
    with app.app_context():
        if not users:
            users = User.query.all()
            if not users:
                print("没有用户数据，先初始化用户数据")
                users = seed_users()
        
        # 查询条件模板
        condition_templates = [
            {
                'name': '钢材类材料',
                'conditions': {
                    'category': '钢材',
                    'region': '全部',
                    'start_date': (datetime.now() - timedelta(days=90)).strftime('%Y-%m-%d'),
                    'end_date': datetime.now().strftime('%Y-%m-%d')
                }
            },
            {
                'name': '价格波动大于5%',
                'conditions': {
                    'min_change_rate': 5,
                    'max_change_rate': 100
                }
            },
            {
                'name': '福田区材料',
                'conditions': {
                    'region': '福田区'
                }
            }
        ]
        
        # 为每个用户生成查询条件
        for user in users:
            for template in condition_templates:
                # 随机决定是否为该用户生成此条件
                if random.choice([True, False]):
                    condition = QueryCondition(
                        user_id=user.id,
                        name=template['name'],
                        conditions=json.dumps(template['conditions'])
                    )
                    db.session.add(condition)
        
        db.session.commit()
        print(f"成功初始化查询条件数据")

def seed_all():
    """初始化所有数据"""
    print("开始初始化数据库...")
    
    # 初始化用户数据
    users = seed_users()
    
    # 初始化材料数据
    materials = seed_materials()
    
    # 初始化价格数据
    seed_prices(materials)
    
    # 初始化历史价格数据（最近36个月）
    seed_historical_prices(materials, months=36)
    
    # 初始化价格预警数据
    seed_alerts(materials)
    
    # 初始化操作日志数据
    seed_operation_logs(users)
    
    # 初始化定时任务数据
    seed_scheduled_tasks()
    
    # 初始化查询条件数据
    seed_query_conditions(users)
    
    print("数据库初始化完成！")
    print("\n登录信息：")
    print("管理员: username=admin, password=Admin@123")
    print("操作员: username=operator, password=Operator@123")
    print("查看员: username=viewer, password=Viewer@123")

if __name__ == "__main__":
    seed_all()