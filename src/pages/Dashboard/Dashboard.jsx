import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { 
  LayoutDashboard, ShoppingBag, Package, AlertCircle, 
  ArrowUpRight, PlusCircle, TrendingUp, Globe, Coins, Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({ revenue: 0, profit: 0, orders: 0, stockAlerts: 0 });
  const [globalStats, setGlobalStats] = useState({ totalCapital: 0, totalProfit: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  const COST_PER_ITEM = 5000; // Ton capital par pièce

  const slides = [
    { title: "Optimisez vos ventes", desc: "Suivez vos performances en temps réel.", img: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=1000", color: "#2563eb" },
    { title: "Gestion de Stock", desc: "Ne soyez plus jamais en rupture de produit.", img: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1000", color: "#1e293b" }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    const now = new Date();
    const todayStr = now.toLocaleDateString('en-CA');

    const unsubOrders = onSnapshot(collection(db, 'commandes'), (snap) => {
      if (snap.empty) {
        setIsLoading(false);
        return;
      }

      let tCap = 0; let tProf = 0;
      let dCap = 0; let dProf = 0; let dCount = 0;

      const ordersData = snap.docs.map(d => {
        const data = d.data();
        
        // --- NOUVELLE LOGIQUE DE CALCUL ---
        // 1. Calculer la quantité totale de pièces dans cette commande
        const totalQty = data.items?.reduce((acc, it) => acc + Number(it.quantite || 0), 0) || 0;
        
        // 2. Récupérer le prix final encaissé
        const finalPrice = Number(data.totalNegocie || data.total || 0);
        
        // 3. Calculer Capital (Qté * 5000) et Bénéfice (Prix - Capital)
        const orderCapital = totalQty * COST_PER_ITEM;
        const orderProfit = finalPrice - orderCapital;

        const dateObj = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
        const dateStr = dateObj.toLocaleDateString('en-CA');

        // Stats globales
        tCap += orderCapital;
        tProf += orderProfit;

        // Stats du jour
        if (dateStr === todayStr) {
          dCap += orderCapital;
          dProf += orderProfit;
          dCount++;
        }

        return {
          id: d.id,
          clientNom: data.client?.nom || 'Client inconnu',
          summary: data.items?.map(it => it.sku).join(', '),
          totalItems: totalQty,
          total: finalPrice,
          benefice: orderProfit,
          dateValue: dateObj
        };
      });

      setGlobalStats({ totalCapital: tCap, totalProfit: tProf });
      setStats(prev => ({ ...prev, revenue: dCap, profit: dProf, orders: dCount }));
      
      const sorted = [...ordersData].sort((a,b) => b.dateValue - a.dateValue).slice(0, 5);
      setRecentOrders(sorted);
      setIsLoading(false);
    });

    const unsubStock = onSnapshot(collection(db, 'produits'), (snap) => {
      const alerts = snap.docs.filter(d => Number(d.data().stock || 0) <= (d.data().seuil || 5)).length;
      setStats(prev => ({ ...prev, stockAlerts: alerts }));
    });

    return () => { unsubOrders(); unsubStock(); };
  }, []);

  if (isLoading) {
    return (
      <div className="dashboard-loader-container">
        <Loader2 className="dashboard-spinner" size={48} />
        <p>Récupération de vos données...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page animate-fade-in">
      <div className="dashboard-header">
        <h2 className="page-title"><LayoutDashboard size={24} /> Tableau de Bord</h2>
        <p className="subtitle">Activité de votre entreprise aujourd'hui.</p>
      </div>
      
      <div className="dashboard-banner">
        {slides.map((slide, index) => (
          <div 
            key={index}
            className={`slide ${index === currentSlide ? 'active' : ''}`}
            style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.5)), url(${slide.img})` }}
          >
            <div className="slide-content">
              <span className="slide-badge" style={{backgroundColor: slide.color}}>Info</span>
              <h3>{slide.title}</h3>
              <p>{slide.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="global-summary-bar">
        <div className="summary-item">
            <Globe size={16} className="text-blue" />
            <div className="sum-text">
                <label>Capital Accumulé</label>
                <strong>{globalStats.totalCapital.toLocaleString()} F</strong>
            </div>
        </div>
        <div className="summary-divider"></div>
        <div className="summary-item">
            <Coins size={16} className="text-green" />
            <div className="sum-text">
                <label>Bénéfice Accumulé</label>
                <strong className="text-green">{globalStats.totalProfit.toLocaleString()} F</strong>
            </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dash-card main-stat">
          <div className="stat-head">
            <div className="icon-circle gold">$</div>
            <span>Capital Jour</span>
          </div>
          <h3>{stats.revenue.toLocaleString()} F</h3>
          <span className="trend"><ArrowUpRight size={14} /> Entrées</span>
        </div>

        <div className="dash-card profit-stat">
          <div className="stat-head">
            <div className="icon-circle green-bg"><TrendingUp size={18} /></div>
            <span>Bénéfice Jour</span>
          </div>
          <h3 className="text-green">{stats.profit.toLocaleString()} F</h3>
          <span className="trend green-trend">Net gagné</span>
        </div>

        <div className="dash-card" onClick={() => navigate('/commandes')}>
          <div className="stat-head">
            <ShoppingBag size={20} className="icon-blue" />
            <span>Ventes Jour</span>
          </div>
          <h3>{stats.orders}</h3>
        </div>

        <div className="dash-card alert" onClick={() => navigate('/inventaire')}>
          <div className="stat-head">
            <AlertCircle size={20} className="icon-red" />
            <span>Alertes Stock</span>
          </div>
          <h3>{stats.stockAlerts}</h3>
        </div>
      </div>

      <div className="quick-actions">
        <h3>Actions Rapides</h3>
        <div className="action-buttons">
          <button onClick={() => navigate('/commandes')} className="btn-action">
            <PlusCircle size={18} /> Nouvelle Vente
          </button>
          <button onClick={() => navigate('/inventaire')} className="btn-action secondary">
            <Package size={18} /> Gérer Stock
          </button>
        </div>
      </div>

      <div className="recent-activity">
        <div className="section-title">
          <h3>Ventes Récentes</h3>
          <button onClick={() => navigate('/commandes')}>Voir tout</button>
        </div>
        <div className="activity-list">
          {recentOrders.length > 0 ? recentOrders.map(order => (
            <div key={order.id} className="activity-item">
              <div className="item-info">
                <strong>{order.clientNom}</strong>
                <span>{order.summary} (x{order.totalItems})</span>
              </div>
              <div className="item-amount-group">
                <span className="base-amt">{Number(order.total || 0).toLocaleString()} F</span>
                <span className="profit-amt">+{Number(order.benefice || 0).toLocaleString()} F</span>
              </div>
            </div>
          )) : <p className="empty-text">Aucune vente enregistrée</p>}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;