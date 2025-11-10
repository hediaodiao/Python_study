import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '@/contexts/authContext';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Search, Filter, Download, RefreshCw, BarChart2, PieChart as PieChartIcon, TrendingUp, FileText, Calendar, MapPin, Save, ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// 定义图表数据类型
interface MonthlyPrice {
  month: string;
  [key: string]: any;
}

interface CategoryData {
  category: string;
  count: number;
  avg_price: number;
  max_change_rate: number;
}

interface RegionData {
  region: string;
  count: number;
  avg_price: number;
}

const PriceAnalysis: React.FC = () => {
  const { user, token } = useContext(AuthContext);
  const [priceTrends, setPriceTrends] = useState<MonthlyPrice[]>([]);
  const [categorySummary, setCategorySummary] = useState<CategoryData[]>([]);
  const [regionSummary, setRegionSummary] = useState<RegionData[]>([]);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [availableMaterials, setAvailableMaterials] = useState<string[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<number>(12);
  const [selectedRegion, setSelectedRegion] = useState<string>('全部');
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  
  // 图表颜色
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82ca9d', '#ffc658'];
  
  // 模拟数据获取
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // 模拟API请求延迟
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // 生成月份数据
        const months = [];
        const now = new Date();
        for (let i = selectedMonths - 1; i >= 0; i--) {
          const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
        }
        
        // 材料列表
        const materials = ['钢筋(HRB400)', '水泥(42.5R)', '混凝土(C30)', '沙子(中砂)', '碎石(5-31.5mm)'];
        setAvailableMaterials(materials);
        
        // 选择前3个材料作为默认选中
        setSelectedMaterials(materials.slice(0, 3));
        
        // 生成价格趋势数据
        const trends: MonthlyPrice[] = months.map(month => {
          const data: MonthlyPrice = { month };
          
          materials.forEach(material => {
            // 为每个材料生成价格，确保趋势合理
            const basePrice = material === '钢筋(HRB400)' ? 5000 : 
                             material === '水泥(42.5R)' ? 450 : 
                             material === '混凝土(C30)' ? 600 : 
                             material === '沙子(中砂)' ? 300 : 400;
            
            // 生成随机波动，但保持整体趋势
            const monthIndex = months.indexOf(month);
            const trendFactor = 1 + (monthIndex * 0.01); // 整体上涨趋势
            const randomFactor = 1 + (Math.random() * 0.1 - 0.05); // 随机波动
            
            data[material] = Math.round(basePrice * trendFactor * randomFactor);
          });
          
          return data;
        });
        
        setPriceTrends(trends);
        
        // 生成类别统计数据
        const categories: CategoryData[] = [
          { category: '钢材', count: 25, avg_price: 5800, max_change_rate: 12.5 },
          { category: '水泥', count: 15, avg_price: 480, max_change_rate: 8.2 },
          { category: '混凝土', count: 18, avg_price: 650, max_change_rate: 6.7 },
          { category: '砂石', count: 20, avg_price: 320, max_change_rate: 9.1 },
          { category: '装饰材料', count: 32, avg_price: 1200, max_change_rate: 15.3 },
          { category: '木材', count: 10, avg_price: 1500, max_change_rate: 7.8 }
        ];
        
        setCategorySummary(categories);
        
        // 生成区域统计数据
        const regions: RegionData[] = [
          { region: '福田区', count: 15, avg_price: 4200 },
          { region: '罗湖区', count: 12, avg_price: 4100 },
          { region: '南山区', count: 18, avg_price: 4350 },
          { region: '宝安区', count: 20, avg_price: 3900 },
          { region: '龙岗区', count: 22, avg_price: 3800 },
          { region: '盐田区', count: 8, avg_price: 4150 }
        ];
        
        setRegionSummary(regions);
        
      } catch (error) {
        toast.error('获取分析数据失败');
        console.error('Failed to fetch analysis data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [selectedMonths]);
  
  // 处理材料选择
  const handleMaterialSelect = (material: string) => {
    if (selectedMaterials.includes(material)) {
      setSelectedMaterials(prev => prev.filter(m => m !== material));
    } else {
      // 最多选择5种材料
      if (selectedMaterials.length < 5) {
        setSelectedMaterials(prev => [...prev, material]);
      } else {
        toast.warning('最多只能同时查看5种材料的价格趋势');
      }
    }
  };
  
  // 处理刷新数据
  const handleRefreshData = async () => {
    setIsLoading(true);
    try {
      // 模拟刷新数据
      await new Promise(resolve => setTimeout(resolve, 800));
      toast.success('数据已刷新');
    } catch (error) {
      toast.error('刷新数据失败');
    } finally {
      setIsLoading(false);
    }
  };
  
  // 处理导出数据
  const handleExportData = () => {
    try {
      toast.success('分析报告导出成功');
    } catch (error) {
      toast.error('导出报告失败');
    }
  };
  
  // 处理保存查询条件
  const handleSaveConditions = () => {
    try {
      toast.success('查询条件保存成功');
    } catch (error) {
      toast.error('保存查询条件失败');
    }
  };
  
  // 过滤价格趋势数据，只显示选中的材料
  const filteredTrendData = priceTrends.map(item => {
    const filteredItem: MonthlyPrice = { month: item.month };
    selectedMaterials.forEach(material => {
      if (item[material] !== undefined) {
        filteredItem[material] = item[material];
      }
    });
    return filteredItem;
  });
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-lg text-slate-700 dark:text-slate-300">加载分析数据中...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
      {/* 顶部导航 */}
      <header className="bg-white dark:bg-slate-800 shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xl font-bold">价格分析</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <button 
              onClick={handleRefreshData}
              className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-slate-600 dark:border-slate-300 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>刷新</span>
            </button>
            
            <button 
              onClick={handleExportData}
              className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-green-100 hover:bg-green-200 text-green-700 dark:bg-green-900 dark:hover:bg-green-800 dark:text-green-300 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>导出报告</span>
            </button>
            
            <button 
              onClick={handleSaveConditions}
              className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900 dark:hover:bg-blue-800 dark:text-blue-300 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>保存条件</span>
            </button>
          </div>
        </div>
      </header>
      
      {/* 主内容区 */}
      <main className="container mx-auto px-4 py-6">
        {/* 筛选区域 */}
        <div className="mb-6 p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-3">
              {/* 时间范围筛选 */}
              <div className="relative">
                <select
                  value={selectedMonths}
                  onChange={(e) => setSelectedMonths(parseInt(e.target.value))}
                  className="appearance-none bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value={3}>最近3个月</option>
                  <option value={6}>最近6个月</option>
                  <option value={12}>最近12个月</option>
                  <option value={24}>最近24个月</option>
                  <option value={36}>最近36个月</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              </div>
              
              {/* 区域筛选 */}
              <div className="relative">
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="appearance-none bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="全部">全部区域</option>
                  <option value="福田区">福田区</option>
                  <option value="罗湖区">罗湖区</option>
                  <option value="南山区">南山区</option>
                  <option value="宝安区">宝安区</option>
                  <option value="龙岗区">龙岗区</option>
                  <option value="盐田区">盐田区</option>
                  <option value="龙华区">龙华区</option>
                  <option value="坪山区">坪山区</option>
                  <option value="光明区">光明区</option>
                  <option value="大鹏新区">大鹏新区</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              </div>
              
              {/* 高级筛选按钮 */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg transition-colors"
              >
                <Filter className="w-4 h-4" />
                <span>高级筛选</span>
              </button>
            </div>
          </div>
          
          {/* 高级筛选面板 */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 这里可以添加更多筛选条件 */}
              <div className="md:col-span-2 flex justify-end">
                <button
                  onClick={() => setShowFilters(false)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  应用筛选
                </button>
              </div>
            </div>
          )}
        </div>
        
        {/* 材料选择区域 */}
        <div className="mb-6 p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm">
          <h3 className="text-lg font-semibold mb-3 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-400" />
            选择要分析的材料（最多5种）
          </h3>
          
          <div className="flex flex-wrap gap-2">
            {availableMaterials.map(material => (
              <label key={material} className="inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedMaterials.includes(material)}
                  onChange={() => handleMaterialSelect(material)}
                  className="form-checkbox rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 bg-slate-100 dark:bg-slate-700 border-slate-300 dark:border-slate-600"
                />
                <span className="ml-2 text-sm">{material}</span>
              </label>
            ))}
          </div>
          
          {selectedMaterials.length > 0 && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              已选择 {selectedMaterials.length}/5 种材料
            </p>
          )}
        </div>
        
        {/* 图表区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* 价格趋势图 */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-600 dark:text-green-400" />
                价格趋势分析
              </h3>
              <div className="flex space-x-2">
                <button className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                  最近{selectedMonths}个月
                </button>
              </div>
            </div>
            
            <div className="h-[400px]">
              {selectedMaterials.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={filteredTrendData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#6b7280"
                      tick={{ fontSize: 12 }}
                      interval={Math.floor(filteredTrendData.length / 12)}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => `¥${value}`}
                    />
                    <Tooltip 
                      formatter={(value: any) => [`¥${value}`, '价格']}
                      labelFormatter={(label) => `${label}月`}
                    />
                    <Legend verticalAlign="top" height={36} />
                    {selectedMaterials.map((material, index) => (
                      <Line
                        key={material}
                        type="monotone"
                        dataKey={material}
                        stroke={COLORS[index % COLORS.length]}
                        activeDot={{ r: 8 }}
                        strokeWidth={2}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 mb-4">
                      <BarChart2 className="w-8 h-8 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-medium mb-1">请选择材料</h3>
                    <p className="text-slate-500 dark:text-slate-400">从上方选择要查看价格趋势的材料</p>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* 材料类别分析 */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center">
                <PieChartIcon className="w-5 h-5 mr-2 text-purple-600 dark:text-purple-400" />
                材料类别分布
              </h3>
              <button className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center">
                查看详情 <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            </div>
            
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySummary}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {categorySummary.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [value, '材料数量']} />
                  <Legend layout="horizontal" verticalAlign="bottom" align="center" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          {/* 区域价格对比 */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center">
                <MapPin className="w-5 h-5 mr-2 text-red-600 dark:text-red-400" />
                区域价格对比
              </h3>
              <button className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center">
                查看详情 <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            </div>
            
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={regionSummary}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    type="number"
                    stroke="#6b7280"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `¥${value}`}
                  />
                  <YAxis 
                    dataKey="region" 
                    type="category"
                    stroke="#6b7280"
                    tick={{ fontSize: 12 }}
                    width={80}
                  />
                  <Tooltip 
                    formatter={(value: any) => [`¥${value}`, '平均价格']}
                  />
                  <Legend />
                  <Bar dataKey="avg_price" name="平均价格" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          {/* 价格波动分析 */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-amber-600 dark:text-amber-400" />
                价格波动分析
              </h3>
              <div className="flex space-x-2">
                <button className="text-xs px-2 py-1 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                  波动阈值: ±5%
                </button>
              </div>
            </div>
            
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categorySummary}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="category" 
                    stroke="#6b7280"
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="#6b7280"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip formatter={(value: any) => [`${value}%`, '最大波动幅度']} />
                  <Legend />
                  <Bar dataKey="max_change_rate" name="最大波动幅度" fill="#ec4899" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-300 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2" />
                分析说明：装饰材料类别的价格波动最大，达到15.3%，建议重点关注此类材料的价格变化，及时调整采购策略。
              </p>
            </div>
          </div>
        </div>
        
        {/* 数据表格区域 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center">
              <FileText className="w-5 h-5 mr-2 text-slate-600 dark:text-slate-400" />
              详细数据
            </h3>
            <button 
              onClick={handleExportData}
              className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-green-100 hover:bg-green-200 text-green-700 dark:bg-green-900 dark:hover:bg-green-800 dark:text-green-300 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>导出数据</span>
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead className="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">材料名称</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">当前价格</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">同比增长</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">环比增长</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">最高价格</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">最低价格</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {selectedMaterials.map((material, index) => {
                  // 计算该材料的统计数据
                  const prices = filteredTrendData.map(item => item[material] as number).filter(price => price !== undefined);
                  const currentPrice = prices[prices.length - 1] || 0;
                  const prevMonthPrice = prices.length > 1 ? prices[prices.length - 2] : currentPrice;
                  const yearAgoIndex = Math.max(0, prices.length - 12);
                  const yearAgoPrice = prices[yearAgoIndex] || currentPrice;
                  
                   const 环比增长 = ((currentPrice - prevMonthPrice) / prevMonthPrice) * 100;
                   const 同比增长 = ((currentPrice - yearAgoPrice) / yearAgoPrice) * 100;
                   const 最高价格 = Math.max(...prices) || 0;
                   const 最低价格 = Math.min(...prices) || 0;
                  
                  return (
                    <tr key={material} className={index % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-700/50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{material}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">¥{currentPrice.toLocaleString()}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${同比增长 >= 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                        {同比增长 >= 0 ? '+' : ''}{同比增长.toFixed(2)}%
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm ${环比增长 >= 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                        {环比增长 >= 0 ? '+' : ''}{环比增长.toFixed(2)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">¥{最高价格.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">¥{最低价格.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PriceAnalysis;