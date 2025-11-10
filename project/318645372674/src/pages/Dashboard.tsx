import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '@/contexts/authContext';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AlertTriangle, RefreshCw, Download, FileText, Settings, Users, BarChart2, PieChart as PieChartIcon, TrendingUp, Bell, LogOut, Home, FileSpreadsheet, MapPin, Calendar, Clock, ChevronDown, ChevronRight, Search, Filter, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const Dashboard: React.FC = () => {
  const { user, logout } = useContext(AuthContext);
  const [summaryStats, setSummaryStats] = useState<any>(null);
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);
  const [categorySummary, setCategorySummary] = useState<any[]>([]);
  const [priceTrends, setPriceTrends] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // 从localStorage获取模拟数据
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // 模拟API请求延迟
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // 从localStorage获取数据
        const materials = JSON.parse(localStorage.getItem('materials') || '[]');
        const alerts = JSON.parse(localStorage.getItem('alerts') || '[]');
        const prices = JSON.parse(localStorage.getItem('prices') || '[]');
        
        // 计算概览统计
        const materialsCount = materials.length;
        const unprocessedAlertsCount = alerts.filter((a: any) => !a.is_processed).length;
        const regionsCount = new Set(materials.map((m: any) => m.region)).size;
        
        setSummaryStats({
          materials: materialsCount,
          alerts: unprocessedAlertsCount,
          last_update: new Date().toISOString().split('T')[0],
          regions: regionsCount
        });
        
        // 设置最近预警数据
        setRecentAlerts(alerts.slice(0, 5));
        
        // 计算类别统计
        const categoryMap: Record<string, {count: number, totalPrice: number, maxChangeRate: number}> = {};
        
        materials.forEach((material: any) => {
          if (!categoryMap[material.category]) {
            categoryMap[material.category] = { count: 0, totalPrice: 0, maxChangeRate: 0 };
          }
          categoryMap[material.category].count++;
          
          // 查找该材料的最新价格
          const materialPrices = prices.filter((p: any) => p.material_id === material.id);
          if (materialPrices.length > 0) {
            // 按日期排序，取最新价格
            const sortedPrices = materialPrices.sort((a: any, b: any) => 
              new Date(b.publish_date).getTime() - new Date(a.publish_date).getTime()
            );
            categoryMap[material.category].totalPrice += sortedPrices[0].price;
            
            // 计算价格变化率（这里简化处理，实际应该基于历史价格计算）
            if (sortedPrices.length > 1) {
              const latestPrice = sortedPrices[0].price;
              const prevPrice = sortedPrices[1].price;
              const changeRate = Math.abs(((latestPrice - prevPrice) / prevPrice) * 100);
              categoryMap[material.category].maxChangeRate = Math.max(
                categoryMap[material.category].maxChangeRate, 
                changeRate
              );
            }
          }
        });
        
        // 转换为数组格式
        const categorySummaryArray = Object.entries(categoryMap).map(([category, data]) => ({
          category,
          count: data.count,
          avg_price: parseFloat((data.totalPrice / data.count).toFixed(2)),
          max_change_rate: parseFloat(data.maxChangeRate.toFixed(2))
        }));
        
        setCategorySummary(categorySummaryArray);
        
        // 生成价格趋势数据
        const months = [];
        const now = new Date();
        
        // 生成最近6个月的月份
        for (let i = 5; i >= 0; i--) {
          const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
        }
        
        // 生成常见材料的价格趋势
        const trendMaterials = materials.slice(0, 3); // 取前三种材料
        const trends = months.map(month => {
          const trend: any = { month };
          
          trendMaterials.forEach((material: any) => {
            // 查找或生成该材料在当月的价格
            const materialPrices = prices.filter((p: any) => 
              p.material_id === material.id && 
              p.publish_date.startsWith(month)
            );
            
            if (materialPrices.length > 0) {
              trend[material.name] = materialPrices[0].price;
            } else {
              // 如果没有该月数据，生成一个合理的模拟价格
              const basePrice = 1000 + Math.random() * 9000;
              trend[material.name] = parseFloat(basePrice.toFixed(2));
            }
          });
          
          return trend;
        });
        
        setPriceTrends(trends);
        
      } catch (error) {
        toast.error('获取数据失败');
        console.error('Failed to fetch data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, []);
  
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
  
  // 饼图颜色
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82ca9d', '#ffc658'];
  
  // 渲染状态卡片
  const renderStatsCard = (title: string, value: any, icon: React.ReactNode, color: string) => {
    return (
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300">
        <div className="flex items-center justify-between mb-2">
          <p className="text-slate-500 dark:text-slate-400 text-sm">{title}</p>
          <span className={`${color} p-2 rounded-lg`}>
            {icon}
          </span>
        </div>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    );
  };
  
  // 渲染预警项
  const renderAlertItem = (alert: any) => {
    return (
      <div 
        key={alert.id} 
        className={`p-3 rounded-lg mb-2 hover:shadow-md transition-shadow duration-300 ${
          alert.is_processed 
            ? 'bg-slate-100 dark:bg-slate-700/50' 
            : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">{alert.material_name}</p>
            <div className="flex items-center mt-1">
              {alert.change_rate > 0 ? (
                <ArrowUpRight className="w-4 h-4 text-red-500 mr-1" />
              ) : (
                <ArrowDownRight className="w-4 h-4 text-green-500 mr-1" />
              )}
              <span className={`text-sm ${
                alert.change_rate > 0 ? 'text-red-500' : 'text-green-500'
              }`}>
                {Math.abs(alert.change_rate).toFixed(1)}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                ¥{alert.current_price.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500 dark:text-slate-400">{alert.alert_date}</span>
            {alert.is_processed && (
              <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                已处理
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-lg text-slate-700 dark:text-slate-300">加载数据中...</p>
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
            <BarChart2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h1 className="text-xl font-bold">造价数据管理系统</h1>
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
              <span>刷新数据</span>
            </button>
            
            <button 
              className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-green-100 hover:bg-green-200 text-green-700 dark:bg-green-900 dark:hover:bg-green-800 dark:text-green-300 transition-colors"
              onClick={() => toast.success('报表导出成功')}
            >
              <Download className="w-4 h-4" />
              <span>导出报表</span>
            </button>
            
            <div className="relative">
              <button className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
            </div>
            
            <div className="relative group"><button className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors">
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  {user?.username.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm">{user?.username}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden z-20 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200">
                <Link 
                  to="/profile"
                  className="flex items-center px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  <span>个人中心</span>
                </Link>
                {user?.role === 'admin' && (
                  <Link 
                    to="/admin"
                    className="flex items-center px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    <span>管理面板</span>
                  </Link>
                )}
                <div className="border-t border-slate-200 dark:border-slate-700"></div>
                <button 
                  onClick={logout}
                  className="w-full flex items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  <span>退出登录</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>
      
      {/* 侧边导航 */}
      <div className="flex">
        <aside className="w-64 bg-white dark:bg-slate-800 shadow-sm h-[calc(100vh-61px)] sticky top-15 overflow-y-auto">
          <nav className="py-4">
            <div className="px-4 mb-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              主导航
            </div>
            <Link
              to="/dashboard"
              className="flex items-center px-4 py-3 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-600 dark:border-blue-400"
            >
              <Home className="w-5 h-5 mr-3" />
              <span>首页</span>
            </Link>
            <Link
              to="/materials"
              className="flex items-center px-4 py-3 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <FileSpreadsheet className="w-5 h-5 mr-3" />
              <span>材料管理</span>
            </Link>
            <Link
              to="/price-analysis"
              className="flex items-center px-4 py-3 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <BarChart2 className="w-5 h-5 mr-3" />
              <span>价格分析</span>
            </Link>
            <Link
              to="/alerts"
              className="flex items-center px-4 py-3 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <AlertTriangle className="w-5 h-5 mr-3" /><span>价格预警</span>
              {summaryStats?.alerts > 0 && (
                <span className="ml-auto bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 text-xs px-2 py-0.5 rounded-full">
                  {summaryStats.alerts}
                </span>
              )}
            </Link>
            
            {user?.role === 'admin' && (
              <>
                <div className="px-4 mt-8 mb-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  管理
                </div>
                <Link
                  to="/admin"
                  className="flex items-center px-4 py-3 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <Users className="w-5 h-5 mr-3" />
                  <span>用户管理</span>
                </Link>
                <Link
                  to="/admin/tasks"
                  className="flex items-center px-4 py-3 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  <Clock className="w-5 h-5 mr-3" />
                  <span>任务管理</span>
                </Link>
              </>
            )}
          </nav>
        </aside>
        
        {/* 主内容区 */}
        <main className="flex-1 p-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold mb-2">欢迎回来，{user?.username}</h2>
            <p className="text-slate-500 dark:text-slate-400">
              今天是 {new Date().toLocaleDateString()}，系统运行正常
            </p>
          </div>
          
          {/* 概览卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {renderStatsCard(
              '材料总数', 
              summaryStats?.materials, 
              <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />, 
              'bg-blue-50 dark:bg-blue-900/30'
            )}
            {renderStatsCard(
              '预警材料', 
              summaryStats?.alerts, 
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />, 
              'bg-amber-50 dark:bg-amber-900/30'
            )}
            {renderStatsCard(
              '监控区域', 
              summaryStats?.regions, 
              <MapPin className="w-5 h-5 text-green-600 dark:text-green-400" />, 
              'bg-green-50 dark:bg-green-900/30'
            )}
            {renderStatsCard(
              '数据更新', 
              summaryStats?.last_update, 
              <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" />, 
              'bg-purple-50 dark:bg-purple-900/30'
            )}
          </div>
          
          {/* 预警和统计区域 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* 最近预警 */}
            <div className="lg:col-span-1 bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2 text-amber-500" />
                  最近预警
                </h3>
                <Link to="/alerts" className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center">
                  查看全部 <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
              
              <div className="space-y-2">
                {recentAlerts.map(renderAlertItem)}
              </div>
            </div>
            
            {/* 价格趋势 */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-600 dark:text-green-400" />
                  价格趋势
                </h3>
                <div className="flex space-x-2">
                  <button className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                    最近6个月
                  </button>
                </div>
              </div>
              
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={priceTrends}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#6b7280"
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => `¥${value}`}
                    />
                    <Tooltip 
                      formatter={(value: any) => [`¥${value.toFixed(2)}`, '价格']}
                      labelFormatter={(label) => `${label}月`}
                    />
                    <Legend verticalAlign="top" height={36} />
                    {Object.keys(priceTrends[0] || {}).filter(key => key !== 'month').map((key, index) => (
                      <Line
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stroke={COLORS[index % COLORS.length]}
                        activeDot={{ r: 8 }}
                        strokeWidth={2}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          
          {/* 类别分析和区域分布 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 材料类别分析 */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <PieChartIcon className="w-5 h-5 mr-2 text-purple-600 dark:text-purple-400" />
                  材料类别分布
                </h3>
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
            
            {/* 类别价格统计 */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <BarChart2 className="w-5 h-5 mr-2 text-blue-600 dark:text-blue-400" />
                  类别价格统计
                </h3>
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
                    <YAxis yAxisId="left" orientation="left" stroke="#6b7280" />
                    <YAxis yAxisId="right" orientation="right" stroke="#ec4899" />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="avg_price" name="平均价格" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="max_change_rate" name="最大波动幅度(%)" fill="#ec4899" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;