from flask import Flask, jsonify, request, send_file, make_response
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from datetime import datetime, timedelta
import pandas as pd
import os
import logging
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# 配置日志
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

# 初始化Flask应用
app = Flask(__name__)
CORS(app)  # 允许跨域请求

# 配置应用
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or 'hard-to-guess-string'
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL') or 'mysql://root:password@localhost:3306/construction_cost'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY') or 'jwt-secret-key'
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=2)

# 初始化数据库和迁移工具
db = SQLAlchemy(app)
migrate = Migrate(app, db)

# 初始化JWT
jwt = JWTManager(app)

# 导入模型和路由
from models.material import Material, MaterialPrice, HistoricalPrice, PriceAlert, QueryCondition
from models.user import User, OperationLog, ScheduledTask
from routes.api import api_bp
from routes.auth import auth_bp
from scraper.material_scraper import MaterialPriceScraper
from data_processor.processor import DataProcessor

# 注册蓝图
app.register_blueprint(api_bp)
app.register_blueprint(auth_bp)

# 初始化数据处理器
data_processor = DataProcessor()

# 初始化定时任务
scheduler = BackgroundScheduler(timezone='Asia/Shanghai')
scheduler.start()

@app.route('/')
def index():
    """首页"""
    return "造价数据管理系统后端API"

@app.route('/api/v1/refresh-data', methods=['POST'])
def refresh_data():
    """手动刷新数据"""
    try:
        # 实例化爬虫
        scraper = MaterialPriceScraper()
        
        # 执行数据爬取
        logging.info("开始手动刷新材料价格数据")
        materials = scraper.scrape_current_prices()
        
        if materials:
            # 保存到数据库
            with app.app_context():
                for material_data in materials:
                    # 检查材料是否已存在（按名称+规格+区域）
                    material = Material.query.filter_by(
                        name=material_data['name'],
                        specification=material_data['specification'],
                        region=material_data['region']
                    ).first()
                    
                    if not material:
                        # 创建新材料
                        material = Material(
                            name=material_data['name'],
                            category=material_data['category'],
                            specification=material_data['specification'],
                            unit=material_data['unit'],
                            region=material_data['region']
                        )
                        db.session.add(material)
                        db.session.flush()  # 获取新创建的ID
                    
                    # 解析日期
                    publish_date = datetime.strptime(material_data['date'], '%Y-%m-%d').date()
                    
                    # 创建或更新价格记录
                    price_record = MaterialPrice.query.filter_by(
                        material_id=material.id,
                        publish_date=publish_date
                    ).first()
                    
                    if not price_record:
                        price_record = MaterialPrice(
                            material_id=material.id,
                            price=material_data['price'],
                            publish_date=publish_date,
                            source_type='scraped'
                        )
                        db.session.add(price_record)
                    else:
                        # 更新现有记录
                        price_record.price = material_data['price']
                
                db.session.commit()
                logging.info(f"成功更新{len(materials)}条材料价格数据")
                
                # 生成价格预警
                scraper.generate_price_alerts(app)
                
                return jsonify({
                    'success': True,
                    'message': f'成功更新{len(materials)}条数据'
                })
        else:
            logging.warning("未获取到任何数据")
            return jsonify({
                'success': False,
                'message': '未获取到任何数据'
            }), 500
            
    except Exception as e:
        logging.error(f"刷新数据失败: {e}")
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@app.route('/api/v1/export-excel', methods=['GET'])
def export_excel():
    """导出Excel报表"""
    try:
        # 获取查询参数
        category = request.args.get('category')
        region = request.args.get('region')
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        # 构建查询
        query = db.session.query(Material, MaterialPrice).join(MaterialPrice)
        
        # 应用筛选条件
        if category:
            query = query.filter(Material.category == category)
        if region and region != '全部':
            query = query.filter(Material.region == region)
        if start_date:
            query = query.filter(MaterialPrice.publish_date >= datetime.strptime(start_date, '%Y-%m-%d').date())
        if end_date:
            query = query.filter(MaterialPrice.publish_date <= datetime.strptime(end_date, '%Y-%m-%d').date())
        
        # 执行查询
        results = query.all()
        
        # 构建数据列表
        data = []
        for material, price in results:
            # 计算变动率
            prev_price_record = MaterialPrice.query.filter(
                MaterialPrice.material_id == material.id,
                MaterialPrice.publish_date < price.publish_date
            ).order_by(MaterialPrice.publish_date.desc()).first()
            
            prev_price = prev_price_record.price if prev_price_record else price.price
            change_rate = ((price.price - prev_price) / prev_price) * 100 if prev_price != 0 else 0
            
            data.append({
                '材料名称': material.name,
                '类别': material.category,
                '规格型号': material.specification,
                '单位': material.unit,
                '区域': material.region,
                '价格': price.price,
                '上期价格': prev_price,
                '变动幅度(%)': round(change_rate, 2),
                '发布日期': price.publish_date.strftime('%Y-%m-%d'),
                '数据来源': price.source_type
            })
        
        # 创建DataFrame
        df = pd.DataFrame(data)
        
        # 创建Excel文件
        output = BytesIO()
        with pd.ExcelWriter(output, engine='xlsxwriter') as writer:
            df.to_excel(writer, index=False, sheet_name='材料价格')
            
            # 获取工作表
            worksheet = writer.sheets['材料价格']
            
            # 设置列宽
            for i, col in enumerate(df.columns):
                column_width = max(df[col].astype(str).map(len).max(), len(col)) + 2
                worksheet.set_column(i, i, column_width)
        
        output.seek(0)
        
        # 生成文件名
        filename = f"材料价格报表_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        
        return send_file(
            output,
            as_attachment=True,
            download_name=filename,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
    
    except Exception as e:
        logging.error(f"导出Excel失败: {e}")
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@app.route('/api/v1/export-csv', methods=['GET'])
def export_csv():
    """导出CSV报表"""
    try:
        # 获取查询参数
        category = request.args.get('category')
        region = request.args.get('region')
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        # 构建查询
        query = db.session.query(Material, MaterialPrice).join(MaterialPrice)
        
        # 应用筛选条件
        if category:
            query = query.filter(Material.category == category)
        if region and region != '全部':
            query = query.filter(Material.region == region)
        if start_date:
            query = query.filter(MaterialPrice.publish_date >= datetime.strptime(start_date, '%Y-%m-%d').date())
        if end_date:
            query = query.filter(MaterialPrice.publish_date <= datetime.strptime(end_date, '%Y-%m-%d').date())
        
        # 执行查询
        results = query.all()
        
        # 构建数据列表
        data = []
        for material, price in results:
            # 计算变动率
            prev_price_record = MaterialPrice.query.filter(
                MaterialPrice.material_id == material.id,
                MaterialPrice.publish_date < price.publish_date
            ).order_by(MaterialPrice.publish_date.desc()).first()
            
            prev_price = prev_price_record.price if prev_price_record else price.price
            change_rate = ((price.price - prev_price) / prev_price) * 100 if prev_price != 0 else 0
            
            data.append({
                '材料名称': material.name,
                '类别': material.category,
                '规格型号': material.specification,
                '单位': material.unit,
                '区域': material.region,
                '价格': price.price,
                '上期价格': prev_price,
                '变动幅度(%)': round(change_rate, 2),
                '发布日期': price.publish_date.strftime('%Y-%m-%d'),
                '数据来源': price.source_type})
        
        # 创建DataFrame
        df = pd.DataFrame(data)
        
        # 创建CSV文件
        output = BytesIO()
        df.to_csv(output, index=False, encoding='utf-8-sig')
        output.seek(0)
        
        # 生成文件名
        filename = f"材料价格报表_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        
        return send_file(
            output,
            as_attachment=True,
            download_name=filename,
            mimetype='text/csv; charset=utf-8-sig'
        )
    
    except Exception as e:
        logging.error(f"导出CSV失败: {e}")
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@app.route('/api/v1/system-status')
def system_status():
    """系统状态信息"""
    try:
        # 查询数据库状态
        material_count = Material.query.count()
        price_count = MaterialPrice.query.count()
        alert_count = PriceAlert.query.filter_by(is_processed=False).count()
        
        # 获取最后更新时间
        last_update = MaterialPrice.query.order_by(MaterialPrice.publish_date.desc()).first()
        last_update_time = last_update.publish_date.strftime('%Y-%m-%d') if last_update else '从未更新'
        
        # 获取用户统计
        user_count = User.query.count()
        admin_count = User.query.filter_by(role='admin').count()
        operator_count = User.query.filter_by(role='operator').count()
        viewer_count = User.query.filter_by(role='viewer').count()
        
        # 获取定时任务状态
        task_status = {}
        tasks = ScheduledTask.query.all()
        for task in tasks:
            task_status[task.name] = {
                'status': task.status,
                'last_run': task.last_run.strftime('%Y-%m-%d %H:%M:%S') if task.last_run else None,
                'next_run': task.next_run.strftime('%Y-%m-%d %H:%M:%S') if task.next_run else None
            }
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': {
                'status': '正常运行',
                'statistics': {
                    'materials': material_count,
                    'prices': price_count,
                    'alerts': alert_count,
                    'last_update': last_update_time
                },
                'users': {
                    'total': user_count,
                    'admin': admin_count,
                    'operator': operator_count,
                    'viewer': viewer_count
                },
                'tasks': task_status
            }
        })
    except Exception as e:
        logging.error(f"获取系统状态失败: {e}")
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

def scheduled_data_refresh():
    """定时刷新数据任务"""
    try:
        logging.info("执行定时数据刷新任务")
        
        # 实例化爬虫
        scraper = MaterialPriceScraper()
        
        # 执行数据爬取和更新
        with app.app_context():
            scraper.run_daily_update(app)
            
            # 更新任务状态
            task = ScheduledTask.query.filter_by(name='daily_data_refresh').first()
            if task:
                task.last_run = datetime.now()
                db.session.commit()
        
    except Exception as e:
        logging.error(f"定时任务执行失败: {e}")

def initialize_scheduled_tasks():
    """初始化定时任务"""
    try:
        with app.app_context():
            # 检查是否存在定时任务记录
            task = ScheduledTask.query.filter_by(name='daily_data_refresh').first()
            
            if not task:
                # 创建定时任务记录
                task = ScheduledTask(
                    name='daily_data_refresh',
                    trigger_type='cron',
                    expression='0 2 * * *',  # 每日凌晨2点执行
                    status=True
                )
                db.session.add(task)
                db.session.commit()
        
        # 添加定时任务到调度器
        if task and task.status:
            scheduler.add_job(
                func=scheduled_data_refresh,
                trigger=CronTrigger(hour=2, minute=0),  # 每日凌晨2点执行
                id='daily_data_refresh',
                name='每日数据刷新',
                replace_existing=True
            )
            logging.info("已添加每日数据刷新定时任务")
        
    except Exception as e:
        logging.error(f"初始化定时任务失败: {e}")

def create_admin_user():
    """创建管理员用户（如果不存在）"""
    try:
        from werkzeug.security import generate_password_hash
        
        with app.app_context():
            # 检查是否已存在管理员用户
            admin_user = User.query.filter_by(role='admin').first()
            
            if not admin_user:
                # 创建管理员用户
                admin_user = User(
                    username='admin',
                    email='admin@example.com',
                    password_hash=generate_password_hash('Admin@123'),  # 默认密码
                    role='admin'
                )
                db.session.add(admin_user)
                db.session.commit()
                logging.info("已创建管理员用户")
    
    except Exception as e:
        logging.error(f"创建管理员用户失败: {e}")

if __name__ == '__main__':
    # 创建数据库表（首次运行时）
    with app.app_context():
        db.create_all()
    
    # 创建管理员用户
    create_admin_user()
    
    # 初始化定时任务
    initialize_scheduled_tasks()
    
    # 启动应用
    app.run(host='0.0.0.0', port=5000, debug=True)