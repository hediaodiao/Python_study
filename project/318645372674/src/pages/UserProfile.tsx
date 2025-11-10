import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '@/contexts/authContext';
import { User, Mail, Phone, Shield, Lock, Calendar, Clock, ArrowLeft, Check, Eye, EyeSlash, ChevronDown, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const UserProfile: React.FC = () => {
  const { user, token, logout } = useContext(AuthContext);
  const [currentTab, setCurrentTab] = useState<'profile' | 'security' | 'logs'>('profile');
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    phone: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [operationLogs, setOperationLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // 初始化用户数据
  useEffect(() => {
    if (user) {
      setProfileData({
        username: user.username || '',
        email: user.email || '',
        phone: user.phone || ''
      });
      
      // 模拟获取操作日志
      fetchOperationLogs();
    }
  }, [user]);
  
  // 模拟获取操作日志
  const fetchOperationLogs = async () => {
    setIsLoading(true);
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // 模拟操作日志数据
      const mockLogs = Array.from({ length: 20 }, (_, i) => ({
        id: i + 1,
        action: ['login', 'logout', 'get_materials', 'create_material', 'update_material', 'delete_material', 'get_alerts'][Math.floor(Math.random() * 7)],
        target: ['user', 'materials', 'material_1', 'material_2', 'alerts', 'system'][Math.floor(Math.random() * 6)],
        details: `操作详情 ${i + 1}`,
        timestamp: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000).toISOString(),
        ip_address: `192.168.1.${Math.floor(Math.random() * 254) + 1}`
      }));
      
      // 按时间倒序排序
      mockLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      setOperationLogs(mockLogs);
    } catch (error) {
      toast.error('获取操作日志失败');
      console.error('Failed to fetch operation logs:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // 处理个人信息更新
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setIsEditing(false);
      toast.success('个人信息更新成功');
    } catch (error) {
      toast.error('更新个人信息失败');
      console.error('Failed to update profile:', error);
    }
  };
  
  // 处理密码修改
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 表单验证
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('请填写所有密码字段');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      toast.error('两次输入的新密码不一致');
      return;
    }
    
    // 密码强度验证
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      toast.error('新密码至少8位，包含大小写字母和数字');
      return;
    }
    
    try {
      // 模拟API请求延迟
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // 重置表单
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
      toast.success('密码修改成功');
    } catch (error) {
      toast.error('修改密码失败');
      console.error('Failed to change password:', error);
    }
  };
  
  // 获取操作名称的中文显示
  const getActionName = (action: string): string => {
    const actionMap: {[key: string]: string} = {
      'login': '登录',
      'logout': '登出',
      'get_materials': '查看材料列表',
      'create_material': '创建材料',
      'update_material': '更新材料',
      'delete_material': '删除材料',
      'get_alerts': '查看预警'
    };
    
    return actionMap[action] || action;
  };
  
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-slate-700 dark:text-slate-300">请先登录</p>
          <Link to="/login" className="mt-4 inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
            登录
          </Link>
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
            <span className="text-xl font-bold">个人中心</span>
          </div>
        </div>
      </header>
      
      {/* 主内容区 */}
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center mb-6">
          <button 
            onClick={() => window.history.back()}
            className="mr-4 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-2xl font-bold">我的账户</h2>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* 左侧导航 */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 sticky top-20">
              <div className="flex flex-col space-y-1">
                <button
                  onClick={() => setCurrentTab('profile')}
                  className={`px-4 py-3 text-left rounded-lg transition-colors flex items-center ${
                    currentTab === 'profile' 
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 font-medium' 
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <User className="w-5 h-5 mr-3" />
                  个人信息
                </button>
                <button
                  onClick={() => setCurrentTab('security')}
                  className={`px-4 py-3 text-left rounded-lg transition-colors flex items-center ${
                    currentTab === 'security' 
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 font-medium' 
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <Shield className="w-5 h-5 mr-3" />
                  安全设置
                </button>
                <button
                  onClick={() => setCurrentTab('logs')}
                  className={`px-4 py-3 text-left rounded-lg transition-colors flex items-center ${
                    currentTab === 'logs' 
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 font-medium' 
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <Clock className="w-5 h-5 mr-3" />
                  操作日志
                </button>
                <div className="border-t border-slate-200 dark:border-slate-700 my-2"></div>
                <button
                  onClick={logout}
                  className="px-4 py-3 text-left rounded-lg transition-colors flex items-center text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  <Lock className="w-5 h-5 mr-3" />
                  退出登录
                </button>
              </div>
            </div>
          </div>
          
          {/* 右侧内容 */}
          <div className="lg:col-span-3">
            {/* 个人信息 */}
            {currentTab === 'profile' && (
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold">个人信息</h3>
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="px-3 py-1 text-sm rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 dark:text-blue-400 transition-colors"
                  >
                    {isEditing ? '取消' : '编辑'}
                  </button>
                </div>
                
                <form onSubmit={handleProfileUpdate} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label 
                        htmlFor="username" 
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        用户名
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <User className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="username"
                          value={profileData.username}
                          onChange={(e) => setProfileData({...profileData, username: e.target.value})}
                          disabled={!isEditing}
                          className={`block w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all ${
                            !isEditing 
                              ? 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400' 
                              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white'
                          }`}
                          placeholder="请输入用户名"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label 
                        htmlFor="email" 
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        邮箱
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Mail className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                          type="email"
                          id="email"
                          value={profileData.email}
                          onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                          disabled={!isEditing}
                          className={`block w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all ${
                            !isEditing 
                              ? 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400' 
                              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white'
                          }`}
                          placeholder="请输入邮箱"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label 
                        htmlFor="phone" 
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        手机号
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Phone className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                          type="tel"
                          id="phone"
                          value={profileData.phone}
                          onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                          disabled={!isEditing}
                          className={`block w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all ${
                            !isEditing 
                              ? 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400' 
                              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white'
                          }`}
                          placeholder="请输入手机号"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label 
                        htmlFor="role" 
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        用户角色
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Shield className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="role"
                          value={user.role === 'admin' ? '管理员' : user.role === 'operator' ? '操作员' : '查看员'}
                          disabled
                          className="block w-full pl-10 pr-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-500 dark:text-slate-400"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label 
                        htmlFor="created_at" 
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        创建时间
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Calendar className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="created_at"
                          value={user.created_at ? new Date(user.created_at).toLocaleString() : ''}
                          disabled
                          className="block w-full pl-10 pr-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-500 dark:text-slate-400"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label 
                        htmlFor="last_login" 
                        className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        最后登录
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Clock className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          id="last_login"
                          value={user.last_login ? new Date(user.last_login).toLocaleString() : '首次登录'}
                          disabled
                          className="block w-full pl-10 pr-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-500 dark:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>
                  
                  {isEditing && (
                    <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="px-4 py-2 mr-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                      >
                        保存
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}
            
            {/* 安全设置 */}
            {currentTab === 'security' && (
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
                <h3 className="text-xl font-semibold mb-6">安全设置</h3>
                
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg mb-6">
                    <p className="text-sm text-amber-800 dark:text-amber-300 flex items-center">
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      密码必须至少8位，包含大小写字母和数字
                    </p>
                  </div>
                  
                  <div>
                    <label 
                      htmlFor="currentPassword" 
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      当前密码
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-slate-400" />
                      </div>
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        id="currentPassword"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="block w-full pl-10 pr-10 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none transition-all"
                        placeholder="请输入当前密码"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          {showCurrentPassword ? <EyeSlash className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label 
                      htmlFor="newPassword" 
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      新密码
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-slate-400" />
                      </div>
                      <input
                        type={showNewPassword ? "text" : "password"}
                        id="newPassword"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="block w-full pl-10 pr-10 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none transition-all"
                        placeholder="请输入新密码"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          {showNewPassword ? <EyeSlash className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label 
                      htmlFor="confirmPassword" 
                      className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      确认新密码
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-slate-400" />
                      </div>
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        id="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="block w-full pl-10 pr-10 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none transition-all"
                        placeholder="请再次输入新密码"
                      />
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          {showConfirmPassword ? <EyeSlash className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-700">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                    >
                      修改密码
                    </button>
                  </div>
                </form>
              </div>
            )}
            
            {/* 操作日志 */}
            {currentTab === 'logs' && (
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
                <h3 className="text-xl font-semibold mb-6">操作日志</h3>
                
                {isLoading ? (
                  <div className="text-center py-12">
                    <div className="inline-block w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-slate-500 dark:text-slate-400">加载操作日志中...</p>
                  </div>
                ) : operationLogs.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                      <thead className="bg-slate-50 dark:bg-slate-700/50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">操作</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">目标</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider hidden md:table-cell">详情</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">时间</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider hidden md:table-cell">IP地址</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                        {operationLogs.map((log, index) => (
                          <tr key={log.id} className={index % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-700/50'}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{getActionName(log.action)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">{log.target}</td>
                            <td className="px-6 py-4 text-sm hidden md:table-cell">{log.details}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm hidden md:table-cell">{log.ip_address}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 mb-4">
                      <Clock className="w-8 h-8 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-medium mb-1">暂无操作日志</h3>
                    <p className="text-slate-500 dark:text-slate-400">您的操作记录将在这里显示</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default UserProfile;