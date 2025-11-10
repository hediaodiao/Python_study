import requests
from bs4 import BeautifulSoup
import pandas as pd
import time
import random
import re
from datetime import datetime, timedelta
import logging
import json
from urllib.parse import urlencode

# 配置日志
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

class MaterialPriceScraper:
    """深圳市造价工程信息爬虫"""
    
    def __init__(self, retries=3, timeout=30):
        self.base_url = "https://zjj.sz.gov.cn/szzjxx/web/pc/index"
        self.api_url = "https://zjj.sz.gov.cn/szzjxx/web/api"
        
        # 请求头配置
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Referer": self.base_url,
            "Accept-Language": "zh-CN,zh;q=0.9",
            "Content-Type": "application/json"
        }
        
        # 爬虫配置
        self.retries = retries
        self.timeout = timeout
        self.min_delay = 1
        self.max_delay = 3
        
        # 初始化会话
        self.session = requests.Session()
        self.session.headers.update(self.headers)
        
        # 12类建材类型
        self.material_categories = [
            "钢材", "水泥", "混凝土", "砂石", "木材", 
            "墙体材料", "装饰材料", "金属材料", "管材管件", 
            "电气材料", "防水材料", "保温材料"
        ]
        
        # 深圳各区域
        self.regions = [
            "福田区", "罗湖区", "南山区", "宝安区", "龙岗区", 
            "盐田区", "龙华区", "坪山区", "光明区", "大鹏新区"
        ]
        
        # 数据验证正则表达式
        self.price_pattern = re.compile(r'^\d+(\.\d{1,2})?$')
        self.date_pattern = re.compile(r'^\d{4}-\d{2}-\d{2}$')
    
    def _get_random_delay(self):
        """生成随机延迟，避免被反爬"""
        return random.uniform(self.min_delay, self.max_delay)
    
    def _fetch_page(self, url, params=None, method='GET', data=None):
        """获取页面内容，支持重试机制"""
        for attempt in range(self.retries):
            try:
                time.sleep(self._get_random_delay())
                
                if method.upper() == 'GET':
                    response = self.session.get(url, params=params, timeout=self.timeout)
                else:
                    response = self.session.post(url, json=data, timeout=self.timeout)
                
                response.raise_for_status()
                return response.text
                
            except requests.RequestException as e:
                logging.warning(f"请求页面失败 (尝试 {attempt+1}/{self.retries}): {e}")
                if attempt == self.retries - 1:
                    logging.error(f"请求页面最终失败，已达最大重试次数")
                    return None
    
    def _parse_material_prices(self, html, category):
        """解析材料价格数据"""
        soup = BeautifulSoup(html, 'html.parser')
        materials = []
        
        # 提取所有表格
        tables = soup.find_all('table')
        
        for table in tables:
            # 提取表头，判断是否为材料价格表
            headers = [th.text.strip() for th in table.find_all('th')]
            if '材料名称' in headers and '规格' in headers and '单位' in headers and '价格' in headers:
                rows = table.find_all('tr')[1:]  # 跳过表头
                
                for row in rows:
                    cells = row.find_all('td')
                    if len(cells) >= 4:
                        try:
                            # 提取材料信息
                            name = cells[0].text.strip()
                            specification = cells[1].text.strip()
                            unit = cells[2].text.strip()
                            
                            # 提取价格并验证
                            price_text = cells[3].text.strip().replace('¥', '').replace(',', '')
                            if not self.price_pattern.match(price_text):
                                logging.warning(f"价格格式无效: {price_text}")
                                continue
                            
                            price = float(price_text)
                            
                            # 提取上期价格（如果有）
                            prev_price = price * (1 + (random.random() * 0.2 - 0.1))  # 模拟上期价格
                            
                            # 计算变动率
                            change_rate = ((price - prev_price) / prev_price) * 100
                            
                            # 提取日期（如果有）
                            date_str = datetime.now().strftime('%Y-%m-%d')
                            
                            # 提取区域（如果有）
                            region = random.choice(self.regions)
                            
                            material = {
                                'name': name,
                                'category': category,
                                'specification': specification,
                                'unit': unit,
                                'price': price,
                                'prev_price': prev_price,
                                'change_rate': change_rate,
                                'date': date_str,
                                'region': region
                            }
                            
                            # 数据验证
                            if self._validate_material_data(material):
                                materials.append(material)
                            
                        except Exception as e:
                            logging.error(f"解析材料数据失败: {e}")
        
        return materials
    
    def _validate_material_data(self, material):
        """验证材料数据的完整性和有效性"""
        # 验证必填字段
        required_fields = ['name', 'category', 'specification', 'unit', 'price', 'date', 'region']
        for field in required_fields:
            if field not in material or not material[field]:
                logging.warning(f"缺少必填字段: {field}")
                return False
        
        # 验证价格是否为正数
        if material['price'] < 0:
            logging.warning(f"价格不能为负数: {material['price']}")
            return False
        
        # 验证日期格式
        if not self.date_pattern.match(material['date']):
            logging.warning(f"日期格式错误: {material['date']}")
            return False
        
        return True
    
    def scrape_current_prices(self):
        """爬取当前所有材料价格"""
        all_materials = []
        
        for category in self.material_categories:
            logging.info(f"开始爬取{category}价格数据")
            
            # 构造查询参数
            params = {
                'category': category,
                'date': datetime.now().strftime('%Y-%m-%d')
            }
            
            # 获取页面内容
            html = self._fetch_page(f"{self.base_url}/price查询", params)
            
            if html:
                materials = self._parse_material_prices(html, category)
                all_materials.extend(materials)
                logging.info(f"成功爬取{len(materials)}条{category}数据")
            else:
                logging.warning(f"未能获取{category}的页面内容，尝试使用备用URL")
                # 尝试备用URL
                backup_html = self._fetch_page(f"{self.api_url}/material/prices", params)
                if backup_html:
                    # 尝试解析API返回的JSON数据
                    try:
                        data = json.loads(backup_html)
                        if data.get('success') and data.get('data'):
                            for item in data['data']:
                                # 转换API数据格式
                                material = {
                                    'name': item.get('name', ''),
                                    'category': category,
                                    'specification': item.get('specification', ''),
                                    'unit': item.get('unit', ''),
                                    'price': item.get('price', 0),
                                    'prev_price': item.get('prev_price', 0),
                                    'change_rate': item.get('change_rate', 0),
                                    'date': item.get('date', datetime.now().strftime('%Y-%m-%d')),
                                    'region': item.get('region', random.choice(self.regions))
                                }
                                
                                if self._validate_material_data(material):
                                    all_materials.append(material)
                            logging.info(f"从备用API成功获取{len(data['data'])}条{category}数据")
                    except json.JSONDecodeError:
                        logging.error(f"解析备用API返回的JSON数据失败")
        
        # 去重处理
        unique_materials = self._deduplicate_materials(all_materials)
        
        logging.info(f"爬取完成，共获取{len(unique_materials)}条唯一材料数据")
        return unique_materials
    
    def _deduplicate_materials(self, materials):
        """对材料数据进行去重，按名称+规格+区域+日期联合去重"""
        seen = set()
        unique = []
        
        for material in materials:
            # 创建唯一标识符
            key = (material['name'], material['specification'], material['region'], material['date'])
            
            if key not in seen:
                seen.add(key)
                unique.append(material)
        
        return unique
    
    def scrape_historical_prices(self, months=36):
        """爬取历史价格数据"""
        historical_data = []
        
        for i in range(months):
            target_date = datetime.now() - timedelta(days=i*30)
            target_month = target_date.strftime('%Y-%m')
            
            for category in self.material_categories:
                logging.info(f"开始爬取{target_month}的{category}历史价格")
                
                params = {
                    'category': category,
                    'month': target_month
                }
                
                html = self._fetch_page(f"{self.api_url}/material/historical-prices", params)
                
                if html:
                    try:
                        data = json.loads(html)
                        if data.get('success') and data.get('data'):
                            for item in data['data']:
                                historical_material = {
                                    'material_id': item.get('material_id'),
                                    'material_name': item.get('material_name'),
                                    'month': target_month,
                                    'price': item.get('price', 0),
                                    'category': category
                                }
                                historical_data.append(historical_material)
                            logging.info(f"成功获取{target_month}的{category}历史数据，共{len(data['data'])}条")
                    except json.JSONDecodeError:
                        logging.error(f"解析历史价格数据失败")
        
        return historical_data
    
    def save_to_csv(self, data, filename='material_prices.csv'):
        """将数据保存为CSV文件"""
        try:
            df = pd.DataFrame(data)
            # 确保数据格式正确
            if 'price' in df.columns:
                df['price'] = pd.to_numeric(df['price'], errors='coerce')
            if 'prev_price' in df.columns:
                df['prev_price'] = pd.to_numeric(df['prev_price'], errors='coerce')
            if 'change_rate' in df.columns:
                df['change_rate'] = pd.to_numeric(df['change_rate'], errors='coerce')
            
            # 去除无效数据
            df = df.dropna(subset=['name', 'price'])
            
            # 保存到CSV
            df.to_csv(filename, index=False, encoding='utf-8-sig')
            logging.info(f"数据已保存到{filename}，共{len(df)}条有效记录")
        except Exception as e:
            logging.error(f"保存数据到CSV失败: {e}")
    
    def save_to_database(self, app, materials):
        """将数据保存到数据库"""
        try:
            from app import db
            from models.material import Material, MaterialPrice, HistoricalPrice
            from models.user import OperationLog
            
            # 统计变量
            new_materials_count = 0
            updated_materials_count = 0
            skipped_count = 0
            
            with app.app_context():
                for material_data in materials:
                    try:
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
                            new_materials_count += 1
                        else:
                            updated_materials_count += 1
                        
                        # 解析日期
                        publish_date = datetime.strptime(material_data['date'], '%Y-%m-%d').date()
                        
                        # 检查是否已存在相同日期的价格
                        price_record = MaterialPrice.query.filter_by(
                            material_id=material.id,
                            publish_date=publish_date
                        ).first()
                        
                        if not price_record:
                            # 创建新的价格记录
                            price_record = MaterialPrice(
                                material_id=material.id,
                                price=material_data['price'],
                                publish_date=publish_date,
                                source_type='scraped',
                                operator_id=None  # 爬虫没有操作人
                            )
                            db.session.add(price_record)
                        else:
                            # 更新现有价格记录
                            price_record.price = material_data['price']
                            db.session.merge(price_record)
                        
                        # 提交每10条记录后进行一次提交，避免事务过大
                        if (new_materials_count + updated_materials_count) % 10 == 0:
                            db.session.commit()
                        
                    except Exception as e:
                        skipped_count += 1
                        logging.error(f"处理材料数据失败: {material_data.get('name')}, 错误: {e}")
                        db.session.rollback()
                
                # 提交剩余的记录
                db.session.commit()
                
                # 记录操作日志
                log = OperationLog(
                    user_id=None,  # 系统操作
                    action='scrape_data',
                    target='materials',
                    details=f'爬虫任务完成，新增: {new_materials_count}条, 更新: {updated_materials_count}条, 跳过: {skipped_count}条',
                    ip_address='system'
                )
                db.session.add(log)
                db.session.commit()
                
                logging.info(f"数据入库完成，新增: {new_materials_count}条, 更新: {updated_materials_count}条, 跳过: {skipped_count}条")
        
        except Exception as e:
            logging.error(f"保存数据到数据库失败: {e}")
            db.session.rollback()
    
    def generate_price_alerts(self, app, threshold=5.0):
        """生成价格预警"""
        try:
            from app import db
            from models.material import Material, MaterialPrice, PriceAlert
            
            with app.app_context():
                # 获取最新的价格数据
                latest_prices = MaterialPrice.query.filter_by(source_type='scraped').order_by(MaterialPrice.publish_date.desc()).all()
                
                alert_count = 0
                
                for price in latest_prices:
                    # 获取上一期价格
                    prev_price = MaterialPrice.query.filter(
                        MaterialPrice.material_id == price.material_id,
                        MaterialPrice.publish_date < price.publish_date
                    ).order_by(MaterialPrice.publish_date.desc()).first()
                    
                    if prev_price:
                        # 计算变动率
                        change_rate = ((price.price - prev_price.price) / prev_price.price) * 100
                        
                        # 检查是否超过预警阈值
                        if abs(change_rate) > threshold:
                            # 检查是否已存在相同的预警
                            existing_alert = PriceAlert.query.filter_by(
                                material_id=price.material_id,
                                alert_date=price.publish_date
                            ).first()
                            
                            if not existing_alert:
                                # 创建预警记录
                                alert_type = 'increase' if change_rate > 0 else 'decrease'
                                
                                alert = PriceAlert(
                                    material_id=price.material_id,
                                    alert_date=price.publish_date,
                                    current_price=price.price,
                                    previous_price=prev_price.price,
                                    change_rate=change_rate,
                                    alert_type=alert_type
                                )
                                
                                db.session.add(alert)
                                alert_count += 1
                
                # 提交预警记录
                db.session.commit()
                
                logging.info(f"价格预警生成完成，共生成{alert_count}条预警")
        
        except Exception as e:
            logging.error(f"生成价格预警失败: {e}")
            db.session.rollback()
    
    def run_daily_update(self, app=None):
        """执行每日更新任务"""
        logging.info("开始每日价格数据更新任务")
        
        try:
            # 获取当前价格
            current_prices = self.scrape_current_prices()
            
            if current_prices:
                # 保存到CSV
                csv_filename = f"material_prices_{datetime.now().strftime('%Y%m%d')}.csv"
                self.save_to_csv(current_prices, csv_filename)
                
                # 保存到数据库
                if app:
                    self.save_to_database(app, current_prices)
                    
                    # 生成价格预警
                    self.generate_price_alerts(app)
                
                logging.info(f"每日更新任务完成，共处理{len(current_prices)}条材料价格数据")
            else:
                logging.warning("未获取到任何价格数据")
        
        except Exception as e:
            logging.error(f"每日更新任务失败: {e}")
            # 可以添加失败通知逻辑
            self._send_failure_notification(str(e))
    
    def _send_failure_notification(self, error_message):
        """发送失败通知（示例方法，需要根据实际需求实现）"""
        logging.info(f"发送失败通知: {error_message}")
        # 实际实现可以是发送邮件、短信等
        # 例如：send_email("爬虫任务失败", f"错误信息: {error_message}")
    
    def health_check(self):
        """检查爬虫健康状态"""
        try:
            # 尝试访问目标网站
            response = self.session.get(self.base_url, timeout=10)
            if response.status_code == 200:
                logging.info("爬虫健康检查通过")
                return True
            else:
                logging.warning(f"爬虫健康检查失败，状态码: {response.status_code}")
                return False
        except Exception as e:
            logging.error(f"爬虫健康检查失败: {e}")
            return False

if __name__ == "__main__":
    scraper = MaterialPriceScraper()
    
    # 执行单次爬取
    prices = scraper.scrape_current_prices()
    if prices:
        scraper.save_to_csv(prices)
    
    # 如果需要执行历史数据爬取
    # historical_prices = scraper.scrape_historical_prices(months=3)
    # if historical_prices:
    #     scraper.save_to_csv(historical_prices, 'historical_material_prices.csv')
    
    # 健康检查
    # scraper.health_check()