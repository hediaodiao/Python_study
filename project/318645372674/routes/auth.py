from flask import Blueprint, jsonify, request, make_response
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import re
import logging
from app import app, db
from models.user import User, OperationLog
from functools import wraps

# 创建蓝图
auth_bp = Blueprint('auth', __name__)

# 配置日志
logger = logging.getLogger(__name__)

# 密码验证正则表达式：至少8位，包含大小写字母和数字
PASSWORD_PATTERN = re.compile(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$')

# 角色权限装饰器
def role_required(required_role):
    def decorator(f):
        @wraps(f)
        @jwt_required()
        def decorated_function(*args, **kwargs):
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            
            if not user:
                return jsonify({'success': False, 'message': '用户不存在'}), 404
            
            # 角色权限层次：admin > operator > viewer
            role_levels = {'viewer': 1, 'operator': 2, 'admin': 3}
            
            if role_levels.get(user.role, 0) < role_levels.get(required_role, 0):
                return jsonify({'success': False, 'message': '权限不足'}), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

@auth_bp.route('/api/v1/register', methods=['POST'])
def register():
    """用户注册"""
    try:
        data = request.get_json()
        
        # 验证必填字段
        if not data.get('username') or not data.get('password'):
            return jsonify({'success': False, 'message': '用户名和密码不能为空'}), 400
        
        # 验证密码强度
        if not PASSWORD_PATTERN.match(data.get('password')):
            return jsonify({'success': False, 'message': '密码至少8位，包含大小写字母和数字'}), 400
        
        # 检查用户是否已存在
        if User.query.filter_by(username=data.get('username')).first():
            return jsonify({'success': False, 'message': '用户名已存在'}), 400
        
        # 检查邮箱是否已存在
        if data.get('email') and User.query.filter_by(email=data.get('email')).first():
            return jsonify({'success': False, 'message': '邮箱已被注册'}), 400
        
        # 检查手机号是否已存在
        if data.get('phone') and User.query.filter_by(phone=data.get('phone')).first():
            return jsonify({'success': False, 'message': '手机号已被注册'}), 400
        
        # 创建新用户
        new_user = User(
            username=data.get('username'),
            email=data.get('email'),
            phone=data.get('phone'),
            password_hash=generate_password_hash(data.get('password')),
            role='viewer'  # 新用户默认为查看员角色
        )
        
        db.session.add(new_user)
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=new_user.id,
            action='register',
            target='user',
            details=f'用户 {new_user.username} 注册成功',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {new_user.username} 注册成功")
        return jsonify({'success': True, 'message': '注册成功'}), 201
        
    except Exception as e:
        logger.error(f"注册失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/login', methods=['POST'])
def login():
    """用户登录"""
    try:
        data = request.get_json()
        
        # 验证必填字段
        if not data.get('username') or not data.get('password'):
            return jsonify({'success': False, 'message': '用户名和密码不能为空'}), 400
        
        # 查找用户
        user = User.query.filter_by(username=data.get('username')).first()
        
        # 验证用户和密码
        if not user or not check_password_hash(user.password_hash, data.get('password')):
            return jsonify({'success': False, 'message': '用户名或密码错误'}), 401
        
        # 更新最后登录时间
        user.last_login = datetime.now()
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user.id,
            action='login',
            target='user',
            details=f'用户 {user.username} 登录成功',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        # 创建JWT Token，有效期2小时
        access_token = create_access_token(
            identity=user.id, 
            expires_delta=timedelta(hours=2),
            additional_claims={'role': user.role}
        )
        
        logger.info(f"用户 {user.username} 登录成功")
        return jsonify({
            'success': True,
            'message': '登录成功',
            'data': {
                'access_token': access_token,
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'role': user.role,
                    'email': user.email,
                    'phone': user.phone
                }
            }
        }), 200
        
    except Exception as e:
        logger.error(f"登录失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/logout', methods=['POST'])
@jwt_required()
def logout():
    """用户登出"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'success': False, 'message': '用户不存在'}), 404
        
        # 记录操作日志
        log = OperationLog(
            user_id=user.id,
            action='logout',
            target='user',
            details=f'用户 {user.username} 登出成功',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user.username} 登出成功")
        return jsonify({'success': True, 'message': '登出成功'}), 200
        
    except Exception as e:
        logger.error(f"登出失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/user/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """获取用户个人信息"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'success': False, 'message': '用户不存在'}), 404
        
        return jsonify({
            'success': True,
            'data': user.to_dict()
        }), 200
        
    except Exception as e:
        logger.error(f"获取用户信息失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/user/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """更新用户个人信息"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        data = request.get_json()
        
        if not user:
            return jsonify({'success': False, 'message': '用户不存在'}), 404
        
        # 更新用户信息
        if 'email' in data and data['email'] != user.email:
            if User.query.filter_by(email=data['email']).first():
                return jsonify({'success': False, 'message': '邮箱已被使用'}), 400
            user.email = data['email']
        
        if 'phone' in data and data['phone'] != user.phone:
            if User.query.filter_by(phone=data['phone']).first():
                return jsonify({'success': False, 'message': '手机号已被使用'}), 400
            user.phone = data['phone']
        
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user.id,
            action='update_profile',
            target='user',
            details=f'用户 {user.username} 更新个人信息',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user.username} 更新个人信息成功")
        return jsonify({
            'success': True,
            'message': '个人信息更新成功',
            'data': user.to_dict()
        }), 200
        
    except Exception as e:
        logger.error(f"更新用户信息失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/user/password', methods=['PUT'])
@jwt_required()
def change_password():
    """修改密码"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        data = request.get_json()
        
        if not user:
            return jsonify({'success': False, 'message': '用户不存在'}), 404
        
        # 验证当前密码
        if not data.get('current_password') or not check_password_hash(user.password_hash, data.get('current_password')):
            return jsonify({'success': False, 'message': '当前密码错误'}), 400
        
        # 验证新密码
        if not data.get('new_password'):
            return jsonify({'success': False, 'message': '新密码不能为空'}), 400
        
        if not PASSWORD_PATTERN.match(data.get('new_password')):
            return jsonify({'success': False, 'message': '新密码至少8位，包含大小写字母和数字'}), 400
        
        # 修改密码
        user.password_hash = generate_password_hash(data.get('new_password'))
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=user.id,
            action='change_password',
            target='user',
            details=f'用户 {user.username} 修改密码',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"用户 {user.username} 修改密码成功")
        return jsonify({'success': True, 'message': '密码修改成功'}), 200
        
    except Exception as e:
        logger.error(f"修改密码失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/user/logs', methods=['GET'])
@jwt_required()
def get_operation_logs():
    """获取用户操作日志"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'success': False, 'message': '用户不存在'}), 404
        
        # 获取最近100条操作日志
        logs = OperationLog.query.filter_by(user_id=user_id).order_by(OperationLog.timestamp.desc()).limit(100).all()
        
        return jsonify({
            'success': True,
            'data': [log.to_dict() for log in logs]
        }), 200
        
    except Exception as e:
        logger.error(f"获取操作日志失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/users', methods=['GET'])
@role_required('admin')
def get_users():
    """获取用户列表（仅管理员可访问）"""
    try:
        # 获取查询参数
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        # 分页查询用户列表
        pagination = User.query.order_by(User.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
        
        return jsonify({
            'success': True,
            'data': [user.to_dict() for user in pagination.items],
            'total': pagination.total,
            'page': page,
            'per_page': per_page,
            'pages': pagination.pages
        }), 200
        
    except Exception as e:
        logger.error(f"获取用户列表失败: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/users/<int:user_id>/role', methods=['PUT'])
@role_required('admin')
def update_user_role(user_id):
    """更新用户角色（仅管理员可访问）"""
    try:
        user = User.query.get(user_id)
        data = request.get_json()
        
        if not user:
            return jsonify({'success': False, 'message': '用户不存在'}), 404
        
        # 不能修改自己的角色
        current_user_id = get_jwt_identity()
        if user_id == current_user_id:
            return jsonify({'success': False, 'message': '不能修改自己的角色'}), 400
        
        # 验证角色值
        valid_roles = ['admin', 'operator', 'viewer']
        if not data.get('role') or data.get('role') not in valid_roles:
            return jsonify({'success': False, 'message': f'角色必须是以下之一: {", ".join(valid_roles)}'}), 400
        
        # 更新角色
        user.role = data.get('role')
        db.session.commit()
        
        # 记录操作日志
        log = OperationLog(
            user_id=current_user_id,
            action='update_user_role',
            target=f'user_{user_id}',
            details=f'将用户 {user.username} 的角色更新为 {data.get("role")}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        logger.info(f"管理员更新用户 {user.username} 的角色为 {data.get('role')}")
        return jsonify({
            'success': True,
            'message': '角色更新成功',
            'data': user.to_dict()
        }), 200
        
    except Exception as e:
        logger.error(f"更新用户角色失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/api/v1/users/<int:user_id>', methods=['DELETE'])
@role_required('admin')
def delete_user(user_id):
    """删除用户（仅管理员可访问）"""
    try:
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'success': False, 'message': '用户不存在'}), 404
        
        # 不能删除自己
        current_user_id = get_jwt_identity()
        if user_id == current_user_id:
            return jsonify({'success': False, 'message': '不能删除自己'}), 400
        
        # 记录操作日志
        log = OperationLog(
            user_id=current_user_id,
            action='delete_user',
            target=f'user_{user_id}',
            details=f'删除用户 {user.username}',
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        # 删除用户
        db.session.delete(user)
        db.session.commit()
        
        logger.info(f"管理员删除用户 {user.username}")
        return jsonify({'success': True, 'message': '用户删除成功'}), 200
        
    except Exception as e:
        logger.error(f"删除用户失败: {e}")
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500