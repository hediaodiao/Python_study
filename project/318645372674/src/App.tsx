import { Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { AuthContext } from "@/contexts/authContext";
import { useTheme } from '@/hooks/useTheme';
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import Materials from "@/pages/Materials";
import PriceAnalysis from "@/pages/PriceAnalysis";
import Alerts from "@/pages/Alerts";
import UserProfile from "@/pages/UserProfile";
import PrivateRoute from "@/components/PrivateRoute";

// 模拟数据初始化函数
const initializeMockData = () => {
  // 检查是否已有模拟数据
  const hasMockData = localStorage.getItem('has_mock_data');
  
  if (!hasMockData) {
    // 初始化用户数据
    const mockUsers = [
      { id: 1, username: 'admin', email: 'admin@example.com', role: 'admin', password: 'Admin@123' },
      { id: 2, username: 'operator', email: 'operator@example.com', role: 'operator', password: 'Operator@123' },
      { id: 3, username: 'viewer', email: 'viewer@example.com', role: 'viewer', password: 'Viewer@123' }
    ];
    
    // 初始化材料数据
    const mockMaterials = [
      { id: 1, name: '钢筋(HRB400)', category: '钢材', specification: 'φ16mm', unit: '吨', region: '福田区' },
      { id: 2, name: '水泥(42.5R)', category: '水泥', specification: '袋装', unit: '吨', region: '罗湖区' },
      { id: 3, name: '混凝土(C30)', category: '混凝土', specification: '泵送', unit: '立方米', region: '南山区' },
      { id: 4, name: '沙子(中砂)', category: '砂石', specification: '天然', unit: '立方米', region: '宝安区' },
      { id: 5, name: '碎石(5-31.5mm)', category: '砂石', specification: '级配', unit: '立方米', region: '龙岗区' },
      { id: 6, name: '木材(松木)', category: '木材', specification: '一等品', unit: '立方米', region: '盐田区' },
      { id: 7, name: '砖(页岩砖)', category: '墙体材料', specification: '240×115×53mm', unit: '千块', region: '龙华区' },
      { id: 8, name: '玻璃(5mm)', category: '装饰材料', specification: '浮法', unit: '平方米', region: '坪山区' },
      { id: 9, name: '瓷砖(300x300mm)', category: '装饰材料', specification: '抛光', unit: '平方米', region: '光明区' },
      { id: 10, name: '铝合金型材', category: '金属材料', specification: '6063-T5', unit: '吨', region: '大鹏新区' }
    ];
    
    // 初始化价格数据
    const mockPrices = [];
    const now = new Date();
    
    mockMaterials.forEach(material => {
      // 为每个材料生成6个月的价格数据
      for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const basePrice = Math.floor(1000 + Math.random() * 10000);
        const fluctuation = 1 + (Math.random() * 0.2 - 0.1); // 随机波动±10%
        
        mockPrices.push({
          id: (material.id - 1) * 6 + (6 - i),
          material_id: material.id,
          price: parseFloat((basePrice * fluctuation).toFixed(2)),
          publish_date: date.toISOString().split('T')[0],
          source_type: 'scraped'
        });
      }
    });
    
    // 初始化预警数据
    const mockAlerts = [];
    mockMaterials.slice(0, 5).forEach((material, index) => {
      const priceChange = 8 + Math.random() * 12; // 8%-20%的波动
      const isIncrease = Math.random() > 0.5;
      const changeRate = isIncrease ? priceChange : -priceChange;
      
      mockAlerts.push({
        id: index + 1,
        material_id: material.id,
        material_name: material.name,
        current_price: 5000 + Math.random() * 5000,
        previous_price: 5000,
        change_rate: parseFloat(changeRate.toFixed(2)),
        alert_date: now.toISOString().split('T')[0],
        is_processed: index % 2 === 0
      });
    });
    
    // 保存到localStorage
    localStorage.setItem('users', JSON.stringify(mockUsers));
    localStorage.setItem('materials', JSON.stringify(mockMaterials));
    localStorage.setItem('prices', JSON.stringify(mockPrices));
    localStorage.setItem('alerts', JSON.stringify(mockAlerts));
    localStorage.setItem('has_mock_data', 'true');
    
    console.log('模拟数据初始化完成');
  }
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  
  // 应用启动时初始化模拟数据
  useEffect(() => {
    initializeMockData();
  }, []);
  
  // 从本地存储加载认证状态
  useEffect(() => {
    const savedToken = localStorage.getItem('auth_token');
    const savedUser = localStorage.getItem('user_info');
    
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
    }
  }, []);
  
  // 模拟登录函数（由于是前端模拟环境）
  const login = async (username: string, password: string) => {
    try {
      // 模拟API延迟
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 从localStorage获取用户数据进行验证
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const userData = users.find((u: any) => u.username === username && u.password === password);
      
      if (userData) {
        // 生成模拟token
        const mockToken = `mock_token_${Date.now()}`;
        
        setToken(mockToken);
        setUser(userData);
        setIsAuthenticated(true);
        
        // 保存到本地存储
        localStorage.setItem('auth_token', mockToken);
        localStorage.setItem('user_info', JSON.stringify(userData));
        
        return true;
      } else {
        throw new Error('用户名或密码错误');
      }
    } catch (error) {
      console.error('登录失败:', error);
      return false;
    }
  };
  
  // 登出函数
  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
    setToken(null);
    
    // 清除本地存储
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_info');
    
    // 在模拟环境中，我们不需要调用实际的API
  };
  
  const authContextValue = {
    isAuthenticated,
    user,
    token,
    setIsAuthenticated,
    setUser,
    setToken,
    login,
    logout,
  };
  
  return (
    <AuthContext.Provider value={authContextValue}>
      <div className={`min-h-screen ${theme}`}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* 需要认证的路由 */}
          <Route path="/dashboard" element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          } />
          
          <Route path="/materials" element={
            <PrivateRoute>
              <Materials />
            </PrivateRoute>
          } />
          
          <Route path="/price-analysis" element={
            <PrivateRoute>
              <PriceAnalysis />
            </PrivateRoute>
          } />
          
          <Route path="/alerts" element={
            <PrivateRoute>
              <Alerts />
            </PrivateRoute>
          } />
          
          <Route path="/profile" element={
            <PrivateRoute>
              <UserProfile />
            </PrivateRoute>
          } />
          
          {/* 管理员路由 */}
          <Route path="/admin" element={
            <PrivateRoute requiredRole="admin">
              <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
                <div className="text-center">
                  <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-4">管理员面板</h1>
                  <p className="text-slate-500 dark:text-slate-400">功能开发中...</p>
                </div>
              </div>
            </PrivateRoute>
          } />
          
          {/* 404页面 */}
          <Route path="*" element={
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
              <div className="text-center">
                <h1 className="text-4xl font-bold text-slate-800 dark:text-white mb-4">404</h1>
                <p className="text-xl text-slate-500 dark:text-slate-400 mb-6">页面未找到</p>
                <button 
                  onClick={() => window.location.href = '/'}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  返回首页
                </button>
              </div>
            </div>
          } />
        </Routes>
      </div>
    </AuthContext.Provider>
  );
}
