import { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { AlertTriangle, Search, Download, Filter, ChevronDown, ChevronUp, Clock, RefreshCw, TrendingUp, TrendingDown, BarChart2, PieChart, Calendar, MapPin, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Empty } from '@/components/Empty';

// 数据模型定义
interface MaterialPrice {
  id: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  prevPrice: number;
  changeRate: number;
  date: string;
  region: string;
}

interface MonthlyPrice {
  materialId: string;
  materialName: string;
  month: string;
  price: number;
  region: string;
}

interface AlertData {
  materialId: string;
  materialName: string;
  currentPrice: number;
  previousPrice: number;
  changeRate: number;
  date: string;
}

interface CategorySummary {
  category: string;
  count: number;
  avgPrice: number;
  maxChangeRate: number;
}

// Mock数据生成
const generateMockData = () => {
  const materials = [
    { id: 'M001', name: '钢筋(HRB400)', category: '钢材', unit: '吨' },
    { id: 'M002', name: '水泥(42.5R)', category: '水泥', unit: '吨' },
    { id: 'M003', name: '混凝土(C30)', category: '混凝土', unit: '立方米' },
    { id: 'M004', name: '沙子(中砂)', category: '砂石', unit: '立方米' },
    { id: 'M005', name: '碎石(5-31.5mm)', category: '砂石', unit: '立方米' },
    { id: 'M006', name: '木材(松木)', category: '木材', unit: '立方米' },
    { id: 'M007', name: '砖(页岩砖)', category: '墙体材料', unit: '千块' },
    { id: 'M008', name: '玻璃(5mm)', category: '装饰材料', unit: '平方米' },
    { id: 'M009', name: '瓷砖(300x300mm)', category: '装饰材料', unit: '平方米' },
    { id: 'M010', name: '铝合金型材', category: '金属材料', unit: '吨' },
    { id: 'M011', name: 'PVC管(DN50)', category: '管材管件', unit: '米' },
    { id: 'M012', name: '电线(BV-2.5mm²)', category: '电气材料', unit: '米' }
  ];

  const regions = ['福田区', '罗湖区', '南山区', '宝安区', '龙岗区', '盐田区', '龙华区', '坪山区', '光明区', '大鹏新区'];
  
  // 生成当前材料价格数据
  const currentPrices: MaterialPrice[] = materials.map(material => {
    const price = Math.floor(Math.random() * 10000) + 1000;
    const prevPrice = price * (1 + (Math.random() * 0.2 - 0.1)); // 随机上下浮动10%
    const changeRate = ((price - prevPrice) / prevPrice) * 100;
    
    return {
      id: material.id,
      name: material.name,
      category: material.category,
      unit: material.unit,
      price,
      prevPrice,
      changeRate: parseFloat(changeRate.toFixed(2)),
      date: '2025-11-05',
      region: regions[Math.floor(Math.random() * regions.length)]
    };
  });

  // 生成月度历史价格数据
  const monthlyPrices: MonthlyPrice[] = [];
  const now = new Date();
  
  materials.forEach(material => {
    let basePrice = Math.floor(Math.random() * 10000) + 1000;
    
    for (let i = 35; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      // 模拟价格波动
      const fluctuation = (Math.random() * 8 - 4) / 100; // -4% 到 +4% 的波动
      basePrice = basePrice * (1 + fluctuation);
      
      monthlyPrices.push({
        materialId: material.id,
        materialName: material.name,
        month: monthStr,
        price: parseFloat(basePrice.toFixed(2)),
        region: regions[Math.floor(Math.random() * regions.length)]
      });
    }
  });

  // 生成预警数据（价格波动超过5%）
  const alerts: AlertData[] = currentPrices
    .filter(price => Math.abs(price.changeRate) > 5)
    .map(price => ({
      materialId: price.id,
      materialName: price.name,
      currentPrice: price.price,
      previousPrice: price.prevPrice,
      changeRate: price.changeRate,
      date: price.date
    }));

  // 生成分类统计数据
  const categorySummary: CategorySummary[] = materials
    .map(material => material.category)
    .filter((category, index, self) => self.indexOf(category) === index)
    .map(category => {
      const categoryMaterials = currentPrices.filter(price => price.category === category);
      const avgPrice = categoryMaterials.reduce((sum, price) => sum + price.price, 0) / categoryMaterials.length;
      const maxChangeRate = Math.max(...categoryMaterials.map(price => Math.abs(price.changeRate)));
      
      return {
        category,
        count: categoryMaterials.length,
        avgPrice: parseFloat(avgPrice.toFixed(2)),
        maxChangeRate: parseFloat(maxChangeRate.toFixed(2))
      };
    });

  return { currentPrices, monthlyPrices, alerts, categorySummary };
};

const Home: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<string>('全部');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    overview: true,
    priceTrend: true,
    alerts: true,
    categoryAnalysis: true
  });

  // 初始化数据
  useEffect(() => {
    // 模拟API请求延迟
    setTimeout(() => {
      setData(generateMockData());
      setIsLoading(false);
    }, 1000);
  }, []);

  // 切换展开/收起状态
  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // 处理材料选择
  const handleMaterialSelect = (materialId: string) => {
    setSelectedMaterials(prev => 
      prev.includes(materialId)
        ? prev.filter(id => id !== materialId)
        : [...prev, materialId]
    );
  };

  // 处理导出Excel
  const handleExportExcel = () => {
    toast('Excel报表导出成功！');
    // 实际项目中这里会调用后端API导出Excel
  };

  // 处理刷新数据
  const handleRefreshData = () => {
    setIsLoading(true);
    setTimeout(() => {
      setData(generateMockData());
      setIsLoading(false);
      toast('数据已刷新');
    }, 800);
  };

  // 过滤材料数据
  const filteredMaterials = data?.currentPrices.filter((material: MaterialPrice) => 
    (selectedRegion === '全部' || material.region === selectedRegion) &&
    (searchTerm === '' || material.name.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  // 获取选中材料的历史价格数据
  const getSelectedMaterialsHistory = () => {
    if (!data || selectedMaterials.length === 0) return [];
    
    // 按月份分组
    const monthlyData: Record<string, Record<string, number>> = {};
    
    data.monthlyPrices.forEach((record: MonthlyPrice) => {
      if (selectedMaterials.includes(record.materialId) && 
          (selectedRegion === '全部' || record.region === selectedRegion)) {
        if (!monthlyData[record.month]) {
          monthlyData[record.month] = {};
        }
        monthlyData[record.month][record.materialName] = record.price;
      }
    });
    
    // 转换为图表所需格式
    return Object.entries(monthlyData).map(([month, prices]) => ({
      month,
      ...prices
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50 dark:bg-slate-900">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-lg text-slate-700 dark:text-slate-300">加载造价数据中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200">
      {/* 顶部导航栏 */}
      <header className="bg-white dark:bg-slate-800 shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BarChart2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h1 className="text-xl font-bold">深圳市造价信息可视化系统</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <button 
              onClick={handleRefreshData}
              className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>刷新数据</span>
            </button>
            
            <button 
              onClick={handleExportExcel}
              className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-green-100 hover:bg-green-200 text-green-700 dark:bg-green-900 dark:hover:bg-green-800 dark:text-green-300 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>导出Excel</span>
            </button>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="container mx-auto px-4 py-6">
        {/* 搜索和筛选 */}
        <div className="mb-6 p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-grow max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="搜索材料..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            
            <div className="flex flex-wrap gap-3">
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
              
              <button
                onClick={() => {
                  setSelectedMaterials([]);
                  setSelectedRegion('全部');
                  setSearchTerm('');
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg transition-colors"
              >
                重置筛选
              </button>
            </div>
          </div>
        </div>

        {/* 数据概览 */}
        <section className="mb-6">
          <div 
            className="flex items-center justify-between mb-3 cursor-pointer"
            onClick={() => toggleSection('overview')}
          >
            <h2 className="text-xl font-bold flex items-center">
              <PieChart className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-400" />
              数据概览
            </h2>
            {expandedSections.overview ? 
              <ChevronUp className="w-5 h-5 text-slate-500" /> : 
              <ChevronDown className="w-5 h-5 text-slate-500" />
            }
          </div>
          
          {expandedSections.overview && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-slate-500 dark:text-slate-400 text-sm">材料总数</p>
                  <span className="text-blue-500 bg-blue-50 dark:bg-blue-900/30 p-2 rounded-lg">
                    <FileSpreadsheet className="w-5 h-5" />
                  </span>
                </div>
                <p className="text-2xl font-bold">{data.currentPrices.length}</p>
              </div>
              
              <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-slate-500 dark:text-slate-400 text-sm">预警材料</p>
                  <span className="text-amber-500 bg-amber-50 dark:bg-amber-900/30 p-2 rounded-lg">
                    <AlertTriangle className="w-5 h-5" />
                  </span>
                </div>
                <p className="text-2xl font-bold">{data.alerts.length}</p>
              </div>
              
              <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-slate-500 dark:text-slate-400 text-sm">监控区域</p>
                  <span className="text-green-500 bg-green-50 dark:bg-green-900/30 p-2 rounded-lg">
                    <MapPin className="w-5 h-5" />
                  </span>
                </div>
                <p className="text-2xl font-bold">10</p>
              </div>
              
              <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-slate-500 dark:text-slate-400 text-sm">历史数据</p>
                  <span className="text-purple-500 bg-purple-50 dark:bg-purple-900/30 p-2 rounded-lg">
                    <Calendar className="w-5 h-5" />
                  </span>
                </div>
                <p className="text-2xl font-bold">36个月</p>
              </div>
            </div>
          )}
        </section>

        {/* 价格预警 */}
        <section className="mb-6">
          <div 
            className="flex items-center justify-between mb-3 cursor-pointer"
            onClick={() => toggleSection('alerts')}
          >
            <h2 className="text-xl font-bold flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 text-amber-500" />
              价格预警 ({data.alerts.length})
            </h2>
            {expandedSections.alerts ? 
              <ChevronUp className="w-5 h-5 text-slate-500" /> : 
              <ChevronDown className="w-5 h-5 text-slate-500" />
            }
          </div>
          
          {expandedSections.alerts && (
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
              {data.alerts.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                    <thead className="bg-slate-50 dark:bg-slate-700/50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">材料名称</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">当前价格</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">上期价格</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">变动幅度</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">日期</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      {data.alerts.map((alert: AlertData, index: number) => (
                        <tr key={index} className={index % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-700/50'}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{alert.materialName}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">¥{alert.currentPrice.toFixed(2)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">¥{alert.previousPrice.toFixed(2)}</td>
                          <td className={`px-6 py-4 whitespace-nowrap text-sm flex items-center ${
                            alert.changeRate > 0 
                              ? 'text-red-600 dark:text-red-400' 
                              : 'text-green-600 dark:text-green-400'
                          }`}>
                            {alert.changeRate > 0 ? (
                              <TrendingUp className="w-4 h-4 mr-1" />
                            ) : (
                              <TrendingDown className="w-4 h-4 mr-1" />
                            )}
                            {alert.changeRate.toFixed(2)}%
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">{alert.date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 mb-4">
                    <AlertTriangle className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-medium mb-1">暂无预警信息</h3>
                  <p className="text-slate-500 dark:text-slate-400">所有材料价格波动均在正常范围内</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 材料价格趋势 */}
        <section className="mb-6">
          <div 
            className="flex items-center justify-between mb-3 cursor-pointer"
            onClick={() => toggleSection('priceTrend')}
          >
            <h2 className="text-xl font-bold flex items-center">
              <TrendingUp className="w-5 h-5 mr-2 text-green-600 dark:text-green-400" />
              材料价格趋势
            </h2>
            {expandedSections.priceTrend ? 
              <ChevronUp className="w-5 h-5 text-slate-500" /> : 
              <ChevronDown className="w-5 h-5 text-slate-500" />
            }
          </div>
          
          {expandedSections.priceTrend && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
                <div className="flex flex-wrap gap-2 mb-4">
                  {filteredMaterials.map((material: MaterialPrice) => (
                    <label key={material.id} className="inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMaterials.includes(material.id)}
                        onChange={() => handleMaterialSelect(material.id)}
                        className="form-checkbox rounded text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 bg-slate-100 dark:bg-slate-700 border-slate-300 dark:border-slate-600"
                      />
                      <span className="ml-2 text-sm">{material.name}</span>
                    </label>
                  ))}
                </div>
                
                <div className="h-[400px]">
                  {selectedMaterials.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={getSelectedMaterialsHistory()}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis 
                          dataKey="month" 
                          stroke="#6b7280"
                          tick={{ fontSize: 12 }}
                          interval={Math.floor(getSelectedMaterialsHistory().length / 12)}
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
                        {selectedMaterials.map((materialId, index) => {
                          const material = data.currentPrices.find((m: MaterialPrice) => m.id === materialId);
                          const colors = ['#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#ef4444'];
                          const color = colors[index % colors.length];
                          
                          return (
                            <Line
                              key={materialId}
                              type="monotone"
                              dataKey={material?.name}
                              stroke={color}
                              activeDot={{ r: 8 }}
                              strokeWidth={2}
                            />
                          );
                        })}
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
            </div>
          )}
        </section>

        {/* 分类分析 */}
        <section className="mb-6">
          <div 
            className="flex items-center justify-between mb-3 cursor-pointer"
            onClick={() => toggleSection('categoryAnalysis')}
          >
            <h2 className="text-xl font-bold flex items-center">
              <PieChart className="w-5 h-5 mr-2 text-purple-600 dark:text-purple-400" />
              材料分类分析
            </h2>
            {expandedSections.categoryAnalysis ? 
              <ChevronUp className="w-5 h-5 text-slate-500" /> : 
              <ChevronDown className="w-5 h-5 text-slate-500" />
            }
          </div>
          
          {expandedSections.categoryAnalysis && (
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.categorySummary}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="category" stroke="#6b7280" />
                    <YAxis yAxisId="left" orientation="left" stroke="#6b7280" />
                    <YAxis yAxisId="right" orientation="right" stroke="#ec4899" />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="avgPrice" name="平均价格" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="maxChangeRate" name="最大波动幅度(%)" fill="#ec4899" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </section>

        {/* 材料价格列表 */}
        <section className="mb-6">
          <h2 className="text-xl font-bold mb-4">材料价格列表</h2>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-700/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">材料名称</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">类别</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">单位</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">价格</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">变动幅度</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">区域</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {filteredMaterials.length > 0 ? (
                    filteredMaterials.map((material: MaterialPrice, index: number) => (
                      <tr key={index} className={index % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-700/50'}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{material.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.category}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.unit}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">¥{material.price.toFixed(2)}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm flex items-center ${
                          Math.abs(material.changeRate) > 5 
                            ? material.changeRate > 0 
                              ? 'text-red-600 dark:text-red-400' 
                              : 'text-green-600 dark:text-green-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}>
                          {material.changeRate > 0 ? (
                            <TrendingUp className="w-4 h-4 mr-1" />
                          ) : (
                            <TrendingDown className="w-4 h-4 mr-1" />
                          )}
                          {material.changeRate.toFixed(2)}%
                          {Math.abs(material.changeRate) > 5 && (
                            <AlertTriangle className="w-4 h-4 ml-1 text-amber-500" />
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.region}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={() => handleMaterialSelect(material.id)}
                            className={`px-3 py-1 rounded-full text-xs ${
                              selectedMaterials.includes(material.id)
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                : 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {selectedMaterials.includes(material.id) ? '取消选择' : '查看趋势'}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 mb-4">
                          <Search className="w-8 h-8 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-1">未找到材料</h3>
                        <p className="text-slate-500 dark:text-slate-400">请尝试调整搜索条件</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* 页脚 */}
      <footer className="bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 py-4">
        <div className="container mx-auto px-4 text-center text-sm text-slate-500 dark:text-slate-400">
          <p>深圳市造价信息可视化系统 © 2025 | 数据更新时间: 2025-11-05</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;