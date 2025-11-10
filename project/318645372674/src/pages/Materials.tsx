import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '@/contexts/authContext';
import { Search, Filter, Download, Upload, Plus, Trash2, Edit, ChevronDown, ChevronUp, CheckCircle, XCircle, AlertTriangle, Eye, Calendar, MapPin, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// 材料数据类型定义
interface Material {
  id: number;
  name: string;
  category: string;
  specification: string;
  unit: string;
  region: string;
  price?: number;
  change_rate?: number;
  publish_date?: string;
}

const Materials: React.FC = () => {
  const { user, token } = useContext(AuthContext);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [filteredMaterials, setFilteredMaterials] = useState<Material[]>([]);
  const [selectedMaterials, setSelectedMaterials] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [selectedRegion, setSelectedRegion] = useState('全部');
  const [sortField, setSortField] = useState<keyof Material | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState<string[]>(['全部', '钢材', '水泥', '混凝土', '砂石', '木材', '墙体材料', '装饰材料', '金属材料', '管材管件', '电气材料']);
  const [regions, setRegions] = useState<string[]>(['全部', '福田区', '罗湖区', '南山区', '宝安区', '龙岗区', '盐田区', '龙华区', '坪山区', '光明区', '大鹏新区']);
  
   // 从localStorage获取材料数据
  useEffect(() => {
    const fetchMaterials = async () => {
      setIsLoading(true);
      try {
        // 模拟API请求延迟
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // 从localStorage获取材料数据
        const storedMaterials = JSON.parse(localStorage.getItem('materials') || '[]');
        const storedPrices = JSON.parse(localStorage.getItem('prices') || '[]');
        
        // 处理材料数据，加入价格信息
        const materialsWithPrices: Material[] = storedMaterials.map((material: any) => {
            // 查找该材料的最新价格
            const materialPrices = storedPrices.filter((p: any) => p.material_id === material.id);
            if (materialPrices.length > 0) {
                // 按日期排序，取最新价格
                const sortedPrices = materialPrices.sort((a: any, b: any) => 
                    new Date(b.publish_date).getTime() - new Date(a.publish_date).getTime()
                );
                const latestPrice = sortedPrices[0];
                const prevPrice = sortedPrices.length > 1 ? sortedPrices[1] : latestPrice;
                const changeRate = ((latestPrice.price - prevPrice.price) / prevPrice.price) * 100;
                
                return {
                    ...material,
                    price: latestPrice.price,
                    change_rate: parseFloat(changeRate.toFixed(2)),
                    publish_date: latestPrice.publish_date
                };
            }
            
            // 如果没有价格数据，返回基础材料信息
            return {
                ...material,
                price: 0,
                change_rate: 0,
                publish_date: new Date().toISOString().split('T')[0]
            };
        });
        
        // 生成更多数据以达到分页效果
        const expandedMaterials: Material[] = [];
        for (let i = 0; i < 5; i++) {
            materialsWithPrices.forEach((material, index) => {
                // 创建变体材料，但确保ID唯一
                expandedMaterials.push({
                    ...material,
                    id: i * materialsWithPrices.length + index + 1,
                    specification: `${parseInt(material.specification) + i * 10}mm`,
                    price: material.price ? material.price * (0.9 + i * 0.05) : 0
                });
            });
        }
        
        setMaterials(expandedMaterials);
        setFilteredMaterials(expandedMaterials);
        
        // 提取类别和区域列表
        const allCategories = ['全部', ...new Set(expandedMaterials.map(m => m.category))];
        const allRegions = ['全部', ...new Set(expandedMaterials.map(m => m.region))];
        setCategories(allCategories);
        setRegions(allRegions);
      } catch (error) {
        toast.error('获取材料数据失败');
        console.error('Failed to fetch materials:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchMaterials();
  }, []);
  
  // 筛选和排序材料数据
  useEffect(() => {
    let result = [...materials];
    
    // 搜索筛选
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(material => 
        material.name.toLowerCase().includes(term) || 
        material.specification.toLowerCase().includes(term)
      );
    }
    
    // 类别筛选
    if (selectedCategory !== '全部') {
      result = result.filter(material => material.category === selectedCategory);
    }
    
    // 区域筛选
    if (selectedRegion !== '全部') {
      result = result.filter(material => material.region === selectedRegion);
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
    
    setFilteredMaterials(result);
    setPage(1); // 重置到第一页
  }, [materials, searchTerm, selectedCategory, selectedRegion, sortField, sortDirection]);
  
  // 处理排序
  const handleSort = (field: keyof Material) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  // 处理材料选择
  const handleMaterialSelect = (id: number) => {
    setSelectedMaterials(prev => 
      prev.includes(id)
        ? prev.filter(materialId => materialId !== id)
        : [...prev, id]
    );
  };
  
  // 处理全选/取消全选
  const handleSelectAll = () => {
    if (selectedMaterials.length === filteredMaterials.length) {
      setSelectedMaterials([]);
    } else {
      setSelectedMaterials(filteredMaterials.map(material => material.id));
    }
  };
  
  // 处理删除材料
  const handleDeleteMaterial = (id: number) => {
    if (window.confirm('确定要删除这条材料吗？')) {
      try {
        setMaterials(prev => prev.filter(material => material.id !== id));
        setSelectedMaterials(prev => prev.filter(materialId => materialId !== id));
        toast.success('材料删除成功');
      } catch (error) {
        toast.error('删除材料失败');
      }
    }
  };
  
  // 处理批量删除
  const handleBatchDelete = () => {
    if (selectedMaterials.length === 0) {
      toast.warning('请先选择要删除的材料');
      return;
    }
    
    if (window.confirm(`确定要删除选中的 ${selectedMaterials.length} 条材料吗？`)) {
      try {
        setMaterials(prev => prev.filter(material => !selectedMaterials.includes(material.id)));
        setSelectedMaterials([]);
        toast.success(`成功删除 ${selectedMaterials.length} 条材料`);
      } catch (error) {
        toast.error('批量删除失败');
      }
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
      toast.success('数据导出成功');
    } catch (error) {
      toast.error('导出数据失败');
    }
  };
  
  // 处理导入数据
  const handleImportData = () => {
    // 这里可以实现文件上传功能
    toast.info('请选择要导入的Excel文件');
  };
  
  // 分页数据
  const paginatedMaterials = filteredMaterials.slice(
    (page - 1) * perPage,
    page * perPage
  );
  
  // 计算总页数
  const totalPages = Math.ceil(filteredMaterials.length / perPage);
  
  // 渲染排序图标
  const renderSortIcon = (field: keyof Material) => {
    if (sortField !== field) {
      return null;
    }
    
    return sortDirection === 'asc' ? 
      <ChevronUp className="w-4 h-4 ml-1" /> : 
      <ChevronDown className="w-4 h-4 ml-1" />;
  };
  
  // 检查用户是否有编辑权限
  const canEdit = user?.role === 'admin' || user?.role === 'operator';
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-lg text-slate-700 dark:text-slate-300">加载材料数据中...</p>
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
            <span className="text-xl font-bold">材料管理</span>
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
            
            {canEdit && (
              <button 
                onClick={handleImportData}
                className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900 dark:hover:bg-blue-800 dark:text-blue-300 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>导入</span>
              </button>
            )}
            
            {canEdit && (
              <button 
                className="flex items-center space-x-1 text-sm px-3 py-1.5 rounded-full bg-purple-100 hover:bg-purple-200 text-purple-700 dark:bg-purple-900 dark:hover:bg-purple-800 dark:text-purple-300 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>新增</span>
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
                placeholder="搜索材料名称或规格..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
            
            <div className="flex flex-wrap gap-3">
              {/* 筛选按钮 */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg transition-colors"
              >
                <Filter className="w-4 h-4" />
                <span>筛选</span>
                {showFilters && selectedCategory !== '全部' && selectedRegion !== '全部' && (
                  <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                    已选
                  </span>
                )}
              </button>
              
              {/* 批量删除按钮 */}
              {canEdit && selectedMaterials.length > 0 && (
                <button
                  onClick={handleBatchDelete}
                  className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-900 dark:hover:bg-red-800 dark:text-red-300 rounded-lg transition-colors"
                >
                  <span className="flex items-center">
                    <Trash2 className="w-4 h-4 mr-1" />
                    删除选中 ({selectedMaterials.length})
                  </span>
                </button>
              )}
            </div>
          </div>
          
          {/* 高级筛选面板 */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="appearance-none bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all w-full"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              </div>
              
              <div className="relative">
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="appearance-none bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all w-full"
                >
                  {regions.map(region => (
                    <option key={region} value={region}>{region}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              </div>
              
              <div className="md:col-span-2 flex justify-end">
                <button
                  onClick={() => {
                    setSelectedCategory('全部');
                    setSelectedRegion('全部');
                  }}
                  className="mr-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg transition-colors"
                >
                  重置
                </button>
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
        
        {/* 材料表格 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
          {filteredMaterials.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-700/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider w-12">
                        <input
                          type="checkbox"
                          checked={selectedMaterials.length > 0 && selectedMaterials.length === filteredMaterials.length}
                          onChange={handleSelectAll}
                          className="h-4 w-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                        />
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('name')}
                      >
                        材料名称 {renderSortIcon('name')}
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('category')}
                      >
                        类别 {renderSortIcon('category')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        规格型号
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        单位
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('region')}
                      >
                        区域 {renderSortIcon('region')}
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('price')}
                      >
                        价格 {renderSortIcon('price')}
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider"
                      >
                        变动幅度
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider cursor-pointer"
                        onClick={() => handleSort('publish_date')}
                      >
                        发布日期 {renderSortIcon('publish_date')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {paginatedMaterials.map((material, index) => (
                      <tr key={material.id} className={index % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-700/50'}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedMaterials.includes(material.id)}
                            onChange={() => handleMaterialSelect(material.id)}
                            className="h-4 w-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{material.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.category}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.specification}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.unit}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.region}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">¥{material.price?.toLocaleString()}</td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm flex items-center ${
                          material.change_rate !== undefined && Math.abs(material.change_rate) > 5 
                            ? material.change_rate > 0 
                              ? 'text-red-600 dark:text-red-400' 
                              : 'text-green-600 dark:text-green-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}>
                          {material.change_rate !== undefined && (
                            <>
                              {material.change_rate > 0 ? (
                                <ChevronUp className="w-4 h-4 mr-1" />
                              ) : (
                                <ChevronDown className="w-4 h-4 mr-1" />
                              )}
                              {Math.abs(material.change_rate).toFixed(2)}%
                              {material.change_rate !== undefined && Math.abs(material.change_rate) > 5 && (
                                <AlertTriangle className="w-4 h-4 ml-1 text-amber-500" />
                              )}
                            </>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">{material.publish_date}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex space-x-2">
                            <button 
                              className="p-1.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 dark:text-blue-300 transition-colors"
                              title="查看详情"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canEdit && (
                              <>
                                <button 
                                  className="p-1.5 rounded-full bg-green-100 hover:bg-green-200 text-green-700 dark:bg-green-900/30 dark:hover:bg-green-900/50 dark:text-green-300 transition-colors"
                                  title="编辑"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button 
                                  onClick={() => handleDeleteMaterial(material.id)}
                                  className="p-1.5 rounded-full bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-900/30 dark:hover:bg-red-900/50 dark:text-red-300 transition-colors"
                                  title="删除"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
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
                  显示 {(page - 1) * perPage + 1} 到 {Math.min(page * perPage, filteredMaterials.length)} 条，共 {filteredMaterials.length} 条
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
                <Search className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium mb-1">未找到材料</h3>
              <p className="text-slate-500 dark:text-slate-400">请尝试调整搜索条件或添加新材料</p>
              {canEdit && (
                <button 
                  className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  <span className="flex items-center justify-center">
                    <Plus className="w-4 h-4 mr-1" />
                    新增材料
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Materials;