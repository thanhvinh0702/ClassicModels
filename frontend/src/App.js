import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  registerables
} from 'chart.js';
import { Bar, Pie, Doughnut } from 'react-chartjs-2';
import { 
  Search, ShoppingCart, Users, Package, TrendingUp, 
  AlertCircle, Trophy, Globe, LayoutDashboard, ChevronRight 
} from 'lucide-react';
import { useTable, useGroupBy, useExpanded, useSortBy } from 'react-table';

ChartJS.register(...registerables);

const API_BASE = "http://localhost:3000/api";

function App() {
  // Tabs: 'overview', 'inventory', 'customers', 'debt', 'pivot'
  const [activeTab, setActiveTab] = useState('overview');
  
  // States cho dữ liệu
  const [stats, setStats] = useState({
    quick: { totalRevenue: 0, totalOrders: 0, totalCustomers: 0, totalProducts: 0 },
    revenue: null,
    status: null,
    officeSales: null,
    alerts: [],
    vips: []
  });
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debtData, setDebtData] = useState({ debtors: [], overdue: [], summary: {} });
  const [pivotData, setPivotData] = useState([]);
  const [pivotState, setPivotState] = useState({});

  // 1. Fetch toàn bộ báo cáo & thống kê
  const fetchAllStats = async () => {
    try {
      const [revRes, statusRes, quickRes, alertsRes, vipsRes, officeRes, pivotRes] = await Promise.all([
        axios.get(`${API_BASE}/reports/revenue`),
        axios.get(`${API_BASE}/reports/order-status`),
        axios.get(`${API_BASE}/reports/quick-stats`),
        axios.get(`${API_BASE}/reports/inventory-alerts`),
        axios.get(`${API_BASE}/reports/top-customers`),
        axios.get(`${API_BASE}/reports/sales-by-office`),
        axios.get(`${API_BASE}/reports/pivot-data`)
      ]);
      const [debtorsRes, overdueRes, debtSumRes] = await Promise.all([
            axios.get(`${API_BASE}/reports/top-debtors`),
            axios.get(`${API_BASE}/reports/overdue-orders`),
            axios.get(`${API_BASE}/reports/debt-summary`)
        ]);

      setStats({
        quick: quickRes.data,
        revenue: {
          labels: revRes.data.map(i => `${i.month}/${i.year}`).reverse(),
          datasets: [{ label: 'Doanh thu ($)', data: revRes.data.map(i => i.totalRevenue).reverse(), backgroundColor: '#3b82f6', borderRadius: 5 }]
        },
        status: {
          labels: statusRes.data.map(i => i.status),
          datasets: [{ data: statusRes.data.map(i => i.count), backgroundColor: ['#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6'] }]
        },
        officeSales: {
          labels: officeRes.data.map(i => i.officeCity),
          datasets: [{ data: officeRes.data.map(i => i.revenue), backgroundColor: ['#f472b6', '#fbbf24', '#2dd4bf', '#a78bfa', '#fb7185'] }]
        },
        alerts: alertsRes.data,
        vips: vipsRes.data
      });

      setDebtData({
            debtors: debtorsRes.data,
            overdue: overdueRes.data,
            summary: debtSumRes.data
        });

      setPivotData(pivotRes.data);

    } catch (err) {
      console.error("Lỗi tải thống kê:", err);
    }
  };

  // 2. Fetch danh sách sản phẩm (Search)
  const fetchProducts = useCallback(async (keyword = "") => {
    try {
      const res = await axios.get(`${API_BASE}/search/products?keyword=${keyword}`);
      // Lưu ý: Nếu bạn đã sửa backend trả về object {data, total...} thì dùng res.data.data
      // Ở đây tôi giả định res.data trả về mảng trực tiếp
      setProducts(Array.isArray(res.data) ? res.data : res.data.data || []);
      setLoading(false);
    } catch (err) {
      console.error("Lỗi tải sản phẩm:", err);
    }
  }, []);

  useEffect(() => {
    fetchAllStats();
    fetchProducts();
  }, [fetchProducts]);

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    fetchProducts(value);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col p-6 sticky top-0 h-screen">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="bg-blue-600 p-2 rounded-lg text-white"><Package size={24}/></div>
          <h1 className="text-xl font-bold tracking-tight">Classic<span className="text-blue-600">ERP</span></h1>
        </div>
        
        <nav className="space-y-2">
          <SideItem active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={<LayoutDashboard size={20}/>} label="Tổng quan" />
          <SideItem active={activeTab === 'inventory'} onClick={() => setActiveTab('inventory')} icon={<AlertCircle size={20}/>} label="Kho & Sản phẩm" />
          <SideItem active={activeTab === 'customers'} onClick={() => setActiveTab('customers')} icon={<Trophy size={20}/>} label="Khách hàng VIP" />
          <SideItem active={activeTab === 'debt'} onClick={() => setActiveTab('debt')} icon={<TrendingUp size={20}/>} label="Tài chính & Nợ" />
          <SideItem active={activeTab === 'pivot'} onClick={() => setActiveTab('pivot')} icon={<Package size={20}/>} label="Pivot Table" />
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-4 md:p-8">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <h2 className="text-2xl font-bold text-slate-800 capitalize">{activeTab.replace('-', ' ')}</h2>
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              placeholder="Tìm kiếm sản phẩm..."
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Doanh thu" value={`$${(stats.quick.totalRevenue/1e6).toFixed(1)}M`} icon={<TrendingUp size={20}/>} color="bg-blue-600" />
              <StatCard label="Đơn hàng" value={stats.quick.totalOrders} icon={<ShoppingCart size={20}/>} color="bg-emerald-500" />
              <StatCard label="Khách hàng" value={stats.quick.totalCustomers} icon={<Users size={20}/>} color="bg-violet-500" />
              <StatCard label="Sản phẩm" value={stats.quick.totalProducts} icon={<Package size={20}/>} color="bg-amber-500" />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <h3 className="font-bold mb-6 text-slate-700">Hiệu suất doanh thu</h3>
                {stats.revenue ? <Bar data={stats.revenue} options={{ responsive: true, plugins: { legend: { display: false } } }} /> : <LoadingSpinner />}
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <h3 className="font-bold mb-6 text-slate-700 text-center">Doanh thu theo Văn phòng</h3>
                <div className="w-full max-w-[240px] mx-auto">
                  {stats.officeSales ? <Doughnut data={stats.officeSales} /> : <LoadingSpinner />}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY & PRODUCTS */}
        {activeTab === 'inventory' && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            {/* Inventory Alerts */}
            {stats.alerts.length > 0 && (
              <div className="bg-red-50 border border-red-100 p-6 rounded-3xl">
                <h3 className="flex items-center gap-2 text-red-700 font-bold mb-4"><AlertCircle size={20}/> Cảnh báo tồn kho thấp (&lt; 1000)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {stats.alerts.map(a => (
                    <div key={a.productCode} className="bg-white p-3 rounded-xl flex justify-between items-center shadow-sm">
                      <span className="text-sm font-medium text-slate-700 truncate mr-2">{a.productName}</span>
                      <span className="px-2 py-1 bg-red-100 text-red-700 rounded-lg font-bold text-xs">{a.quantityInStock}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Product Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-800">Danh sách sản phẩm</h3>
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full uppercase">Kết quả: {products.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/50">
                    <tr className="text-slate-400 text-xs uppercase font-bold">
                      <th className="px-6 py-4">Mã</th>
                      <th className="px-6 py-4">Tên</th>
                      <th className="px-6 py-4">Dòng</th>
                      <th className="px-6 py-4 text-center">Tồn kho</th>
                      <th className="px-6 py-4 text-right">Giá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map(p => (
                      <tr key={p.productCode} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-sm font-mono text-slate-400">{p.productCode}</td>
                        <td className="px-6 py-4 font-bold text-slate-700 text-sm">{p.productName}</td>
                        <td className="px-6 py-4"><span className="text-xs bg-slate-100 px-2 py-1 rounded-md">{p.productLine}</span></td>
                        <td className={`px-6 py-4 text-center font-bold ${p.quantityInStock < 1000 ? 'text-red-500' : 'text-slate-600'}`}>{p.quantityInStock.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-bold text-emerald-600">${p.buyPrice}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER VIP */}
        {activeTab === 'customers' && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in zoom-in-95 duration-500">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-3 bg-yellow-100 text-yellow-600 rounded-2xl"><Trophy size={28}/></div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Khách hàng chi tiêu cao nhất</h3>
                  <p className="text-slate-500 text-sm">Dựa trên tổng giá trị tất cả hóa đơn thanh toán</p>
                </div>
              </div>
              
              <div className="space-y-4">
                {stats.vips.map((vip, idx) => (
                  <div key={idx} className="flex items-center justify-between p-5 rounded-2xl bg-slate-50 hover:bg-blue-50 transition-all group">
                    <div className="flex items-center gap-4">
                      <span className="text-2xl font-black text-slate-200 group-hover:text-blue-200">#{idx + 1}</span>
                      <div>
                        <h4 className="font-bold text-slate-800">{vip.customerName}</h4>
                        <p className="text-xs text-slate-400 flex items-center gap-1"><Globe size={12}/> {vip.city}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-blue-600">${Number(vip.totalSpent).toLocaleString()}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total Spent</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'debt' && (
        <div className="space-y-8 animate-in fade-in">
            {/* Debt Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-red-600 text-white p-6 rounded-3xl shadow-lg flex justify-between items-center">
                <div>
                <p className="text-red-100 text-sm font-bold uppercase">Tổng nợ chưa thu hồi</p>
                <p className="text-3xl font-black">${Number(debtData.summary.totalSystemDebt).toLocaleString()}</p>
                </div>
                <AlertCircle size={48} className="opacity-50" />
            </div>
            <div className="bg-amber-500 text-white p-6 rounded-3xl shadow-lg flex justify-between items-center">
                <div>
                <p className="text-amber-100 text-sm font-bold uppercase">Đơn hàng quá hạn</p>
                <p className="text-3xl font-black">{debtData.overdue.length} Đơn</p>
                </div>
                <ShoppingCart size={48} className="opacity-50" />
            </div>
            </div>

            {/* Top Debtors Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-100 font-bold text-slate-800">Top 10 Khách nợ nhiều nhất</div>
            <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs font-bold text-slate-400 uppercase">
                <tr>
                    <th className="px-6 py-4">Khách hàng</th>
                    <th className="px-6 py-4">Tổng mua</th>
                    <th className="px-6 py-4">Đã trả</th>
                    <th className="px-6 py-4 text-right">Còn nợ</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                {debtData.debtors.map(d => (
                    <tr key={d.customerNumber} className="hover:bg-red-50/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-700">{d.customerName}</td>
                    <td className="px-6 py-4 text-slate-500">${Number(d.totalOrdered).toLocaleString()}</td>
                    <td className="px-6 py-4 text-emerald-600 font-medium">${Number(d.totalPaid).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-black text-red-600">${Number(d.remainingDebt).toLocaleString()}</td>
                    </tr>
                ))}
                </tbody>
            </table>
            </div>
        </div>
        )}

        {/* TAB 5: PIVOT TABLE */}
        {activeTab === 'pivot' && (
          <div className="space-y-6 animate-in fade-in">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <h3 className="font-bold mb-6 text-slate-800">Pivot Table - Phân tích dữ liệu</h3>
              <p className="text-slate-500 text-sm mb-4">Bảng dữ liệu chi tiết đơn hàng. Có thể nhóm và sắp xếp theo các trường.</p>
              {pivotData.length > 0 ? (
                <PivotTable data={pivotData} />
              ) : (
                <LoadingSpinner />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Helper Components
function SideItem({ active, icon, label, onClick }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-slate-500 hover:bg-slate-50'}`}>
      {icon} <span className="font-bold text-sm">{label}</span>
      {active && <ChevronRight size={16} className="ml-auto" />}
    </button>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5">
      <div className={`p-3 rounded-2xl text-white shadow-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">{label}</p>
        <p className="text-2xl font-black text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex justify-center items-center py-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  );
}

function PivotTable({ data }) {
  const columns = useMemo(() => [
    { Header: 'Ngày đặt', accessor: 'orderDate' },
    { Header: 'Trạng thái', accessor: 'orderStatus' },
    { Header: 'Khách hàng', accessor: 'customerName' },
    { Header: 'Thành phố', accessor: 'customerCity' },
    { Header: 'Quốc gia', accessor: 'customerCountry' },
    { Header: 'Sản phẩm', accessor: 'productName' },
    { Header: 'Dòng sản phẩm', accessor: 'productLine' },
    { Header: 'Số lượng', accessor: 'quantityOrdered' },
    { Header: 'Giá', accessor: 'priceEach' },
    { Header: 'Tổng tiền', accessor: 'totalAmount' }
  ], []);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow,
  } = useTable(
    {
      columns,
      data,
    },
    useGroupBy,
    useSortBy,
    useExpanded
  );

  return (
    <div className="overflow-x-auto">
      <table {...getTableProps()} className="w-full text-left">
        <thead className="bg-slate-50/50">
          {headerGroups.map(headerGroup => (
            <tr {...headerGroup.getHeaderGroupProps()}>
              {headerGroup.headers.map(column => (
                <th {...column.getHeaderProps(column.getSortByToggleProps())} className="px-6 py-4 text-slate-400 text-xs uppercase font-bold">
                  {column.render('Header')}
                  <span>
                    {column.isSorted
                      ? column.isSortedDesc
                        ? ' 🔽'
                        : ' 🔼'
                      : ''}
                  </span>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody {...getTableBodyProps()} className="divide-y divide-slate-100">
          {rows.map(row => {
            prepareRow(row);
            return (
              <tr {...row.getRowProps()} className="hover:bg-slate-50/50 transition-colors">
                {row.cells.map(cell => (
                  <td {...cell.getCellProps()} className="px-6 py-4 text-sm">
                    {cell.render('Cell')}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default App;