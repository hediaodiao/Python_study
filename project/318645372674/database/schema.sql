-- 造价数据管理系统数据库 schema
-- 创建数据库
CREATE DATABASE IF NOT EXISTS construction_cost DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE construction_cost;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    email VARCHAR(100) UNIQUE COMMENT '邮箱',
    phone VARCHAR(20) UNIQUE COMMENT '手机号',
    password_hash VARCHAR(128) NOT NULL COMMENT '密码哈希',
    role VARCHAR(20) NOT NULL DEFAULT 'viewer' COMMENT '角色：admin/operator/viewer',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    last_login DATETIME COMMENT '最后登录时间',
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_phone (phone),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 材料基本信息表
CREATE TABLE IF NOT EXISTS materials (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL COMMENT '材料名称',
    category VARCHAR(50) NOT NULL COMMENT '材料类别',
    specification VARCHAR(200) NOT NULL COMMENT '规格型号',
    unit VARCHAR(20) NOT NULL COMMENT '计量单位',
    region VARCHAR(50) NOT NULL COMMENT '区域',
    description TEXT COMMENT '材料描述',
    created_by INT COMMENT '创建人ID',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_name (name),
    INDEX idx_category (category),
    INDEX idx_region (region),
    INDEX idx_created_by (created_by),
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uk_material_name_spec_region (name, specification, region)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 价格数据表
CREATE TABLE IF NOT EXISTS price_data (
    id INT PRIMARY KEY AUTO_INCREMENT,
    material_id INT NOT NULL COMMENT '材料ID',
    price FLOAT NOT NULL COMMENT '价格',
    publish_date DATE NOT NULL COMMENT '发布日期',
    source_type VARCHAR(20) NOT NULL DEFAULT 'scraped' COMMENT '来源类型: scraped/manual/uploaded',
    operator_id INT COMMENT '操作人ID',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_material_id (material_id),
    INDEX idx_publish_date (publish_date),
    INDEX idx_source_type (source_type),
    INDEX idx_operator_id (operator_id),
    FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE,
    FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY uk_material_date (material_id, publish_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 材料历史价格表
CREATE TABLE IF NOT EXISTS historical_prices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    material_id INT NOT NULL COMMENT '材料ID',
    month VARCHAR(7) NOT NULL COMMENT '月份(YYYY-MM)',
    price FLOAT NOT NULL COMMENT '价格',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_material_id (material_id),
    INDEX idx_month (month),
    FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE,
    UNIQUE KEY uk_material_month (material_id, month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 价格预警表
CREATE TABLE IF NOT EXISTS price_alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    material_id INT NOT NULL COMMENT '材料ID',
    alert_date DATE NOT NULL COMMENT '预警日期',
    current_price FLOAT NOT NULL COMMENT '当前价格',
    previous_price FLOAT NOT NULL COMMENT '上期价格',
    change_rate FLOAT NOT NULL COMMENT '变动率(%)',
    alert_type VARCHAR(20) NOT NULL COMMENT '预警类型(increase/decrease)',
    is_processed BOOLEAN NOT NULL DEFAULT FALSE COMMENT '是否已处理',
    processed_by VARCHAR(100) COMMENT '处理人',
    processed_at DATETIME COMMENT '处理时间',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_material_id (material_id),
    INDEX idx_alert_date (alert_date),
    INDEX idx_is_processed (is_processed),
    FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    action VARCHAR(100) NOT NULL COMMENT '操作类型',
    target VARCHAR(200) NOT NULL COMMENT '操作目标',
    details TEXT COMMENT '操作详情',
    timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
    ip_address VARCHAR(50) COMMENT 'IP地址',
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_timestamp (timestamp),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 定时任务表
CREATE TABLE IF NOT EXISTS scheduled_tasks (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE COMMENT '任务名称',
    trigger_type VARCHAR(20) NOT NULL COMMENT '触发器类型',
    expression VARCHAR(100) NOT NULL COMMENT '触发表达式',
    status BOOLEAN NOT NULL DEFAULT TRUE COMMENT '任务状态',
    last_run DATETIME COMMENT '上次运行时间',
    next_run DATETIME COMMENT '下次运行时间',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_name (name),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 查询条件保存表
CREATE TABLE IF NOT EXISTS query_conditions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT '用户ID',
    name VARCHAR(100) NOT NULL COMMENT '条件名称',
    conditions TEXT NOT NULL COMMENT '查询条件(JSON格式)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_user_id (user_id),
    INDEX idx_name (name),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 系统配置表
CREATE TABLE IF NOT EXISTS system_configs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    key_name VARCHAR(50) NOT NULL UNIQUE COMMENT '配置项名称',
    value TEXT NOT NULL COMMENT '配置项值',
    description VARCHAR(200) COMMENT '配置项描述',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_key_name (key_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 初始化系统配置数据
INSERT INTO system_configs (key_name, value, description) VALUES
('price_alert_threshold', '5.0', '价格波动预警阈值(%)'),
('data_refresh_cron', '0 0 2 * * ?', '数据自动刷新定时任务表达式'),
('max_history_months', '36', '保留历史数据的最大月数'),
('default_page_size', '10', '默认分页大小'),
('max_saved_conditions', '3', '用户最多保存的查询条件数量'),
('max_visible_materials', '5', '图表中最多显示的材料数量');

-- 创建管理员用户
INSERT INTO users (username, email, password_hash, role) VALUES
('admin', 'admin@example.com', 'pbkdf2:sha256:260000$MqHk1L7J1j4l5k6m7$d8f7e6d5c4b3a29f8e7d6c5b4a3928176543210987654321', 'admin');

-- 创建视图：材料价格视图（包含材料基本信息）
CREATE VIEW IF NOT EXISTS material_price_view AS
SELECT 
    m.id AS material_id,
    m.name AS material_name,
    m.category,
    m.specification,
    m.unit,
    m.region,
    pd.price,
    pd.publish_date,
    pd.source_type,
    pd.operator_id
FROM materials m
JOIN price_data pd ON m.id = pd.material_id;

-- 创建视图：价格预警视图（包含材料基本信息）
CREATE VIEW IF NOT EXISTS price_alert_view AS
SELECT 
    pa.id,
    m.id AS material_id,
    m.name AS material_name,
    m.category,
    m.specification,
    m.unit,
    m.region,
    pa.alert_date,
    pa.current_price,
    pa.previous_price,
    pa.change_rate,
    pa.alert_type,
    pa.is_processed,
    pa.processed_by,
    pa.processed_at,
    pa.created_at
FROM price_alerts pa
JOIN materials m ON pa.material_id = m.id;