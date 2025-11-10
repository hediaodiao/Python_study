import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '@/contexts/authContext';
import { Search, Filter, Download, RefreshCw, AlertTriangle, CheckCircle, XCircle, ChevronDown, ChevronUp, Calendar, Eye, Edit, Bell, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// 预警数据类型定义
interface Alert {
  id: number;
  material_name: string;
  category: string;
  unit: string;
  region: string;
  current_price: number;
  previous_price: number;
  change_rate: number;
  alert_date: string;
  is_processed: boolean;
  processed_by?: string;
  processed_at?: string;
}

const Alerts: React.FC = () => {
  const { user, token } = useContext(AuthContext);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filteredAlerts, setFilteredAlerts] = useState<Alert[]>([]);
  const [selectedAlerts, setSelectedAlerts] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all'); // 'all', 'unprocessed', 'processed'
  const [sortField, setSortField] = useState<keyof Alert | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  
  // 模拟数据获取
  useEffect(() => {
    const fetchAlerts = async () => {
      setIsLoading(true);
      try {
        // 模拟API请求延迟
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // 模拟预警数据
        const mockAlerts: Alert[] = Array.from({ length: 30 }, (_, i) => {
          const materials = [
            { name: '钢筋(HRB400)', category: '钢材', unit: '吨' },
            { name: '水泥(42.5R)', category: '水泥', unit: '吨' },
            { name: '混凝土(C30)', category: '混凝土', unit: '立方米' },
            { name: '沙子(中砂)', category: '砂石', unit: '立方米' },
            { name: '碎石(5-31.5mm)', category: '砂石', unit: '立方米' },
            { name: '木材(松木)', category: '木材', unit: '立方米' },
            { name: '砖(页岩砖)', category: '墙体材料', unit: '千块' },
            { name: '玻璃(5mm)', category: '装饰材料', unit: '平方米' },
            { name: '瓷砖(300x300mm)', category: '装饰材料', unit: '平方米' },
            { name: '铝合金型材', category: '金属材料', unit: '吨' },
            { name: 'PVC管(DN50)', category: '管材管件', unit: '米' },
            { name: '电线(BV-2.5mm²)', category: '电气材料', unit: '米' }
          ];
          
          const regions = ['福田区', '罗湖区', '南山区', '宝安区', '龙岗区', '盐田区', '龙华区', '坪山区', '光明区', '大鹏新区'];
          const material = materials[Math.floor(Math.random() * materials.length)];
          const basePrice = Math.floor(1000 + Math.random() * 10000);
          
          // 确保变动率超过5%
          const changeSign = Math.random() > 0.5 ? 1 : -1;
          const changeMagnitude = 5 + Math.random() * 15; // 5% - 20% 的波动
          const changeRate = changeSign * changeMagnitude;
          
          const currentPrice = basePrice;
          const previousPrice = currentPrice / (1 + changeRate / 100);
          
          const isProcessed = Math.random() > 0.6; // 60% 的预警未处理
          
          return {
            id: i + 1,
            material_name: material.name,
            category: material.category,
            unit: material.unit,
            region: regions[Math.floor(Math.random() * regions.length)],
            current_price: currentPrice,
            previous_price: previousPrice,
            change_rate: parseFloat(changeRate.toFixed(2)),
            alert_date: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            is_processed: isProcessed,
            processed_by: isProcessed ? 'admin' : undefined,
            processed_at: isProcessed ? new Date(Date.now() - Math.floor(Math.random() * 20) * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : undefined
          };
        });
        
        setAlerts(mockAlerts);
        setFilteredAlerts(mockAlerts);
      } catch (error) {
        toast.error('获取预警数据失败');
        console.error('Failed to fetch alerts:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAlerts();
  }, []);
  
  // 筛选和排序预警数据
  useEffect(() => {
    let result = [...alerts];
    
    // 搜索筛选
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(alert => 
        alert.material_name.toLowerCase().includes(term) || 
        alert.category.toLowerCase().includes(term)
      );
    }
    
    // 状态筛选
    if (selectedStatus === 'unprocessed') {
      result = result.filter(alert => !alert.is_processed);
    } else if (selectedStatus === 'processed') {
      result = result.filter(alert => alert.is_processed);
    }
    
    // 排序
    if (sortField) {
      result.sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];
        
        if (aValue === undefined || bValue === undefined) return 0;
        
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return sortDirection === 'asc' 
            ? aValue.localeCompare(bValue) 
            : bValue.localeCompare(aValue);
        } else if (typeof aValue === 'number' && typeof bValue === 'number') {
          return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
        }
        
        return 0;
      });
    }
    
    setFilteredAlerts(result);
    setPage(1); // 重置到第一页
  }, [alerts, searchTerm, selectedStatus, sortField, sortDirection]);
  
  // 处理排序
  const handleSort = (field: keyof Alert) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  // 处理预警选择
  const handleAlertSelect = (id: number) => {
    setSelectedAlerts(prev => 
      prev.includes(id)
        ? prev.filter(alertId => alertId !== id)
        : [...prev, id]
    );
  };
  
  // 处理全选/取消全选
  const handleSelectAll = () => {
    if (selectedAlerts.length === filteredAlerts.length) {
      setSelectedAlerts([]);
    } else {
      setSelectedAlerts(filteredAlerts.map(alert => alert.id));
    }
  };
  
  // 处理预警处理
  const handleProcessAlert = (id: number) => {
    try {
      setAlerts(prev => prev.map(alert => 
        alert.id === id 
          ? { 
              ...alert, 
              is_processed: true, 
              processed_by: user?.username, 
              processed_at: new Date().toISOString().split('T')[0] 
            } 
          : alert
      ));
      toast.success('预警处理成功');
    } catch (error) {
      toast.error('处理预警失败');
    }
  };
  
  // 处理批量处理
  const handleBatchProcess = () => {
    if (selectedAlerts.length === 0) {
      toast.warning('请先选择要处理的预警');
      return;
    }
    
    try {
      setAlerts(prev => prev.map(alert => 
        selectedAlerts.includes(alert.id) && !alert.is_processed
          ? { 
              ...alert, 
              is_processed: true, 
              processed_by: user?.username, 
              processed_at: new Date().toISOString().split('T')[0] 
            } 
          : alert
      ));
      setSelectedAlerts([]);
      toast.success(`成功处理 ${selectedAlerts.length} 条预警`);
    } catch (error) {
      toast.error('批量处理失败');
    }
  };
  
  // 处理刷新数据
  const handleRefreshData = async () => {
    setIsLoading(true);
    try {
      // 模拟刷新数据
      await new Promise(resolve => setTimeout(resolve, 800));
      // 这里可以重新获取数据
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
      toast.success('预警数据导出成功');
    } catch (error) {
      toast.error('导出数据失败');
    }
  };
  
  // 分页数据
  const paginatedAlerts = filteredAlerts.slice(
    (page - 1) * perPage,
    page * perPage
  );
  
  // 计算总页数
  const totalPages = Math.ceil(filteredAlerts.length / perPage);
  
  // 渲染排序图标
  const renderSortIcon = (field: keyof Alert) => {
    if (sortField !== field) {
      return null;
    }
    
    return sortDirection === 'asc' ? 
      <ChevronUp className="w-4 h-4 ml-1" /> : 
      <ChevronDown className="w-4 h-4 ml-1" />;
  };
  
  // 检查用户是否有处理权限
  const canProcess = user?.role === 'admin' || user?.role === 'operator';
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-lg text-slate-700 dark:text-slate-300">加载预警数据中...</p>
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
            <span className="text-xl font-bold">价格预警</span>
            <span className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 text-xs px-2 py-0.5 rounded-full">
              {alerts.filter(a => !a.is_processed).length} 条未处理
            </span>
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
              <span>导出</span>
            </button>
            
            {canProcess && selectedAlerts.length > 0 && (
              <button
                onClick={handleBatchProcess}
                className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900 dark:hover:bg-blue-800 dark:text-blue-300 transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                <span>处理选中 ({selectedAlerts.length})</span>
              </button>
            )}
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
                placeholder="搜索材料名称或类别..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            
            <div className="flex flex-wrap gap-3">
              {/* 状态筛选 */}
              <div className="relative">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="appearance-none bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="all">全部状态</option>
                  <option value="unprocessed">未处理</option>
                  <option value="processed">已处理</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              </div>
              
              {/* 筛选按钮 */}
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
        
        {/* 预警表格 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
          {filteredAlerts.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-700/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider w-12">
                        <input
                          type="checkbox"
                          checked={selectedAlerts.length > 0 && selectedAlerts.length === filteredAlerts.length}
                          onChange={handleSelectAll}
                          className="h-4 w-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                        />
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('material_name')}
                      >
                        材料名称 {renderSortIcon('material_name')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        类别
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        单位
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        区域
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('current_price')}
                      >
                        当前价格 {renderSortIcon('current_price')}
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('change_rate')}
                      >
                        变动幅度 {renderSortIcon('change_rate')}
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('alert_date')}
                      >
                        预警日期 {renderSortIcon('alert_date')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        状态
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {paginatedAlerts.map((alert, index) => (
                      <tr 
                        key={alert.id} 
                        className={cn(
                          index % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-700/50',
                          !alert.is_processed && 'border-l-4 border-amber-500'
                        )}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedAlerts.includes(alert.id)}
                            onChange={() => handleAlertSelect(alert.id)}
                            className="h-4 w-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                            disabled={alert.is_processed}
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{alert.material_name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{alert.category}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{alert.unit}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{alert.region}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">¥{alert.current_price.toLocaleString()}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm flex items-center ${
                          alert.change_rate > 0 
                            ? 'text-red-600 dark:text-red-400' 
                            : 'text-green-600 dark:text-green-400'
                        }`}>
                          {alert.change_rate > 0 ? (
                            <ChevronUp className="w-4 h-4 mr-1" />
                          ) : (
                            <ChevronDown className="w-4 h-4 mr-1" />
                          )}
                          {Math.abs(alert.change_rate).toFixed(2)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{alert.alert_date}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            alert.is_processed 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                          }`}>
                            {alert.is_processed ? '已处理' : '未处理'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex space-x-2">
                            <button 
                              className="p-1.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 dark:text-blue-300 transition-colors"
                              title="查看详情"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canProcess && !alert.is_processed && (
                              <button 
                                onClick={() => handleProcessAlert(alert.id)}
                                className="p-1.5 rounded-full bg-green-100 hover:bg-green-200 text-green-700 dark:bg-green-900/30 dark:hover:bg-green-900/50 dark:text-green-300 transition-colors"
                                title="标记为已处理"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                            )}
                            {alert.is_processed && (<span className="text-xs text-slate-500 dark:text-slate-400">
                                {alert.processed_by} {alert.processed_at}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* 分页 */}
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-700/50 flex items-center justify-between border-t border-slate-200 dark:border-slate-700">
                <div className="text-sm text-slate-700 dark:text-slate-300">
                  显示 {(page - 1) * perPage + 1} 到 {Math.min(page * perPage, filteredAlerts.length)} 条，共 {filteredAlerts.length} 条
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                    disabled={page === 1}
                    className={`px-3 py-1 rounded border ${
                      page === 1 
                        ? 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed' 
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors'
                    }`}
                  >
                    上一页
                  </button>
                  
                  {/* 页码按钮 */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    
                    return (
                      <button 
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`px-3 py-1 rounded border ${
                          page === pageNum 
                            ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/20 dark:text-blue-400' 
                            : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button 
                    onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={page === totalPages}
                    className={`px-3 py-1 rounded border ${
                      page === totalPages 
                        ? 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed' 
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors'
                    }`}
                  >
                    下一页
                  </button>
                </div>
              </div>
            </>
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
      </main>
    </div>
  );
};

export default Alerts;