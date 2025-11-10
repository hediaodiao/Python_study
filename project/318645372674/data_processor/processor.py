import pandas as pd
import numpy as np
import logging
from datetime import datetime, timedelta

# 配置日志
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

class DataProcessor:
    """材料价格数据处理器"""
    
    def __init__(self):
        self.alert_threshold = 5.0  # 价格波动预警阈值(%)
    
    def load_data(self, file_path):
        """加载CSV数据"""
        try:
            df = pd.read_csv(file_path)
            logging.info(f"成功加载数据，共{len(df)}条记录")
            return df
        except Exception as e:
            logging.error(f"加载数据失败: {e}")
            return pd.DataFrame()
    
    def clean_data(self, df):
        """数据清洗：处理缺失值和异常值"""
        if df.empty:
            return df
        
        # 创建数据副本
        cleaned_df = df.copy()
        
        # 处理缺失值
        # 对于数值型字段，使用均值填充
        numeric_columns = ['price', 'prev_price', 'change_rate']
        for col in numeric_columns:
            if col in cleaned_df.columns:
                cleaned_df[col] = cleaned_df[col].fillna(cleaned_df[col].mean())
        
        # 处理异常值 - 使用IQR方法
        for col in numeric_columns:
            if col in cleaned_df.columns and not cleaned_df[col].empty:
                Q1 = cleaned_df[col].quantile(0.25)
                Q3 = cleaned_df[col].quantile(0.75)
                IQR = Q3 - Q1
                lower_bound = Q1 - 1.5 * IQR
                upper_bound = Q3 + 1.5 * IQR
                
                # 替换异常值为边界值
                cleaned_df[col] = np.where(cleaned_df[col] < lower_bound, lower_bound, cleaned_df[col])
                cleaned_df[col] = np.where(cleaned_df[col] > upper_bound, upper_bound, cleaned_df[col])
        
        # 确保日期格式正确
        if 'date' in cleaned_df.columns:
            cleaned_df['date'] = pd.to_datetime(cleaned_df['date'], errors='coerce')
        
        # 删除重复记录
        cleaned_df = cleaned_df.drop_duplicates()
        
        logging.info(f"数据清洗完成，剩余{len(cleaned_df)}条记录")
        return cleaned_df
    
    def calculate_change_rate(self, df):
        """计算价格变动率"""
        if df.empty or 'price' not in df.columns or 'prev_price' not in df.columns:
            return df
        
        processed_df = df.copy()
        # 计算变动率
        processed_df['change_rate'] = ((processed_df['price'] - processed_df['prev_price']) / processed_df['prev_price']) * 100
        
        # 保留两位小数
        processed_df['change_rate'] = processed_df['change_rate'].round(2)
        
        return processed_df
    
    def filter_price_alerts(self, df):
        """筛选出价格波动超过阈值的材料"""
        if df.empty or 'change_rate' not in df.columns:
            return pd.DataFrame()
        
        # 筛选出波动超过阈值的记录
        alerts_df = df[abs(df['change_rate']) > self.alert_threshold].copy()
        
        # 添加预警类型
        alerts_df['alert_type'] = alerts_df['change_rate'].apply(
            lambda x: 'price_increase' if x > 0 else 'price_decrease'
        )
        
        logging.info(f"筛选出{len(alerts_df)}条预警记录")
        return alerts_df
    
    def aggregate_by_category(self, df):
        """按材料类别进行统计"""
        if df.empty or 'category' not in df.columns:
            return pd.DataFrame()
        
        # 按类别分组统计
        category_summary = df.groupby('category').agg({
            'name': 'count',  # 材料数量
            'price': 'mean',  # 平均价格
            'change_rate': 'max'  # 最大变动率
        }).rename(columns={
            'name': 'count',
            'price': 'avg_price',
            'change_rate': 'max_change_rate'
        }).reset_index()
        
        # 保留两位小数
        category_summary['avg_price'] = category_summary['avg_price'].round(2)
        category_summary['max_change_rate'] = category_summary['max_change_rate'].round(2)
        
        return category_summary
    
    def aggregate_by_region(self, df):
        """按区域进行统计"""
        if df.empty or 'region' not in df.columns:
            return pd.DataFrame()
        
        # 按区域分组统计
        region_summary = df.groupby('region').agg({
            'name': 'count',  # 材料数量
            'price': 'mean'  # 平均价格
        }).rename(columns={
            'name': 'count',
            'price': 'avg_price'
        }).reset_index()
        
        # 保留两位小数
        region_summary['avg_price'] = region_summary['avg_price'].round(2)
        
        return region_summary
    
    def generate_time_series(self, historical_df, material_id=None):
        """生成时间序列数据"""
        if historical_df.empty:
            return pd.DataFrame()
        
        ts_df = historical_df.copy()
        
        # 如果指定了材料ID，则筛选该材料的数据
        if material_id:
            ts_df = ts_df[ts_df['id'] == material_id]
        
        # 按日期排序
        if 'date' in ts_df.columns:
            ts_df = ts_df.sort_values('date')
        
        return ts_df
    
    def save_processed_data(self, df, output_path):
        """保存处理后的数据"""
        try:
            df.to_csv(output_path, index=False, encoding='utf-8-sig')
            logging.info(f"处理后的数据已保存到{output_path}")
        except Exception as e:
            logging.error(f"保存数据失败: {e}")
    
    def batch_process(self, input_file, output_file=None):
        """批量处理数据的完整流程"""
        # 1. 加载数据
        df = self.load_data(input_file)
        
        if df.empty:
            logging.warning("没有数据可供处理")
            return None
        
        # 2. 数据清洗
        cleaned_df = self.clean_data(df)
        
        # 3. 计算变动率
        processed_df = self.calculate_change_rate(cleaned_df)
        
        # 4. 筛选预警数据
        alerts_df = self.filter_price_alerts(processed_df)
        
        # 5. 按类别统计
        category_summary = self.aggregate_by_category(processed_df)
        
        # 6. 按区域统计
        region_summary = self.aggregate_by_region(processed_df)
        
        # 7. 保存处理后的数据
        if output_file:
            self.save_processed_data(processed_df, output_file)
            self.save_processed_data(alerts_df, output_file.replace('.csv', '_alerts.csv'))
            self.save_processed_data(category_summary, output_file.replace('.csv', '_category_summary.csv'))
            self.save_processed_data(region_summary, output_file.replace('.csv', '_region_summary.csv'))
        
        return {
            'processed_data': processed_df,
            'alerts': alerts_df,
            'category_summary': category_summary,
            'region_summary': region_summary
        }

if __name__ == "__main__":
    processor = DataProcessor()
    
    # 示例：处理当日爬取的数据
    # results = processor.batch_process(
    #     input_file='../scraper/material_prices_20251105.csv',
    #     output_file='processed_material_prices_20251105.csv'
    # )