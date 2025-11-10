from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app import db
from models.material import Material, MaterialPrice, HistoricalPrice, PriceAlert, QueryCondition
from models.user import OperationLog
from datetime import datetime, timedelta
import logging
import json
from routes.auth import role_required

# 创建蓝图
api_bp = Blueprint('api', __name__)

# 配置日志
logger = logging.getLogger(__name__)

@api_bp.route('/api/v1/materials', methods=['GET'])
@jwt_required()
def get_materials():
    """获取材料列表"""
    try:
        # 获取查询参数
        category = request.args.get('category')
        region = request.args.get('region')
        search = request.args.get('search')
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        # 构建查询
        query = db.session.query(Material, MaterialPrice).join(MaterialPrice)
        
        # 应用筛选条件
        if category:
            query = query.filter(Material.category == category)
        if region and region != '全部':
            query = query.filter(Material.region == region)
        if search:
            query = query.filter(db.or_(
                Material.name.like(f'%{search}%'),
                Material.specification.like(f'%{search}%')
            ))
        
        # 添加分页
        pagination = query.order_by(Material.name).paginate(page=page, per_page=per_page, error_out=False)
        
        # 处理结果
        materials = []
        for material, price in pagination.items:
            materials.append({
                'id': material.id,
                'name': material.name,
                'category': material.category,
                'specification': material.specification,
                'unit': material.unit,
                'region': material.region,
                'price': price.price,
                'prev_price': price.prev_price,
                'change_rate': price.change_rate,
                'publish_date': price.publish_date.strftime('%Y-%m-%d'),
                'source_type': price.source_type
            })
        
        # 记录操作日志
        user_id = get_jwt_identity()
        log = OperationLog(
            user_id=user_id,
            action='get_materials',
            target='materials',
            details=f'查询材料列表，页码: {page}, 每页: {per_page}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': {
                'items': materials,
                'total': pagination.total,
                'page': page,
                'per_page': per_page,
                'pages': pagination.pages
            }
        })
    
    except Exception as e:
        logger.error(f"获取材料列表失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/materials/<int:material_id>', methods=['GET'])
@jwt_required()
def get_material_detail(material_id):
    """获取材料详情"""
    try:
        # 查询材料信息
        material = Material.query.get_or_404(material_id)
        
        # 查询最新价格
        latest_price = MaterialPrice.query.filter_by(material_id=material_id).order_by(MaterialPrice.publish_date.desc()).first()
        
        # 构建返回数据
        data = material.to_dict()
        if latest_price:
            data['latest_price'] = latest_price.to_dict()
        
        # 记录操作日志
        user_id = get_jwt_identity()
        log = OperationLog(
            user_id=user_id,
            action='get_material_detail',
            target=f'material_{material_id}',
            details=f'查询材料详情: {material.name}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': data
        })
    
    except Exception as e:
        logger.error(f"获取材料详情失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/materials', methods=['POST'])
@role_required('operator')
def create_material():
    """创建新材料"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # 验证必填字段
        required_fields = ['name', 'category', 'specification', 'unit', 'region']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'success': False, 'message': f'{field} 不能为空'}), 400
        
        # 检查材料是否已存在（按名称+规格+区域）
        existing_material = Material.query.filter_by(
            name=data['name'],
            specification=data['specification'],
            region=data['region']
        ).first()
        
        if existing_material:
            return jsonify({'success': False, 'message': '该材料已存在'}), 400
        
        # 创建新材料
        new_material = Material(
            name=data['name'],
            category=data['category'],
            specification=data['specification'],
            unit=data['unit'],
            region=data['region'],
            description=data.get('description'),
            created_by=user_id
        )
        
        db.session.add(new_material)
        db.session.flush()  # 获取新创建的ID
        
        # 如果提供了价格，创建价格记录
        if 'price' in data and data['price'] is not None:
            # 验证价格是否为非负数
            price_value = float(data['price'])
            if price_value < 0:
                db.session.rollback()
                return jsonify({'success': False, 'message': '价格不能为负数'}), 400
            
            # 验证日期格式
            publish_date_str = data.get('publish_date', datetime.now().strftime('%Y-%m-%d'))
            try:
                publish_date = datetime.strptime(publish_date_str, '%Y-%m-%d').date()
            except ValueError:
                db.session.rollback()
                return jsonify({'success': False, 'message': '日期格式错误，应为YYYY-MM-DD'}), 400
            
            # 创建价格记录
            price_record = MaterialPrice(
                material_id=new_material.id,
                price=price_value,
                publish_date=publish_date,
                source_type='manual',
                operator_id=user_id
            )
            
            db.session.add(price_record)
        
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='create_material',
            target=f'material_{new_material.id}',
            details=f'创建新材料: {new_material.name}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 创建新材料: {new_material.name}")
        return jsonify({
            'success': True,
            'message': '创建成功','data': new_material.to_dict()
        }), 201
    
    except Exception as e:
        logger.error(f"创建材料失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/materials/<int:material_id>', methods=['PUT'])
@role_required('operator')
def update_material(material_id):
    """更新材料信息"""
    try:
        user_id = get_jwt_identity()
        material = Material.query.get_or_404(material_id)
        data = request.get_json()
        
        # 验证必填字段
        if 'name' in data and 'specification' in data and 'region' in data:
            # 检查材料是否已存在（按名称+规格+区域）
            existing_material = Material.query.filter(
                Material.id != material_id,
                Material.name == data['name'],
                Material.specification == data['specification'],
                Material.region == data['region']
            ).first()
            
            if existing_material:
                return jsonify({'success': False, 'message': '该材料已存在'}), 400
        
        # 更新材料信息
        if 'name' in data:
            material.name = data['name']
        if 'category' in data:
            material.category = data['category']
        if 'specification' in data:
            material.specification = data['specification']
        if 'unit' in data:
            material.unit = data['unit']
        if 'region' in data:
            material.region = data['region']
        if 'description' in data:
            material.description = data['description']
        
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='update_material',
            target=f'material_{material_id}',
            details=f'更新材料信息: {material.name}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 更新材料: {material.name}")
        return jsonify({
            'success': True,
            'message': '更新成功',
            'data': material.to_dict()
        })
    
    except Exception as e:
        logger.error(f"更新材料失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/materials/<int:material_id>', methods=['DELETE'])
@role_required('operator')
def delete_material(material_id):
    """删除材料"""
    try:
        user_id = get_jwt_identity()
        material = Material.query.get_or_404(material_id)
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='delete_material',
            target=f'material_{material_id}',
            details=f'删除材料: {material.name}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        # 删除材料（级联删除相关价格数据）
        db.session.delete(material)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 删除材料: {material.name}")
        return jsonify({
            'success': True,
            'message': '删除成功'
        })
    
    except Exception as e:
        logger.error(f"删除材料失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/materials/batch-delete', methods=['POST'])
@role_required('operator')
def batch_delete_materials():
    """批量删除材料"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # 验证材料ID列表
        if not data.get('material_ids') or not isinstance(data.get('material_ids'), list):
            return jsonify({'success': False, 'message': '请提供有效的材料ID列表'}), 400
        
        material_ids = data.get('material_ids')
        
        # 查询材料
        materials = Material.query.filter(Material.id.in_(material_ids)).all()
        
        if not materials:
            return jsonify({'success': False, 'message': '未找到指定的材料'}), 404
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='batch_delete_materials',
            target='materials',
            details=f'批量删除材料，数量: {len(materials)}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        # 批量删除材料
        for material in materials:
            db.session.delete(material)
        
        db.session.commit()
        
        logger.info(f"用户 {user_id} 批量删除材料，数量: {len(materials)}")
        return jsonify({
            'success': True,
            'message': f'成功删除 {len(materials)} 条材料'
        })
    
    except Exception as e:
        logger.error(f"批量删除材料失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/materials/<int:material_id>/prices', methods=['POST'])
@role_required('operator')
def add_material_price(material_id):
    """添加材料价格"""
    try:
        user_id = get_jwt_identity()
        material = Material.query.get_or_404(material_id)
        data = request.get_json()
        
        # 验证必填字段
        if 'price' not in data or data['price'] is None:
            return jsonify({'success': False, 'message': '价格不能为空'}), 400
        
        # 验证价格是否为非负数
        price_value = float(data['price'])
        if price_value < 0:
            return jsonify({'success': False, 'message': '价格不能为负数'}), 400
        
        # 验证日期格式
        publish_date_str = data.get('publish_date', datetime.now().strftime('%Y-%m-%d'))
        try:
            publish_date = datetime.strptime(publish_date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'success': False, 'message': '日期格式错误，应为YYYY-MM-DD'}), 400
        
        # 检查是否已存在相同日期的价格
        existing_price = MaterialPrice.query.filter_by(
            material_id=material_id,
            publish_date=publish_date
        ).first()
        
        if existing_price:
            return jsonify({'success': False, 'message': f'{publish_date} 已存在价格记录'}), 400
        
        # 创建价格记录
        price_record = MaterialPrice(
            material_id=material_id,
            price=price_value,
            publish_date=publish_date,
            source_type='manual',
            operator_id=user_id
        )
        
        db.session.add(price_record)
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='add_material_price',
            target=f'material_{material_id}_price',
            details=f'为材料 {material.name} 添加价格: ¥{price_value}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 为材料 {material.name} 添加价格: ¥{price_value}")
        return jsonify({
            'success': True,
            'message': '添加成功',
            'data': price_record.to_dict()
        }), 201
    
    except Exception as e:
        logger.error(f"添加材料价格失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/materials/batch-update-prices', methods=['POST'])
@role_required('operator')
def batch_update_prices():
    """批量更新材料价格"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # 验证参数
        if 'material_ids' not in data or not isinstance(data.get('material_ids'), list):
            return jsonify({'success': False, 'message': '请提供有效的材料ID列表'}), 400
        
        if 'adjustment_rate' not in data:
            return jsonify({'success': False, 'message': '请提供价格调整比例'}), 400
        
        material_ids = data.get('material_ids')
        adjustment_rate = float(data.get('adjustment_rate'))
        
        # 查询每个材料的最新价格
        updated_count = 0
        
        for material_id in material_ids:
            material = Material.query.get(material_id)
            if not material:
                continue
            
            # 获取最新价格
            latest_price = MaterialPrice.query.filter_by(material_id=material_id)\
                .order_by(MaterialPrice.publish_date.desc()).first()
            
            if latest_price:
                # 计算新价格
                new_price = latest_price.price * (1 + adjustment_rate / 100)
                
                # 创建新的价格记录
                new_price_record = MaterialPrice(
                    material_id=material_id,
                    price=round(new_price, 2),
                    publish_date=datetime.now().date(),
                    source_type='manual',
                    operator_id=user_id
                )
                
                db.session.add(new_price_record)
                updated_count += 1
        
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='batch_update_prices',
            target='material_prices',
            details=f'批量更新材料价格，调整比例: {adjustment_rate}%，成功更新: {updated_count}条',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 批量更新材料价格，调整比例: {adjustment_rate}%，成功更新: {updated_count}条")
        return jsonify({
            'success': True,
            'message': f'成功更新 {updated_count} 条材料价格',
            'data': {
                'updated_count': updated_count
            }
        })
    
    except Exception as e:
        logger.error(f"批量更新材料价格失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/categories', methods=['GET'])
@jwt_required()
def get_categories():
    """获取材料类别列表"""
    try:
        # 查询所有类别
        categories = db.session.query(Material.category).distinct().all()
        
        # 处理结果
        result = [category[0] for category in categories]
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': result
        })
    
    except Exception as e:
        logger.error(f"获取材料类别失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/regions', methods=['GET'])
@jwt_required()
def get_regions():
    """获取区域列表"""
    try:
        # 查询所有区域
        regions = db.session.query(Material.region).distinct().all()
        
        # 处理结果
        result = [region[0] for region in regions]
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': result
        })
    
    except Exception as e:
        logger.error(f"获取区域列表失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/price-trends', methods=['GET'])
@jwt_required()
def get_price_trends():
    """获取材料价格趋势"""
    try:
        # 获取查询参数
        material_ids = request.args.getlist('material_ids', type=int)
        months = request.args.get('months', 12, type=int)
        
        if not material_ids:
            return jsonify({'success': False, 'message': '请至少选择一种材料'}), 400
        
        # 计算起始月份
        end_date = datetime.now()
        start_date = end_date - timedelta(days=months*30)
        
        # 构建查询
        query = HistoricalPrice.query.filter(
            HistoricalPrice.material_id.in_(material_ids)
        )
        
        # 按月份筛选
        start_month = start_date.strftime('%Y-%m')
        end_month = end_date.strftime('%Y-%m')
        query = query.filter(HistoricalPrice.month >= start_month, HistoricalPrice.month <= end_month)
        
        # 执行查询
        results = query.all()
        
        # 处理结果
        trends = {}
        for record in results:
            key = f"{record.material_id}_{record.month}"
            if key not in trends:
                trends[key] = {
                    'material_id': record.material_id,
                    'material_name': record.material.name,
                    'month': record.month,
                    'price': record.price
                }
        
        # 转换为列表
        trend_list = list(trends.values())
        
        # 记录操作日志
        user_id = get_jwt_identity()
        log = OperationLog(
            user_id=user_id,
            action='get_price_trends',
            target='price_trends',
            details=f'查询材料价格趋势，材料数量: {len(material_ids)}, 月份范围: {months}个月',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': trend_list
        })
    
    except Exception as e:
        logger.error(f"获取价格趋势失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/alerts', methods=['GET'])
@jwt_required()
def get_price_alerts():
    """获取价格预警列表"""
    try:
        # 获取查询参数
        is_processed = request.args.get('is_processed', type=bool)
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        # 构建查询
        query = PriceAlert.query
        
        # 应用筛选条件
        if is_processed is not None:
            query = query.filter(PriceAlert.is_processed == is_processed)
        
        # 添加分页
        pagination = query.order_by(PriceAlert.alert_date.desc()).paginate(page=page, per_page=per_page, error_out=False)
        
        # 处理结果
        alerts = []
        for alert in pagination.items:
            alert_data = alert.to_dict()
            
            # 获取材料信息
            material = Material.query.get(alert.material_id)
            if material:
                alert_data['material_name'] = material.name
                alert_data['material_category'] = material.category
                alert_data['material_unit'] = material.unit
                alert_data['material_region'] = material.region
            
            alerts.append(alert_data)
        
        # 记录操作日志
        user_id = get_jwt_identity()
        log = OperationLog(
            user_id=user_id,
            action='get_price_alerts',
            target='price_alerts',
            details=f'查询价格预警列表，页码: {page}, 每页: {per_page}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': {
                'items': alerts,
                'total': pagination.total,
                'page': page,
                'per_page': per_page,
                'pages': pagination.pages
            }
        })
    
    except Exception as e:
        logger.error(f"获取价格预警失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/alerts/<int:alert_id>/process', methods=['PUT'])
@role_required('operator')
def process_price_alert(alert_id):
    """处理价格预警"""
    try:
        user_id = get_jwt_identity()
        alert = PriceAlert.query.get_or_404(alert_id)
        
        # 检查预警是否已处理
        if alert.is_processed:
            return jsonify({'success': False, 'message': '该预警已处理'}), 400
        
        # 更新预警状态
        alert.is_processed = True
        alert.processed_by = User.query.get(user_id).username
        alert.processed_at = datetime.now()
        
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='process_price_alert',
            target=f'alert_{alert_id}',
            details=f'处理价格预警: {alert.material.name}, 变动率: {alert.change_rate}%',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 处理价格预警: {alert.material.name}")
        return jsonify({
            'success': True,
            'message': '处理成功',
            'data': alert.to_dict()
        })
    
    except Exception as e:
        logger.error(f"处理价格预警失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/category-summary', methods=['GET'])
@jwt_required()
def get_category_summary():
    """获取材料类别统计"""
    try:
        # 查询类别统计数据
        result = db.session.query(
            Material.category,
            db.func.count(Material.id).label('material_count'),
            db.func.avg(MaterialPrice.price).label('avg_price'),
            db.func.max(db.func.abs(MaterialPrice.change_rate)).label('max_change_rate')
        ).join(MaterialPrice).group_by(Material.category).all()
        
        # 处理结果
        summary = []
        for row in result:
            summary.append({
                'category': row.category,
                'count': row.material_count,
                'avg_price': round(float(row.avg_price), 2) if row.avg_price else 0,
                'max_change_rate': round(float(row.max_change_rate), 2) if row.max_change_rate else 0
            })
        
        # 记录操作日志
        user_id = get_jwt_identity()
        log = OperationLog(
            user_id=user_id,
            action='get_category_summary',
            target='category_summary',
            details='查询材料类别统计',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': summary
        })
    
    except Exception as e:
        logger.error(f"获取类别统计失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/region-summary', methods=['GET'])
@jwt_required()
def get_region_summary():
    """获取区域统计"""
    try:
        # 查询区域统计数据
        result = db.session.query(
            Material.region,
            db.func.count(Material.id).label('material_count'),
            db.func.avg(MaterialPrice.price).label('avg_price')
        ).join(MaterialPrice).group_by(Material.region).all()
        
        # 处理结果
        summary = []
        for row in result:
            summary.append({
                'region': row.region,
                'count': row.material_count,
                'avg_price': round(float(row.avg_price), 2) if row.avg_price else 0
            })
        
        # 记录操作日志
        user_id = get_jwt_identity()
        log = OperationLog(
            user_id=user_id,
            action='get_region_summary',
            target='region_summary',
            details='查询区域统计',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': summary
        })
    
    except Exception as e:
        logger.error(f"获取区域统计失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/summary-stats', methods=['GET'])
@jwt_required()
def get_summary_stats():
    """获取系统概览统计"""
    try:
        # 计算统计数据
        material_count = Material.query.count()
        alert_count = PriceAlert.query.filter_by(is_processed=False).count()
        
        # 获取最新更新时间
        latest_price = MaterialPrice.query.order_by(MaterialPrice.publish_date.desc()).first()
        last_update = latest_price.publish_date.strftime('%Y-%m-%d') if latest_price else None
        
        # 记录操作日志
        user_id = get_jwt_identity()
        log = OperationLog(
            user_id=user_id,
            action='get_summary_stats',
            target='summary_stats',
            details='查询系统概览统计',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': {
                'materials': material_count,
                'alerts': alert_count,
                'last_update': last_update,
                'regions': 10  # 固定值，深圳有10个区
            }
        })
    
    except Exception as e:
        logger.error(f"获取概览统计失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/query-conditions', methods=['GET'])
@jwt_required()
def get_query_conditions():
    """获取用户保存的查询条件"""
    try:
        user_id = get_jwt_identity()
        
        # 查询用户保存的查询条件
        conditions = QueryCondition.query.filter_by(user_id=user_id).order_by(QueryCondition.updated_at.desc()).all()
        
        return jsonify({
            'success': True,
            'message': 'success',
            'data': [condition.to_dict() for condition in conditions]
        })
    
    except Exception as e:
        logger.error(f"获取查询条件失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/query-conditions', methods=['POST'])
@jwt_required()
def save_query_condition():
    """保存查询条件"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        # 验证必填字段
        if not data.get('name') or not data.get('conditions'):
            return jsonify({'success': False, 'message': '名称和条件不能为空'}), 400
        
        # 检查用户保存的查询条件数量
        max_conditions = 3
        current_count = QueryCondition.query.filter_by(user_id=user_id).count()
        
        if current_count >= max_conditions:
            return jsonify({'success': False, 'message': f'最多只能保存 {max_conditions} 个查询条件'}), 400
        
        # 验证条件是否为有效的JSON
        try:
            json.dumps(data.get('conditions'))
        except (TypeError, ValueError):
            return jsonify({'success': False, 'message': '条件格式错误'}), 400
        
        # 创建查询条件
        new_condition = QueryCondition(
            user_id=user_id,
            name=data.get('name'),
            conditions=json.dumps(data.get('conditions'))
        )
        
        db.session.add(new_condition)
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='save_query_condition',
            target='query_condition',
            details=f'保存查询条件: {data.get("name")}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 保存查询条件: {data.get('name')}")
        return jsonify({
            'success': True,
            'message': '保存成功',
            'data': new_condition.to_dict()
        }), 201
    
    except Exception as e:
        logger.error(f"保存查询条件失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@api_bp.route('/api/v1/query-conditions/<int:condition_id>', methods=['DELETE'])
@jwt_required()
def delete_query_condition(condition_id):
    """删除查询条件"""
    try:
        user_id = get_jwt_identity()
        condition = QueryCondition.query.get_or_404(condition_id)
        
        # 检查是否是用户自己的条件
        if condition.user_id != user_id:
            return jsonify({'success': False, 'message': '无权删除该查询条件'}), 403
        
        # 记录操作日志
        log = OperationLog(
            user_id=user_id,
            action='delete_query_condition',
            target=f'query_condition_{condition_id}',
            details=f'删除查询条件: {condition.name}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        # 删除查询条件
        db.session.delete(condition)
        db.session.commit()
        
        logger.info(f"用户 {user_id} 删除查询条件: {condition.name}")
        return jsonify({
            'success': True,
            'message': '删除成功'
        })
    
    except Exception as e:
        logger.error(f"删除查询条件失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500