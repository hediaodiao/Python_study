# 深圳市造价信息可视化系统

基于Flask框架开发的造价信息可视化系统，用于爬取、处理和展示深圳市造价工程信息，帮助施工企业识别价格波动超过5%的关键材料。

## 项目架构

![系统架构图]

### 技术栈
- **前端**：React 18 + TypeScript + Tailwind CSS + Recharts
- **后端**：Flask + Flask-SQLAlchemy
- **数据库**：MySQL
- **爬虫**：Python + Requests + BeautifulSoup
- **数据处理**：Pandas

## 功能模块

### 1. 数据爬取模块
- 每日定时爬取深圳市造价工程信息网站数据
- 支持12类建材价格信息的自动抓取
- 实现反爬机制（随机延迟、User-Agent轮换等）

### 2. 数据处理模块
- 使用Pandas处理缺失值和异常值
- 计算价格变动率，识别波动超过5%的材料
- 构建完整的历史数据集（支持36个月数据）

### 3. 后端API模块
- 基于Flask RESTful架构设计的API接口
- 提供材料信息、价格数据、统计分析等多种接口
- 支持Excel报表导出功能

### 4. 前端可视化模块
- 响应式设计，适配多种设备
- 数据概览仪表板
- 材料价格趋势图表
- 价格预警列表
- 材料分类分析
- 区域筛选和材料对比功能

## 部署说明

### 环境准备

#### 后端环境
1. 安装Python 3.8+
2. 安装MySQL 5.7+

#### 前端环境
1. 安装Node.js 14+
2. 安装pnpm或npm

### 后端部署步骤

1. 克隆项目代码
```bash
git clone https://github.com/your-repo/construction-cost-visualization.git
cd construction-cost-visualization
```

2. 安装Python依赖
```bash
pip install -r requirements.txt
```

3. 配置数据库
- 创建MySQL数据库：`construction_cost`
- 导入数据库结构：`mysql -u root -p construction_cost < database/schema.sql`

4. 修改配置文件
- 复制`.env.example`为`.env`
- 修改数据库连接信息和其他配置

5. 初始化数据
```bash
python -m database.seed
```

6. 启动Flask应用
```bash
flask run --host=0.0.0.0 --port=5000
```

### 前端部署步骤

1. 进入前端目录
```bash
cd frontend
```

2. 安装依赖
```bash
pnpm install
# 或
npm install
```

3. 构建前端应用
```bash
pnpm build
# 或
npm run build
```

4. 将构建好的前端文件部署到Web服务器

## 定时任务设置

系统需要设置每日定时任务来自动更新数据：

```bash
# 编辑crontab
crontab -e

# 添加以下行（每天凌晨2点执行数据更新）
0 2 * * * cd /path/to/project && python -c "from app import app; from scraper.material_scraper import MaterialPriceScraper; with app.app_context(): scraper = MaterialPriceScraper(); scraper.run_daily_update()" >> /path/to/project/cron.log 2>&1
```

## API接口文档

### 材料相关接口

- **GET /api/materials** - 获取材料列表
- **GET /api/materials/{id}** - 获取材料详情
- **GET /api/categories** - 获取材料类别列表
- **GET /api/regions** - 获取区域列表

### 价格相关接口

- **GET /api/price-trends** - 获取价格趋势
- **GET /api/alerts** - 获取价格预警列表
- **POST /api/refresh-data** - 手动刷新数据
- **GET /api/export-excel** - 导出Excel报表

### 统计分析接口

- **GET /api/category-summary** - 获取材料类别统计
- **GET /api/region-summary** - 获取区域统计
- **GET /api/summary-stats** - 获取系统概览统计

## 项目结构

```
construction-cost-visualization/
├── scraper/                # 爬虫模块
│   └── material_scraper.py # 材料价格爬虫
├── data_processor/         # 数据处理模块
│   └── processor.py        # 数据处理器
├── models/                 # 数据模型
│   └── material.py         # 材料相关模型
├── routes/                 # API路由
│   └── api.py              # API接口定义
├── database/               # 数据库相关
│   ├── schema.sql          # 数据库表结构
│   └── seed.py             # 数据种子
├── app.py                  # Flask主应用
├── config.py               # 配置文件
├── requirements.txt        # Python依赖
└── frontend/               # 前端项目
```

## 注意事项

1. 爬虫模块需要定期检查目标网站结构变化，及时调整解析规则
2. 系统需要配置足够的存储空间来保存历史数据
3. 生产环境建议使用Gunicorn+Nginx部署Flask应用
4. 定期备份数据库以防止数据丢失

## License

[MIT License](LICENSE)